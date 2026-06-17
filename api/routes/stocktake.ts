import { Router, type Request, type Response } from 'express'
import { getDatabase, queryAll, queryGet, queryRun } from '../database.js'

const router = Router()

router.post('/', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const { scope } = req.body

    if (!scope) {
      res.status(400).json({ error: 'Scope is required' })
      return
    }

    db.run('BEGIN TRANSACTION')

    queryRun(db, `INSERT INTO stocktake_tasks (scope, status) VALUES (?, '进行中')`, [scope])
    const task = queryGet(db, 'SELECT last_insert_rowid() as id', [])
    const taskId = task.id

    const batches = queryAll(db,
      `SELECT ib.id, ib.quantity FROM inventory_batches ib WHERE ib.quantity > 0 AND ib.status != '过期'`, []
    )

    for (const batch of batches) {
      queryRun(db,
        `INSERT INTO stocktake_items (task_id, batch_id, system_quantity) VALUES (?, ?, ?)`,
        [taskId, batch.id, batch.quantity]
      )
    }

    db.run('COMMIT')

    res.status(201).json({ taskId, itemCount: batches.length })
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.get('/', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const rows = queryAll(db,
      `SELECT st.*,
       (SELECT COUNT(*) FROM stocktake_items si WHERE si.task_id = st.id) as total_items,
       (SELECT COUNT(*) FROM stocktake_items si WHERE si.task_id = st.id AND si.actual_quantity IS NOT NULL) as completed_items
       FROM stocktake_tasks st
       ORDER BY st.created_at DESC`, []
    )
    res.json(rows)
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const task = queryGet(db, 'SELECT * FROM stocktake_tasks WHERE id = ?', [req.params.id])
    if (!task) {
      res.status(404).json({ error: 'Task not found' })
      return
    }

    const items = queryAll(db,
      `SELECT si.*, ib.batch_no, ib.quantity as current_quantity, ib.location,
       c.name as item_name, c.category, c.specification, c.unit,
       s.name as supplier_name
       FROM stocktake_items si
       JOIN inventory_batches ib ON si.batch_id = ib.id
       JOIN categories c ON ib.item_id = c.id
       JOIN suppliers s ON ib.supplier_id = s.id
       WHERE si.task_id = ?`, [req.params.id]
    )

    res.json({ ...task, items })
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.put('/:id/item', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const { stocktake_item_id, actual_quantity, reason } = req.body

    if (!stocktake_item_id || actual_quantity === undefined) {
      res.status(400).json({ error: 'stocktake_item_id and actual_quantity are required' })
      return
    }

    const item = queryGet(db, 'SELECT * FROM stocktake_items WHERE id = ? AND task_id = ?',
      [stocktake_item_id, req.params.id]
    )
    if (!item) {
      res.status(404).json({ error: 'Stocktake item not found' })
      return
    }

    const difference = actual_quantity - item.system_quantity

    queryRun(db,
      `UPDATE stocktake_items SET actual_quantity = ?, difference = ?, reason = ? WHERE id = ?`,
      [actual_quantity, difference, reason || null, stocktake_item_id]
    )

    res.json({ difference })
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.put('/:id/complete', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const task = queryGet(db, 'SELECT * FROM stocktake_tasks WHERE id = ?', [req.params.id])
    if (!task) {
      res.status(404).json({ error: 'Task not found' })
      return
    }

    if (task.status === '已完成') {
      res.status(400).json({ error: 'Task already completed' })
      return
    }

    queryRun(db, "UPDATE stocktake_tasks SET status = '已完成', completed_at = CURRENT_TIMESTAMP WHERE id = ?", [req.params.id])

    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

router.get('/:id/report', async (req: Request, res: Response) => {
  try {
    const db = await getDatabase()
    const task = queryGet(db, 'SELECT * FROM stocktake_tasks WHERE id = ?', [req.params.id])
    if (!task) {
      res.status(404).json({ error: 'Task not found' })
      return
    }

    const differences = queryAll(db,
      `SELECT si.*, ib.batch_no, ib.location,
       c.name as item_name, c.category, c.specification, c.unit,
       s.name as supplier_name
       FROM stocktake_items si
       JOIN inventory_batches ib ON si.batch_id = ib.id
       JOIN categories c ON ib.item_id = c.id
       JOIN suppliers s ON ib.supplier_id = s.id
       WHERE si.task_id = ? AND si.difference != 0
       ORDER BY ABS(si.difference) DESC`, [req.params.id]
    )

    const summary = queryGet(db,
      `SELECT COUNT(*) as total_items,
       SUM(CASE WHEN difference != 0 THEN 1 ELSE 0 END) as difference_count,
       SUM(CASE WHEN difference > 0 THEN 1 ELSE 0 END) as surplus_count,
       SUM(CASE WHEN difference < 0 THEN 1 ELSE 0 END) as shortage_count,
       SUM(CASE WHEN difference < 0 THEN difference ELSE 0 END) as total_shortage
       FROM stocktake_items WHERE task_id = ?`, [req.params.id]
    )

    res.json({ task, differences, summary })
  } catch (error) {
    res.status(500).json({ error: 'Server internal error' })
  }
})

export default router
