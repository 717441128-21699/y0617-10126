## 1. 架构设计

```mermaid
flowchart TB
    subgraph Frontend["前端层"]
        UI["React + TypeScript"]
        State["Zustand 状态管理"]
        Router["React Router"]
    end

    subgraph Backend["后端层"]
        API["Express.js API"]
        BizLogic["业务逻辑层"]
        FIFO["FIFO引擎"]
        Alert["预警引擎"]
        ColdChain["冷链监控"]
    end

    subgraph Data["数据层"]
        DB["SQLite 数据库"]
        TempData["温度时序数据"]
    end

    UI --> State
    UI --> Router
    Router --> API
    API --> BizLogic
    BizLogic --> FIFO
    BizLogic --> Alert
    BizLogic --> ColdChain
    BizLogic --> DB
    ColdChain --> TempData
```

## 2. 技术说明

- 前端：React@18 + TypeScript + Tailwind CSS@3 + Vite
- 初始化工具：vite-init
- 后端：Express@4 + TypeScript (ESM)
- 数据库：SQLite（better-sqlite3），Mock温度数据
- 状态管理：Zustand
- 图表库：Recharts
- 图标库：Lucide React
- 日期处理：date-fns

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 仪表盘，库存概览与预警汇总 |
| /inbound | 入库管理，入库登记与到货核对 |
| /inventory | 库存管理，库存列表与效期预警 |
| /inventory/cold-chain | 冷链监控中心 |
| /outbound | 出库管理，扫码出库与出库记录 |
| /procurement | 采购管理，采购申请与订单 |
| /stocktake | 盘点管理，盘点任务与差异报告 |
| /trace | 追溯查询，批号与患者追溯 |
| /analytics | 数据分析，用量趋势与采购辅助 |

## 4. API定义

### 4.1 入库管理

```
POST   /api/inbound          创建入库记录
GET    /api/inbound           获取入库记录列表
GET    /api/inbound/:id       获取入库记录详情
PUT    /api/inbound/:id/verify 核对确认入库
```

### 4.2 库存管理

```
GET    /api/inventory          获取库存列表（FIFO排序）
GET    /api/inventory/:id      获取库存详情
GET    /api/inventory/expiring  获取效期预警列表
PUT    /api/inventory/:id/safety 设置安全库存线
```

### 4.3 冷链监控

```
GET    /api/cold-chain          获取冷链药品列表
GET    /api/cold-chain/:id/temp  获取温度历史数据
POST   /api/cold-chain/:id/temp  录入温度数据
GET    /api/cold-chain/alerts    获取冷链异常报警
```

### 4.4 出库管理

```
POST   /api/outbound           创建出库记录
GET    /api/outbound            获取出库记录列表
GET    /api/outbound/:id        获取出库详情
GET    /api/outbound/fifo/:itemId 获取FIFO推荐批次
```

### 4.5 采购管理

```
GET    /api/procurement          获取采购申请列表
POST   /api/procurement          创建采购申请
PUT    /api/procurement/:id/approve 审批采购申请
POST   /api/procurement/:id/order   创建采购订单
PUT    /api/procurement/:id/deliver  到货核对
```

### 4.6 盘点管理

```
POST   /api/stocktake           创建盘点任务
GET    /api/stocktake           获取盘点任务列表
GET    /api/stocktake/:id       获取盘点详情
PUT    /api/stocktake/:id/item  录入盘点数据
GET    /api/stocktake/:id/report 获取差异报告
```

### 4.7 追溯查询

```
GET    /api/trace/batch/:batchNo   按批号追溯
GET    /api/trace/patient/:patientId 按患者追溯
```

### 4.8 数据分析

```
GET    /api/analytics/usage-trend     用量趋势数据
GET    /api/analytics/department-rank  科室消耗排名
GET    /api/analytics/procurement-plan 采购计划建议
```

### 4.9 仪表盘

```
GET    /api/dashboard/summary     仪表盘汇总数据
GET    /api/dashboard/expiring    效期预警列表
GET    /api/dashboard/low-stock    低库存列表
GET    /api/dashboard/cold-chain-alerts 冷链异常列表
```

## 5. 服务器架构图

```mermaid
flowchart LR
    Controller["Controller<br/>路由与参数校验"] --> Service["Service<br/>业务逻辑处理"]
    Service --> Repository["Repository<br/>数据访问层"]
    Repository --> Database["SQLite<br/>数据库"]
    Service --> FIFOEngine["FIFO引擎<br/>先进先出排序"]
    Service --> AlertEngine["预警引擎<br/>效期/库存预警"]
    Service --> ColdChainMonitor["冷链监控<br/>温度检测与报警"]
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    "耗材品类" ||--o{ "库存批次" : "包含"
    "供应商" ||--o{ "库存批次" : "供应"
    "库存批次" ||--o{ "出库记录" : "出库"
    "库存批次" ||--o{ "温度记录" : "监控"
    "科室" ||--o{ "出库记录" : "领用"
    "采购申请" ||--o{ "采购订单" : "生成"
    "采购订单" ||--o{ "入库记录" : "到货"
    "盘点任务" ||--o{ "盘点明细" : "包含"
    "库存批次" ||--o{ "盘点明细" : "盘点"

    "耗材品类" {
        int id PK
        string name "名称"
        string category "分类(耗材/药品)"
        string specification "规格"
        string unit "单位"
        boolean is_cold_chain "是否冷链"
        float cold_temp_min "冷链温度下限"
        float cold_temp_max "冷链温度上限"
        int safety_stock "安全库存量"
        string storage_condition "存储条件"
    }

    "供应商" {
        int id PK
        string name "名称"
        string contact "联系人"
        string phone "电话"
        string license_no "许可证号"
    }

    "库存批次" {
        int id PK
        int item_id FK "耗材品类ID"
        int supplier_id FK "供应商ID"
        string batch_no "批号"
        date production_date "生产日期"
        date expiry_date "有效期"
        int quantity "当前数量"
        int initial_quantity "初始数量"
        float unit_price "单价"
        string location "库位"
        date inbound_date "入库日期"
        string status "状态(正常/预警/过期)"
    }

    "出库记录" {
        int id PK
        int batch_id FK "批次ID"
        int department_id FK "科室ID"
        string operator "领用人"
        string patient_id "患者ID"
        string patient_name "患者姓名"
        string purpose "用途"
        int quantity "数量"
        datetime outbound_date "出库时间"
        string barcode "扫码条码"
    }

    "温度记录" {
        int id PK
        int batch_id FK "批次ID"
        float temperature "温度值"
        datetime recorded_at "记录时间"
        boolean is_alert "是否报警"
        string device_id "设备ID"
    }

    "科室" {
        int id PK
        string name "名称"
        string type "类型(手术室/病房/门诊)"
        string contact "联系人"
    }

    "采购申请" {
        int id PK
        int item_id FK "耗材品类ID"
        int quantity "申请数量"
        string reason "原因"
        string status "状态(待审批/已审批/已拒绝)"
        string applicant "申请人"
        datetime created_at "创建时间"
    }

    "采购订单" {
        int id PK
        int request_id FK "采购申请ID"
        int supplier_id FK "供应商ID"
        int quantity "订购数量"
        float total_amount "总金额"
        string status "状态(待发货/已发货/已到货)"
        datetime order_date "下单日期"
    }

    "入库记录" {
        int id PK
        int order_id FK "采购订单ID"
        int batch_id FK "批次ID"
        int verified_quantity "核对数量"
        boolean is_verified "是否已核对"
        string verifier "核对人员"
        datetime inbound_date "入库时间"
    }

    "盘点任务" {
        int id PK
        string scope "盘点范围"
        string status "状态(进行中/已完成)"
        datetime created_at "创建时间"
        datetime completed_at "完成时间"
    }

    "盘点明细" {
        int id PK
        int task_id FK "盘点任务ID"
        int batch_id FK "批次ID"
        int system_quantity "系统数量"
        int actual_quantity "实际数量"
        int difference "差异数量"
        string reason "差异原因"
    }
```

### 6.2 数据定义语言

```sql
CREATE TABLE categories (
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

CREATE TABLE suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    contact TEXT,
    phone TEXT,
    license_no TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE inventory_batches (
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

CREATE INDEX idx_batches_expiry ON inventory_batches(expiry_date);
CREATE INDEX idx_batches_status ON inventory_batches(status);
CREATE INDEX idx_batches_item ON inventory_batches(item_id);

CREATE TABLE departments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    contact TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE outbound_records (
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

CREATE INDEX idx_outbound_batch ON outbound_records(batch_id);
CREATE INDEX idx_outbound_patient ON outbound_records(patient_id);

CREATE TABLE temperature_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    batch_id INTEGER NOT NULL REFERENCES inventory_batches(id),
    temperature REAL NOT NULL,
    recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_alert INTEGER NOT NULL DEFAULT 0,
    device_id TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_temp_batch ON temperature_records(batch_id);
CREATE INDEX idx_temp_alert ON temperature_records(is_alert);

CREATE TABLE procurement_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL REFERENCES categories(id),
    quantity INTEGER NOT NULL,
    reason TEXT,
    status TEXT NOT NULL DEFAULT '待审批' CHECK(status IN ('待审批', '已审批', '已拒绝')),
    applicant TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE procurement_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER NOT NULL REFERENCES procurement_requests(id),
    supplier_id INTEGER NOT NULL REFERENCES suppliers(id),
    quantity INTEGER NOT NULL,
    total_amount REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT '待发货' CHECK(status IN ('待发货', '已发货', '已到货')),
    order_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE inbound_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER REFERENCES procurement_orders(id),
    batch_id INTEGER NOT NULL REFERENCES inventory_batches(id),
    verified_quantity INTEGER NOT NULL,
    is_verified INTEGER NOT NULL DEFAULT 0,
    verifier TEXT,
    inbound_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE stocktake_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    scope TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT '进行中' CHECK(status IN ('进行中', '已完成')),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME
);

CREATE TABLE stocktake_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_id INTEGER NOT NULL REFERENCES stocktake_tasks(id),
    batch_id INTEGER NOT NULL REFERENCES inventory_batches(id),
    system_quantity INTEGER NOT NULL,
    actual_quantity INTEGER,
    difference INTEGER,
    reason TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```
