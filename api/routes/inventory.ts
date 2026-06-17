import { Router, type Request, type Response } from 'express'
import { getDatabase, queryAll, queryGet, queryRun } from '../database.js'

const router = Router()

router.get('/', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const rows = queryAll(db,
      `SELECT ib.*, c.name as item_name, c.category, c.specification, c.unit,
       c.is_cold_chain, c.safety_stock, s.name as supplier_name
       FROM inventory_batches ib
       JOIN categories c ON ib.item_id = c.id
       JOIN suppliers s ON ib.supplier_id = s.id
       WHERE ib.quantity > 0
       ORDER BY ib.inbound_date ASC`, []
    )
    res.json(rows)
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.get('/expiring', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const rows = queryAll(db,
      `SELECT ib.*, c.name as item_name, c.category, c.specification, c.unit, s.name as supplier_name,
       CAST(julianday(ib.expiry_date) - julianday('now') AS INTEGER) as days_to_expiry
       FROM inventory_batches ib
       JOIN categories c ON ib.item_id = c.id
       JOIN suppliers s ON ib.supplier_id = s.id
       WHERE ib.quantity > 0 AND ib.expiry_date <= date('now', '+90 days')
       ORDER BY ib.expiry_date ASC`, []
    )

    const result = rows.map((row: any) => {
      let warningLevel = 'normal'
      if (row.days_to_expiry <= 30) warningLevel = 'danger'
      else if (row.days_to_expiry <= 60) warningLevel = 'warning'
      return { ...row, warningLevel }
    })

    res.json(result)
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.put('/:id/safety', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const { safety_stock } = req.body

    if (safety_stock === undefined || safety_stock < 0) {
      res.status(400).json({ error: 'Invalid safety_stock value' })
      return
    }

    const batch = queryGet(db, 'SELECT item_id FROM inventory_batches WHERE id = ?', [req.params.id])
    if (!batch) {
      res.status(404).json({ error: 'Batch not found' })
      return
    }

    queryRun(db, 'UPDATE categories SET safety_stock = ? WHERE id = ?', [safety_stock, batch.item_id])

    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const row = queryGet(db,
      `SELECT ib.*, c.name as item_name, c.category, c.specification, c.unit,
       c.is_cold_chain, c.cold_temp_min, c.cold_temp_max, c.safety_stock,
       c.storage_condition, s.name as supplier_name,
       s.contact as supplier_contact, s.phone as supplier_phone
       FROM inventory_batches ib
       JOIN categories c ON ib.item_id = c.id
       JOIN suppliers s ON ib.supplier_id = s.id
       WHERE ib.id = ?`, [req.params.id]
    )
    if (!row) {
      res.status(404).json({ error: 'Batch not found' })
      return
    }

    const tempHistory = queryAll(db,
      `SELECT * FROM temperature_records WHERE batch_id = ? ORDER BY recorded_at DESC`, [req.params.id]
    )

    res.json({ ...row, temperatureHistory: tempHistory })
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

export default router
