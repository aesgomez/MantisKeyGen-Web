import React, { useState, useEffect } from 'react';
import { Users, Plus, Edit3, Trash2, Shield, Key, Database, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { User, CreateUserData, UserRole, ROLE_PERMISSIONS } from '../types/auth';
import { getAuthManager } from '../utils/authManager';

interface UserManagerProps {
  currentUser: User;
}

export const UserManager: React.FC<UserManagerProps> = ({ currentUser }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [showChangePassword, setShowChangePassword] = useState<string | null>(null);
  const [newUser, setNewUser] = useState<CreateUserData>({
    username: '',
    email: '',
    password: '',
    primary_role: 'KEY_GENERATOR',
    secondary_role: undefined
  });
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const authManager = getAuthManager();

  const loadUsers = async () => {
    try {
      setLoading(true);
      const usersData = await authManager.getAllUsers();
      const normalizedUsers: User[] = (usersData as any[]).map((u: any) => ({
        ...u,
        primary_role: (u.primary_role ?? u.role ?? 'KEY_GENERATOR') as UserRole,
        secondary_role: u.secondary_role ?? undefined,
      }));
      setUsers(normalizedUsers);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando usuarios');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreateUser = async () => {
    if (!newUser.username || !newUser.email || !newUser.password) {
      setError('Todos los campos son requeridos');
      return;
    }

    if (newUser.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(newUser.username)) {
      setError('El nombre de usuario solo puede contener letras, números y guiones bajos');
      return;
    }

    try {
      await authManager.createUser(newUser, currentUser.id);
      setNewUser({ username: '', email: '', password: '', primary_role: 'KEY_GENERATOR', secondary_role: undefined });
      setShowCreateForm(false);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creando usuario');
    }
  };

  const handleUpdateUser = async () => {
    if (!editingUser) return;

    if (!/^[a-zA-Z0-9_]+$/.test(editingUser.username)) {
      setError('El nombre de usuario solo puede contener letras, números y guiones bajos');
      return;
    }

    const originalUser = users.find(u => u.id === editingUser.id);
    if (originalUser && originalUser.username !== editingUser.username) {
      const existingUser = users.find(u => u.username === editingUser.username && u.id !== editingUser.id);
      if (existingUser) {
        setError('Este nombre de usuario ya está en uso');
        return;
      }
    }

    try {
      await authManager.updateUser(editingUser.id, {
        username: editingUser.username,
        email: editingUser.email,
        primary_role: editingUser.primary_role,
        secondary_role: editingUser.secondary_role,
        is_active: editingUser.is_active
      });
      setEditingUser(null);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error actualizando usuario');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (userId === currentUser.id) {
      setError('No puedes eliminar tu propia cuenta');
      return;
    }

    if (!confirm('¿Seguro que quieres eliminar a este usuario? Esta acción no se puede deshacer.')) {
      return;
    }

    try {
      await authManager.deleteUser(userId);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error eliminando usuario');
    }
  };

  const handleChangePassword = async (userId: string) => {
    if (!newPassword || newPassword.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    try {
      await authManager.changePassword(userId, newPassword);
      setShowChangePassword(null);
      setNewPassword('');
      alert('Contraseña editada exitosamente');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cambiar la contraseña');
    }
  };

  // ✅ Helper function para formatear fechas de forma segura
  const formatDate = (date: string | Date | null | undefined): string => {
    if (!date) return 'Nunca';
    try {
      return new Date(date).toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return 'Fecha inválida';
    }
  };

  const getRolePermissions = (role: string | undefined | null) => {
    if (!role || typeof role !== 'string') {
      console.warn('Invalid role provided:', role);
      return {
        canGenerateKeys: false,
        canManageDevices: false,
        canManageUsers: false,
        canValidateCodes: false,
        canViewHistory: false,
        canManageOperators: false,
        canManageCompanies: false,
        canManageWorkOrders: false,
      };
    }

    const normalizedRole = role.toUpperCase().trim();
    if (normalizedRole in ROLE_PERMISSIONS) {
      return ROLE_PERMISSIONS[normalizedRole as UserRole];
    }

    console.warn('Role not found in ROLE_PERMISSIONS:', role);
    return {
      canGenerateKeys: false,
      canManageDevices: false,
      canManageUsers: false,
      canValidateCodes: false,
      canViewHistory: false,
      canManageOperators: false,
      canManageCompanies: false,
      canManageWorkOrders: false,
    };
  };

  const getRoleIcon = (role: UserRole | string | undefined) => {
    if (!role) return <Users className="h-4 w-4 text-gray-500" />;
    
    const normalizedRole = role.toString().toUpperCase();
    switch (normalizedRole) {
      case 'MASTER':
        return <Shield className="h-4 w-4 text-red-500" />;
      case 'KEY_GENERATOR':
        return <Key className="h-4 w-4 text-blue-500" />;
      case 'DEVICE_MANAGER':
        return <Database className="h-4 w-4 text-green-500" />;
      default:
        return <Users className="h-4 w-4 text-gray-500" />;
    }
  };

  const getRoleColor = (role: UserRole | string | undefined) => {
    if (!role) return 'bg-gray-100 text-gray-800';
    
    const normalizedRole = role.toString().toUpperCase();
    switch (normalizedRole) {
      case 'MASTER':
        return 'bg-red-100 text-red-800';
      case 'KEY_GENERATOR':
        return 'bg-blue-100 text-blue-800';
      case 'DEVICE_MANAGER':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getRoleDescription = (primaryRole: UserRole | string | undefined, secondaryRole?: UserRole | string | undefined) => {
    const primaryPermissions = getRolePermissions(primaryRole);
    const secondaryPermissions = secondaryRole ? getRolePermissions(secondaryRole) : null;
    
    const capabilities = [];

    const combinedPermissions = {
      canGenerateKeys: primaryPermissions.canGenerateKeys || (secondaryPermissions?.canGenerateKeys ?? false),
      canManageDevices: primaryPermissions.canManageDevices || (secondaryPermissions?.canManageDevices ?? false),
      canManageUsers: primaryPermissions.canManageUsers || (secondaryPermissions?.canManageUsers ?? false),
      canValidateCodes: primaryPermissions.canValidateCodes || (secondaryPermissions?.canValidateCodes ?? false),
      canViewHistory: primaryPermissions.canViewHistory || (secondaryPermissions?.canViewHistory ?? false),
      canManageOperators: primaryPermissions.canManageOperators || (secondaryPermissions?.canManageOperators ?? false),
      canManageCompanies: primaryPermissions.canManageCompanies || (secondaryPermissions?.canManageCompanies ?? false),
      canManageWorkOrders: primaryPermissions.canManageWorkOrders || (secondaryPermissions?.canManageWorkOrders ?? false),
    };

    if (combinedPermissions.canManageUsers) capabilities.push('Gestionar Usuarios');
    if (combinedPermissions.canGenerateKeys) capabilities.push('Generar Claves');
    if (combinedPermissions.canManageDevices) capabilities.push('Gestionar Dispositivos');
    if (combinedPermissions.canValidateCodes) capabilities.push('Validar Códigos');
    if (combinedPermissions.canViewHistory) capabilities.push('Ver Historial');
    if (combinedPermissions.canManageOperators) capabilities.push('Gestionar Operadores');
    if (combinedPermissions.canManageCompanies) capabilities.push('Gestionar Empresas');
    if (combinedPermissions.canManageWorkOrders) capabilities.push('Órdenes de Trabajo');

    return capabilities.length > 0 ? capabilities.join(', ') : 'Sin permisos';
  };

  const formatRoleName = (role: UserRole | string | undefined) => {
    if (!role) return 'SIN ROL';
    const normalized = role.toString().toUpperCase();
    
    // Traducción de roles
    switch (normalized) {
      case 'MASTER':
        return 'MAESTRO';
      case 'KEY_GENERATOR':
        return 'GENERADOR DE CLAVES';
      case 'DEVICE_MANAGER':
        return 'GESTOR DE DISPOSITIVOS';
      default:
        return normalized;
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-600">Cargando usuarios...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800 flex items-center">
          <Users className="h-6 w-6 mr-2 text-purple-500" />
          Gestión de usuarios
        </h2>
        <button
          onClick={() => setShowCreateForm(true)}
          className="bg-gradient-to-r from-purple-500 to-pink-600 text-white px-4 py-2 rounded-lg font-semibold hover:from-purple-600 hover:to-pink-700 transition-all duration-200 flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Añadir Usuarios
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4 flex items-center">
          <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
          <span className="text-red-700">{error}</span>
          <button
            onClick={() => setError(null)}
            className="ml-auto text-red-500 hover:text-red-700"
          >
            ×
          </button>
        </div>
      )}

      {/* Create User Form */}
      {showCreateForm && (
        <div className="bg-gray-50 p-4 rounded-lg mb-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Crear Nuevo Usuario</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="NombreUsuario (solo letras, números y _)"
              value={newUser.username}
              onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            <input
              type="email"
              placeholder="Correo"
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Contraseña (min 6 caracteres)"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <select
              value={newUser.primary_role}
              onChange={(e) => setNewUser({ ...newUser, primary_role: e.target.value as UserRole })}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            >
              <option value="KEY_GENERATOR">Generador de Claves</option>
              <option value="DEVICE_MANAGER">Administrador de dispositivos</option>
              {currentUser.primary_role === 'MASTER' && <option value="MASTER">Maestro</option>}
            </select>

            <select
              value={newUser.secondary_role || ''}
              onChange={(e) => setNewUser({ ...newUser, secondary_role: e.target.value as UserRole || undefined })}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            >
              <option value="">Sin Rol Secundario</option>
              <option value="KEY_GENERATOR">Generador de Claves</option>
              <option value="DEVICE_MANAGER">Gestor de Dispositivos</option>
            </select>
          </div>
          <div className="flex space-x-2 mt-4">
            <button
              onClick={handleCreateUser}
              className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
            >
              Crear Usuario
            </button>
            <button
              onClick={() => setShowCreateForm(false)}
              className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Users List */}
      <div className="space-y-3">
        {users.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No se encontraron usuarios</p>
          </div>
        ) : (
          users.map((user) => (
            <div
              key={user.id}
              className={`border rounded-lg p-4 transition-all duration-200 ${
                !user.is_active ? 'opacity-60 border-red-200' : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              {editingUser?.id === user.id ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Nombre de Usuario
                      </label>
                      <input
                        type="text"
                        value={editingUser.username}
                        onChange={(e) => setEditingUser({ ...editingUser, username: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="Solo letras, números y _"
                        disabled={user.id === currentUser.id}
                      />
                      {user.id === currentUser.id && (
                        <p className="text-xs text-gray-500 mt-1">No puedes cambiar tu propio nombre de usuario</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Correo Electrónico
                      </label>
                      <input
                        type="email"
                        value={editingUser.email}
                        onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Rol Principal
                      </label>
                      <select
                        value={editingUser.primary_role || 'KEY_GENERATOR'}
                        onChange={(e) => setEditingUser({ ...editingUser, primary_role: e.target.value as UserRole })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        disabled={user.id === currentUser.id}
                      >
                        <option value="KEY_GENERATOR">Generador de Claves</option>
                        <option value="DEVICE_MANAGER">Administrador de dispositivos</option>
                        {currentUser.primary_role === 'MASTER' && <option value="MASTER">Maestro</option>}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Rol Secundario
                      </label>
                      <select
                        value={editingUser.secondary_role || ''}
                        onChange={(e) => setEditingUser({ ...editingUser, secondary_role: e.target.value as UserRole || undefined })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        disabled={user.id === currentUser.id}
                      >
                        <option value="">Sin Rol Secundario</option>
                        <option value="KEY_GENERATOR">Generador de Claves</option>
                        <option value="DEVICE_MANAGER">Gestor de Dispositivos</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={editingUser.is_active}
                        onChange={(e) => setEditingUser({ ...editingUser, is_active: e.target.checked })}
                        className="mr-2"
                        disabled={user.id === currentUser.id}
                      />
                      <span className="text-sm font-medium text-gray-700">Usuario Activo</span>
                      {user.id === currentUser.id && (
                        <span className="text-xs text-gray-500 ml-2">(No puedes desactivar tu propia cuenta)</span>
                      )}
                    </label>
                    <div className="flex space-x-2">
                      <button
                        onClick={handleUpdateUser}
                        className="bg-green-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-600 transition-colors"
                      >
                        Guardar Cambios
                      </button>
                      <button
                        onClick={() => setEditingUser(null)}
                        className="bg-gray-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-gray-600 transition-colors"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                </div>
              ) : showChangePassword === user.id ? (
                <div className="space-y-3">
                  <h4 className="font-semibold text-gray-800">Cambiar contraseña por {user.username}</h4>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Nueva Contraseña (min 6 caracteres)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleChangePassword(user.id)}
                      className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600 transition-colors"
                    >
                      Cambiar Contraseña
                    </button>
                    <button
                      onClick={() => {
                        setShowChangePassword(null);
                        setNewPassword('');
                      }}
                      className="bg-gray-500 text-white px-3 py-1 rounded text-sm hover:bg-gray-600 transition-colors"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      {getRoleIcon(user.primary_role)}
                      <h3 className="font-semibold text-gray-800">{user.username}</h3>
                      {user.id === currentUser.id && (
                        <span className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded">
                          TÚ
                        </span>
                      )}
                      {!user.is_active && (
                        <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded">
                          INACTIVO
                        </span>
                      )}
                      <span className={`text-xs px-2 py-1 rounded font-medium ${getRoleColor(user.primary_role)}`}>
                        {formatRoleName(user.primary_role)}
                      </span>
                      {user.secondary_role && (
                        <span className={`text-xs px-2 py-1 rounded font-medium ${getRoleColor(user.secondary_role)}`}>
                          +{formatRoleName(user.secondary_role)}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mb-1">{user.email}</p>
                    <p className="text-xs text-gray-500">{getRoleDescription(user.primary_role, user.secondary_role)}</p>
                    <div className="flex items-center space-x-4 mt-2 text-xs text-gray-400">
                      <span>Creado: {formatDate(user.created_at)}</span>
                      <span>Último login: {formatDate(user.last_login)}</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setShowChangePassword(user.id)}
                      className="text-blue-600 hover:text-blue-800 p-1"
                      title="Cambiar contraseña"
                    >
                      <Key className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setEditingUser(user)}
                      className="text-green-600 hover:text-green-800 p-1"
                      title="Editar usuario"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    {user.id !== currentUser.id && (
                      <button
                        onClick={() => handleDeleteUser(user.id)}
                        className="text-red-600 hover:text-red-800 p-1"
                        title="Eliminar usuario"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};