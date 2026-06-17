import { Router, type Request, type Response } from 'express'
import { getDatabase, queryAll, queryGet, queryRun } from '../database.js'

const router = Router()

router.post('/', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const {
      item_id, supplier_id, batch_no, production_date, expiry_date,
      quantity, unit_price, location, order_id
    } = req.body

    if (!item_id || !supplier_id || !batch_no || !production_date || !expiry_date || !quantity) {
      res.status(400).json({ error: 'Missing required fields' })
      return
    }

    db.run('BEGIN TRANSACTION')

    const daysToExpiry = Math.floor((new Date(expiry_date).getTime() - Date.now()) / 86400000)
    let status = '正常'
    if (daysToExpiry <= 0) status = '过期'
    else if (daysToExpiry <= 90) status = '预警'

    queryRun(db,
      `INSERT INTO inventory_batches (item_id, supplier_id, batch_no, production_date, expiry_date, quantity, initial_quantity, unit_price, location, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [item_id, supplier_id, batch_no, production_date, expiry_date, quantity, quantity, unit_price || 0, location || null, status]
    )

    const batch = queryGet(db, 'SELECT last_insert_rowid() as id', [])
    const batchId = batch.id

    queryRun(db,
      `INSERT INTO inbound_records (order_id, batch_id, verified_quantity, is_verified) VALUES (?, ?, ?, ?)`,
      [order_id || null, batchId, quantity, 0]
    )

    db.run('COMMIT')

    res.status(201).json({ batchId, status })
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.get('/', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const rows = queryAll(db,
      `SELECT ir.*, ib.batch_no, ib.quantity as batch_quantity, ib.unit_price,
       c.name as item_name, c.category, c.specification, c.unit,
       s.name as supplier_name
       FROM inbound_records ir
       JOIN inventory_batches ib ON ir.batch_id = ib.id
       JOIN categories c ON ib.item_id = c.id
       JOIN suppliers s ON ib.supplier_id = s.id
       ORDER BY ir.inbound_date DESC`, []
    )
    res.json(rows)
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const row = queryGet(db,
      `SELECT ir.*, ib.batch_no, ib.quantity as batch_quantity, ib.unit_price,
       ib.production_date, ib.expiry_date, ib.location, ib.status as batch_status,
       c.name as item_name, c.category, c.specification, c.unit, c.storage_condition,
       s.name as supplier_name, s.contact as supplier_contact, s.phone as supplier_phone
       FROM inbound_records ir
       JOIN inventory_batches ib ON ir.batch_id = ib.id
       JOIN categories c ON ib.item_id = c.id
       JOIN suppliers s ON ib.supplier_id = s.id
       WHERE ir.id = ?`, [req.params.id]
    )
    if (!row) {
      res.status(404).json({ error: 'Inbound record not found' })
      return
    }
    res.json(row)
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.put('/:id/verify', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const { verifier, verified_quantity } = req.body

    const record = queryGet(db, 'SELECT * FROM inbound_records WHERE id = ?', [req.params.id])
    if (!record) {
      res.status(404).json({ error: 'Inbound record not found' })
      return
    }

    queryRun(db,
      `UPDATE inbound_records SET is_verified = 1, verifier = ?, verified_quantity = ? WHERE id = ?`,
      [verifier || null, verified_quantity || record.verified_quantity, req.params.id]
    )

    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

export default router
