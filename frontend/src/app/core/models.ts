export type UserRole = 'admin' | 'customer' | 'planner' | 'quality' | 'service';

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  customer_id: number | null;
  customer_name: string | null;
  customer_code: string | null;
  site: string | null;
  is_active: number;
  created_at: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Customer {
  id: number;
  code: string;
  name: string;
  industry: string;
  region: string;
  tier: string;
}

export interface Program {
  id: number;
  code: string;
  customer_id: number;
  customer_name: string;
  name: string;
  site: string;
  status: string;
}

export interface DashboardSummary {
  kpis: {
    total_projects: number;
    health_green: number;
    health_amber: number;
    health_red: number;
    computed_green: number;
    computed_amber: number;
    computed_red: number;
    on_time_delivery_pct: number;
    avg_yield_pct: number;
    open_ncrs: number;
    shipments_in_transit: number;
    delayed_shipments: number;
    certs_expiring_30d: number;
    open_rmas: number;
    low_stock_items: number | null;
  };
  charts: {
    yield_by_site: { site: string; project_count: number; avg_yield_pct: number; avg_completion_pct: number }[];
    ncr_by_severity: { severity: string; total_count: number; open_count: number }[];
    shipments_by_status: { status: string; count: number }[];
  };
  scope: { role: UserRole; customer_id: number | null; customer_name: string | null };
}

export interface Project {
  id: number;
  code: string;
  name: string;
  description: string | null;
  program_id: number;
  program_code: string;
  program_name: string;
  customer_id: number;
  customer_code: string;
  customer_name: string;
  site: string;
  status: string;
  health: 'Green' | 'Amber' | 'Red';
  computed_health: 'Green' | 'Amber' | 'Red';
  owner_name: string;
  budget_usd: number;
  actual_cost_usd: number;
  planned_start: string;
  planned_end: string;
  actual_start: string | null;
  actual_end: string | null;
  completion_pct: number;
  yield_pct: number;
  total_milestones: number;
  delayed_milestones: number;
  total_wos: number;
  active_wos: number;
  open_ncrs: number;
  critical_ncrs: number;
  open_rmas: number;
  delayed_shipments: number;
  schedule_variance_days: number;
}

export interface Milestone {
  id: number;
  project_id: number;
  name: string;
  phase: string;
  owner_name: string;
  status: string;
  planned_date: string;
  actual_date: string | null;
  completion_pct: number;
  notes: string | null;
  is_overdue: number;
}

export interface ProjectDocument {
  id: number;
  project_id: number;
  doc_number: string;
  title: string;
  doc_type: string;
  version: string;
  uploaded_by: string;
  file_name: string;
  file_size_kb: number;
  uploaded_at: string;
}

export interface ProjectComment {
  id: number;
  project_id: number;
  user_id: number;
  author_name: string;
  author_role: string;
  body: string;
  created_at: string;
}

export interface ProjectDetail {
  project: Project;
  milestones: Milestone[];
  documents: ProjectDocument[];
  comments: ProjectComment[];
}

export interface WorkOrder {
  id: number;
  wo_number: string;
  project_id: number;
  project_code: string;
  project_name: string;
  customer_name: string;
  part_number: string;
  part_name: string;
  site: string;
  production_line: string;
  status: string;
  planned_qty: number;
  completed_qty: number;
  scrap_qty: number;
  yield_pct: number;
  completion_pct: number;
  planned_start: string;
  planned_end: string;
}

export interface ProductionSummary {
  summary: {
    total_work_orders: number;
    active_work_orders: number;
    completed_work_orders: number;
    on_hold_work_orders: number;
    total_planned_qty: number;
    total_completed_qty: number;
    total_scrap_qty: number;
    avg_yield_pct: number;
    overall_completion_pct: number;
  };
  by_site: {
    site: string;
    wo_count: number;
    planned_qty: number;
    completed_qty: number;
    scrap_qty: number;
    avg_yield_pct: number;
  }[];
}

export interface Shipment {
  id: number;
  tracking_number: string;
  project_code: string;
  project_name: string;
  customer_name: string;
  carrier: string;
  origin_site: string;
  destination: string;
  status: string;
  qty: number;
  planned_ship_date: string;
  actual_ship_date: string | null;
  planned_delivery_date: string;
  actual_delivery_date: string | null;
  on_time_flag: number | null;
  delay_days: number;
  is_delayed: number;
  notes: string | null;
}

export interface InventoryItem {
  id: number;
  sku: string;
  part_name: string;
  category: string;
  site: string;
  warehouse_bin: string;
  unit: string;
  on_hand_qty: number;
  reorder_point: number;
  safety_stock: number;
  unit_cost_usd: number;
  supplier_name: string;
  lead_time_days: number;
  is_low_stock: number;
  stock_status: 'Critical' | 'Low' | 'Healthy';
  shortage_qty: number;
  suggested_order_qty: number;
  inventory_value_usd: number;
}

export interface NcrCapa {
  id: number;
  ncr_number: string;
  project_id: number;
  project_code: string;
  project_name: string;
  customer_name: string;
  wo_number: string | null;
  title: string;
  description: string;
  site: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  status: string;
  root_cause: string | null;
  containment_action: string | null;
  corrective_action: string | null;
  owner_name: string;
  due_date: string;
  closed_date: string | null;
  created_at: string;
}

export interface Certification {
  id: number;
  cert_number: string;
  name: string;
  standard: string;
  site: string;
  issuing_body: string;
  customer_name: string | null;
  scope: string;
  status: string;
  issue_date: string;
  expiry_date: string;
  last_audit_date: string | null;
  days_to_expiry: number;
  expiry_bucket: string;
}

export interface RmaCase {
  id: number;
  rma_number: string;
  project_id: number;
  project_code: string;
  project_name: string;
  customer_name: string;
  serial_number: string;
  part_number: string;
  product_name: string;
  reason_code: string;
  severity: string;
  status: string;
  warranty_flag: number;
  qty: number;
  description: string;
  resolution: string | null;
  site: string;
  opened_date: string;
  closed_date: string | null;
}

export interface SearchResultItem {
  entity_type: 'project' | 'document' | 'shipment' | 'ncr' | 'rma';
  entity_id: number;
  ref_code: string;
  title: string;
  subtitle: string;
  route: string;
}

export interface AppNotification {
  id: number;
  notif_type: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  entity_type: string;
  entity_id: number;
  is_read: number;
  created_at: string;
}

export interface AuditLogEntry {
  id: number;
  table_name: string;
  record_id: number;
  action: 'INSERT' | 'UPDATE' | 'DELETE';
  summary: string;
  old_values: string | null;
  new_values: string | null;
  changed_at: string;
}
