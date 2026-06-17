import { Router, type Request, type Response } from 'express'
import { getDatabase, queryAll, queryGet, queryRun } from '../database.js'

const router = Router()

router.get('/', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const rows = queryAll(db,
      `SELECT ib.id, ib.batch_no, ib.quantity, ib.status as batch_status,
       c.name as item_name, c.category, c.specification, c.unit,
       c.cold_temp_min, c.cold_temp_max, s.name as supplier_name,
       tr.temperature as latest_temp, tr.recorded_at as latest_temp_time, tr.is_alert as latest_is_alert
       FROM inventory_batches ib
       JOIN categories c ON ib.item_id = c.id
       JOIN suppliers s ON ib.supplier_id = s.id
       LEFT JOIN temperature_records tr ON tr.id = (
         SELECT t2.id FROM temperature_records t2
         WHERE t2.batch_id = ib.id ORDER BY t2.recorded_at DESC LIMIT 1
       )
       WHERE c.is_cold_chain = 1
       ORDER BY ib.id`, []
    )
    res.json(rows)
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.get('/alerts', async (req: Request, res: Response) => {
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

router.get('/:id/temp', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const rows = queryAll(db,
      `SELECT tr.* FROM temperature_records tr
       JOIN inventory_batches ib ON tr.batch_id = ib.id
       JOIN categories c ON ib.item_id = c.id
       WHERE tr.batch_id = ? AND c.is_cold_chain = 1
       ORDER BY tr.recorded_at DESC`, [req.params.id]
    )
    res.json(rows)
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.post('/:id/temp', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const { temperature, device_id } = req.body

    if (temperature === undefined) {
      res.status(400).json({ error: 'Temperature is required' })
      return
    }

    const batch = queryGet(db,
      `SELECT ib.*, c.is_cold_chain, c.cold_temp_min, c.cold_temp_max
       FROM inventory_batches ib
       JOIN categories c ON ib.item_id = c.id
       WHERE ib.id = ?`, [req.params.id]
    )

    if (!batch) {
      res.status(404).json({ error: 'Batch not found' })
      return
    }

    if (!batch.is_cold_chain) {
      res.status(400).json({ error: 'Not a cold chain item' })
      return
    }

    let isAlert = 0
    if (batch.cold_temp_min !== null && batch.cold_temp_max !== null) {
      if (temperature < batch.cold_temp_min || temperature > batch.cold_temp_max) {
        isAlert = 1
      }
    }

    queryRun(db,
      `INSERT INTO temperature_records (batch_id, temperature, is_alert, device_id) VALUES (?, ?, ?, ?)`,
      [req.params.id, temperature, isAlert, device_id || null]
    )

    res.status(201).json({ isAlert })
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

export default router
