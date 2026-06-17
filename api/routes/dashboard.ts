import { Router, type Request, type Response } from 'express'
import { getDatabase, queryAll, queryGet } from '../database.js'

const router = Router()

router.get('/summary', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()

    const totalItems = queryGet(db, 'SELECT COUNT(DISTINCT item_id) as count FROM inventory_batches WHERE quantity > 0', [])

    const expiringSoon = queryGet(db,
      `SELECT COUNT(*) as count FROM inventory_batches
       WHERE expiry_date <= date('now', '+90 days') AND quantity > 0 AND status != '过期'`, []
    )

    const lowStock = queryGet(db,
      `SELECT COUNT(*) as count FROM (
        SELECT c.id, COALESCE(SUM(ib.quantity), 0) as total_qty, c.safety_stock
        FROM categories c
        LEFT JOIN inventory_batches ib ON ib.item_id = c.id AND ib.status != '过期'
        GROUP BY c.id
        HAVING total_qty < c.safety_stock
      )`, []
    )

    const coldChainAlerts = queryGet(db,
      `SELECT COUNT(DISTINCT tr.batch_id) as count
       FROM temperature_records tr
       JOIN inventory_batches ib ON tr.batch_id = ib.id
       JOIN categories c ON ib.item_id = c.id
       WHERE c.is_cold_chain = 1 AND tr.is_alert = 1
       AND tr.recorded_at >= datetime('now', '-7 days')`, []
    )

    const totalValue = queryGet(db,
      `SELECT COALESCE(SUM(quantity * unit_price), 0) as value FROM inventory_batches WHERE quantity > 0 AND status != '过期'`, []
    )

    res.json({
      totalItems: totalItems?.count ?? 0,
      expiringSoon: expiringSoon?.count ?? 0,
      lowStock: lowStock?.count ?? 0,
      coldChainAlerts: coldChainAlerts?.count ?? 0,
      totalValue: Math.round((totalValue?.value ?? 0) * 100) / 100,
    })
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.get('/expiring', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const rows = queryAll(db,
      `SELECT ib.*, c.name as item_name, c.category, c.specification, c.unit, s.name as supplier_name
       FROM inventory_batches ib
       JOIN categories c ON ib.item_id = c.id
       JOIN suppliers s ON ib.supplier_id = s.id
       WHERE ib.expiry_date <= date('now', '+90 days') AND ib.quantity > 0 AND ib.status != '过期'
       ORDER BY ib.expiry_date ASC`, []
    )
    res.json(rows)
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.get('/low-stock', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const rows = queryAll(db,
      `SELECT c.id, c.name, c.category, c.specification, c.unit, c.safety_stock,
       COALESCE(SUM(ib.quantity), 0) as total_quantity
       FROM categories c
       LEFT JOIN inventory_batches ib ON ib.item_id = c.id AND ib.status != '过期'
       GROUP BY c.id
       HAVING total_quantity < c.safety_stock
       ORDER BY (total_quantity - c.safety_stock) ASC`, []
    )
    res.json(rows)
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.get('/cold-chain-alerts', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const rows = queryAll(db,
      `SELECT tr.*, ib.batch_no, ib.quantity as batch_quantity,
       c.name as item_name, c.cold_temp_min, c.cold_temp_max
       FROM temperature_records tr
       JOIN inventory_batches ib ON tr.batch_id = ib.id
       JOIN categories c ON ib.item_id = c.id
       WHERE c.is_cold_chain = 1 AND tr.is_alert = 1
       ORDER BY tr.recorded_at DESC`, []
    )
    res.json(rows)
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.get('/usage-trend', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const rows = queryAll(db,
      `SELECT date(outbound_date) as date, SUM(quantity) as total_quantity, COUNT(*) as record_count
       FROM outbound_records
       WHERE outbound_date >= datetime('now', '-30 days')
       GROUP BY date(outbound_date)
       ORDER BY date ASC`, []
    )
    res.json(rows)
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

export default router
