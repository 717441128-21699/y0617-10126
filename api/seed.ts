import { getDatabase, queryAll, queryRun } from './database.js'

export async function seedDatabase(): Promise<void> {
  const db = await getDatabase()

  const existing = queryAll(db, 'SELECT COUNT(*) as cnt FROM categories', [])
  if (existing[0].cnt > 0) return

  db.run('BEGIN TRANSACTION')

  const categories = [
    { name: '医用外科口罩', category: '耗材', specification: '17.5cm×9.5cm', unit: '只', is_cold_chain: 0, cold_temp_min: null, cold_temp_max: null, safety_stock: 5000, storage_condition: '常温干燥' },
    { name: '一次性无菌注射器', category: '耗材', specification: '5ml', unit: '支', is_cold_chain: 0, cold_temp_min: null, cold_temp_max: null, safety_stock: 2000, storage_condition: '常温干燥' },
    { name: '医用纱布绷带', category: '耗材', specification: '8cm×600cm', unit: '卷', is_cold_chain: 0, cold_temp_min: null, cold_temp_max: null, safety_stock: 500, storage_condition: '常温干燥' },
    { name: '静脉留置针', category: '耗材', specification: '24G', unit: '支', is_cold_chain: 0, cold_temp_min: null, cold_temp_max: null, safety_stock: 300, storage_condition: '常温干燥' },
    { name: '可吸收缝合线', category: '耗材', specification: '3-0', unit: '根', is_cold_chain: 1, cold_temp_min: 2, cold_temp_max: 8, safety_stock: 200, storage_condition: '冷藏2-8°C' },
    { name: '阿莫西林胶囊', category: '药品', specification: '0.5g×24粒', unit: '盒', is_cold_chain: 0, cold_temp_min: null, cold_temp_max: null, safety_stock: 100, storage_condition: '密封阴凉处' },
    { name: '头孢曲松钠', category: '药品', specification: '1g', unit: '瓶', is_cold_chain: 0, cold_temp_min: null, cold_temp_max: null, safety_stock: 80, storage_condition: '密封阴凉处' },
    { name: '胰岛素注射液', category: '药品', specification: '10ml:400IU', unit: '瓶', is_cold_chain: 1, cold_temp_min: 2, cold_temp_max: 8, safety_stock: 50, storage_condition: '冷藏2-8°C' },
    { name: '破伤风抗毒素', category: '药品', specification: '1500IU', unit: '支', is_cold_chain: 1, cold_temp_min: 2, cold_temp_max: 8, safety_stock: 30, storage_condition: '冷藏2-8°C' },
    { name: '氯化钠注射液', category: '药品', specification: '0.9% 250ml', unit: '瓶', is_cold_chain: 0, cold_temp_min: null, cold_temp_max: null, safety_stock: 200, storage_condition: '常温避光' },
    { name: '葡萄糖注射液', category: '药品', specification: '5% 500ml', unit: '瓶', is_cold_chain: 0, cold_temp_min: null, cold_temp_max: null, safety_stock: 150, storage_condition: '常温避光' },
    { name: '医用透明敷贴', category: '耗材', specification: '10cm×12cm', unit: '片', is_cold_chain: 0, cold_temp_min: null, cold_temp_max: null, safety_stock: 400, storage_condition: '常温干燥' },
  ]

  for (const c of categories) {
    queryRun(db,
      `INSERT INTO categories (name, category, specification, unit, is_cold_chain, cold_temp_min, cold_temp_max, safety_stock, storage_condition) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [c.name, c.category, c.specification, c.unit, c.is_cold_chain, c.cold_temp_min, c.cold_temp_max, c.safety_stock, c.storage_condition]
    )
  }

  const suppliers = [
    { name: '国药集团医药物流有限公司', contact: '张明', phone: '010-88886666', license_no: '京YP20230001' },
    { name: '上海医药分销有限公司', contact: '李华', phone: '021-66778899', license_no: '沪YP20230012' },
    { name: '华润医药商业集团有限公司', contact: '王强', phone: '0755-22334455', license_no: '粤YP20230023' },
    { name: '迈瑞医疗国际有限公司', contact: '赵伟', phone: '0755-66889900', license_no: '粤YP20230034' },
    { name: '威高集团有限公司', contact: '刘洋', phone: '0631-5566778', license_no: '鲁YP20230045' },
    { name: '稳健医疗用品股份有限公司', contact: '陈芳', phone: '027-88990011', license_no: '鄂YP20230056' },
    { name: '长丰医疗科技有限公司', contact: '周军', phone: '0571-3344556', license_no: '浙YP20230067' },
    { name: '九州通医药集团股份有限公司', contact: '吴丽', phone: '027-77889900', license_no: '鄂YP20230078' },
  ]

  for (const s of suppliers) {
    queryRun(db,
      `INSERT INTO suppliers (name, contact, phone, license_no) VALUES (?, ?, ?, ?)`,
      [s.name, s.contact, s.phone, s.license_no]
    )
  }

  const today = new Date()
  const fmt = (d: Date) => d.toISOString().slice(0, 10)

  const batches = [
    { item_id: 1, supplier_id: 6, batch_no: 'WK20260101', production_date: '2025-12-01', expiry_date: fmt(new Date(today.getTime() + 15 * 86400000)), quantity: 8000, initial_quantity: 10000, unit_price: 0.15, location: 'A区-01-03', status: '预警' },
    { item_id: 1, supplier_id: 6, batch_no: 'WK20260315', production_date: '2026-03-01', expiry_date: fmt(new Date(today.getTime() + 180 * 86400000)), quantity: 12000, initial_quantity: 12000, unit_price: 0.15, location: 'A区-01-04', status: '正常' },
    { item_id: 2, supplier_id: 5, batch_no: 'ZS20260201', production_date: '2026-01-15', expiry_date: fmt(new Date(today.getTime() + 60 * 86400000)), quantity: 2500, initial_quantity: 3000, unit_price: 0.35, location: 'A区-02-01', status: '正常' },
    { item_id: 2, supplier_id: 4, batch_no: 'ZS20260401', production_date: '2026-04-01', expiry_date: fmt(new Date(today.getTime() + 200 * 86400000)), quantity: 3000, initial_quantity: 3000, unit_price: 0.38, location: 'A区-02-02', status: '正常' },
    { item_id: 3, supplier_id: 7, batch_no: 'SB20260115', production_date: '2026-01-01', expiry_date: fmt(new Date(today.getTime() + 365 * 86400000)), quantity: 600, initial_quantity: 800, unit_price: 2.50, location: 'B区-01-01', status: '正常' },
    { item_id: 4, supplier_id: 5, batch_no: 'LZ20260215', production_date: '2026-02-01', expiry_date: fmt(new Date(today.getTime() + 80 * 86400000)), quantity: 150, initial_quantity: 500, unit_price: 8.90, location: 'B区-02-01', status: '预警' },
    { item_id: 4, supplier_id: 4, batch_no: 'LZ20260501', production_date: '2026-05-01', expiry_date: fmt(new Date(today.getTime() + 250 * 86400000)), quantity: 400, initial_quantity: 400, unit_price: 9.20, location: 'B区-02-02', status: '正常' },
    { item_id: 5, supplier_id: 3, batch_no: 'FX20260301', production_date: '2026-02-15', expiry_date: fmt(new Date(today.getTime() + 25 * 86400000)), quantity: 80, initial_quantity: 200, unit_price: 45.00, location: 'C区-01-01', status: '预警' },
    { item_id: 5, supplier_id: 3, batch_no: 'FX20260501', production_date: '2026-05-01', expiry_date: fmt(new Date(today.getTime() + 120 * 86400000)), quantity: 180, initial_quantity: 200, unit_price: 45.00, location: 'C区-01-02', status: '正常' },
    { item_id: 6, supplier_id: 1, batch_no: 'AM20260101', production_date: '2025-11-01', expiry_date: fmt(new Date(today.getTime() + 20 * 86400000)), quantity: 30, initial_quantity: 150, unit_price: 12.80, location: 'D区-01-01', status: '预警' },
    { item_id: 6, supplier_id: 2, batch_no: 'AM20260401', production_date: '2026-04-01', expiry_date: fmt(new Date(today.getTime() + 240 * 86400000)), quantity: 120, initial_quantity: 120, unit_price: 13.50, location: 'D区-01-02', status: '正常' },
    { item_id: 7, supplier_id: 1, batch_no: 'TB20260201', production_date: '2026-01-01', expiry_date: fmt(new Date(today.getTime() + 45 * 86400000)), quantity: 60, initial_quantity: 100, unit_price: 28.00, location: 'D区-02-01', status: '正常' },
    { item_id: 7, supplier_id: 8, batch_no: 'TB20260515', production_date: '2026-05-15', expiry_date: fmt(new Date(today.getTime() + 300 * 86400000)), quantity: 100, initial_quantity: 100, unit_price: 28.50, location: 'D区-02-02', status: '正常' },
    { item_id: 8, supplier_id: 1, batch_no: 'YS20260215', production_date: '2026-02-01', expiry_date: fmt(new Date(today.getTime() + 10 * 86400000)), quantity: 15, initial_quantity: 50, unit_price: 68.00, location: 'C区-02-01', status: '预警' },
    { item_id: 8, supplier_id: 2, batch_no: 'YS20260401', production_date: '2026-04-01', expiry_date: fmt(new Date(today.getTime() + 150 * 86400000)), quantity: 40, initial_quantity: 50, unit_price: 68.00, location: 'C区-02-02', status: '正常' },
    { item_id: 9, supplier_id: 1, batch_no: 'PS20260301', production_date: '2026-02-15', expiry_date: fmt(new Date(today.getTime() + 35 * 86400000)), quantity: 20, initial_quantity: 40, unit_price: 35.00, location: 'C区-03-01', status: '预警' },
    { item_id: 10, supplier_id: 8, batch_no: 'LH20260101', production_date: '2025-12-01', expiry_date: fmt(new Date(today.getTime() + 365 * 86400000)), quantity: 300, initial_quantity: 300, unit_price: 3.50, location: 'E区-01-01', status: '正常' },
    { item_id: 10, supplier_id: 1, batch_no: 'LH20260401', production_date: '2026-04-01', expiry_date: fmt(new Date(today.getTime() + 400 * 86400000)), quantity: 200, initial_quantity: 200, unit_price: 3.50, location: 'E区-01-02', status: '正常' },
    { item_id: 11, supplier_id: 8, batch_no: 'PT20260201', production_date: '2026-01-15', expiry_date: fmt(new Date(today.getTime() + 365 * 86400000)), quantity: 180, initial_quantity: 200, unit_price: 4.20, location: 'E区-02-01', status: '正常' },
    { item_id: 12, supplier_id: 6, batch_no: 'FT20260315', production_date: '2026-03-01', expiry_date: fmt(new Date(today.getTime() + 270 * 86400000)), quantity: 500, initial_quantity: 600, unit_price: 3.80, location: 'A区-03-01', status: '正常' },
    { item_id: 12, supplier_id: 7, batch_no: 'FT20260501', production_date: '2026-05-01', expiry_date: fmt(new Date(today.getTime() + 300 * 86400000)), quantity: 350, initial_quantity: 350, unit_price: 3.90, location: 'A区-03-02', status: '正常' },
    { item_id: 3, supplier_id: 7, batch_no: 'SB20260401', production_date: '2026-03-15', expiry_date: fmt(new Date(today.getTime() - 5 * 86400000)), quantity: 50, initial_quantity: 200, unit_price: 2.50, location: 'B区-01-02', status: '过期' },
  ]

  for (const b of batches) {
    queryRun(db,
      `INSERT INTO inventory_batches (item_id, supplier_id, batch_no, production_date, expiry_date, quantity, initial_quantity, unit_price, location, inbound_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [b.item_id, b.supplier_id, b.batch_no, b.production_date, b.expiry_date, b.quantity, b.initial_quantity, b.unit_price, b.location, b.production_date, b.status]
    )
  }

  const departments = [
    { name: '手术室', type: '临床', contact: '王主任' },
    { name: '外科病房', type: '临床', contact: '李护士长' },
    { name: '内科病房', type: '临床', contact: '张护士长' },
    { name: '门诊部', type: '门诊', contact: '赵主任' },
    { name: '急诊科', type: '急诊', contact: '刘主任' },
    { name: 'ICU', type: '重症', contact: '陈主任' },
    { name: '检验科', type: '医技', contact: '黄主任' },
  ]

  for (const d of departments) {
    queryRun(db,
      `INSERT INTO departments (name, type, contact) VALUES (?, ?, ?)`,
      [d.name, d.type, d.contact]
    )
  }

  const outboundRecords = [
    { batch_id: 1, department_id: 1, operator: '王护士', patient_id: 'P20260101', patient_name: '张三', purpose: '术中防护', quantity: 200, barcode: 'BC001' },
    { batch_id: 3, department_id: 1, operator: '王护士', patient_id: 'P20260101', patient_name: '张三', purpose: '术中注射', quantity: 50, barcode: 'BC002' },
    { batch_id: 3, department_id: 2, operator: '李护士', patient_id: 'P20260102', patient_name: '李四', purpose: '输液治疗', quantity: 30, barcode: 'BC003' },
    { batch_id: 6, department_id: 1, operator: '王护士', patient_id: 'P20260103', patient_name: '王五', purpose: '静脉留置', quantity: 20, barcode: 'BC004' },
    { batch_id: 9, department_id: 1, operator: '陈护士', patient_id: 'P20260103', patient_name: '王五', purpose: '手术缝合', quantity: 5, barcode: 'BC005' },
    { batch_id: 10, department_id: 3, operator: '张护士', patient_id: 'P20260104', patient_name: '赵六', purpose: '抗感染治疗', quantity: 10, barcode: 'BC006' },
    { batch_id: 12, department_id: 4, operator: '赵医生', patient_id: 'P20260105', patient_name: '孙七', purpose: '抗感染治疗', quantity: 8, barcode: 'BC007' },
    { batch_id: 14, department_id: 3, operator: '张护士', patient_id: 'P20260106', patient_name: '周八', purpose: '血糖控制', quantity: 4, barcode: 'BC008' },
    { batch_id: 15, department_id: 3, operator: '张护士', patient_id: 'P20260106', patient_name: '周八', purpose: '破伤风预防', quantity: 2, barcode: 'BC009' },
    { batch_id: 17, department_id: 2, operator: '李护士', patient_id: 'P20260107', patient_name: '吴九', purpose: '补液治疗', quantity: 15, barcode: 'BC010' },
    { batch_id: 19, department_id: 5, operator: '刘医生', patient_id: 'P20260108', patient_name: '郑十', purpose: '急救补液', quantity: 10, barcode: 'BC011' },
    { batch_id: 5, department_id: 2, operator: '李护士', patient_id: 'P20260102', patient_name: '李四', purpose: '伤口包扎', quantity: 15, barcode: 'BC012' },
    { batch_id: 21, department_id: 1, operator: '王护士', patient_id: 'P20260109', patient_name: '冯一', purpose: '术中覆盖', quantity: 30, barcode: 'BC013' },
    { batch_id: 6, department_id: 6, operator: '陈护士', patient_id: 'P20260110', patient_name: '陈二', purpose: 'ICU静脉留置', quantity: 25, barcode: 'BC014' },
    { batch_id: 17, department_id: 6, operator: '陈护士', patient_id: 'P20260110', patient_name: '陈二', purpose: 'ICU补液', quantity: 20, barcode: 'BC015' },
    { batch_id: 1, department_id: 4, operator: '赵医生', patient_id: 'P20260111', patient_name: '林三', purpose: '门诊防护', quantity: 100, barcode: 'BC016' },
  ]

  for (const o of outboundRecords) {
    const outDate = fmt(new Date(today.getTime() - Math.floor(Math.random() * 25) * 86400000))
    queryRun(db,
      `INSERT INTO outbound_records (batch_id, department_id, operator, patient_id, patient_name, purpose, quantity, outbound_date, barcode) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [o.batch_id, o.department_id, o.operator, o.patient_id, o.patient_name, o.purpose, o.quantity, outDate, o.barcode]
    )
  }

  const coldChainBatches = [8, 9, 14, 15, 16]
  for (const batchId of coldChainBatches) {
    const isAlertBatch = batchId === 14 || batchId === 9
    for (let i = 0; i < 5; i++) {
      const temp = isAlertBatch
        ? (Math.random() > 0.4 ? 9.5 + Math.random() * 3 : 3 + Math.random() * 4)
        : 2 + Math.random() * 5.5
      const isAlert = temp < 2 || temp > 8 ? 1 : 0
      const recDate = fmt(new Date(today.getTime() - (4 - i) * 86400000))
      queryRun(db,
        `INSERT INTO temperature_records (batch_id, temperature, recorded_at, is_alert, device_id) VALUES (?, ?, ?, ?, ?)`,
        [batchId, Math.round(temp * 10) / 10, recDate + ' ' + (8 + i * 3) + ':00:00', isAlert, 'DEV-' + String(batchId).padStart(3, '0')]
      )
    }
  }

  const procurementRequests = [
    { item_id: 1, quantity: 20000, reason: '口罩库存消耗较快，需补货', status: '已审批', applicant: '赵主任' },
    { item_id: 4, quantity: 500, reason: '留置针库存低于安全库存', status: '已审批', applicant: '李护士长' },
    { item_id: 6, quantity: 200, reason: '阿莫西林即将过期，需补充新批次', status: '待审批', applicant: '张护士长' },
    { item_id: 8, quantity: 80, reason: '胰岛素库存不足', status: '待审批', applicant: '陈主任' },
    { item_id: 5, quantity: 300, reason: '可吸收缝合线库存偏低', status: '已拒绝', applicant: '王主任' },
    { item_id: 10, quantity: 500, reason: '氯化钠注射液常规补货', status: '待审批', applicant: '刘主任' },
  ]

  for (const r of procurementRequests) {
    queryRun(db,
      `INSERT INTO procurement_requests (item_id, quantity, reason, status, applicant) VALUES (?, ?, ?, ?, ?)`,
      [r.item_id, r.quantity, r.reason, r.status, r.applicant]
    )
  }

  const procurementOrders = [
    { request_id: 1, supplier_id: 6, quantity: 20000, total_amount: 3000.00, status: '已发货', order_date: fmt(new Date(today.getTime() - 10 * 86400000)) },
    { request_id: 2, supplier_id: 5, quantity: 500, total_amount: 4450.00, status: '待发货', order_date: fmt(new Date(today.getTime() - 3 * 86400000)) },
    { request_id: 2, supplier_id: 4, quantity: 300, total_amount: 2760.00, status: '已到货', order_date: fmt(new Date(today.getTime() - 15 * 86400000)) },
  ]

  for (const o of procurementOrders) {
    queryRun(db,
      `INSERT INTO procurement_orders (request_id, supplier_id, quantity, total_amount, status, order_date) VALUES (?, ?, ?, ?, ?, ?)`,
      [o.request_id, o.supplier_id, o.quantity, o.total_amount, o.status, o.order_date]
    )
  }

  const inboundRecords = [
    { order_id: 3, batch_id: 2, verified_quantity: 12000, is_verified: 1, verifier: '库管员王', inbound_date: fmt(new Date(today.getTime() - 5 * 86400000)) + ' 09:30:00' },
    { order_id: null, batch_id: 8, verified_quantity: 200, is_verified: 1, verifier: '库管员王', inbound_date: fmt(new Date(today.getTime() - 30 * 86400000)) + ' 14:00:00' },
    { order_id: null, batch_id: 15, verified_quantity: 50, is_verified: 0, verifier: null, inbound_date: fmt(new Date(today.getTime() - 2 * 86400000)) + ' 10:15:00' },
  ]

  for (const r of inboundRecords) {
    queryRun(db,
      `INSERT INTO inbound_records (order_id, batch_id, verified_quantity, is_verified, verifier, inbound_date) VALUES (?, ?, ?, ?, ?, ?)`,
      [r.order_id, r.batch_id, r.verified_quantity, r.is_verified, r.verifier, r.inbound_date]
    )
  }

  queryRun(db, `INSERT INTO stocktake_tasks (scope, status, created_at, completed_at) VALUES (?, ?, ?, ?)`,
    ['全院', '已完成', fmt(new Date(today.getTime() - 30 * 86400000)) + ' 08:00:00', fmt(new Date(today.getTime() - 30 * 86400000)) + ' 17:00:00']
  )

  const task1Batches = [1, 3, 5, 6, 10, 14, 17]
  for (const batchId of task1Batches) {
    const batchRow = queryAll(db, 'SELECT quantity FROM inventory_batches WHERE id = ?', [batchId])
    const sysQty = batchRow.length > 0 ? batchRow[0].quantity : 0
    const diff = Math.random() > 0.7 ? Math.floor(Math.random() * 5) - 2 : 0
    const actualQty = sysQty + diff
    queryRun(db,
      `INSERT INTO stocktake_items (task_id, batch_id, system_quantity, actual_quantity, difference, reason) VALUES (?, ?, ?, ?, ?, ?)`,
      [1, batchId, sysQty, actualQty, diff, diff !== 0 ? '盘点差异' : null]
    )
  }

  queryRun(db, `INSERT INTO stocktake_tasks (scope, status, created_at, completed_at) VALUES (?, ?, ?, ?)`,
    ['C区冷藏区', '进行中', fmt(new Date(today.getTime() - 1 * 86400000)) + ' 09:00:00', null]
  )

  const task2Batches = [8, 9, 14, 15, 16]
  for (const batchId of task2Batches) {
    const batchRow = queryAll(db, 'SELECT quantity FROM inventory_batches WHERE id = ?', [batchId])
    const sysQty = batchRow.length > 0 ? batchRow[0].quantity : 0
    queryRun(db,
      `INSERT INTO stocktake_items (task_id, batch_id, system_quantity, actual_quantity, difference, reason) VALUES (?, ?, ?, ?, ?, ?)`,
      [2, batchId, sysQty, null, null, null]
    )
  }

  db.run('COMMIT')
  console.log('Database seeded successfully')
}
