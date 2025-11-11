import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { Map, MapPin, Activity, Clock, Database, Search, X, Zap } from 'lucide-react';
import { Device } from '../types/supabase';
import { databaseService } from '../utils/supabase';
import L from 'leaflet';

// Custom marker icon for active devices
const createDeviceIcon = (isSelected: boolean = false, isLastUsed: boolean = false, isFiltered: boolean = false) => L.divIcon({
  html: `<div style="
    background-color: ${isSelected ? '#ef4444' : isLastUsed ? '#f59e0b' : isFiltered ? '#8b5cf6' : '#10b981'}; 
    width: ${isSelected || isLastUsed || isFiltered ? '24px' : '20px'}; 
    height: ${isSelected || isLastUsed || isFiltered ? '24px' : '20px'}; 
    border-radius: 50%; 
    border: ${isSelected || isLastUsed || isFiltered ? '4px' : '3px'} solid #ffffff; 
    box-shadow: 0 2px 6px rgba(0,0,0,${isSelected || isLastUsed || isFiltered ? '0.4' : '0.3'});
    display: flex;
    align-items: center;
    justify-content: center;
    ${isLastUsed ? 'animation: pulse 2s infinite;' : ''}
  ">
    <div style="
      width: ${isSelected || isLastUsed || isFiltered ? '10px' : '8px'}; 
      height: ${isSelected || isLastUsed || isFiltered ? '10px' : '8px'}; 
      background-color: white; 
      border-radius: 50%;
    "></div>
  </div>`,
  iconSize: [isSelected || isLastUsed || isFiltered ? 24 : 20, isSelected || isLastUsed || isFiltered ? 24 : 20],
  iconAnchor: [isSelected || isLastUsed || isFiltered ? 12 : 10, isSelected || isLastUsed || isFiltered ? 12 : 10],
  className: 'custom-device-icon'
});

interface DevicesMapViewProps {
  selectedDeviceId?: number;
  onDeviceSelect?: (deviceId: number) => void;
}

export const DevicesMapView: React.FC<DevicesMapViewProps> = ({ 
  selectedDeviceId, 
  onDeviceSelect 
}) => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [filteredDevices, setFilteredDevices] = useState<Device[]>([]);
  const [lastUsedDevice, setLastUsedDevice] = useState<Device | null>(null);
  const [deviceFilter, setDeviceFilter] = useState('');
  const [deviceNameFilter, setDeviceNameFilter] = useState('');
  const [showFilteredOnly, setShowFilteredOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([40.4168, -3.7038]); // Madrid default
  const [mapZoom, setMapZoom] = useState(6);

  const loadDevices = async () => {
    try {
      setLoading(true);
      const allDevices = await databaseService.getAllDevices();
      
      // Filter active devices that have location data
      const devicesWithLocation = allDevices.filter(
        device => device.is_active && 
                  device.latitude !== null && 
                  device.longitude !== null &&
                  !isNaN(device.latitude) && 
                  !isNaN(device.longitude)
      );
      
      setDevices(devicesWithLocation);
      
      // Find the device with the most recent last_used timestamp
      if (devicesWithLocation.length > 0) {
        const devicesWithLastUsed = devicesWithLocation.filter(device => device.last_used);
        if (devicesWithLastUsed.length > 0) {
          const mostRecentDevice = devicesWithLastUsed.reduce((latest, current) => {
            const latestDate = new Date(latest.last_used || 0);
            const currentDate = new Date(current.last_used || 0);
            return currentDate > latestDate ? current : latest;
          });
          setLastUsedDevice(mostRecentDevice);
        } else {
          setLastUsedDevice(null);
        }
      } else {
        setLastUsedDevice(null);
      }
      
      // Calculate map center based on devices
      if (devicesWithLocation.length > 0) {
        const avgLat = devicesWithLocation.reduce((sum, device) => sum + device.latitude!, 0) / devicesWithLocation.length;
        const avgLng = devicesWithLocation.reduce((sum, device) => sum + device.longitude!, 0) / devicesWithLocation.length;
        setMapCenter([avgLat, avgLng]);
        setMapZoom(devicesWithLocation.length === 1 ? 15 : 10);
      }
      
      setError(null);
    } catch (err) {
      console.error('Error loading devices:', err);
      setError(err instanceof Error ? err.message : 'Error cargando dispositivos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDevices();
  }, []);

  // Filter devices based on device ID search
  useEffect(() => {
    if (!deviceFilter.trim() && !deviceNameFilter.trim()) {
      setFilteredDevices([]);
      setShowFilteredOnly(false);
      return;
    }

    const filtered = devices.filter(device => {
      const matchesId = deviceFilter.trim() ? device.device_id.toString().includes(deviceFilter.trim()) : true;
      const matchesName = deviceNameFilter.trim() ? device.name.toLowerCase().includes(deviceNameFilter.trim().toLowerCase()) : true;
      return matchesId && matchesName;
    });
    setFilteredDevices(filtered);
    setShowFilteredOnly(filtered.length > 0);

    // Auto-center map on filtered devices
    if (filtered.length > 0) {
      if (filtered.length === 1) {
        setMapCenter([filtered[0].latitude!, filtered[0].longitude!]);
        setMapZoom(15);
      } else {
        const avgLat = filtered.reduce((sum, device) => sum + device.latitude!, 0) / filtered.length;
        const avgLng = filtered.reduce((sum, device) => sum + device.longitude!, 0) / filtered.length;
        setMapCenter([avgLat, avgLng]);
        setMapZoom(12);
      }
    }
  }, [deviceFilter, deviceNameFilter, devices]);

  const clearFilter = () => {
    setDeviceFilter('');
    setDeviceNameFilter('');
    setFilteredDevices([]);
    setShowFilteredOnly(false);
    
    // Reset map to show all devices
    if (devices.length > 0) {
      const avgLat = devices.reduce((sum, device) => sum + device.latitude!, 0) / devices.length;
      const avgLng = devices.reduce((sum, device) => sum + device.longitude!, 0) / devices.length;
      setMapCenter([avgLat, avgLng]);
      setMapZoom(devices.length === 1 ? 15 : 10);
    }
  };

  const formatLastUsed = (dateString: string | null) => {
    if (!dateString) return 'Nunca usado';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffHours < 1) return 'Hace menos de 1 hora';
    if (diffHours < 24) return `Hace ${diffHours} horas`;
    const diffDays = Math.floor(diffHours / 24);
    return `Hace ${diffDays} días`;
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-600">Cargando mapa de dispositivos...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="text-center py-8">
          <Map className="h-12 w-12 mx-auto mb-4 text-red-300" />
          <p className="text-red-600 mb-2">Error cargando dispositivos</p>
          <p className="text-sm text-gray-500">{error}</p>
          <button
            onClick={loadDevices}
            className="mt-4 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800 flex items-center">
            <Map className="h-6 w-6 mr-2 text-green-500" />
            Dispositivos Activos en el Mapa
          </h2>
          <div className="flex items-center space-x-4">
            {/* Device ID Filter */}
            <div className="relative">
              <div className="flex items-center">
                <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Dispositivo por ID..."
                  value={deviceFilter}
                  onChange={(e) => setDeviceFilter(e.target.value)}
                  className="pl-10 pr-8 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm w-48"
                />
                {(deviceFilter || deviceNameFilter) && (
                  <button
                    onClick={clearFilter}
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
            
            {/* Device Name Filter */}
            <div className="relative">
              <div className="flex items-center">
                <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Dispositivo por Nombre..."
                  value={deviceNameFilter}
                  onChange={(e) => setDeviceNameFilter(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm w-48"
                />
              </div>
              {showFilteredOnly && (
                <div className="absolute top-full left-0 mt-1 bg-blue-50 border border-blue-200 rounded px-2 py-1 text-xs text-blue-700 whitespace-nowrap z-10">
                  {filteredDevices.length} dispositivo{filteredDevices.length !== 1 ? 's' : ''} encontrado
                </div>
              )}
            </div>
            
            <span className="text-sm font-medium text-gray-600">
              {showFilteredOnly ? filteredDevices.length : devices.length} dispositivo{devices.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
        
        {/* Legend */}
        <div className="flex items-center space-x-6 mt-4 text-sm text-gray-600">
          <div className="flex items-center">
            <div className="w-4 h-4 bg-green-500 rounded-full mr-2 border-2 border-white shadow"></div>
            <span>Dispositivos Activos</span>
          </div>
          {selectedDeviceId && (
            <div className="flex items-center">
              <div className="w-4 h-4 bg-red-500 rounded-full mr-2 border-2 border-white shadow"></div>
              <span>Dispositivo Seleccionado</span>
            </div>
          )}
          {lastUsedDevice && (
            <div className="flex items-center">
              <div className="w-4 h-4 bg-amber-500 rounded-full mr-2 border-2 border-white shadow animate-pulse"></div>
              <span>Último dispositivo utilizado</span>
            </div>
          )}
          {showFilteredOnly && (
            <div className="flex items-center">
              <div className="w-4 h-4 bg-purple-500 rounded-full mr-2 border-2 border-white shadow"></div>
              <span>Dispositivo filtrado</span>
            </div>
          )}
        </div>
        
        {/* Filter Status */}
        {showFilteredOnly && (
          <div className="mt-3 bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Search className="h-4 w-4 text-blue-600 mr-2" />
                <span className="text-sm text-blue-800">
                  Mostrando dispositivos que coinciden con los filtros ({filteredDevices.length} encontrados)
                </span>
              </div>
              <button
                onClick={clearFilter}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                Mostrar Todo
              </button>
            </div>
          </div>
        )}
      </div>

      {devices.length === 0 ? (
        <div className="p-6 text-center py-12">
          <MapPin className="h-16 w-16 mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-semibold text-gray-600 mb-2">No hay dispositivos con datos de ubicación</h3>
          <p className="text-gray-500 mb-4">
            Agrega coordenadas de latitud y longitud a tus dispositivos activos para verlos en el mapa.
          </p>
          <button
            onClick={loadDevices}
            className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
          >
            Refrescar Mapa
          </button>
        </div>
      ) : (
        <div style={{ height: '600px' }}>
          <MapContainer
            center={mapCenter}
            zoom={mapZoom}
            style={{ height: '100%', width: '100%' }}
            scrollWheelZoom={true}
            key={`${mapCenter[0]}-${mapCenter[1]}-${mapZoom}`} // Force re-render when center/zoom changes
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            
            {(showFilteredOnly ? filteredDevices : devices).map((device) => {
              const isSelected = selectedDeviceId === device.device_id;
              const isLastUsed = lastUsedDevice?.device_id === device.device_id;
              const isFiltered = showFilteredOnly && filteredDevices.some(d => d.device_id === device.device_id);
              
              return (
                <Marker
                  key={device.device_id}
                  position={[device.latitude!, device.longitude!]}
                  icon={createDeviceIcon(isSelected, isLastUsed, isFiltered)}
                  eventHandlers={{
                    click: () => {
                      onDeviceSelect?.(device.device_id);
                    }
                  }}
                >
                  <Popup>
                    <div className="p-2 min-w-64">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-2">
                          <Database className="h-5 w-5 text-blue-500" />
                          <span className="font-mono text-lg font-bold text-blue-600">
                            {device.device_id}
                          </span>
                          {isLastUsed && (
                            <div className="flex items-center bg-amber-100 text-amber-800 px-2 py-1 rounded-full text-xs">
                              <Zap className="h-3 w-3 mr-1" />
                              Último Usado
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => onDeviceSelect?.(device.device_id)}
                          className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                        >
                          Seleccionar
                        </button>
                      </div>
                      
                      <h3 className="font-semibold text-gray-800 mb-2">{device.name}</h3>
                      
                      {device.description && (
                        <p className="text-sm text-gray-600 mb-3">{device.description}</p>
                      )}
                      
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-gray-600">Ubicación:</span>
                          <span className="font-mono text-xs">
                            {device.latitude!.toFixed(4)}, {device.longitude!.toFixed(4)}
                          </span>
                        </div>
                        
                        {device.pole_reference_number && (
                          <div className="flex items-center justify-between">
                            <span className="text-gray-600">Poste Ref:</span>
                            <span className="font-medium">{device.pole_reference_number}</span>
                          </div>
                        )}
                        
                        {device.order_number && (
                          <div className="flex items-center justify-between">
                            <span className="text-gray-600">Orden:</span>
                            <span className="font-medium">{device.order_number}</span>
                          </div>
                        )}
                        
                        <div className="flex items-center justify-between">
                          <span className="text-gray-600">Último Usado:</span>
                          <span className="text-xs">{formatLastUsed(device.last_used)}</span>
                        </div>
                        
                        {device.installation_date && (
                          <div className="flex items-center justify-between">
                            <span className="text-gray-600">Instalado:</span>
                            <span className="text-xs">
                              {new Date(device.installation_date).toLocaleDateString()}
                            </span>
                          </div>
                        )}
                      </div>
                      
                      {device.maintenance_notes && (
                        <div className="mt-3 pt-3 border-t border-gray-200">
                          <p className="text-xs text-gray-600">
                            <strong>Observaciones:</strong> {device.maintenance_notes}
                          </p>
                        </div>
                      )}
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>
      )}
      
      <div className="p-4 bg-gray-50 border-t border-gray-200">
        <div className="flex items-center justify-between text-sm text-gray-600">
          <div className="flex items-center space-x-4">
            <div className="flex items-center">
              <MapPin className="h-4 w-4 mr-1" />
              <span>Haga clic en los marcadores para ver los detalles del dispositivo</span>
            </div>
            <div className="flex items-center">
              <Activity className="h-4 w-4 mr-1" />
              <span>Estado y filtrado del dispositivo en tiempo real</span>
            </div>
            {lastUsedDevice && (
              <div className="flex items-center">
                <Zap className="h-4 w-4 mr-1 text-amber-500" />
                <span>Último uso: Dispositivo {lastUsedDevice.device_id}</span>
              </div>
            )}
          </div>
          <button
            onClick={loadDevices}
            className="flex items-center space-x-1 text-blue-600 hover:text-blue-800 font-medium"
          >
            <Clock className="h-4 w-4" />
            <span>Refrescar</span>
          </button>
        </div>
      </div>
    </div>
  );
};