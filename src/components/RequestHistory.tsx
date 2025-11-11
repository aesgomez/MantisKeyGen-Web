import React, { useState, useEffect } from 'react';
import { History, Clock, Shield, AlertTriangle, CheckCircle, XCircle, User, Building, ClipboardList } from 'lucide-react';
import { KeyRequest, WorkOrder, Operator, Company, User as UserType } from '../types/supabase';
import { databaseService } from '../utils/supabase';

interface RequestHistoryProps {
  deviceId?: number;
}

interface EnhancedKeyRequest extends KeyRequest {
  work_order?: WorkOrder;
  operator?: Operator;
  company?: Company;
  creator?: UserType;
  device_name?: string;
  devices?: {
    name: string;
  };
}

export const RequestHistory: React.FC<RequestHistoryProps> = ({ deviceId }) => {
  const [requests, setRequests] = useState<EnhancedKeyRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'today' | 'device'>('all');

  const loadRequests = async () => {
    try {
      setLoading(true);
      let requestsData: KeyRequest[] = [];

      // Obtener solicitudes según el filtro
      if (filter === 'device' && deviceId) {
        // Para filtrar por dispositivo, obtenemos todas y filtramos
        const allRequests = await databaseService.getAllRequests(200);
        requestsData = allRequests.filter(req => req.device_id === deviceId);
      } else if (filter === 'today') {
        requestsData = await databaseService.getRequestsToday();
      } else {
        requestsData = await databaseService.getAllRequests(100);
      }

      // Obtener datos adicionales para enriquecer las solicitudes
      const [allWorkOrders, allOperators, allCompanies, allDevices] = await Promise.all([
        databaseService.getAllWorkOrders(),
        databaseService.getAllOperators(),
        databaseService.getAllCompanies(),
        databaseService.getAllDevices()
      ]);

      // Enhance requests with additional information
      const enhancedRequests: EnhancedKeyRequest[] = requestsData.map((request) => {
        const enhanced: EnhancedKeyRequest = { ...request };

        try {
          // Get work order information if available
          const workOrder = allWorkOrders.find(wo => 
            wo.device_id === request.device_id && 
            wo.status === 'IN_PROGRESS' &&
            new Date(wo.start_date) <= new Date(request.created_at)
          );

          if (workOrder) {
            enhanced.work_order = workOrder;

            // Get operator information
            enhanced.operator = allOperators.find(op => op.id === workOrder.operator_id);

            // Get company information
            enhanced.company = allCompanies.find(comp => comp.id === workOrder.company_id);
          }

          // Get device name
          const device = allDevices.find(d => d.device_id === request.device_id);
          if (device) {
            enhanced.device_name = device.name;
          }
        } catch (error) {
          console.error('Error enhancing request data:', error);
        }

        return enhanced;
      });

      // Ordenar por fecha más reciente primero
      enhancedRequests.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      setRequests(enhancedRequests);
    } catch (error) {
      console.error('Error loading requests:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [filter, deviceId]);

  const getRequestTypeIcon = (type: string) => {
    switch (type) {
      case 'NORMAL':
        return <Clock className="h-4 w-4 text-green-500" />;
      case 'EMERGENCY':
        return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      case 'VALIDATION':
        return <Shield className="h-4 w-4 text-emerald-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getRequestTypeColor = (type: string) => {
    switch (type) {
      case 'NORMAL':
        return 'bg-green-100 text-green-800';
      case 'EMERGENCY':
        return 'bg-orange-100 text-orange-800';
      case 'VALIDATION':
        return 'bg-emerald-100 text-emerald-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleString('es-ES');
  };

  const formatCreatedAt = (createdAt: string) => {
    return new Date(createdAt).toLocaleString('es-ES');
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
          <span className="ml-2 text-gray-600">Cargando historial de solicitudes...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800 flex items-center">
          <History className="h-6 w-6 mr-2 text-green-600" />
          Historial de Solicitudes
        </h2>
        <div className="flex space-x-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
              filter === 'all'
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Todas
          </button>
          <button
            onClick={() => setFilter('today')}
            className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
              filter === 'today'
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Hoy
          </button>
          {deviceId && (
            <button
              onClick={() => setFilter('device')}
              className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                filter === 'device'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Dispositivo {deviceId}
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {requests.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <History className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No se encontraron solicitudes</p>
            <p className="text-sm">Las solicitudes de generación de claves aparecerán aquí</p>
          </div>
        ) : (
          requests.map((request) => (
            <div
              key={request.id}
              className="border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-3">
                    {getRequestTypeIcon(request.request_type)}
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRequestTypeColor(request.request_type)}`}>
                      {request.request_type === 'NORMAL' ? 'NORMAL' :
                       request.request_type === 'EMERGENCY' ? 'EMERGENCIA' :
                       request.request_type === 'VALIDATION' ? 'VALIDACIÓN' :
                       request.request_type}
                    </span>
                    <span className="font-mono text-sm font-bold text-gray-700">
                      Dispositivo {request.device_id}
                    </span>
                    {request.device_name && (
                      <span className="text-sm text-gray-600">
                        ({request.device_name})
                      </span>
                    )}
                  </div>

                  {/* Work Order Information */}
                  {request.work_order && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-3">
                      <div className="flex items-center mb-2">
                        <ClipboardList className="h-4 w-4 text-amber-600 mr-2" />
                        <span className="font-medium text-amber-800">Orden de Trabajo: {request.work_order.order_number}</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                        {request.operator && (
                          <div className="flex items-center text-gray-700">
                            <User className="h-3 w-3 mr-1" />
                            <span className="font-medium">Operador:</span>
                            <span className="ml-1">{request.operator.name} ({request.operator.identity_document})</span>
                          </div>
                        )}
                        {request.company && (
                          <div className="flex items-center text-gray-700">
                            <Building className="h-3 w-3 mr-1" />
                            <span className="font-medium">Empresa:</span>
                            <span className="ml-1">{request.company.name}</span>
                          </div>
                        )}
                      </div>
                      {request.work_order.notes && (
                        <div className="mt-2 text-sm text-gray-600">
                          <span className="font-medium">Notas:</span> {request.work_order.notes}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600">Código Generado:</p>
                      <p className="font-mono text-lg font-bold text-green-600">
                        {request.generated_code}
                      </p>
                    </div>

                    {request.reference_number && (
                      <div>
                        <p className="text-gray-600">Número de Referencia:</p>
                        <p className="font-mono text-sm text-orange-600">
                          {request.reference_number}
                        </p>
                      </div>
                    )}

                    <div>
                      <p className="text-gray-600">Fecha de Generación:</p>
                      <p className="text-sm">
                        {formatCreatedAt(request.created_at)}
                      </p>
                    </div>

                    {request.timestamp && (
                      <div>
                        <p className="text-gray-600">Timestamp TOTP:</p>
                        <p className="text-sm font-mono">
                          {formatTimestamp(request.timestamp)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center ml-4">
                  {request.success ? (
                    <div title="Exitoso">
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    </div>
                  ) : (
                    <div title="Fallido">
                      <XCircle className="h-5 w-5 text-red-500" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {requests.length > 0 && (
        <div className="mt-4 text-center">
          <button
            onClick={loadRequests}
            className="text-green-600 hover:text-green-800 text-sm font-medium flex items-center justify-center mx-auto"
          >
            <History className="h-4 w-4 mr-1" />
            Actualizar Historial
          </button>
        </div>
      )}
    </div>
  );
};