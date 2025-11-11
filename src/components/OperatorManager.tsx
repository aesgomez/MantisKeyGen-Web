// src/components/OperatorManager.tsx
import React, { useState, useEffect } from 'react';
import {
  UserCheck, Plus, Edit3, Trash2, AlertCircle, Phone, Mail, Building,
  Save, X, Filter, Search, Calendar, Clock, Key,
  Eye, EyeOff, Info, Lock, Unlock, User
} from 'lucide-react';
import { Operator, Company, OperatorCredentials } from '../types/supabase';
import { User as UserType } from '../types/auth';
import { databaseService } from '../utils/supabase';

interface OperatorManagerProps {
  currentUser: UserType;
}

export const OperatorManager: React.FC<OperatorManagerProps> = ({ currentUser }) => {
  // Estados principales
  const [operators, setOperators] = useState<Operator[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Estados para filtros
  const [filteredOperators, setFilteredOperators] = useState<Operator[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [companyFilter, setCompanyFilter] = useState<'all' | 'with_company' | 'without_company' | number>('all');
  const [contactFilter, setContactFilter] = useState<'all' | 'with_email' | 'without_email' | 'with_phone' | 'without_phone'>('all');
  const [showFilters, setShowFilters] = useState(false);

  // Estados para formularios
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingOperator, setEditingOperator] = useState<Operator | null>(null);
  const [managingCredentials, setManagingCredentials] = useState<Operator | null>(null);

  // Estados para nuevos operarios
  const [newOperator, setNewOperator] = useState({
    identity_document: '',
    name: '',
    email: '',
    phone: '',
    username: '',
    password: '',
    confirmPassword: '',
    company_id: undefined as number | undefined
  });

  // Estados para edición
  const [editForm, setEditForm] = useState({
    identity_document: '',
    name: '',
    email: '',
    phone: '',
    company_id: undefined as number | undefined,
    is_active: true
  });

  // Estados para credenciales
  const [credentialsForm, setCredentialsForm] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    showPassword: false
  });

  // Cargar datos iniciales
  const loadData = async () => {
    try {
      setLoading(true);
      const [operatorsData, companiesData] = await Promise.all([
        databaseService.getAllOperators(),
        databaseService.getAllCompanies()
      ]);

      setOperators(operatorsData);
      setCompanies(companiesData.filter(c => c.is_active));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando información');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Aplicar filtros
  useEffect(() => {
    let filtered = operators;

    if (searchTerm) {
      filtered = filtered.filter(operator =>
        operator.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        operator.identity_document.toLowerCase().includes(searchTerm.toLowerCase()) ||
        operator.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        operator.phone?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        operator.username?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(operator =>
        statusFilter === 'active' ? operator.is_active : !operator.is_active
      );
    }

    if (companyFilter !== 'all') {
      if (companyFilter === 'with_company') {
        filtered = filtered.filter(operator => operator.company_id !== null && operator.company_id !== undefined);
      } else if (companyFilter === 'without_company') {
        filtered = filtered.filter(operator => !operator.company_id);
      } else if (typeof companyFilter === 'number') {
        filtered = filtered.filter(operator => operator.company_id === companyFilter);
      }
    }

    if (contactFilter !== 'all') {
      filtered = filtered.filter(operator => {
        switch (contactFilter) {
          case 'with_email':
            return operator.email && operator.email.trim() !== '';
          case 'without_email':
            return !operator.email || operator.email.trim() === '';
          case 'with_phone':
            return operator.phone && operator.phone.trim() !== '';
          case 'without_phone':
            return !operator.phone || operator.phone.trim() === '';
          default:
            return true;
        }
      });
    }

    setFilteredOperators(filtered);
  }, [operators, searchTerm, statusFilter, companyFilter, contactFilter]);

  // Handlers para operario
  const handleCreateOperator = async () => {
    if (!newOperator.identity_document || !newOperator.name || !newOperator.username || !newOperator.password) {
      setError('Documento de identidad, nombre, usuario y contraseña son requeridos');
      return;
    }

    if (newOperator.password !== newOperator.confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    if (newOperator.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    try {
      // Verificar si el documento ya existe
      const existingByDoc = await databaseService.getOperatorByDocument(newOperator.identity_document);
      if (existingByDoc) {
        setError('Ya existe un operador con este documento de identidad');
        return;
      }

      // Verificar si el username está disponible
      const isUsernameAvailable = await databaseService.checkUsernameAvailability(newOperator.username);
      if (!isUsernameAvailable) {
        setError('El nombre de usuario ya está en uso');
        return;
      }

      await databaseService.addOperator({
        identity_document: newOperator.identity_document,
        name: newOperator.name,
        email: newOperator.email || undefined,
        phone: newOperator.phone || undefined,
        username: newOperator.username,
        password_hash: newOperator.password,
        company_id: newOperator.company_id,
        is_active: true,
        created_by: currentUser.id
      });

      // Resetear formulario
      setNewOperator({
        identity_document: '',
        name: '',
        email: '',
        phone: '',
        username: '',
        password: '',
        confirmPassword: '',
        company_id: undefined
      });
      setShowCreateForm(false);
      setSuccess('Operador creado exitosamente');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear el operador');
    }
  };

  const handleUpdateOperator = async () => {
    if (!editingOperator || !editForm.identity_document || !editForm.name) {
      setError('Documento de identidad y nombre son requeridos');
      return;
    }

    try {
      // Verificar si el documento cambió y si ya existe
      if (editForm.identity_document !== editingOperator.identity_document) {
        const existing = await databaseService.getOperatorByDocument(editForm.identity_document);
        if (existing && existing.id !== editingOperator.id) {
          setError('El documento de identidad ya está en uso por otro operador');
          return;
        }
      }

      await databaseService.updateOperator(editingOperator.id, {
        identity_document: editForm.identity_document,
        name: editForm.name,
        email: editForm.email || undefined,
        phone: editForm.phone || undefined,
        company_id: editForm.company_id,
        is_active: editForm.is_active
      });

      setEditingOperator(null);
      setSuccess('Operador actualizado exitosamente');
      await loadData();
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar el operador');
    }
  };

  const handleToggleOperatorStatus = async (operator: Operator) => {
    try {
      await databaseService.updateOperator(operator.id, {
        is_active: !operator.is_active
      });

      setSuccess(`Operador ${!operator.is_active ? 'activado' : 'desactivado'} exitosamente`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cambiar el estado del operador');
    }
  };

  // Handlers para credenciales
  const handleUpdateCredentials = async () => {
    if (!managingCredentials) return;

    if (!credentialsForm.username || !credentialsForm.password) {
      setError('Usuario y contraseña son requeridos');
      return;
    }

    if (credentialsForm.password !== credentialsForm.confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    if (credentialsForm.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    try {
      // Verificar disponibilidad del username
      const isUsernameAvailable = await databaseService.checkUsernameAvailability(
        credentialsForm.username,
        managingCredentials.id
      );

      if (!isUsernameAvailable) {
        setError('El nombre de usuario ya está en uso');
        return;
      }

      const success = await databaseService.updateOperatorCredentials(managingCredentials.id, {
        username: credentialsForm.username,
        password: credentialsForm.password
      });

      if (success) {
        setManagingCredentials(null);
        setCredentialsForm({ username: '', password: '', confirmPassword: '', showPassword: false });
        setSuccess('Credenciales actualizadas exitosamente');
        await loadData();
        setError(null);
      } else {
        setError('Error al actualizar las credenciales');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar las credenciales');
    }
  };

  // Helpers
  const getCompanyName = (companyId?: number | null) => {
    if (companyId == null) return 'Sin empresa';
    const company = companies.find(c => c.id === companyId);
    return company?.name || 'Empresa desconocida';
  };

  const clearAllFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setCompanyFilter('all');
    setContactFilter('all');
    //setTotpFilter('all');
  };

  const hasActiveFilters = searchTerm || statusFilter !== 'all' || companyFilter !== 'all' ||
    contactFilter !== 'all';// || totpFilter !== 'all';

/*   const downloadTOTPInstructions = () => {
    const instructions = `
INSTRUCCIONES PARA CONFIGURAR TOTP

1. DESCARGAR APLICACIÓN:
   - Google Authenticator (Android/iOS)
   - Authy (Android/iOS/Desktop)
   - Microsoft Authenticator (Android/iOS)

2. CONFIGURACIÓN:
   - Abra la aplicación de autenticación
   - Toque el botón "+" o "Agregar cuenta"
   - Seleccione "Escanear código QR"
   - Apunte la cámara al código QR mostrado

3. USO:
   - La aplicación generará códigos de 6 dígitos
   - Los códigos cambian cada 30 segundos
   - Use el código actual para verificar

4. SEGURIDAD:
   - Guarde el código secreto en un lugar seguro
   - No comparta el código QR o secreto
   - Use TOTP como segunda capa de seguridad
    `.trim();

    const blob = new Blob([instructions], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `instrucciones-totp-${managingTOTP?.name || 'operador'}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }; */

  // Auto-ocultar mensajes de éxito
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-600"></div>
          <span className="ml-2 text-gray-600">Cargando operadores...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-800 flex items-center">
            <UserCheck className="h-6 w-6 mr-2 text-cyan-500" />
            Gestión de Operadores
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Gestiona operarios para el acceso a dispositivos mediante app móvil
          </p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="bg-gradient-to-r from-cyan-500 to-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:from-cyan-600 hover:to-blue-700 transition-all duration-200 flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Nuevo Operador
        </button>
      </div>

      {/* Mensajes de éxito */}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4 flex items-center">
          <Save className="h-5 w-5 text-green-500 mr-2" />
          <span className="text-green-700">{success}</span>
          <button
            onClick={() => setSuccess(null)}
            className="ml-auto text-green-500 hover:text-green-700"
          >
            ×
          </button>
        </div>
      )}

      {/* Mensajes de error */}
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

      {/* Panel de Información de Autenticación */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <div className="flex items-start">
          <Info className="h-5 w-5 text-blue-500 mr-2 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h3 className="font-semibold text-blue-800 mb-2">Información sobre Autenticación</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-blue-700">
              <div>
                <p className="font-medium mb-1">📱 Credenciales Básicas (Usuario/Contraseña):</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Login inicial en la aplicación móvil</li>
                  <li>Acceso básico al sistema</li>
                  <li>Requeridas para todos los operarios</li>
                </ul>
              </div>
              {/*<div>
                <p className="font-medium mb-1">🔐 TOTP (Autenticación de Dos Factores):</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Capa adicional de seguridad (opcional)</li>
                  <li>Genera códigos temporales de 6 dígitos</li>
                  <li>Se configura con apps como Google Authenticator</li>
                </ul>
              </div>*/}
            </div>
          </div>
        </div>
      </div>

      {/* Sección de Filtros */}
      <div className="bg-gray-50 p-4 rounded-lg mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Buscar por nombre, documento, usuario, email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
            />
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${showFilters || hasActiveFilters
              ? 'bg-cyan-100 text-cyan-700 border border-cyan-300'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
          >
            <Filter className="h-4 w-4" />
            <span>Filtros</span>
            {hasActiveFilters && (
              <span className="bg-cyan-500 text-white text-xs rounded-full px-2 py-1">
                {[
                  searchTerm,
                  statusFilter !== 'all',
                  companyFilter !== 'all',
                  contactFilter !== 'all',
                  /* totpFilter !== 'all' */
                ].filter(Boolean).length}
              </span>
            )}
          </button>
        </div>

        {showFilters && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Estado</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              >
                <option value="all">Todos</option>
                <option value="active">Activos</option>
                <option value="inactive">Inactivos</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Empresa</label>
              <select
                value={companyFilter}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === 'all' || value === 'with_company' || value === 'without_company') {
                    setCompanyFilter(value);
                  } else {
                    setCompanyFilter(parseInt(value));
                  }
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              >
                <option value="all">Todas</option>
                <option value="with_company">Con empresa</option>
                <option value="without_company">Sin empresa</option>
                {companies.map(company => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Contacto</label>
              <select
                value={contactFilter}
                onChange={(e) => setContactFilter(e.target.value as any)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              >
                <option value="all">Todos</option>
                <option value="with_email">Con email</option>
                <option value="without_email">Sin email</option>
                <option value="with_phone">Con teléfono</option>
                <option value="without_phone">Sin teléfono</option>
              </select>
            </div>

            {/* <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">TOTP</label>
              <select
                value={totpFilter}
                onChange={(e) => setTotpFilter(e.target.value as any)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              >
                <option value="all">Todos</option>
                <option value="with_totp">Con TOTP</option>
                <option value="without_totp">Sin TOTP</option>
              </select>
            </div> */}

            <div className="flex items-end">
              {hasActiveFilters && (
                <button
                  onClick={clearAllFilters}
                  className="flex items-center space-x-2 px-4 py-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <X className="h-4 w-4" />
                  <span>Limpiar</span>
                </button>
              )}
            </div>
          </div>
        )}

        <div className="mt-3 text-sm text-gray-600">
          Mostrando {filteredOperators.length} de {operators.length} operadores
          {hasActiveFilters && <span className="text-cyan-600 ml-1">(filtrado)</span>}
        </div>
      </div>

      {/* Formulario de Creación */}
      {showCreateForm && (
        <div className="bg-gray-50 p-4 rounded-lg mb-6 border-2 border-dashed border-gray-300">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <User className="h-5 w-5 mr-2 text-cyan-500" />
            Nuevo Operador
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Documento de Identidad *
              </label>
              <input
                type="text"
                placeholder="Ej: 12345678"
                value={newOperator.identity_document}
                onChange={(e) => setNewOperator({ ...newOperator, identity_document: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre Completo *
              </label>
              <input
                type="text"
                placeholder="Ej: Juan Pérez"
                value={newOperator.name}
                onChange={(e) => setNewOperator({ ...newOperator, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Usuario *
              </label>
              <input
                type="text"
                placeholder="Ej: juan.perez"
                value={newOperator.username}
                onChange={(e) => setNewOperator({ ...newOperator, username: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Contraseña *
              </label>
              <input
                type="password"
                placeholder="Mínimo 6 caracteres"
                value={newOperator.password}
                onChange={(e) => setNewOperator({ ...newOperator, password: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Confirmar Contraseña *
              </label>
              <input
                type="password"
                placeholder="Repetir contraseña"
                value={newOperator.confirmPassword}
                onChange={(e) => setNewOperator({ ...newOperator, confirmPassword: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                placeholder="Ej: juan@empresa.com"
                value={newOperator.email}
                onChange={(e) => setNewOperator({ ...newOperator, email: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Teléfono
              </label>
              <input
                type="tel"
                placeholder="Ej: +1234567890"
                value={newOperator.phone}
                onChange={(e) => setNewOperator({ ...newOperator, phone: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Empresa
              </label>
              <select
                value={newOperator.company_id || ''}
                onChange={(e) => setNewOperator({ ...newOperator, company_id: e.target.value ? parseInt(e.target.value) : undefined })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              >
                <option value="">Seleccionar empresa (opcional)</option>
                {companies.map(company => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex space-x-2 mt-4">
            <button
              onClick={handleCreateOperator}
              className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors flex items-center"
            >
              <Save className="h-4 w-4 mr-2" />
              Crear Operador
            </button>
            <button
              onClick={() => setShowCreateForm(false)}
              className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors flex items-center"
            >
              <X className="h-4 w-4 mr-2" />
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Lista de Operarios */}
      <div className="space-y-3">
        {filteredOperators.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <UserCheck className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            {operators.length === 0 ? (
              <>
                <p>No hay operadores registrados</p>
                <p className="text-sm">Agrega tu primer operador para comenzar</p>
              </>
            ) : (
              <>
                <p>No se encontraron operadores</p>
                <p className="text-sm">Ajusta los criterios de búsqueda</p>
              </>
            )}
          </div>
        ) : (
          filteredOperators.map((operator) => (
            <div
              key={operator.id}
              className={`border rounded-lg p-4 transition-all duration-200 ${!operator.is_active
                ? 'opacity-60 border-red-200 bg-red-50'
                : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
                } ${editingOperator?.id === operator.id ? 'ring-2 ring-blue-500 border-blue-300' : ''
                }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <UserCheck className={`h-5 w-5 ${operator.is_active ? 'text-cyan-500' : 'text-red-500'}`} />
                    <div>
                      <h3 className="font-semibold text-gray-800">{operator.name}</h3>
                      <p className="text-sm text-gray-500">@{operator.username} • {operator.identity_document}</p>
                    </div>
                    <div className="flex space-x-1">
                      {!operator.is_active && (
                        <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded flex items-center">
                          <Lock className="h-3 w-3 mr-1" />
                          INACTIVO
                        </span>
                      )}
                      {/* {operator.has_totp && (
                        <span className="text-xs bg-green-100 text-green-600 px-2 py-1 rounded flex items-center">
                          <Shield className="h-3 w-3 mr-1" />
                          TOTP
                        </span>
                      )} */}
                      {editingOperator?.id === operator.id && (
                        <span className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded">
                          EDITANDO
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-600">
                    {operator.email && (
                      <div className="flex items-center">
                        <Mail className="h-4 w-4 mr-1" />
                        <span>{operator.email}</span>
                      </div>
                    )}

                    {operator.phone && (
                      <div className="flex items-center">
                        <Phone className="h-4 w-4 mr-1" />
                        <span>{operator.phone}</span>
                      </div>
                    )}

                    <div className="flex items-center">
                      <Building className="h-4 w-4 mr-1" />
                      <span>{getCompanyName(operator.company_id)}</span>
                    </div>

                    {operator.last_login && (
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        <span>Último login: {new Date(operator.last_login).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => handleToggleOperatorStatus(operator)}
                    className={`p-2 rounded-lg transition-colors ${operator.is_active
                      ? 'text-red-600 hover:bg-red-50'
                      : 'text-green-600 hover:bg-green-50'
                      }`}
                    title={operator.is_active ? 'Desactivar operador' : 'Activar operador'}
                  >
                    {operator.is_active ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                  </button>

                  <button
                    onClick={() => setManagingCredentials(operator)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Gestionar Credenciales"
                  >
                    <Key className="h-4 w-4" />
                  </button>

                  {/* <button
                    onClick={() => setManagingTOTP(operator)}
                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                    title="Gestionar TOTP"
                  >
                    <Shield className="h-4 w-4" />
                  </button> */}

                  <button
                    onClick={() => setEditingOperator(operator)}
                    className="p-2 text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors"
                    title="Editar Información"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal para Editar Operador */}
      {editingOperator && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <Edit3 className="h-5 w-5 mr-2 text-cyan-500" />
              Editar Operador: {editingOperator.name}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Documento de Identidad *
                </label>
                <input
                  type="text"
                  value={editForm.identity_document}
                  onChange={(e) => setEditForm({ ...editForm, identity_document: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Teléfono
                </label>
                <input
                  type="tel"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Empresa
                </label>
                <select
                  value={editForm.company_id || ''}
                  onChange={(e) => setEditForm({ ...editForm, company_id: e.target.value ? parseInt(e.target.value) : undefined })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                >
                  <option value="">Sin empresa</option>
                  {companies.map(company => (
                    <option key={company.id} value={company.id}>
                      {company.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="operator_is_active"
                  checked={editForm.is_active}
                  onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                  className="rounded border-gray-300 text-cyan-600 focus:ring-cyan-500"
                />
                <label htmlFor="operator_is_active" className="text-sm text-gray-700">
                  Operador activo
                </label>
              </div>
            </div>

            <div className="flex space-x-2 mt-6">
              <button
                onClick={handleUpdateOperator}
                className="flex-1 bg-cyan-500 text-white px-4 py-2 rounded-lg hover:bg-cyan-600 transition-colors flex items-center justify-center"
              >
                <Save className="h-4 w-4 mr-2" />
                Guardar Cambios
              </button>
              <button
                onClick={() => setEditingOperator(null)}
                className="flex-1 bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors flex items-center justify-center"
              >
                <X className="h-4 w-4 mr-2" />
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para Gestionar Credenciales */}
      {managingCredentials && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <Key className="h-5 w-5 mr-2 text-blue-500" />
              Credenciales de {managingCredentials.name}
            </h3>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
              <p className="text-sm text-blue-800">
                Estas credenciales son para el <strong>login inicial</strong> en la aplicación móvil.
                El operario usará usuario y contraseña para acceder al sistema.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Usuario *
                </label>
                <input
                  type="text"
                  value={credentialsForm.username}
                  onChange={(e) => setCredentialsForm({ ...credentialsForm, username: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Nombre de usuario"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Contraseña *
                </label>
                <div className="relative">
                  <input
                    type={credentialsForm.showPassword ? "text" : "password"}
                    value={credentialsForm.password}
                    onChange={(e) => setCredentialsForm({ ...credentialsForm, password: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-10"
                    placeholder="Mínimo 6 caracteres"
                  />
                  <button
                    type="button"
                    onClick={() => setCredentialsForm({ ...credentialsForm, showPassword: !credentialsForm.showPassword })}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  >
                    {credentialsForm.showPassword ? (
                      <EyeOff className="h-4 w-4 text-gray-400" />
                    ) : (
                      <Eye className="h-4 w-4 text-gray-400" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Confirmar Contraseña *
                </label>
                <input
                  type="password"
                  value={credentialsForm.confirmPassword}
                  onChange={(e) => setCredentialsForm({ ...credentialsForm, confirmPassword: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Confirmar contraseña"
                />
              </div>
            </div>

            <div className="flex space-x-2 mt-6">
              <button
                onClick={handleUpdateCredentials}
                className="flex-1 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
              >
                Actualizar Credenciales
              </button>
              <button
                onClick={() => {
                  setManagingCredentials(null);
                  setCredentialsForm({ username: '', password: '', confirmPassword: '', showPassword: false });
                }}
                className="flex-1 bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para Gestionar TOTP */}
 {/*      {managingTOTP && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <Shield className="h-5 w-5 mr-2 text-green-500" />
              Autenticación TOTP - {managingTOTP.name}
            </h3>

            <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
              <p className="text-sm text-green-800">
                <strong>TOTP (Time-based One-Time Password)</strong> es una capa adicional de seguridad opcional.
                El operario necesitará una app autenticadora (Google Authenticator, Authy, etc.) para generar códigos temporales.
              </p>
            </div>

            {managingTOTP.has_totp ? (
              <div className="space-y-4">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <p className="text-sm text-yellow-800">
                    Este operario ya tiene TOTP configurado. ¿Deseas desactivarlo y generar uno nuevo?
                  </p>
                </div>

                <div className="flex space-x-2">
                  <button
                    onClick={handleDisableTOTP}
                    className="flex-1 bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-colors flex items-center justify-center"
                  >
                    <Lock className="h-4 w-4 mr-2" />
                    Desactivar TOTP
                  </button>
                  <button
                    onClick={() => setManagingTOTP(null)}
                    className="flex-1 bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : totpData.secret ? (
              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-800 mb-3">
                    <strong>Paso 1:</strong> Escanea el código QR con Google Authenticator o ingresa el código manualmente:
                  </p>
                  <div className="text-center">
                    {totpData.qrCodeUrl && (
                      <img
                        src={totpData.qrCodeUrl}
                        alt="QR Code for TOTP"
                        className="mx-auto mb-3 border rounded-lg max-w-full h-auto"
                      />
                    )}
                    <p className="font-mono text-sm bg-gray-100 p-2 rounded break-all">
                      {totpData.secret}
                    </p>
                  </div>
                  <button
                    onClick={downloadTOTPInstructions}
                    className="w-full mt-3 bg-gray-500 text-white px-3 py-2 rounded hover:bg-gray-600 transition-colors flex items-center justify-center text-sm"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Descargar Instrucciones
                  </button>
                </div>

                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-sm text-green-800 mb-3">
                    <strong>Paso 2:</strong> Ingresa el código de 6 dígitos generado por la app para verificar:
                  </p>
                  <input
                    type="text"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-center text-lg font-mono"
                    placeholder="000000"
                    maxLength={6}
                  />
                </div>

                <div className="flex space-x-2">
                  <button
                    onClick={handleVerifyTOTP}
                    disabled={verificationCode.length !== 6}
                    className="flex-1 bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                  >
                    <Shield className="h-4 w-4 mr-2" />
                    Verificar y Activar
                  </button>
                  <button
                    onClick={() => {
                      setManagingTOTP(null);
                      setTotpData({ isLoading: false });
                      setVerificationCode('');
                    }}
                    className="flex-1 bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-800">
                    Genera una clave TOTP para que el operario pueda usar autenticación de dos factores en la aplicación móvil.
                    Esto añade una capa adicional de seguridad.
                  </p>
                </div>

                <div className="flex space-x-2">
                  <button
                    onClick={handleGenerateTOTP}
                    disabled={totpData.isLoading}
                    className="flex-1 bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                  >
                    {totpData.isLoading ? (
                      <>
                        <RotateCcw className="h-4 w-4 mr-2 animate-spin" />
                        Generando...
                      </>
                    ) : (
                      <>
                        <QrCode className="h-4 w-4 mr-2" />
                        Generar TOTP
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => setManagingTOTP(null)}
                    className="flex-1 bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )} */}
    </div>
  );
};