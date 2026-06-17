import { Router, type Request, type Response } from 'express'
import { getDatabase, queryAll, queryGet, queryRun } from '../database.js'

const router = Router()

router.post('/', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const { batch_id, department_id, operator, patient_id, patient_name, purpose, quantity, barcode } = req.body

    if (!batch_id || !department_id || !operator || !quantity) {
      res.status(400).json({ error: 'Missing required fields' })
      return
    }

    const batch = queryGet(db, 'SELECT * FROM inventory_batches WHERE id = ?', [batch_id])
    if (!batch) {
      res.status(404).json({ error: 'Batch not found' })
      return
    }

    if (batch.quantity < quantity) {
      res.status(400).json({ error: 'Insufficient stock' })
      return
    }

    db.run('BEGIN TRANSACTION')

    queryRun(db,
      `INSERT INTO outbound_records (batch_id, department_id, operator, patient_id, patient_name, purpose, quantity, barcode)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [batch_id, department_id, operator, patient_id || null, patient_name || null, purpose || null, quantity, barcode || null]
    )

    const newQty = batch.quantity - quantity
    queryRun(db, 'UPDATE inventory_batches SET quantity = ? WHERE id = ?', [newQty, batch_id])

    if (newQty <= 0 && batch.expiry_date && new Date(batch.expiry_date) < new Date()) {
      queryRun(db, "UPDATE inventory_batches SET status = '过期' WHERE id = ?", [batch_id])
    }

    const category = queryGet(db,
      `SELECT c.id, c.name, c.safety_stock FROM categories c
       JOIN inventory_batches ib ON ib.item_id = c.id WHERE ib.id = ?`, [batch_id]
    )

    if (category) {
      const totalStock = queryGet(db,
        `SELECT COALESCE(SUM(quantity), 0) as total FROM inventory_batches WHERE item_id = ? AND status != '过期'`,
        [category.id]
      )
      if (totalStock.total < category.safety_stock) {
        const existing = queryGet(db,
          `SELECT id FROM procurement_requests WHERE item_id = ? AND status = '待审批'`,
          [category.id]
        )
        if (!existing) {
          queryRun(db,
            `INSERT INTO procurement_requests (item_id, quantity, reason, status, applicant)
             VALUES (?, ?, ?, '待审批', ?)`,
            [category.id, category.safety_stock * 2, `${category.name}库存不足，自动触发采购`, operator]
          )
        }
      }
    }

    db.run('COMMIT')

    res.status(201).json({ success: true, remainingQuantity: newQty })
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.get('/', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const rows = queryAll(db,
      `SELECT or2.*, ib.batch_no, ib.unit_price, ib.quantity as batch_remaining_qty,
       c.name as item_name, c.category, c.specification, c.unit,
       d.name as department_name, d.type as department_type
       FROM outbound_records or2
       JOIN inventory_batches ib ON or2.batch_id = ib.id
       JOIN categories c ON ib.item_id = c.id
       JOIN departments d ON or2.department_id = d.id
       ORDER BY or2.outbound_date DESC`, []
    )
    res.json(rows)
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.get('/fifo/:itemId', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const rows = queryAll(db,
      `SELECT ib.*, c.name as item_name, c.specification, c.unit, s.name as supplier_name
       FROM inventory_batches ib
       JOIN categories c ON ib.item_id = c.id
       JOIN suppliers s ON ib.supplier_id = s.id
       WHERE ib.item_id = ? AND ib.quantity > 0 AND ib.status != '过期'
       ORDER BY ib.expiry_date ASC, ib.inbound_date ASC`, [req.params.itemId]
    )
    res.json(rows)
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

export default router
