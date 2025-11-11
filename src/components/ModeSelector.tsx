import React from 'react';
import { Clock, AlertTriangle, Shield, TestTube, Database, History, Users, Map, UserCheck, Building, ClipboardList, Bell, HistoryIcon } from 'lucide-react';
import { RolePermissions } from '../types/auth';

interface ModeSelectorProps {
  selectedMode: 'devices' | 'normal' | 'emergency' | 'validate' | 'test' | 'history' | 'users' | 'map' | 'operators' | 'companies' | 'workorders' | 'database' | 'sessionhistory';
  onModeChange: (mode: 'devices' | 'normal' | 'emergency' | 'validate' | 'test' | 'history' | 'users' | 'map' | 'operators' | 'companies' | 'workorders' | 'database' | 'sessionhistory') => void;
  permissions: RolePermissions;
  activeOrdersCount?: number; // Nuevo prop para el conteo de órdenes activas
}

export const ModeSelector: React.FC<ModeSelectorProps> = ({
  selectedMode,
  onModeChange,
  permissions,
  activeOrdersCount = 0
}) => {
  const modes = [
    {
      id: 'map' as const,
      label: 'Mapa Dispositivos',
      description: 'Ver ubicaciones',
      icon: Map,
      color: 'bg-emerald-500',
      permission: permissions.canManageDevices || permissions.canViewHistory
    },
    {
      id: 'devices' as const,
      label: 'Gestión Dispositivos',
      description: 'Administrar dispositivos',
      icon: Database,
      color: 'bg-indigo-500',
      permission: permissions.canManageDevices
    },
    /*     {
          id: 'history' as const,
          label: 'Historial',
          description: 'Ver solicitudes',
          icon: History,
          color: 'bg-gray-500',
          permission: permissions.canViewHistory
        }, */

    /*     {
      id: 'normal' as const,
      label: 'Código Normal',
      description: 'Generación cada hora',
      icon: Clock,
      color: 'bg-blue-500',
      permission: permissions.canGenerateKeys
    },
    {
      id: 'emergency' as const,
      label: 'Código Emergencia',
      description: 'Con número de referencia',
      icon: AlertTriangle,
      color: 'bg-orange-500',
      permission: permissions.canGenerateKeys
    }, */
    // {
    //   id: 'validate' as const,
    //   label: 'Validar Código',
    //   description: 'Verificar códigos TOTP',
    //   icon: Shield,
    //   color: 'bg-green-500',
    //   permission: permissions.canValidateCodes
    // },
    // {
    //   id: 'test' as const,
    //   label: 'Prueba Conversión',
    //   description: 'Test de referencia',
    //   icon: TestTube,
    //   color: 'bg-purple-500',
    //   permission: true // Always available
    // },
    {
      id: 'companies' as const,
      label: 'Empresas',
      description: 'Registro empresas',
      icon: Building,
      color: 'bg-teal-500',
      permission: permissions.canManageCompanies
    },
    {
      id: 'operators' as const,
      label: 'Operadores',
      description: 'Registro operadores',
      icon: UserCheck,
      color: 'bg-cyan-500',
      permission: permissions.canManageOperators
    },

    {
      id: 'workorders' as const,
      label: 'Órdenes de Trabajo',
      description: 'Gestión órdenes',
      icon: ClipboardList,
      color: 'bg-amber-500',
      permission: permissions.canManageWorkOrders,
      hasNotification: activeOrdersCount > 0,
      notificationCount: activeOrdersCount
    },
    {
      id: 'users' as const,
      label: 'Usuarios',
      description: 'Gestionar usuarios',
      icon: Users,
      color: 'bg-pink-500',
      permission: permissions.canManageUsers
    },
    {
      id: 'sessionhistory' as const,
      label: 'Historial',
      description: 'Historial',
      icon: HistoryIcon,
      color: 'bg-purple-500',
      permission: permissions.canViewHistory
    }
    /* {
      id: 'database' as const,
      label: 'Database Backup',
      description: 'Importar/Exportar datos',
      icon: Database,
      color: 'bg-slate-500',
      permission: permissions.canManageUsers // Fixed: changed from 'permissions' to 'permission'
    } */
  ];

  const availableModes = modes.filter(mode => mode.permission);

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
      {/* Global Active Orders Alert */}
      {activeOrdersCount > 0 && (
        <div className="mb-4 bg-gradient-to-r from-amber-50 to-orange-50 border-l-4 border-amber-400 p-3 rounded-r-lg">
          <div className="flex items-center">
            <Bell className="h-4 w-4 text-amber-500 mr-2" />
            <span className="text-sm font-medium text-amber-700">
              {activeOrdersCount} orden{activeOrdersCount > 1 ? 'es' : ''} de trabajo activa{activeOrdersCount > 1 ? 's' : ''}
            </span>
            {selectedMode !== 'workorders' && (
              <button
                onClick={() => onModeChange('workorders')}
                className="ml-2 text-amber-800 underline hover:text-amber-900 text-sm"
              >
                Ver órdenes
              </button>
            )}
          </div>
        </div>
      )}

      <h2 className="text-xl font-bold text-gray-800 mb-4">Seleccionar Modo</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {availableModes.map((mode) => {
          const Icon = mode.icon;
          const isSelected = selectedMode === mode.id;

          return (
            <button
              key={mode.id}
              onClick={() => onModeChange(mode.id)}
              className={`p-4 rounded-lg transition-all duration-200 relative ${isSelected
                ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg scale-105'
                : 'bg-gray-50 hover:bg-gray-100 text-gray-700 hover:shadow-md'
                }`}
            >
              {/* Notification Badge */}
              {mode.hasNotification && mode.notificationCount && mode.notificationCount > 0 && (
                <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-6 w-6 flex items-center justify-center font-bold animate-pulse">
                  {mode.notificationCount > 99 ? '99+' : mode.notificationCount}
                </div>
              )}

              <div className="flex flex-col items-center text-center">
                <div className={`p-3 rounded-full mb-3 relative ${isSelected ? 'bg-white/20' : mode.color
                  }`}>
                  <Icon className={`h-6 w-6 ${isSelected ? 'text-white' : 'text-white'}`} />

                  {/* Small notification indicator on icon */}
                  {mode.hasNotification && mode.notificationCount && mode.notificationCount > 0 && !isSelected && (
                    <div className="absolute -top-1 -right-1 bg-red-500 rounded-full h-3 w-3 animate-pulse"></div>
                  )}
                </div>
                <h3 className="font-semibold text-sm mb-1">
                  {mode.label}
                  {mode.hasNotification && mode.notificationCount && mode.notificationCount > 0 && (
                    <span className={`ml-1 text-xs ${isSelected ? 'text-yellow-200' : 'text-red-600'}`}>
                      ({mode.notificationCount})
                    </span>
                  )}
                </h3>
                <p className={`text-xs ${isSelected ? 'text-blue-100' : 'text-gray-500'
                  }`}>
                  {mode.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// Export component for global active orders notification
export const ActiveOrdersNotification: React.FC<{ activeOrdersCount: number }> = ({ activeOrdersCount }) => {
  if (activeOrdersCount === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 bg-amber-100 border border-amber-400 text-amber-800 px-4 py-2 rounded-lg shadow-lg flex items-center space-x-2">
      <Bell className="h-4 w-4" />
      <span className="text-sm font-medium">
        {activeOrdersCount} orden{activeOrdersCount > 1 ? 'es' : ''} activa{activeOrdersCount > 1 ? 's' : ''}
      </span>
    </div>
  );
};