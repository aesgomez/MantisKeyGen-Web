export interface Device {
  id: number;
  device_id: number;
  name: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  pole_reference_number?: string;
  order_number?: string;
  installation_date?: string;
  maintenance_notes?: string;
  created_at: string;
  last_used: string;
  is_active: boolean;
  created_by: number;
}

export interface KeyRequest {
  id: number;
  device_id: number;
  request_type: 'NORMAL' | 'EMERGENCY' | 'VALIDATION';
  timestamp: number;
  reference_number?: string;
  generated_code: string;
  success: boolean;
  created_at: string;
}

export interface DatabaseStats {
  total_devices: number;
  active_devices: number;
  total_requests: number;
  requests_today: number;
  total_operators: number;
  total_companies: number;
  active_work_order: number;
}

export interface Operator {
  id: number;
  identity_document: string;
  name: string;
  email?: string;
  phone?: string;
  company_id?: number;
  is_active: boolean;
  created_at: string;
  created_by: number;
}

export interface Company {
  id: number;
  name: string;
  nit?: string;
  address?: string;
  phone?: string;
  email?: string;
  contact_person?: string;
  is_active: boolean;
  created_at: string;
  created_by: number;
}

export interface WorkOrder {
  id: number;
  order_number: string;
  operator_id: number;
  company_id: number;
  device_id?: number;
  status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  start_date: string;
  completion_date?: string;
  notes?: string;
  created_by: number;
  created_at: string;
  updated_at: string;
}

export interface WorkOrderNote {
  id: string;
  workOrderId: number;
  note: string;
  createdBy: number;
  createdAt: string;
  username: string;
}