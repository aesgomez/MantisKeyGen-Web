// src/App.tsx
import React, { useState, useEffect } from 'react';
import { LoginForm } from './components/LoginForm';
import { UserManager } from './components/UserManager';
import { Header } from './components/Header';
import { ModeSelector } from './components/ModeSelector';
import { DeviceManager } from './components/DeviceManager';
import { RequestHistory } from './components/RequestHistory';
import { NormalCodeGenerator } from './components/NormalCodeGenerator';
import { EmergencyCodeGenerator } from './components/EmergencyCodeGenerator';
import { CodeValidator } from './components/CodeValidator';
import { ReferenceNumberTester } from './components/ReferenceNumberTester';
import { DevicesMapView } from './components/DevicesMapView';
import { OperatorSessionHistory } from './components/OperatorSessionHistory';
import { UserSession, ROLE_PERMISSIONS, UserRole, RolePermissions } from './types/supabase';
import { OperatorManager } from './components/OperatorManager'
import { CompanyManager } from './components/CompanyManager';
import { WorkOrderManager } from './components/WorkOrderManager';
//import { DatabaseManager } from './components/DatabaseManager';
import { authService } from './utils/supabase';

function App() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [selectedMode, setSelectedMode] = useState<'devices' | 'normal' | 'emergency' | 'validate' | 'test' | 'history' | 'users' | 'map' | 'operators' | 'companies' | 'workorders' | 'database' | 'sessionhistory'>('devices');
  const [selectedDeviceId, setSelectedDeviceId] = useState<number | undefined>(undefined);

  // Check for existing session on app load
  React.useEffect(() => {
    const checkSession = async () => {
      try {
        const currentSession = authService.getCurrentSession();
        if (currentSession) {
          setSession(currentSession);
        }
      } catch (err) {
        console.error('Error getting session', err);
      }
    };
    checkSession();
  }, []);

  const debugUser = (user: any) => {
    //console.log('🔍 USER DEBUG:', {
    //  id: user?.id,
    //  username: user?.username,
    //  role: user?.role,
    //  primary_role: user?.primary_role,
    //  hasId: !!user?.id,
    //  fullUser: user
    //});

    // Si no tiene role pero sí primary_role, corregirlo
    if (user && !user.role && user.primary_role) {
      //console.log('🔄 Fixing user role from primary_role');
      return {
        ...user,
        role: user.primary_role
      };
    }

    return user;
  };



  const handleLogin = (userSession: UserSession) => {
    setSession(userSession);
  };

  const handleLogout = async () => {
    await authService.logout();
    setSession(null);
    setSelectedMode('devices');
    setSelectedDeviceId(undefined);
  };

  // Show login form if not authenticated
  if (!session) {
    return <LoginForm onLogin={(s: any) => handleLogin(s as any)} />;
  }



  // Default fallback permissions
  const defaultPermissions: RolePermissions = {
    canGenerateKeys: false,
    canManageDevices: false,
    canManageUsers: false,
    canValidateCodes: false,
    canViewHistory: false,
    canManageOperators: false,
    canManageCompanies: false,
    canManageWorkOrders: false,
  };

  // Helper function to get role permissions with comprehensive error handling
  const getRolePermissions = (role: string | undefined | null): RolePermissions => {
    // Handle null/undefined roles
    if (!role) {
      console.warn('❌ Rol es null o undefined. Usando permisos de fallback.');
      return { ...defaultPermissions };
    }

    // Debug logging
    //console.log('🔍 Debugging role permissions:');
    //console.log('- Role received:', role, typeof role);
    //console.log('- Available roles in ROLE_PERMISSIONS:', Object.keys(ROLE_PERMISSIONS));

    // Normalize the role (trim whitespace and convert to uppercase)
    const normalizedRole = role.toString().trim().toUpperCase();
    //console.log('- Normalized role:', normalizedRole);

    // Check if normalized role exists
    if (normalizedRole && normalizedRole in ROLE_PERMISSIONS) {
      //console.log('✅ Role found! Returning permissions for:', normalizedRole);
      return { ...ROLE_PERMISSIONS[normalizedRole as UserRole] };
    }

    // Try to map common role variations
    const roleMapping: Record<string, UserRole> = {
      'ADMIN': 'MASTER',
      'ADMINISTRATOR': 'MASTER',
      'TESTER': 'KEY_GENERATOR',
      'TEST': 'KEY_GENERATOR',
      'GENERATOR': 'KEY_GENERATOR',
      'DEVICE': 'DEVICE_MANAGER',
      'MANAGER': 'DEVICE_MANAGER'
    };

    if (normalizedRole && normalizedRole in roleMapping) {
      const mappedRole = roleMapping[normalizedRole];
      //console.log('✅ Role mapped from', normalizedRole, 'to', mappedRole);
      return { ...ROLE_PERMISSIONS[mappedRole] };
    }

    // Fallback permissions for invalid roles
    console.warn(`❌ Rol inválido detectado: "${role}" (normalizado: "${normalizedRole}"). Usando permisos de fallback.`);
    //console.log('Available roles:', Object.keys(ROLE_PERMISSIONS));

    return { ...defaultPermissions };
  };

  const getCombinedPermissions = (primaryRole: string | undefined | null, secondaryRole?: string | undefined | null): RolePermissions => {
    const defaultPermissions: RolePermissions = {
      canGenerateKeys: false,
      canManageDevices: false,
      canManageUsers: false,
      canViewHistory: false,
      canValidateCodes: false,
      canManageOperators: false,
      canManageCompanies: false,
      canManageWorkOrders: false,
    };

    // Obtener permisos del rol primario
    const primaryPerms = getRolePermissions(primaryRole);
    //console.log('🔑 Permisos del rol PRIMARIO (' + primaryRole + '):', primaryPerms);

    // Obtener permisos del rol secundario (si existe)
    const secondaryPerms = secondaryRole ? getRolePermissions(secondaryRole) : defaultPermissions;
    //console.log('🔑 Permisos del rol SECUNDARIO (' + secondaryRole + '):', secondaryPerms);

    // Combinar permisos (OR lógico)
    const combined = {
      canGenerateKeys: primaryPerms.canGenerateKeys || secondaryPerms.canGenerateKeys,
      canManageDevices: primaryPerms.canManageDevices || secondaryPerms.canManageDevices,
      canManageUsers: primaryPerms.canManageUsers || secondaryPerms.canManageUsers,
      canViewHistory: primaryPerms.canViewHistory || secondaryPerms.canViewHistory,
      canValidateCodes: primaryPerms.canValidateCodes || secondaryPerms.canValidateCodes,
      canManageOperators: primaryPerms.canManageOperators || secondaryPerms.canManageOperators,
      canManageCompanies: primaryPerms.canManageCompanies || secondaryPerms.canManageCompanies,
      canManageWorkOrders: primaryPerms.canManageWorkOrders || secondaryPerms.canManageWorkOrders,
    };

    //console.log('🔑 PERMISOS COMBINADOS FINALES:', combined);
    return combined;
  };

  // Validate session and user data
  if (!session.user) {
    console.error('❌ Session user is null or undefined');
    return <LoginForm onLogin={(s: any) => handleLogin(s as any)} />;
  }

  // Debug user information - DETAILED LOGGING
  //console.log('🔍 DETAILED USER DEBUG:');
  //console.log('- Full session object:', session);
  //console.log('- Full user object:', session.user);
  //console.log('- User ID:', session.user.id);
  //console.log('- Username:', session.user.username);
  //console.log('- Primary role (raw):', (session.user as any).primary_role);
  //console.log('- Secondary role (raw):', (session.user as any).secondary_role);
  //console.log('- Role property (raw):', (session.user as any).role);
  //console.log('- Primary role type:', typeof (session.user as any).primary_role);

  // USAR primary_role en lugar de role
  let effectiveRole = (session.user as any).primary_role || (session.user as any).role;
  if (!effectiveRole && session.user.username === 'admin') {
    //console.log('🔧 TEMPORARY FIX: Admin user with undefined role, assuming MASTER');
    effectiveRole = 'MASTER';
  }

  // Get permissions with comprehensive error handling
  const permissions = getCombinedPermissions(
    session.user.primary_role,
    session.user.secondary_role
  );

  // Ensure we always have valid permission objects
  if (!permissions) {
    console.error('❌ Permissions is null, using default');
  }

  // Debug final permissions
  //console.log('🛡️ Final permissions:', permissions);

  // Show role fix notification if we applied the temporary fix
  const showRoleFixNotification = !(session.user as any).primary_role && session.user.username === 'admin';

  const renderContent = () => {

    switch (selectedMode) {
      case 'map':
        return permissions.canManageDevices || permissions.canViewHistory ? (
          <DevicesMapView
            selectedDeviceId={selectedDeviceId}
            onDeviceSelect={setSelectedDeviceId}
          />
        ) : (
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-gray-600">No tienes permisos para ver el mapa de dispositivos.</p>
          </div>
        );
      case 'sessionhistory':
        return permissions.canViewHistory ? (
          <OperatorSessionHistory currentUser={session.user} />
        ) : (
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-gray-600">No tienes permisos para ver el historial de sesiones.</p>
          </div>
        );
      case 'devices':
        return permissions.canManageDevices ? (
          <DeviceManager onDeviceSelect={setSelectedDeviceId} selectedDeviceId={selectedDeviceId} currentUser={session.user as any} />
        ) : (
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-gray-600">No tienes permisos para gestionar dispositivos.</p>
          </div>
        );
      case 'normal':
        return permissions.canGenerateKeys ? (
          <NormalCodeGenerator selectedDeviceId={selectedDeviceId} />
        ) : (
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-gray-600">No tienes permisos para generar claves.</p>
          </div>
        );
      case 'emergency':
        return permissions.canGenerateKeys ? (
          <EmergencyCodeGenerator selectedDeviceId={selectedDeviceId} />
        ) : (
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-gray-600">No tienes permisos para generar claves.</p>
          </div>
        );
      case 'validate':
        return permissions.canValidateCodes ? (
          <CodeValidator selectedDeviceId={selectedDeviceId} />
        ) : (
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-gray-600">No tienes permisos para validar códigos.</p>
          </div>
        );
      case 'test':
        return <ReferenceNumberTester />;
      case 'history':
        return permissions.canViewHistory ? (
          <RequestHistory deviceId={selectedDeviceId} />
        ) : (
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-gray-600">No tienes permisos para ver el historial.</p>
          </div>
        );
      case 'users':
        return permissions.canManageUsers ? (
          <UserManager currentUser={session.user as any} />
        ) : (
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-gray-600">No tienes permisos para gestionar usuarios.</p>
          </div>
        );
      case 'operators':
        return permissions.canManageOperators ? (
          <OperatorManager currentUser={session.user as any} />
        ) : (
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-gray-600">No tienes permisos para gestionar operadores.</p>
          </div>
        );
      case 'companies':
        return permissions.canManageCompanies ? (
          <CompanyManager currentUser={session.user as any} />
        ) : (
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-gray-600">No tienes permisos para gestionar empresas.</p>
          </div>
        );
      case 'workorders':
        return permissions.canManageWorkOrders ? (
          <WorkOrderManager
            currentUser={session.user as any}
            selectedDeviceId={selectedDeviceId}
            onDeviceSelect={setSelectedDeviceId}
          />
        ) : (
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-gray-600">No tienes permisos para gestionar órdenes de trabajo.</p>
          </div>
        );
      /* case 'database':
        return permissions.canManageUsers ? (
          <DatabaseManager currentUser={session.user as any} />
        ) : (
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-gray-600">No tienes permisos para gestionar la base de datos.</p>
          </div>
        ); */
      default:
        return permissions.canManageDevices ? (
          <DeviceManager onDeviceSelect={setSelectedDeviceId} selectedDeviceId={selectedDeviceId} currentUser={session.user as any} />
        ) : (
          <div className="bg-white rounded-xl shadow-lg p-6 text-center">
            <p className="text-gray-600">Bienvenido a MANTIS KeyGen</p>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <Header user={session.user as any} onLogout={handleLogout} />

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Role Fix Notification */}
        {showRoleFixNotification && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-yellow-800">
                  Problema de Rol Detectado
                </h3>
                <div className="mt-2 text-sm text-yellow-700">
                  <p>
                    Tu usuario no tiene un rol asignado en la base de datos. Se ha aplicado un rol temporal de MASTER.
                    <br />
                    <strong>Acción requerida:</strong> Verifica la función <code>createMasterUser()</code> en el AuthManager.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {selectedDeviceId && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="text-blue-700 font-medium">Dispositivo Seleccionado:</span>
                <span className="font-mono text-lg font-bold text-blue-800">{selectedDeviceId}</span>
              </div>
              <button
                onClick={() => setSelectedDeviceId(undefined)}
                className="text-blue-600 hover:text-blue-800 text-sm"
              >
                Limpiar Selección
              </button>
            </div>
          </div>
        )}

        <ModeSelector
          selectedMode={selectedMode}
          onModeChange={setSelectedMode}
          permissions={permissions}
        />

        {renderContent()}
      </main>

      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="text-center text-gray-600">
            <p className="text-sm">
              © 2025 MANTIS KeyGen - Sistema de Claves Dinámicas
            </p>
            <p className="text-xs mt-1">
              Generador de códigos para autenticación segura.<br />
              Un desarrollo de MICOL S.A. Ing. Sebastian Rodriguez Poveda.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;