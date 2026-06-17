export interface Category {
  id: number;
  name: string;
  category: '耗材' | '药品';
  specification: string;
  unit: string;
  is_cold_chain: boolean;
  cold_temp_min: number | null;
  cold_temp_max: number | null;
  safety_stock: number;
  storage_condition: string;
  created_at: string;
}

export interface Supplier {
  id: number;
  name: string;
  contact: string;
  phone: string;
  license_no: string;
  created_at: string;
}

export interface InventoryBatch {
  id: number;
  item_id: number;
  supplier_id: number;
  batch_no: string;
  production_date: string;
  expiry_date: string;
  quantity: number;
  initial_quantity: number;
  unit_price: number;
  location: string;
  inbound_date: string;
  status: '正常' | '预警' | '过期';
  created_at: string;
  category_name?: string;
  supplier_name?: string;
  category_type?: string;
  unit_name?: string;
  is_cold_chain?: boolean;
  cold_temp_min?: number;
  cold_temp_max?: number;
}

export interface OutboundRecord {
  id: number;
  batch_id: number;
  department_id: number;
  operator: string;
  patient_id: string;
  patient_name: string;
  purpose: string;
  quantity: number;
  outbound_date: string;
  barcode: string;
  created_at: string;
  batch_no?: string;
  category_name?: string;
  department_name?: string;
}

export interface TemperatureRecord {
  id: number;
  batch_id: number;
  temperature: number;
  recorded_at: string;
  is_alert: boolean;
  device_id: string;
  created_at: string;
}

export interface Department {
  id: number;
  name: string;
  type: string;
  contact: string;
  created_at: string;
}

export interface ProcurementRequest {
  id: number;
  item_id: number;
  quantity: number;
  reason: string;
  status: '待审批' | '已审批' | '已拒绝';
  applicant: string;
  created_at: string;
  category_name?: string;
  unit_name?: string;
}

export interface ProcurementOrder {
  id: number;
  request_id: number;
  supplier_id: number;
  quantity: number;
  total_amount: number;
  status: '待发货' | '已发货' | '已到货';
  order_date: string;
  created_at: string;
  supplier_name?: string;
  category_name?: string;
}

export interface InboundRecord {
  id: number;
  order_id: number | null;
  batch_id: number;
  verified_quantity: number;
  is_verified: boolean;
  verifier: string;
  inbound_date: string;
  created_at: string;
  batch_no?: string;
  category_name?: string;
  supplier_name?: string;
}

export interface StocktakeTask {
  id: number;
  scope: string;
  status: '进行中' | '已完成';
  created_at: string;
  completed_at: string | null;
}

export interface StocktakeItem {
  id: number;
  task_id: number;
  batch_id: number;
  system_quantity: number;
  actual_quantity: number | null;
  difference: number | null;
  reason: string;
  created_at: string;
  batch_no?: string;
  category_name?: string;
  location?: string;
}

export interface DashboardSummary {
  totalItems: number;
  totalBatches: number;
  expiringSoon: number;
  lowStock: number;
  coldChainAlerts: number;
  totalValue: number;
}

export interface UsageTrendData {
  date: string;
  count: number;
  quantity: number;
}

export interface DepartmentRankData {
  department_name: string;
  total_quantity: number;
  total_records: number;
}

export interface ProcurementPlanItem {
  item_id: number;
  category_name: string;
  current_stock: number;
  safety_stock: number;
  avg_daily_usage: number;
  suggested_quantity: number;
  urgency: '高' | '中' | '低';
}

export interface TraceRecord {
  event_type: string;
  event_date: string;
  details: Record<string, any>;
}

export interface ColdChainItem {
  batch_id: number;
  batch_no: string;
  category_name: string;
  current_temp: number;
  temp_min: number;
  temp_max: number;
  is_alert: boolean;
  last_recorded: string;
}

export type ExpiryWarningLevel = 'expired' | 'critical' | 'warning' | 'normal';

export interface ExpiringBatch extends InventoryBatch {
  days_until_expiry: number;
  warning_level: ExpiryWarningLevel;
}
