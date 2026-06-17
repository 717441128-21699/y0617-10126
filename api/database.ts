import initSqlJs, { type Database } from 'sql.js'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

let dbInstance: Database | null = null

export function queryAll(db: Database, sql: string, params: any[] = []): any[] {
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const results: any[] = []
  while (stmt.step()) {
    results.push(stmt.getAsObject())
  }
  stmt.free()
  return results
}

export function queryGet(db: Database, sql: string, params: any[] = []): any {
  const stmt = db.prepare(sql)
  stmt.bind(params)
  let result = null
  if (stmt.step()) {
    result = stmt.getAsObject()
  }
  stmt.free()
  return result
}

export function queryRun(db: Database, sql: string, params: any[] = []): void {
  db.run(sql, params)
}

const DDL = `
CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('耗材', '药品')),
    specification TEXT,
    unit TEXT NOT NULL,
    is_cold_chain INTEGER NOT NULL DEFAULT 0,
    cold_temp_min REAL,
    cold_temp_max REAL,
    safety_stock INTEGER NOT NULL DEFAULT 10,
    storage_condition TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    contact TEXT,
    phone TEXT,
    license_no TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inventory_batches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL REFERENCES categories(id),
    supplier_id INTEGER NOT NULL REFERENCES suppliers(id),
    batch_no TEXT NOT NULL,
    production_date DATE NOT NULL,
    expiry_date DATE NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0,
    initial_quantity INTEGER NOT NULL DEFAULT 0,
    unit_price REAL NOT NULL DEFAULT 0,
    location TEXT,
    inbound_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status TEXT NOT NULL DEFAULT '正常' CHECK(status IN ('正常', '预警', '过期')),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_batches_expiry ON inventory_batches(expiry_date);
CREATE INDEX IF NOT EXISTS idx_batches_status ON inventory_batches(status);
CREATE INDEX IF NOT EXISTS idx_batches_item ON inventory_batches(item_id);

CREATE TABLE IF NOT EXISTS departments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    contact TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS outbound_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    batch_id INTEGER NOT NULL REFERENCES inventory_batches(id),
    department_id INTEGER NOT NULL REFERENCES departments(id),
    operator TEXT NOT NULL,
    patient_id TEXT,
    patient_name TEXT,
    purpose TEXT,
    quantity INTEGER NOT NULL,
    outbound_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    barcode TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_outbound_batch ON outbound_records(batch_id);
CREATE INDEX IF NOT EXISTS idx_outbound_patient ON outbound_records(patient_id);

CREATE TABLE IF NOT EXISTS temperature_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    batch_id INTEGER NOT NULL REFERENCES inventory_batches(id),
    temperature REAL NOT NULL,
    recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_alert INTEGER NOT NULL DEFAULT 0,
    device_id TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_temp_batch ON temperature_records(batch_id);
CREATE INDEX IF NOT EXISTS idx_temp_alert ON temperature_records(is_alert);

CREATE TABLE IF NOT EXISTS procurement_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL REFERENCES categories(id),
    quantity INTEGER NOT NULL,
    reason TEXT,
    status TEXT NOT NULL DEFAULT '待审批' CHECK(status IN ('待审批', '已审批', '已拒绝')),
    applicant TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS procurement_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER NOT NULL REFERENCES procurement_requests(id),
    supplier_id INTEGER NOT NULL REFERENCES suppliers(id),
    quantity INTEGER NOT NULL,
    total_amount REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT '待发货' CHECK(status IN ('待发货', '已发货', '已到货')),
    order_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inbound_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER REFERENCES procurement_orders(id),
    batch_id INTEGER NOT NULL REFERENCES inventory_batches(id),
    verified_quantity INTEGER NOT NULL,
    is_verified INTEGER NOT NULL DEFAULT 0,
    verifier TEXT,
    inbound_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS stocktake_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    scope TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT '进行中' CHECK(status IN ('进行中', '已完成')),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME
);

CREATE TABLE IF NOT EXISTS stocktake_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_id INTEGER NOT NULL REFERENCES stocktake_tasks(id),
    batch_id INTEGER NOT NULL REFERENCES inventory_batches(id),
    system_quantity INTEGER NOT NULL,
    actual_quantity INTEGER,
    difference INTEGER,
    reason TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`

export async function getDatabase(): Promise<Database> {
  if (dbInstance) return dbInstance

  const wasmPath = path.join(__dirname, '..', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm')
  const SQL = await initSqlJs({ locateFile: () => wasmPath })
  dbInstance = new SQL.Database()

  dbInstance.run('PRAGMA journal_mode=WAL')
  dbInstance.run('PRAGMA foreign_keys=ON')

  dbInstance.exec(DDL)

  return dbInstance
}
