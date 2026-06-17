import { Router, type Request, type Response } from 'express'
import { getDatabase, queryAll, queryGet, queryRun } from '../database.js'

const router = Router()

router.get('/', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const rows = queryAll(db,
      `SELECT pr.*, c.name as item_name, c.category, c.specification, c.unit
       FROM procurement_requests pr
       JOIN categories c ON pr.item_id = c.id
       ORDER BY pr.created_at DESC`, []
    )
    res.json(rows)
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.get('/orders', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const rows = queryAll(db,
      `SELECT po.*, s.name as supplier_name, c.name as item_name, c.category, c.unit
       FROM procurement_orders po
       JOIN suppliers s ON po.supplier_id = s.id
       JOIN procurement_requests pr ON po.request_id = pr.id
       JOIN categories c ON pr.item_id = c.id
       ORDER BY po.created_at DESC`, []
    )
    res.json(rows)
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.post('/', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const { item_id, quantity, reason, applicant } = req.body

    if (!item_id || !quantity || !applicant) {
      res.status(400).json({ error: 'Missing required fields' })
      return
    }

    queryRun(db,
      `INSERT INTO procurement_requests (item_id, quantity, reason, status, applicant) VALUES (?, ?, ?, '待审批', ?)`,
      [item_id, quantity, reason || null, applicant]
    )

    const result = queryGet(db, 'SELECT last_insert_rowid() as id', [])
    res.status(201).json({ id: result.id })
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.put('/:id/approve', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const { status } = req.body

    if (!status || !['已审批', '已拒绝'].includes(status)) {
      res.status(400).json({ error: 'Status must be 已审批 or 已拒绝' })
      return
    }

    const request = queryGet(db, 'SELECT * FROM procurement_requests WHERE id = ?', [req.params.id])
    if (!request) {
      res.status(404).json({ error: 'Request not found' })
      return
    }

    if (request.status !== '待审批') {
      res.status(400).json({ error: 'Request already processed' })
      return
    }

    queryRun(db, 'UPDATE procurement_requests SET status = ? WHERE id = ?', [status, req.params.id])
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.post('/:id/order', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const { supplier_id } = req.body

    const request = queryGet(db, 'SELECT * FROM procurement_requests WHERE id = ?', [req.params.id])
    if (!request) {
      res.status(404).json({ error: 'Request not found' })
      return
    }

    if (request.status !== '已审批') {
      res.status(400).json({ error: 'Request must be approved first' })
      return
    }

    if (!supplier_id) {
      res.status(400).json({ error: 'Supplier ID is required' })
      return
    }

    const supplier = queryGet(db, 'SELECT * FROM suppliers WHERE id = ?', [supplier_id])
    if (!supplier) {
      res.status(404).json({ error: 'Supplier not found' })
      return
    }

    const category = queryGet(db, 'SELECT * FROM categories WHERE id = ?', [request.item_id])
    const totalAmount = request.quantity * (category?.unit_price || 0)

    queryRun(db,
      `INSERT INTO procurement_orders (request_id, supplier_id, quantity, total_amount, status)
       VALUES (?, ?, ?, ?, '待发货')`,
      [req.params.id, supplier_id, request.quantity, totalAmount]
    )

    const order = queryGet(db, 'SELECT last_insert_rowid() as id', [])
    res.status(201).json({ orderId: order.id, totalAmount })
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.put('/:id/deliver', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const order = queryGet(db, 'SELECT * FROM procurement_orders WHERE id = ?', [req.params.id])

    if (!order) {
      res.status(404).json({ error: 'Order not found' })
      return
    }

    if (order.status !== '已发货' && order.status !== '待发货') {
      res.status(400).json({ error: 'Order cannot be delivered' })
      return
    }

    const request = queryGet(db, 'SELECT * FROM procurement_requests WHERE id = ?', [order.request_id])
    const category = queryGet(db, 'SELECT * FROM categories WHERE id = ?', [request.item_id])

    db.run('BEGIN TRANSACTION')

    const today = new Date().toISOString().slice(0, 10)
    const expiryDate = new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10)
    const batchNo = `PO${Date.now()}`

    queryRun(db,
      `INSERT INTO inventory_batches (item_id, supplier_id, batch_no, production_date, expiry_date, quantity, initial_quantity, unit_price, location, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '正常')`,
      [request.item_id, order.supplier_id, batchNo, today, expiryDate, order.quantity, order.quantity, category?.unit_price || 0, '待上架']
    )

    const batch = queryGet(db, 'SELECT last_insert_rowid() as id', [])
    const batchId = batch.id

    queryRun(db,
      `INSERT INTO inbound_records (order_id, batch_id, verified_quantity, is_verified) VALUES (?, ?, ?, 0)`,
      [req.params.id, batchId, order.quantity]
    )

    queryRun(db, "UPDATE procurement_orders SET status = '已到货' WHERE id = ?", [req.params.id])

    db.run('COMMIT')

    res.json({ success: true, batchId })
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

export default router
