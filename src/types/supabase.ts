// src/types/supabase.ts
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY || '';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('⚠️ Faltan variables de entorno de Supabase');
  console.error('URL:', SUPABASE_URL ? '✓ Definida' : '✗ No definida');
  console.error('KEY:', SUPABASE_ANON_KEY ? '✓ Definida' : '✗ No definida');
}

export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Debug en desarrollo
if (process.env.NODE_ENV === 'development') {
  //console.log("Supabase URL configurada:", SUPABASE_URL ? '✓' : '✗');
  //console.log("Supabase KEY configurada:", SUPABASE_ANON_KEY ? '✓' : '✗');
}

export interface Database {
  public: {
    Tables: {
      users: {
        Row: User;
        Insert: UserInsert;
        Update: UserUpdate;
      };
      operators: {
        Row: Operator;
        Insert: OperatorInsert;
        Update: OperatorUpdate;
      };
      companies: {
        Row: Company;
        Insert: CompanyInsert;
        Update: CompanyUpdate;
      };
      devices: {
        Row: Device;
        Insert: DeviceInsert;
        Update: DeviceUpdate;
      };
      key_requests: {
        Row: KeyRequest;
        Insert: KeyRequestInsert;
        Update: KeyRequestUpdate;
      };
      operator_access_logs: {
        Row: OperatorAccessLog;
        Insert: OperatorAccessLogInsert;
        Update: OperatorAccessLogUpdate;
      };
      operator_sessions: {
        Row: OperatorSession;
        Insert: OperatorSessionInsert;
        Update: OperatorSessionUpdate;
      };
      audit_logs: {
        Row: AuditLog;
        Insert: AuditLogInsert;
        Update: AuditLogUpdate;
      };
      operator_totp_secrets: {
        Row: OperatorTOTP;
        Insert: OperatorTOTPInsert;
        Update: OperatorTOTPUpdate;
      };
      work_orders: {
        Row: WorkOrder;
        Insert: WorkOrderInsert;
        Update: WorkOrderUpdate;
      };
      work_order_notes: {
        Row: WorkOrderNote;
        Insert: WorkOrderNoteInsert;
        Update: WorkOrderNoteUpdate;
      };
      totp_notifications: {
        Row: TOTPNotification;
        Insert: TOTPNotificationInsert;
        Update: TOTPNotificationUpdate;
      };
    };
  };
}

// ============================================
// USER TYPES (Sistema Web)
// ============================================
export type UserRole = 'MASTER' | 'KEY_GENERATOR' | 'DEVICE_MANAGER';

export interface User {
  id: string; // ✅ Cambiado de number a string
  username: string;
  email: string;
  password_hash: string;
  primary_role: UserRole; 
  secondary_role?: UserRole;
  created_at: string;
  last_login: string | null;
  is_active: boolean;
  created_by: string | null; // ✅ También cambiar a string
  updated_at: string;
}

export interface UserInsert {
  username: string;
  email: string;
  password_hash: string;
  primary_role: UserRole; 
  secondary_role?: UserRole;
  created_by?: string; // ✅ Cambiar a string
  is_active?: boolean;
}

export interface UserUpdate {
  username?: string;
  email?: string;
  password_hash?: string;
  primary_role?: UserRole;
  secondary_role?: UserRole;
  last_login?: string;
  is_active?: boolean;
}

export interface UserSession {
  user: User;
  token: string;
  expires_at: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface RolePermissions {
  canGenerateKeys: boolean;
  canManageDevices: boolean;
  canManageUsers: boolean;
  canViewHistory: boolean;
  canValidateCodes: boolean;
  canManageOperators: boolean;
  canManageCompanies: boolean;
  canManageWorkOrders: boolean;
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  MASTER: {
    canGenerateKeys: true,
    canManageDevices: true,
    canManageUsers: true,
    canViewHistory: true,
    canValidateCodes: true,
    canManageOperators: true,
    canManageCompanies: true,
    canManageWorkOrders: true,
  },
  KEY_GENERATOR: {
    canGenerateKeys: true,
    canManageDevices: false,
    canManageUsers: false,
    canViewHistory: true,
    canValidateCodes: true,
    canManageOperators: false,
    canManageCompanies: false,
    canManageWorkOrders: false,
  },
  DEVICE_MANAGER: {
    canGenerateKeys: false,
    canManageDevices: true,
    canManageUsers: false,
    canViewHistory: true,
    canValidateCodes: false,
    canManageOperators: true,  
    canManageCompanies: true,  
    canManageWorkOrders: true, 
  },
};

// ============================================
// OPERATOR TYPES (Aplicación Móvil)
// ============================================
export interface Operator {
  id: number;
  identity_document: string;
  name: string;
  email: string | null;
  phone: string | null;
  username: string;
  password_hash: string;
  company_id: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  last_login: string | null;
  last_access_attempt: string | null;
  totp_secret?: string | null;
  totp_enabled?: boolean;
}

export interface OperatorInsert {
  identity_document: string;
  name: string;
  email?: string;
  phone?: string;
  username: string;
  password_hash: string;
  company_id?: number;
  created_by: string;
  is_active?: boolean;
  totp_secret?: string | null;
  totp_enabled?: boolean;
}

export interface OperatorUpdate {
  identity_document?: string;
  name?: string;
  email?: string;
  phone?: string;
  username?: string;
  password_hash?: string;
  company_id?: number;
  is_active?: boolean;
  last_login?: string;
  last_access_attempt?: string;
  totp_secret?: string | null;
  totp_enabled?: boolean;
}

export interface OperatorTOTP {
  id: number;
  operator_id: number;
  secret_key: string;
  is_active: boolean;
  created_at: string;
  created_by: number;
  updated_at: string;
}

export interface OperatorTOTPInsert {
  operator_id: number;
  secret_key: string;
  created_by: number;
  is_active?: boolean;
}

export interface OperatorTOTPUpdate {
  secret_key?: string;
  is_active?: boolean;
}

export interface OperatorWithCompany extends Operator {
  companies: {
    name: string;
    nit: string | null;
  } | null;
}

export interface OperatorCredentials {
  username: string;
  password: string;
  totp_code?: string;
}

export interface OperatorWithTOTP extends Operator {
  has_totp: boolean;
}

export interface OperatorLoginCredentials {
  username: string;
  password: string;
}

export interface OperatorSession {
  id: number;
  operator_id: number;
  token: string;
  device_info: string | null;
  ip_address: string | null;
  created_at: string;
  expires_at: string;
  last_activity: string;
  is_active: boolean;
}

export interface OperatorSessionInsert {
  operator_id: number;
  token?: string;
  device_info?: string;
  ip_address?: string;
  expires_at: string;
}

export interface OperatorSessionUpdate {
  last_activity?: string;
  is_active?: boolean;
}

// ============================================
// COMPANY TYPES
// ============================================
export interface Company {
  id: number;
  name: string;
  nit: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  contact_person: string | null;
  is_active: boolean;
  created_at: string;
  created_by: string  | null;
  updated_at: string;
}

export interface CompanyInsert {
  name: string;
  nit?: string;
  address?: string;
  phone?: string;
  email?: string;
  contact_person?: string; 
  is_active?: boolean;
  created_by: string;
}

export interface CompanyUpdate {
  name?: string;
  nit?: string;
  address?: string;
  phone?: string;
  email?: string;
  is_active?: boolean;
  contact_person?: string;
}

// WORK ORDER TYPES
export type WorkOrderStatus  = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface WorkOrder  {
    id: number;
    order_number: string;
    operator_id: number;
    company_id: number;
    device_id?: number;
    status: WorkOrderStatus;
    start_date: string;
    completion_date?: string;
    notes?: string;
    created_by: string; 
    created_at: string;
    updated_at: string;
}

export interface WorkOrderInsert {
    order_number: string;
    operator_id: number;
    company_id: number;
    device_id?: number;
    status?: WorkOrderStatus;
    start_date?: string;
    notes?: string;
    created_by: string; // ✅ Cambiar a string
}

export interface WorkOrderUpdate {
    order_number?: string;
    operator_id?: number;
    company_id?: number;
    device_id?: number;
    status?: WorkOrderStatus;
    completion_date?: string;
    notes?: string;
}

export interface WorkOrderNote {
    id: string;
    work_order_id: number;
    note: string;
    created_by: string; // ✅ Cambiar a string
    created_at: string;
    username?: string;
}

export interface WorkOrderNoteInsert {
    work_order_id: number;
    note: string;
    created_by: string; // ✅ Cambiar a string
}

export interface WorkOrderNoteUpdate {
    note?: string;
}

// ============================================
// DEVICE TYPES
// ============================================
export interface Device {
  id: number;
  device_id: number;
  name: string;
  description: string | null;
  secret_key: string;
  latitude: number | null;
  longitude: number | null;
  pole_reference_number: string | null;
  order_number: string | null;
  installation_date: string | null;
  maintenance_notes: string | null;
  created_at: string;
  last_used: string | null;
  is_active: boolean;
  created_by: string;
  updated_at: string;
}

export interface DeviceInsert {
  device_id: number;
  name: string;
  description?: string;
  secret_key: string;
  latitude?: number | null;
  longitude?: number;
  pole_reference_number?: string;
  order_number?: string;
  installation_date?: string;
  maintenance_notes?: string;
  created_by: string;
  is_active?: boolean;
}

export interface DeviceUpdate {
  device_id?: number;
  name?: string;
  description?: string | null;
  secret_key?: string;
  latitude?: number | null;
  longitude?: number | null;
  pole_reference_number?: string | null;
  order_number?: string | null;
  installation_date?: string | null;
  maintenance_notes?: string | null;
  last_used?: string;
  is_active?: boolean;
}

// ============================================
// KEY REQUEST TYPES
// ============================================
export type RequestType = 'NORMAL' | 'EMERGENCY' | 'VALIDATION';

export interface KeyRequest {
  id: number;
  device_id: number;
  request_type: RequestType;
  timestamp: number;
  reference_number: string | null;
  generated_code: string;
  success: boolean;
  created_at: string;
  requested_by: number | null;
}

export interface KeyRequestInsert {
  device_id: number;
  request_type: RequestType;
  timestamp: number;
  reference_number?: string;
  generated_code: string;
  success?: boolean;
  requested_by?: number;
}

export interface KeyRequestUpdate {
  success?: boolean;
}

// ============================================
// OPERATOR ACCESS LOG TYPES
// ============================================
export type AccessType = 'NORMAL' | 'EMERGENCY';

export interface OperatorAccessLog {
  id: number;
  operator_id: number;
  device_id: number;
  access_timestamp: string;
  access_code: string;
  access_type: AccessType;
  validation_result: boolean;
  latitude: number | null;
  longitude: number | null;
  device_response: string | null;
  notes: string | null;
  reference_number: string | null;
}

export interface OperatorAccessLogInsert {
  operator_id: number;
  device_id: number;
  access_code: string;
  access_type: AccessType;
  validation_result: boolean;
  latitude?: number;
  longitude?: number;
  device_response?: string;
  notes?: string;
  reference_number?: string;
}

export interface OperatorAccessLogUpdate {
  device_response?: string;
  notes?: string;
}

// ============================================
// AUDIT LOG TYPES
// ============================================
export interface AuditLog {
  id: number;
  user_id: number | null;
  operator_id: number | null;
  action: string;
  table_name: string | null;
  record_id: number | null;
  old_values: any;
  new_values: any;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface AuditLogInsert {
  user_id?: number;
  operator_id?: number;
  action: string;
  table_name?: string;
  record_id?: number;
  old_values?: any;
  new_values?: any;
  ip_address?: string;
  user_agent?: string;
}

export interface AuditLogUpdate {
  // Audit logs typically aren't updated
}

// ============================================
// TOTP TYPES
// ============================================
export interface TOTPResult {
  device_id: number;
  timestamp: number;
  datetime: string;
  codes: {
    anterior: string;
    actual: string;
    siguiente: string;
  };
  time_remaining_seconds: number;
  time_remaining_minutes: number;
  step_size_hours: number;
  device_secret_preview: string;
  mode: 'NORMAL' | 'EMERGENCY';
  reference_number?: string;
  reconstructed_timestamp?: number;
}

export interface ValidationResult {
  isValid: boolean;
  windowOffset?: number;
  currentCodes?: {
    anterior: string;
    actual: string;
    siguiente: string;
  };
}

export interface TOTPNotification {
  id: number;
  operator_id: number;
  work_order_number: string;
  totp_code: string;
  device_id?: number;
  expires_at: string;
  created_at: string;
  is_read: boolean;
  read_at?: string;
}

export interface TOTPNotificationInsert {
  operator_id: number;
  work_order_number: string;
  totp_code: string;
  device_id?: number;
  expires_at?: string;
  is_read?: boolean;
}

export interface TOTPNotificationUpdate {
  is_read?: boolean;
  read_at?: string;
}

// ============================================
// DASHBOARD STATS TYPES
// ============================================
export interface DatabaseStats {
  total_devices: number;
  active_devices: number;
  total_requests: number;
  requests_today: number;
  total_operators: number;
  active_operators: number;
  total_accesses: number;
  accesses_today: number;
  successful_accesses_today: number;
}

// ============================================
// API RESPONSE TYPES
// ============================================
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ============================================
// MOBILE APP SPECIFIC TYPES
// ============================================
export interface MobileAuthResponse {
  success: boolean;
  operator?: Operator;
  session?: OperatorSession;
  token?: string;
  error?: string;
}

export interface MobileAccessRequest {
  operator_id: number;
  device_id: number;
  access_code: string;
  access_type: AccessType;
  latitude?: number;
  longitude?: number;
  reference_number?: string;
}

export interface MobileAccessResponse {
  success: boolean;
  validation_result: boolean;
  device_response?: string;
  message: string;
  access_log_id?: number;
}

export interface OperatorProfile {
  operator: Operator;
  company: Company | null;
  stats: {
    total_accesses: number;
    successful_accesses: number;
    last_access: string | null;
  };
}