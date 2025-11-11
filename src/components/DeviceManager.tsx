import React, { useState, useEffect } from 'react';
import { Plus, Edit3, Trash2, Database, Clock, AlertCircle, MapPin, Hash, Search, Filter, X, Eye, EyeOff } from 'lucide-react';
import { Device, DatabaseStats, DeviceUpdate } from '../types/supabase';
import { User } from '../types/auth';
import { MapSelector } from './MapSelector';
import { databaseService } from '../utils/supabase';
import { MantisKeyGen } from '../utils/mantisKeyGen';

interface DeviceManagerProps {
  onDeviceSelect?: (deviceId: number) => void;
  selectedDeviceId?: number;
  currentUser: User;
}

export const DeviceManager: React.FC<DeviceManagerProps> = ({
  onDeviceSelect,
  selectedDeviceId,
  currentUser
}) => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [filteredDevices, setFilteredDevices] = useState<Device[]>([]);
  const [stats, setStats] = useState<DatabaseStats | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const [originalDeviceId, setOriginalDeviceId] = useState<number | null>(null);
  const [newDevice, setNewDevice] = useState({
    deviceId: '',
    name: '',
    description: '',
    latitude: undefined as number | undefined,
    longitude: undefined as number | undefined,
    pole_reference_number: '',
    order_number: '',
    installation_date: '',
    maintenance_notes: ''
  });
  const [showMap, setShowMap] = useState(false);
  const [editingMap, setEditingMap] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [locationFilter, setLocationFilter] = useState<'all' | 'with_location' | 'without_location'>('all');
  const [showFilters, setShowFilters] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const devicesData = await databaseService.getAllDevices();
      const statsData = await databaseService.getDatabaseStats();
      setDevices(devicesData);
      setStats(statsData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando información');
    } finally {
      setLoading(false);
    }
  };
  const handleToggleDeviceStatus = async (device: Device) => {
    try {
      const updates: DeviceUpdate = {
        is_active: !device.is_active
      };

      await databaseService.updateDevice(device.device_id, updates);

      // Actualizar el estado local
      setDevices(prevDevices =>
        prevDevices.map(d =>
          d.device_id === device.device_id ? { ...d, ...updates } : d
        )
      );

      setSuccess(`Dispositivo ${device.is_active ? 'desactivado' : 'activado'} exitosamente`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cambiar el estado del dispositivo');
    }
  };
  // Filter devices based on search and filter criteria
  useEffect(() => {
    let filtered = devices;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(device =>
        device.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        device.device_id.toString().includes(searchTerm) ||
        device.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        device.pole_reference_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        device.order_number?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(device =>
        statusFilter === 'active' ? device.is_active : !device.is_active
      );
    }

    // Location filter
    if (locationFilter !== 'all') {
      filtered = filtered.filter(device => {
        const hasLocation = device.latitude !== null && device.longitude !== null;
        return locationFilter === 'with_location' ? hasLocation : !hasLocation;
      });
    }

    setFilteredDevices(filtered);
  }, [devices, searchTerm, statusFilter, locationFilter]);

  useEffect(() => {
    loadData();
  }, []);

  const handleAddDevice = async () => {
    if (!newDevice.deviceId || !newDevice.name) {
      setError('ID del dispositivo y nombre son requeridos');
      return;
    }

    if (!newDevice.deviceId.match(/^\d+$/)) {
      setError('ID del dispositivo debe ser numérico');
      return;
    }

    try {
      // Check device creation limit
      const creationCheck = await databaseService.canCreateDevice();
      if (!creationCheck.canCreate) {
        setError(`Se alcanzó el límite de creación de dispositivos (${creationCheck.limit} máximos)`);
        return;
      }

      const deviceIdNumber = parseInt(newDevice.deviceId);

      // Verificar si el dispositivo ya existe
      const existingDevice = await databaseService.getDevice(deviceIdNumber);
      if (existingDevice) {
        setError(`Ya existe un dispositivo con el ID ${deviceIdNumber}`);
        return;
      }

      // Generar secret key usando MantisKeyGen
      const keyGen = new MantisKeyGen();
      const secretKey = await keyGen.generateDeviceSecret(deviceIdNumber);

      const deviceData = {
        device_id: deviceIdNumber,
        name: newDevice.name,
        description: newDevice.description || undefined,
        secret_key: secretKey,
        latitude: newDevice.latitude || undefined,
        longitude: newDevice.longitude || undefined,
        pole_reference_number: newDevice.pole_reference_number || undefined,
        order_number: newDevice.order_number || undefined,
        installation_date: newDevice.installation_date || undefined,
        maintenance_notes: newDevice.maintenance_notes || undefined,
        created_by: currentUser.id,
        is_active: true
      };

      await databaseService.addDevice(deviceData);

      setNewDevice({
        deviceId: '',
        name: '',
        description: '',
        latitude: undefined,
        longitude: undefined,
        pole_reference_number: '',
        order_number: '',
        installation_date: '',
        maintenance_notes: ''
      });
      setShowAddForm(false);
      setShowMap(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error añadiendo dispositivo');
    }
  };

  const handleUpdateDevice = async () => {
    if (!editingDevice || !originalDeviceId) return;

    // Validate device ID
    if (!editingDevice.device_id.toString().match(/^\d+$/)) {
      setError('ID del dispositivo debe ser numérico');
      return;
    }

    // Check if device ID changed and if new ID already exists
    if (editingDevice.device_id !== originalDeviceId) {
      const existingDevice = devices.find(d => d.device_id === editingDevice.device_id && d.device_id !== originalDeviceId);
      if (existingDevice) {
        setError(`Ya existe un dispositivo con el ID ${editingDevice.device_id}`);
        return;
      }
    }

    if (!editingDevice.name.trim()) {
      setError('El nombre del dispositivo es requerido');
      return;
    }

    try {
      // If device ID changed, we need to handle it specially
      if (editingDevice.device_id !== originalDeviceId) {
        await databaseService.updateDeviceId(originalDeviceId, editingDevice.device_id);
      }

      await databaseService.updateDevice(editingDevice.device_id, {
        name: editingDevice.name,
        description: editingDevice.description,
        is_active: editingDevice.is_active,
        latitude: editingDevice.latitude,
        longitude: editingDevice.longitude,
        pole_reference_number: editingDevice.pole_reference_number,
        order_number: editingDevice.order_number,
        installation_date: editingDevice.installation_date,
        maintenance_notes: editingDevice.maintenance_notes
      });

      setEditingDevice(null);
      setOriginalDeviceId(null);
      setEditingMap(false);
      setError(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error actualizando dispositivo');
    }
  };

  const handleDeleteDevice = async (deviceId: number) => {
    if (!confirm('¿Seguro que desea eliminar este dispositivo? Esto también eliminará todas sus solicitudes de clave.')) {
      return;
    }

    try {
      await databaseService.deleteDevice(deviceId);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error eliminando dispositivo');
    }
  };

  const handleEditDevice = (device: Device) => {
    setEditingDevice({ ...device });
    setOriginalDeviceId(device.device_id);
    setError(null);
  };

  const handleCancelEdit = () => {
    setEditingDevice(null);
    setOriginalDeviceId(null);
    setEditingMap(false);
    setError(null);
  };

  const handleLocationChange = (lat: number, lng: number) => {
    if (editingDevice) {
      setEditingDevice({ ...editingDevice, latitude: lat, longitude: lng });
    } else {
      setNewDevice({ ...newDevice, latitude: lat, longitude: lng });
    }
  };

  const clearLocation = () => {
    if (editingDevice) {
      setEditingDevice({ ...editingDevice, latitude: null, longitude: null });
    } else {
      setNewDevice({ ...newDevice, latitude: undefined, longitude: undefined });
    }
  };

  const clearAllFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setLocationFilter('all');
  };

  const hasActiveFilters = searchTerm || statusFilter !== 'all' || locationFilter !== 'all';

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-600">Cargando dispositivos...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800 flex items-center">
          <Database className="h-6 w-6 mr-2 text-blue-500" />
          Administración de dispositivos
        </h2>
        <button
          onClick={() => setShowAddForm(true)}
          className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-2 rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 transition-all duration-200 flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Añadir dispositivo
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

      {/* Statistics */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{stats.total_devices}</div>
            <div className="text-sm text-blue-700">Total de Dispositivos (Max: 100)</div>
          </div>
          <div className="bg-green-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-green-600">{stats.active_devices}</div>
            <div className="text-sm text-green-700">Dispositivos Activos</div>
          </div>
          <div className="bg-purple-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-purple-600">{stats.total_requests}</div>
            <div className="text-sm text-purple-700">Total de Peticiones</div>
          </div>
          <div className="bg-orange-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-orange-600">{stats.requests_today}</div>
            <div className="text-sm text-orange-700">Peticiones de hoy</div>
          </div>
        </div>
      )}

      {/* Search and Filters */}
      <div className="bg-gray-50 p-4 rounded-lg mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search Bar */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Buscar por nombre, ID, descripción, poste o orden..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Filter Toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${showFilters || hasActiveFilters
              ? 'bg-blue-100 text-blue-700 border border-blue-300'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
          >
            <Filter className="h-4 w-4" />
            <span>Filtros</span>
            {hasActiveFilters && (
              <span className="bg-blue-500 text-white text-xs rounded-full px-2 py-1">
                {[searchTerm, statusFilter !== 'all', locationFilter !== 'all'].filter(Boolean).length}
              </span>
            )}
          </button>
        </div>

        {/* Filter Options */}
        {showFilters && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Estado</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Todos los estados</option>
                <option value="active">Solo activos</option>
                <option value="inactive">Solo inactivos</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Ubicación</label>
              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value as 'all' | 'with_location' | 'without_location')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Todas las ubicaciones</option>
                <option value="with_location">Con ubicación</option>
                <option value="without_location">Sin ubicación</option>
              </select>
            </div>

            <div className="flex items-end">
              {hasActiveFilters && (
                <button
                  onClick={clearAllFilters}
                  className="flex items-center space-x-2 px-4 py-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <X className="h-4 w-4" />
                  <span>Limpiar filtros</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Results Summary */}
        <div className="mt-3 text-sm text-gray-600">
          Mostrando {filteredDevices.length} de {devices.length} dispositivos
          {hasActiveFilters && (
            <span className="text-blue-600 ml-1">(filtrado)</span>
          )}
        </div>
      </div>

      {/* Add Device Form */}
      {showAddForm && (
        <div className="bg-gray-50 p-4 rounded-lg mb-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Añadir Nuevo Dispositivo</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ID Dispositivo *
              </label>
              <input
                type="text"
                placeholder="Ej: 12345"
                value={newDevice.deviceId}
                onChange={(e) => setNewDevice({ ...newDevice, deviceId: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre del Dispositivo *
              </label>
              <input
                type="text"
                placeholder="Ej: Dispositivo Principal"
                value={newDevice.name}
                onChange={(e) => setNewDevice({ ...newDevice, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Descripción
              </label>
              <input
                type="text"
                placeholder="Descripción opcional"
                value={newDevice.description}
                onChange={(e) => setNewDevice({ ...newDevice, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="md:col-span-2 lg:col-span-3">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ubicación (Opcional)
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                <input
                  type="number"
                  step="any"
                  placeholder="Latitud (ej: 40.4168)"
                  value={newDevice.latitude || ''}
                  onChange={(e) => setNewDevice({
                    ...newDevice,
                    latitude: e.target.value ? parseFloat(e.target.value) : undefined
                  })}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <input
                  type="number"
                  step="any"
                  placeholder="Longitud (ej: -3.7038)"
                  value={newDevice.longitude || ''}
                  onChange={(e) => setNewDevice({
                    ...newDevice,
                    longitude: e.target.value ? parseFloat(e.target.value) : undefined
                  })}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="flex items-center space-x-2 mb-2">
                <button
                  type="button"
                  onClick={() => setShowMap(!showMap)}
                  className="flex items-center space-x-2 px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                >
                  <MapPin className="h-4 w-4" />
                  <span>{showMap ? 'Esconder Mapa' : 'Seleccionar en Mapa'}</span>
                </button>
                {(newDevice.latitude !== undefined && newDevice.longitude !== undefined) && (
                  <button
                    type="button"
                    onClick={clearLocation}
                    className="text-red-500 hover:text-red-700 text-sm px-2 py-1 rounded"
                  >
                    Limpiar Coordenadas
                  </button>
                )}
              </div>
              {showMap && (
                <MapSelector
                  latitude={newDevice.latitude}
                  longitude={newDevice.longitude}
                  onLocationChange={handleLocationChange}
                  height="250px"
                />
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Número de Poste
              </label>
              <input
                type="text"
                placeholder="Número de Poste de Referencia"
                value={newDevice.pole_reference_number}
                onChange={(e) => setNewDevice({ ...newDevice, pole_reference_number: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Número de Orden
              </label>
              <input
                type="text"
                placeholder="Número de Orden"
                value={newDevice.order_number}
                onChange={(e) => setNewDevice({ ...newDevice, order_number: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Fecha de Instalación
              </label>
              <input
                type="date"
                value={newDevice.installation_date}
                onChange={(e) => setNewDevice({ ...newDevice, installation_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="md:col-span-2 lg:col-span-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Observaciones
              </label>
              <textarea
                placeholder="Observaciones adicionales"
                value={newDevice.maintenance_notes}
                onChange={(e) => setNewDevice({ ...newDevice, maintenance_notes: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={2}
              />
            </div>
          </div>
          <div className="flex space-x-2 mt-4">
            <button
              onClick={handleAddDevice}
              className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
            >
              Añadir Dispositivo
            </button>
            <button
              onClick={() => setShowAddForm(false)}
              className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Devices List */}
      <div className="space-y-3">
        {filteredDevices.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Database className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            {devices.length === 0 ? (
              <>
                <p>No hay dispositivos registrados aún</p>
                <p className="text-sm">Añade el primer dispositivo para comenzar</p>
              </>
            ) : (
              <>
                <p>No se encontraron dispositivos con los filtros aplicados</p>
                <p className="text-sm">Intenta ajustar los criterios de búsqueda</p>
              </>
            )}
          </div>
        ) : (
          filteredDevices.map((device) => (
            <div
              key={device.device_id}
              className={`border rounded-lg p-4 transition-all duration-200 ${selectedDeviceId === device.device_id
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
                } ${!device.is_active ? 'opacity-60' : ''}`}
            >
              {editingDevice?.device_id === device.device_id ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* Device ID Field - Now Editable */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        ID del Dispositivo *
                      </label>
                      <input
                        type="text"
                        value={editingDevice.device_id}
                        onChange={(e) => setEditingDevice({
                          ...editingDevice,
                          device_id: parseInt(e.target.value) || 0
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="ID del Dispositivo (numérico)"
                      />
                      {originalDeviceId !== editingDevice.device_id && (
                        <p className="text-xs text-amber-600 mt-1">
                          ⚠️ Cambiar el ID puede afectar las referencias existentes
                        </p>
                      )}
                    </div>

                    {/* Device Name Field */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Nombre del Dispositivo *
                      </label>
                      <input
                        type="text"
                        value={editingDevice.name}
                        onChange={(e) => setEditingDevice({ ...editingDevice, name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Nombre del Dispositivo"
                      />
                    </div>

                    {/* Description Field */}
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Descripción
                      </label>
                      <input
                        type="text"
                        value={editingDevice.description || ''}
                        onChange={(e) => setEditingDevice({ ...editingDevice, description: e.target.value })}
                        placeholder="Descripción"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    {/* Location Fields */}
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Ubicación
                      </label>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                        <input
                          type="number"
                          step="any"
                          placeholder="Latitud (ej: 40.4168)"
                          value={editingDevice.latitude || ''}
                          onChange={(e) => setEditingDevice({
                            ...editingDevice,
                            latitude: e.target.value ? parseFloat(e.target.value) : null
                          })}
                          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        <input
                          type="number"
                          step="any"
                          placeholder="Longitud (ej: -3.7038)"
                          value={editingDevice.longitude || ''}
                          onChange={(e) => setEditingDevice({
                            ...editingDevice,
                            longitude: e.target.value ? parseFloat(e.target.value) : null
                          })}
                          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div className="flex items-center space-x-2 mb-2">
                        <button
                          type="button"
                          onClick={() => setEditingMap(!editingMap)}
                          className="flex items-center space-x-2 px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                        >
                          <MapPin className="h-4 w-4" />
                          <span>{editingMap ? 'Esconder Mapa' : 'Seleccionar en Mapa'}</span>
                        </button>
                        {(editingDevice.latitude !== undefined && editingDevice.longitude !== undefined) && (
                          <button
                            type="button"
                            onClick={clearLocation}
                            className="text-red-500 hover:text-red-700 text-sm px-2 py-1 rounded"
                          >
                            Limpiar Coordenadas
                          </button>
                        )}
                      </div>
                      {editingMap && (
                        <MapSelector
                          latitude={editingDevice.latitude ?? undefined}
                          longitude={editingDevice.longitude ?? undefined}
                          onLocationChange={handleLocationChange}
                          height="250px"
                        />
                      )}
                    </div>

                    {/* Additional Fields */}
                    <input
                      type="text"
                      value={editingDevice.pole_reference_number || ''}
                      onChange={(e) => setEditingDevice({ ...editingDevice, pole_reference_number: e.target.value })}
                      placeholder="Número de Poste de Referencia"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <input
                      type="text"
                      value={editingDevice.order_number || ''}
                      onChange={(e) => setEditingDevice({ ...editingDevice, order_number: e.target.value })}
                      placeholder="Número de Orden"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <input
                      type="date"
                      value={editingDevice.installation_date || ''}
                      onChange={(e) => setEditingDevice({ ...editingDevice, installation_date: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <textarea
                    value={editingDevice.maintenance_notes || ''}
                    onChange={(e) => setEditingDevice({ ...editingDevice, maintenance_notes: e.target.value })}
                    placeholder="Observaciones"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={2}
                  />
                  <div className="flex items-center space-x-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={editingDevice.is_active}
                        onChange={(e) => setEditingDevice({ ...editingDevice, is_active: e.target.checked })}
                        className="mr-2"
                      />
                      Activo
                    </label>
                    <div className="flex space-x-2">
                      <button
                        onClick={handleUpdateDevice}
                        className="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600 transition-colors"
                      >
                        Guardar
                      </button>
                      <button
                        onClick={handleCancelEdit}
                        className="bg-gray-500 text-white px-3 py-1 rounded text-sm hover:bg-gray-600 transition-colors"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <div
                    className="flex-1 cursor-pointer"
                    onClick={() => onDeviceSelect?.(device.device_id)}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-lg font-bold text-blue-600">
                          {device.device_id}
                        </span>
                        {!device.is_active && (
                          <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded">
                            INACTIVO
                          </span>
                        )}
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-800">{device.name}</h3>
                        {device.description && (
                          <p className="text-sm text-gray-600">{device.description}</p>
                        )}
                        <div className="flex items-center space-x-4 mt-1 text-xs text-gray-500">
                          {device.latitude && device.longitude && (
                            <div className="flex items-center">
                              <MapPin className="h-3 w-3 mr-1" />
                              {device.latitude.toFixed(4)}, {device.longitude.toFixed(4)}
                            </div>
                          )}
                          {device.pole_reference_number && (
                            <div className="flex items-center">
                              <Hash className="h-3 w-3 mr-1" />
                              Poste: {device.pole_reference_number}
                            </div>
                          )}
                          {device.order_number && (
                            <span>Orden: {device.order_number}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-1" />
                        Último Usado: {device.last_used ? new Date(device.last_used).toLocaleDateString() : 'Nunca'}
                      </div>
                      {device.installation_date && (
                        <div className="flex items-center">
                          <span>Instalado: {new Date(device.installation_date).toLocaleDateString()}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleToggleDeviceStatus(device)}
                      className={`p-2 rounded-lg transition-colors ${device.is_active
                          ? 'text-green-600 hover:bg-green-50'
                          : 'text-red-600 hover:bg-red-50'
                        }`}
                      title={device.is_active ? 'Desactivar dispositivo' : 'Activar dispositivo'}
                    >
                      {device.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={() => handleEditDevice(device)}
                      className="text-blue-600 hover:text-blue-800 p-1"
                      title="Editar Dispositivo"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    {/* <button
                      onClick={() => handleDeleteDevice(device.device_id)}
                      className="text-red-600 hover:text-red-800 p-1"
                      title="Eliminar Dispositivo"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button> */}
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