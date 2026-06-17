import { Router, type Request, type Response } from 'express'
import { getDatabase, queryAll, queryGet } from '../database.js'

const router = Router()

router.get('/usage-trend', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const { period = 'daily', category_id } = req.query

    let dateFormat = '%Y-%m-%d'
    if (period === 'weekly') dateFormat = '%Y-W%W'
    else if (period === 'monthly') dateFormat = '%Y-%m'

    let sql = `
      SELECT strftime('${dateFormat}', or2.outbound_date) as period,
      SUM(or2.quantity) as total_quantity, COUNT(*) as record_count
      FROM outbound_records or2
      JOIN inventory_batches ib ON or2.batch_id = ib.id
      JOIN categories c ON ib.item_id = c.id
      WHERE or2.outbound_date >= datetime('now', '-90 days')`

    const params: any[] = []
    if (category_id) {
      sql += ` AND c.id = ?`
      params.push(category_id)
    }

    sql += ` GROUP BY period ORDER BY period ASC`

    const rows = queryAll(db, sql, params)
    res.json(rows)
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.get('/department-rank', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const rows = queryAll(db,
      `SELECT d.id, d.name as department_name, d.type as department_type,
       SUM(or2.quantity) as total_quantity, COUNT(*) as usage_count
       FROM outbound_records or2
       JOIN departments d ON or2.department_id = d.id
       WHERE or2.outbound_date >= datetime('now', '-30 days')
       GROUP BY d.id
       ORDER BY total_quantity DESC`, []
    )
    res.json(rows)
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.get('/procurement-plan', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()

    const usageData = queryAll(db,
      `SELECT ib.item_id, c.name as item_name, c.category, c.specification, c.unit,
       c.safety_stock, c.is_cold_chain,
       COALESCE(SUM(or2.quantity), 0) as usage_30d,
       COALESCE(SUM(CASE WHEN or2.outbound_date >= datetime('now', '-7 days') THEN or2.quantity ELSE 0 END), 0) as usage_7d
       FROM categories c
       LEFT JOIN inventory_batches ib ON ib.item_id = c.id AND ib.status != '过期'
       LEFT JOIN outbound_records or2 ON or2.batch_id = ib.id AND or2.outbound_date >= datetime('now', '-30 days')
       GROUP BY c.id`, []
    )

    const stockData = queryAll(db,
      `SELECT ib.item_id, COALESCE(SUM(ib.quantity), 0) as current_stock
       FROM inventory_batches ib
       WHERE ib.status != '过期'
       GROUP BY ib.item_id`, []
    )

    const stockMap = new Map<number, number>()
    for (const s of stockData) {
      stockMap.set(s.item_id, s.current_stock)
    }

    const suggestions = usageData.map((item: any) => {
      const currentStock = stockMap.get(item.item_id) || 0
      const dailyUsage = item.usage_30d > 0 ? Math.ceil(item.usage_30d / 30) : 1
      const daysOfStock = currentStock > 0 ? Math.floor(currentStock / Math.max(dailyUsage, 1)) : 0
      const needProcurement = currentStock < item.safety_stock || daysOfStock < 14
      const suggestedQuantity = needProcurement
        ? Math.max(item.safety_stock * 2 - currentStock, dailyUsage * 30)
        : 0

      return {
        item_id: item.item_id,
        item_name: item.item_name,
        category: item.category,
        specification: item.specification,
        unit: item.unit,
        current_stock: currentStock,
        safety_stock: item.safety_stock,
        usage_30d: item.usage_30d,
        usage_7d: item.usage_7d,
        daily_usage: dailyUsage,
        days_of_stock: daysOfStock,
        is_cold_chain: item.is_cold_chain,
        need_procurement: needProcurement,
        suggested_quantity: suggestedQuantity,
      }
    })

    suggestions.sort((a: any, b: any) => {
      if (a.need_procurement && !b.need_procurement) return -1
      if (!a.need_procurement && b.need_procurement) return 1
      return a.days_of_stock - b.days_of_stock
    })

    res.json(suggestions)
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

export default router
