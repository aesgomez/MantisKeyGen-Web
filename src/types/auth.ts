// src/types/auth.ts
export interface User {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  primary_role: UserRole;
  secondary_role?: UserRole;
  created_at: string;
  last_login: string | null;
  is_active: boolean;
  created_by?: string | null;
  updated_at: string;
}

export type UserRole = 'MASTER' | 'KEY_GENERATOR' | 'DEVICE_MANAGER';

export interface UserSession {
  user: User;
  token: string;
  expires_at: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface CreateUserData {
  username: string;
  email: string;
  password: string;
  primary_role: UserRole;
  secondary_role?: UserRole;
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
    canManageWorkOrders: true,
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