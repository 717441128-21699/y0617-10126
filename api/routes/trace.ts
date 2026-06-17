import { Router, type Request, type Response } from 'express'
import { getDatabase, queryAll, queryGet } from '../database.js'

const router = Router()

router.get('/batch/:batchNo', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const { batchNo } = req.params

    const batch = queryGet(db,
      `SELECT ib.*, c.name as item_name, c.category, c.specification, c.unit,
       c.is_cold_chain, c.cold_temp_min, c.cold_temp_max, c.storage_condition,
       s.name as supplier_name, s.contact as supplier_contact, s.phone as supplier_phone, s.license_no
       FROM inventory_batches ib
       JOIN categories c ON ib.item_id = c.id
       JOIN suppliers s ON ib.supplier_id = s.id
       WHERE ib.batch_no = ?`, [batchNo]
    )

    if (!batch) {
      res.status(404).json({ error: 'Batch not found' })
      return
    }

    const inboundRecords = queryAll(db,
      `SELECT ir.* FROM inbound_records ir WHERE ir.batch_id = ? ORDER BY ir.inbound_date DESC`, [batch.id]
    )

    const outboundRecords = queryAll(db,
      `SELECT or2.*, d.name as department_name, d.type as department_type
       FROM outbound_records or2
       JOIN departments d ON or2.department_id = d.id
       WHERE or2.batch_id = ? ORDER BY or2.outbound_date DESC`, [batch.id]
    )

    const tempRecords = queryAll(db,
      `SELECT * FROM temperature_records WHERE batch_id = ? ORDER BY recorded_at DESC`, [batch.id]
    )

    res.json({
      batch,
      inbound: inboundRecords,
      outbound: outboundRecords,
      temperature: tempRecords,
    })
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.get('/patient/:patientId', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const { patientId } = req.params

    const records = queryAll(db,
      `SELECT or2.*, ib.batch_no, ib.production_date, ib.expiry_date, ib.unit_price,
       c.name as item_name, c.category, c.specification, c.unit,
       s.name as supplier_name,
       d.name as department_name, d.type as department_type
       FROM outbound_records or2
       JOIN inventory_batches ib ON or2.batch_id = ib.id
       JOIN categories c ON ib.item_id = c.id
       JOIN suppliers s ON ib.supplier_id = s.id
       JOIN departments d ON or2.department_id = d.id
       WHERE or2.patient_id = ?
       ORDER BY or2.outbound_date DESC`, [patientId]
    )

    const patientInfo = queryGet(db,
      `SELECT patient_id, patient_name, COUNT(*) as usage_count, SUM(quantity) as total_quantity
       FROM outbound_records WHERE patient_id = ?`, [patientId]
    )

    res.json({ patient: patientInfo, records })
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

export default router
