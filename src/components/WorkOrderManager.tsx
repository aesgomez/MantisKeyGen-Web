import React, { useState, useEffect, useCallback } from 'react';
import { ClipboardList, Plus, Play, Square, CheckCircle, X, Clock, AlertTriangle, User, Building, Database, Search, Filter, Calendar, MessageSquare, Send, Bell, AlertCircle, ChevronDown, ChevronRight, RefreshCw, AwardIcon } from 'lucide-react';
import { WorkOrder, Operator, Company, Device, WorkOrderNote, WorkOrderStatus, supabase } from '../types/supabase';
import { User as UserType } from '../types/supabase';
import { databaseService, authService } from '../utils/supabase';
import { MantisKeyGen } from '../utils/mantisKeyGen';
import { NormalCodeGenerator } from './NormalCodeGenerator';
import { EmergencyCodeGenerator } from './EmergencyCodeGenerator';

interface TOTPNotification {
  operator_id: number;
  work_order_number: string;
  totp_code: string;
  device_id?: number;
  expires_at: string;
}

interface WorkOrderManagerProps {
  currentUser: UserType;
  selectedDeviceId?: number;
  onDeviceSelect?: (deviceId: number) => void;
  onActiveOrdersChange?: (count: number) => void;
}

interface EnhancedWorkOrder extends WorkOrder {
  operator?: Operator;
  company?: Company;
  device?: Device;
  creator?: UserType;
  notesCount?: number;
}

interface FilterOptions {
  searchText: string;
  dateFilter: 'all' | 'today' | 'yesterday' | 'custom';
  customDateFrom: string;
  customDateTo: string;
  statusFilter: 'all' | WorkOrderStatus;
  deviceFilter: string;
  operatorFilter: string;
  companyFilter: string;
}


export const WorkOrderManager: React.FC<WorkOrderManagerProps> = ({
  currentUser,
  selectedDeviceId,
  onDeviceSelect,
  onActiveOrdersChange
}) => {
  const [workOrders, setWorkOrders] = useState<EnhancedWorkOrder[]>([]);
  const [filteredWorkOrders, setFilteredWorkOrders] = useState<EnhancedWorkOrder[]>([]);
  const [operators, setOperators] = useState<Operator[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [activeWorkOrder, setActiveWorkOrder] = useState<EnhancedWorkOrder | null>(null);
  const [showKeyGenerator, setShowKeyGenerator] = useState<'normal' | 'emergency' | null>(null);
  const [showNotesPanel, setShowNotesPanel] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [workOrderNotes, setWorkOrderNotes] = useState<WorkOrderNote[]>([]);

  const [sendingTOTP, setSendingTOTP] = useState<number | null>(null);

  const sendEmergencyCodeToOperator = async (workOrder: EnhancedWorkOrder) => {
    if (!workOrder.device_id) {
      setError('La orden de trabajo no tiene un dispositivo asignado');
      return;
    }

    setSendingTOTP(workOrder.id);

    try {
      // workOrder.device_id es el ID primario, necesitamos el device_id lógico
      const device = await databaseService.getDeviceById(workOrder.device_id);
      if (!device) {
        setError(`El dispositivo con ID ${workOrder.device_id} no existe`);
        return;
      }

      const keygen = new MantisKeyGen(1);
      // Generar código de emergencia (necesitarías un número de referencia)
      const referenceNumber = "REF-" + Date.now(); // o obtenerlo de alguna parte
      const emergencyResult = await keygen.generateEmergencyCode(device.device_id, referenceNumber);

      const notification = {
        operator_id: workOrder.operator_id,
        work_order_number: workOrder.order_number,
        totp_code: emergencyResult.codes.actual,
        device_id: device.device_id,
        expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1 hora para emergencia
        is_emergency: true,
        reference_number: referenceNumber
      };

      await databaseService.createTOTPNotification(notification);
      //console.log('Código de emergencia enviado al operario:', notification);
      setError(null);
      _showSuccessSnackbar('Código de emergencia enviado al operario');
    } catch (err) {
      setError('Error al generar y enviar código de emergencia');
      console.error('Error enviando código de emergencia:', err);
    } finally {
      setSendingTOTP(null);
    }
  }

  const sendTOTPToOperator = async (workOrder: EnhancedWorkOrder) => {
    if (!workOrder.device_id) {
      setError('La orden de trabajo no tiene un dispositivo asignado');
      return;
    }

    setSendingTOTP(workOrder.id);

    try {
      // workOrder.device_id es el ID primario, necesitamos el device_id lógico
      const device = await databaseService.getDeviceById(workOrder.device_id);
      if (!device) {
        setError(`El dispositivo con ID ${workOrder.device_id} no existe`);
        return;
      }

      const keygen = new MantisKeyGen(1);
      const totpResult = await keygen.generateNormalCode(device.device_id);

      const notification: TOTPNotification = {
        operator_id: workOrder.operator_id,
        work_order_number: workOrder.order_number,
        totp_code: totpResult.codes.actual,
        device_id: device.device_id,
        expires_at: new Date(Date.now() + totpResult.step_size_hours * 60 * 60 * 1000).toISOString()
      };

      await databaseService.createTOTPNotification(notification);
      //console.log('TOTP enviado al operario:', notification);
      setError(null);
      _showSuccessSnackbar('Código TOTP enviado al operario');
    } catch (err) {
      setError('Error al generar y enviar código TOTP');
      console.error('Error enviando TOTP:', err);
    } finally {
      setSendingTOTP(null);
    }
  }

  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const _showSuccessSnackbar = (message: string) => {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(null), 3000);
  };
  // New states for notes history
  const [expandedNotes, setExpandedNotes] = useState<Set<number>>(new Set());
  const [notesCache, setNotesCache] = useState<Map<number, WorkOrderNote[]>>(new Map());
  const [loadingNotes, setLoadingNotes] = useState<Set<number>>(new Set());

  const [newWorkOrder, setNewWorkOrder] = useState({
    order_number: '',
    operator_id: '',
    company_id: '',
    device_id: '',
    notes: ''
  });
  const [filters, setFilters] = useState<FilterOptions>({
    searchText: '',
    dateFilter: 'all',
    customDateFrom: '',
    customDateTo: '',
    statusFilter: 'all',
    deviceFilter: '',
    operatorFilter: '',
    companyFilter: ''
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);

      const [workOrdersData, operatorsData, companiesData, devicesData] = await Promise.all([
        databaseService.getAllWorkOrders(),
        databaseService.getAllOperators(),
        databaseService.getAllCompanies(),
        databaseService.getAllDevices(),
      ]);

      // Enhance work orders with related data
      const enhancedWorkOrders: EnhancedWorkOrder[] = await Promise.all(
        workOrdersData.map(async (workOrder) => {
          const enhanced: EnhancedWorkOrder = { ...workOrder };

          // Add operator information
          enhanced.operator = operatorsData.find(op => op.id === workOrder.operator_id);

          // Add company information
          enhanced.company = companiesData.find(comp => comp.id === workOrder.company_id);

          // Add device information
          if (workOrder.device_id) {
            enhanced.device = devicesData.find(dev => dev.id === workOrder.device_id);
          }

          // Add creator information
          if (workOrder.created_by) {
            try {
              /* const creator = await authManager.getUserById(workOrder.created_by);
              enhanced.creator = creator || undefined; */
              enhanced.creator = currentUser;
            } catch (error) {
              console.error('Error al cargar la información del creador de la orden de trabajo:', workOrder.id, error);
            }
          }

          // Load notes count for each work order
          try {
            const notes = await databaseService.getWorkOrderNotes(workOrder.id);
            enhanced.notesCount = notes.length;
          } catch (error) {
            console.error('Error loading notes count for work order:', workOrder.id, error);
            enhanced.notesCount = 0;
          }

          return enhanced;
        })
      );

      setWorkOrders(enhancedWorkOrders);
      setFilteredWorkOrders(enhancedWorkOrders);
      setOperators(operatorsData.filter(o => o.is_active));
      setCompanies(companiesData.filter(c => c.is_active));
      setDevices(devicesData.filter(d => d.is_active));

      // Notify parent about active orders count
      const activeOrdersCount = enhancedWorkOrders.filter(wo => wo.status === 'OPEN' || wo.status === 'IN_PROGRESS').length;
      onActiveOrdersChange?.(activeOrdersCount);

      // Load notes for active work order
      if (activeWorkOrder) {
        await loadWorkOrderNotes(activeWorkOrder.id);
      }

      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando informacion');
    } finally {
      setLoading(false);
    }
  };

  const loadWorkOrderNotes = async (workOrderId: number) => {
    try {
      const notes = await databaseService.getWorkOrderNotes(workOrderId);
      setWorkOrderNotes(notes);
    } catch (error) {
      console.error('Error al cargar observaciones de la orden de trabajo:', error);
    }
  };

  // New function to load notes for history view
  const loadNotesForHistory = async (workOrderId: number) => {
    if (notesCache.has(workOrderId)) {
      return notesCache.get(workOrderId)!;
    }

    setLoadingNotes(prev => new Set([...prev, workOrderId]));

    try {
      const notes = await databaseService.getWorkOrderNotes(workOrderId);
      setNotesCache(prev => new Map([...prev, [workOrderId, notes]]));
      return notes;
    } catch (error) {
      console.error('Error loading notes for work order:', workOrderId, error);
      return [];
    } finally {
      setLoadingNotes(prev => {
        const newSet = new Set(prev);
        newSet.delete(workOrderId);
        return newSet;
      });
    }
  };

  // Toggle notes expansion for a work order
  const toggleNotesExpansion = async (workOrderId: number) => {
    const isExpanded = expandedNotes.has(workOrderId);

    if (isExpanded) {
      setExpandedNotes(prev => {
        const newSet = new Set(prev);
        newSet.delete(workOrderId);
        return newSet;
      });
    } else {
      setExpandedNotes(prev => new Set([...prev, workOrderId]));
      // Load notes if not already cached
      if (!notesCache.has(workOrderId)) {
        await loadNotesForHistory(workOrderId);
      }
    }
  };

  const addWorkOrderNote = async () => {
    if (!newNote.trim() || !activeWorkOrder) return;

    try {
      const note: Omit<WorkOrderNote, 'id' | 'created_at' | 'username'> = {
        work_order_id: activeWorkOrder.id,
        note: newNote.trim(),
        created_by: currentUser.id,
        /* created_at: new Date().toISOString(),
        username: currentUser.username */
      };

      await databaseService.addWorkOrderNote(note);
      await loadWorkOrderNotes(activeWorkOrder.id);

      // Update notes cache if this work order is cached
      if (notesCache.has(activeWorkOrder.id)) {
        await loadNotesForHistory(activeWorkOrder.id);
      }

      // Reload data to update notes count
      await loadData();

      setNewNote('');
    } catch (error) {
      setError('Error añadiendo observacion en orden de trabajo');
      console.error('Error al agregar una observacion de orden de trabajo:', error);
    }
  };

  // Apply filters to work orders
  const applyFilters = () => {
    let filtered = [...workOrders];

    // Text search filter
    if (filters.searchText) {
      const searchLower = filters.searchText.toLowerCase();
      filtered = filtered.filter(workOrder =>
        workOrder.order_number.toLowerCase().includes(searchLower) ||
        workOrder.operator?.name.toLowerCase().includes(searchLower) ||
        workOrder.operator?.identity_document.toLowerCase().includes(searchLower) ||
        workOrder.company?.name.toLowerCase().includes(searchLower) ||
        workOrder.device?.name.toLowerCase().includes(searchLower) ||
        workOrder.device?.device_id.toString().includes(searchLower) ||
        workOrder.device?.pole_reference_number?.toLowerCase().includes(searchLower) ||
        workOrder.notes?.toLowerCase().includes(searchLower) ||
        workOrder.creator?.username.toLowerCase().includes(searchLower)
      );
    }

    // Date filter
    if (filters.dateFilter !== 'all') {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      filtered = filtered.filter(workOrder => {
        const workOrderDate = new Date(workOrder.created_at);

        switch (filters.dateFilter) {
          case 'today':
            return workOrderDate >= today;
          case 'yesterday':
            const workOrderDateOnly = new Date(workOrderDate.getFullYear(), workOrderDate.getMonth(), workOrderDate.getDate());
            return workOrderDateOnly.getTime() === yesterday.getTime();
          case 'custom':
            if (filters.customDateFrom && filters.customDateTo) {
              const fromDate = new Date(filters.customDateFrom);
              const toDate = new Date(filters.customDateTo);
              toDate.setHours(23, 59, 59, 999);
              return workOrderDate >= fromDate && workOrderDate <= toDate;
            }
            return true;
          default:
            return true;
        }
      });
    }

    // Status filter
    if (filters.statusFilter !== 'all') {
      filtered = filtered.filter(workOrder => workOrder.status === filters.statusFilter);
    }

    // Device filter
    if (filters.deviceFilter) {
      const deviceFilterLower = filters.deviceFilter.toLowerCase();
      filtered = filtered.filter(workOrder =>
        workOrder.device?.device_id.toString().includes(deviceFilterLower) ||
        workOrder.device?.name.toLowerCase().includes(deviceFilterLower) ||
        workOrder.device?.pole_reference_number?.toLowerCase().includes(deviceFilterLower)
      );
    }

    // Operator filter
    if (filters.operatorFilter) {
      const operatorFilterLower = filters.operatorFilter.toLowerCase();
      filtered = filtered.filter(workOrder =>
        workOrder.operator?.name.toLowerCase().includes(operatorFilterLower) ||
        workOrder.operator?.identity_document.toLowerCase().includes(operatorFilterLower)
      );
    }

    // Company filter
    if (filters.companyFilter) {
      const companyFilterLower = filters.companyFilter.toLowerCase();
      filtered = filtered.filter(workOrder =>
        workOrder.company?.name.toLowerCase().includes(companyFilterLower)
      );
    }

    setFilteredWorkOrders(filtered);
  };
  const [existingOrderNumbers, setExistingOrderNumbers] = useState<Set<string>>(new Set());

  useEffect(() => {
    const loadExistingOrderNumbers = async () => {
      try {
        const orders = await databaseService.getAllWorkOrders();
        const orderNumbers = new Set(orders.map(order => order.order_number));
        setExistingOrderNumbers(orderNumbers);
      } catch (error) {
        console.error('Error loading existing order numbers:', error);
      }
    };

    loadExistingOrderNumbers();
  }, []);

  const isOrderNumberDuplicate = existingOrderNumbers.has(newWorkOrder.order_number.trim());

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [filters, workOrders]);

  const clearFilters = () => {
    setFilters({
      searchText: '',
      dateFilter: 'all',
      customDateFrom: '',
      customDateTo: '',
      statusFilter: 'all',
      deviceFilter: '',
      operatorFilter: '',
      companyFilter: ''
    });
  };

  const handleCreateWorkOrder = async () => {
    if (!newWorkOrder.order_number || !newWorkOrder.operator_id || !newWorkOrder.company_id) {
      setError('Se requieren número de pedido, operador y empresa.');
      return;
    }

    try {
      const operatorId = parseInt(newWorkOrder.operator_id);
      const companyId = parseInt(newWorkOrder.company_id);

      if (isNaN(operatorId) || isNaN(companyId)) {
        setError('Operador o empresa no válidos');
        return;
      }

      // ✅ CORRECCIÓN: Pasar el device_id LÓGICO, no el ID primario
      let deviceLogicalId: number | undefined = undefined;
      if (newWorkOrder.device_id) {
        deviceLogicalId = parseInt(newWorkOrder.device_id);

        if (isNaN(deviceLogicalId)) {
          setError('ID de dispositivo no válido');
          return;
        }

        // Validar que el dispositivo existe ANTES de crear la orden
        const device = await databaseService.getDevice(deviceLogicalId);

        //console.log('✅ Dispositivo encontrado - ID primario:', device?.id, 'ID lógico:', device?.device_id);

        if (!device) {
          setError('El dispositivo seleccionado no existe');
          return;
        }
      }

      const workOrderData = {
        order_number: newWorkOrder.order_number.trim(),
        operator_id: operatorId,
        company_id: companyId,
        device_id: deviceLogicalId, // ✅ Pasar ID LÓGICO (796181100), no primario (17)
        status: 'OPEN' as WorkOrderStatus,
        start_date: new Date().toISOString(),
        notes: newWorkOrder.notes?.trim() || undefined,
        created_by: currentUser.id
      };

      //console.log('📤 Datos finales para orden de trabajo:', workOrderData);

      const workOrder = await databaseService.createWorkOrder(workOrderData);

      // Resetear formulario y recargar
      setNewWorkOrder({
        order_number: '',
        operator_id: '',
        company_id: '',
        device_id: '',
        notes: ''
      });
      setShowCreateForm(false);
      setError(null);
      await loadData();

      //console.log('✅ Orden de trabajo creada exitosamente:', workOrder);
    } catch (err) {
      console.error('Error in handleCreateWorkOrder:', err);
      setError(err instanceof Error ? err.message : 'Error creando orden de trabajo');
    }
  };

  const handleStartWorkOrder = async (workOrder: EnhancedWorkOrder) => {
    try {
      await databaseService.updateWorkOrderStatus(workOrder.id, 'IN_PROGRESS');
      const updatedWorkOrder = { ...workOrder, status: 'IN_PROGRESS' as const };
      setActiveWorkOrder(updatedWorkOrder);
      await loadWorkOrderNotes(updatedWorkOrder.id);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al iniciar la orden de trabajoError al iniciar la orden de trabajo');
    }
  };

  const handleCompleteWorkOrder = async (workOrderId: number) => {
    try {
      await databaseService.updateWorkOrderStatus(workOrderId, 'COMPLETED', new Date().toISOString());
      setActiveWorkOrder(null);
      setShowKeyGenerator(null);
      setShowNotesPanel(false);
      setWorkOrderNotes([]);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al completar la orden de trabajo');
    }
  };

  const getOperatorName = (operatorId: number) => {
    const operator = operators.find(o => o.id === operatorId);
    return operator ? `${operator.name} (${operator.identity_document})` : 'Operador Desconocido';
  };

  const getCompanyName = (companyId: number) => {
    const company = companies.find(c => c.id === companyId);
    return company?.name || 'Empresa Desconocida';
  };

  const getDeviceName = (deviceId?: number) => {
    if (!deviceId) return 'Sin dispositivo';
    const device = devices.find(d => d.id === deviceId);
    return device ? `${device.name} (ID: ${device.device_id})` : `Dispositivo ${deviceId}`;
  };

  const getStatusColor = (status: WorkOrderStatus) => {
    switch (status) {
      case 'OPEN':
        return 'bg-blue-100 text-blue-800';
      case 'IN_PROGRESS':
        return 'bg-yellow-100 text-yellow-800';
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: WorkOrderStatus) => {
    switch (status) {
      case 'OPEN':
        return <Clock className="h-4 w-4" />;
      case 'IN_PROGRESS':
        return <Play className="h-4 w-4" />;
      case 'COMPLETED':
        return <CheckCircle className="h-4 w-4" />;
      case 'CANCELLED':
        return <X className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role.toLowerCase()) {
      case 'master':
        return 'bg-purple-100 text-purple-800';
      case 'admin':
        return 'bg-red-100 text-red-800';
      case 'operator':
        return 'bg-blue-100 text-blue-800';
      case 'supervisor':
        return 'bg-indigo-100 text-indigo-800';
      case 'technician':
        return 'bg-green-100 text-green-800';
      case 'key_generator':
        return 'bg-amber-100 text-amber-800';
      case 'device_manager':
        return 'bg-cyan-100 text-cyan-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const activeOrdersCount = workOrders.filter(wo => wo.status === 'OPEN' || wo.status === 'IN_PROGRESS').length;

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600"></div>
          <span className="ml-2 text-gray-600">Cargando Ordenes de Trabajo...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Active Orders Alert - Non-intrusive */}
      {activeOrdersCount > 0 && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-l-4 border-amber-400 p-4 rounded-r-lg">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Bell className="h-5 w-5 text-amber-400" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-amber-700">
                <span className="font-medium">
                  {activeOrdersCount} orden{activeOrdersCount > 1 ? 'es' : ''} de trabajo activa{activeOrdersCount > 1 ? 's' : ''}
                </span>
                {!activeWorkOrder && activeOrdersCount > 0 && (
                  <span className="ml-2">
                    - <button
                      onClick={() => {
                        const firstActive = workOrders.find(wo => wo.status === 'IN_PROGRESS' || wo.status === 'OPEN');
                        if (firstActive) {
                          if (firstActive.status === 'OPEN') {
                            handleStartWorkOrder(firstActive);
                          } else {
                            setActiveWorkOrder(firstActive);
                            loadWorkOrderNotes(firstActive.id);
                          }
                        }
                      }}
                      className="text-amber-800 underline hover:text-amber-900"
                    >
                      Ver primera orden
                    </button>
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Active Work Order Panel */}
      {activeWorkOrder && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-amber-800 flex items-center">
              <Play className="h-5 w-5 mr-2" />
              Orden de Trabajo Activa: {activeWorkOrder.order_number}
            </h3>
            <div className="flex space-x-2">
              <button
                onClick={() => setShowNotesPanel(!showNotesPanel)}
                className={`px-3 py-1 rounded-lg text-sm transition-colors flex items-center ${showNotesPanel
                  ? 'bg-purple-500 text-white'
                  : 'bg-purple-100 text-purple-700 hover:bg-purple-200'
                  }`}
              >
                <MessageSquare className="h-4 w-4 mr-1" />
                Observaciones
                {workOrderNotes.length > 0 && (
                  <span className="ml-1 bg-purple-600 text-white text-xs rounded-full px-1">
                    {workOrderNotes.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setShowKeyGenerator('normal')}
                className="bg-blue-500 text-white px-3 py-1 rounded-lg text-sm hover:bg-blue-600 transition-colors"
              >
                Codigo Normal
              </button>
              <button
                onClick={() => setShowKeyGenerator('emergency')}
                className="bg-orange-500 text-white px-3 py-1 rounded-lg text-sm hover:bg-orange-600 transition-colors"
              >
                Codigo de Emergencia
              </button>
              <button
                onClick={() => handleCompleteWorkOrder(activeWorkOrder.id)}
                className="bg-green-500 text-white px-3 py-1 rounded-lg text-sm hover:bg-green-600 transition-colors"
              >
                Completo
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="font-medium text-amber-700">Operador:</span>
              <p>{getOperatorName(activeWorkOrder.operator_id)}</p>
            </div>
            <div>
              <span className="font-medium text-amber-700">Empresa:</span>
              <p>{getCompanyName(activeWorkOrder.company_id)}</p>
            </div>
            <div>
              <span className="font-medium text-amber-700">Dispositivo:</span>
              <p>{getDeviceName(activeWorkOrder.device_id)}</p>
            </div>
          </div>

          {/* Creator information in active work order */}
          {/* {activeWorkOrder.creator && (
            <div className="mt-3 flex items-center space-x-2">
              <span className="text-xs text-amber-600 font-medium">Creado por:</span>
              <span className="text-xs font-medium text-amber-800">{activeWorkOrder.creator.username}</span>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRoleColor(activeWorkOrder.creator.primary_role)}`}>
                {activeWorkOrder.creator.primary_role}
                {activeWorkOrder.creator.secondary_role && ` / ${activeWorkOrder.creator.secondary_role}`}
              </span>
            </div>
          )} */}

          {/* Notes Panel */}
          {showNotesPanel && (
            <div className="mt-4 bg-white rounded-lg p-4 border border-amber-200">
              <h4 className="text-md font-semibold text-gray-800 mb-3 flex items-center">
                <MessageSquare className="h-4 w-4 mr-2" />
                Observaciones de la Orden de Trabajo
              </h4>

              {/* Add new note */}
              <div className="mb-4">
                <div className="flex space-x-2">
                  <textarea
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Agregar nueva observación..."
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent resize-none"
                    rows={2}
                  />
                  <button
                    onClick={addWorkOrderNote}
                    disabled={!newNote.trim()}
                    className="bg-amber-500 text-white px-4 py-2 rounded-lg hover:bg-amber-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Notes list */}
              <div className="space-y-3 max-h-60 overflow-y-auto">
                {workOrderNotes.length === 0 ? (
                  <p className="text-gray-500 text-sm italic">No hay observaciones aún</p>
                ) : (
                  workOrderNotes.map((note) => (
                    <div key={note.id} className="bg-gray-50 p-3 rounded-lg">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-blue-600">{note.username}</span>
                        <span className="text-xs text-gray-500">
                          {new Date(note.created_at).toLocaleString('es-ES')}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700">{note.note}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Key Generator */}
          {showKeyGenerator && (
            <div className="mt-4 bg-white rounded-lg p-4">
              {showKeyGenerator === 'normal' ? (
                <NormalCodeGenerator selectedDeviceId={activeWorkOrder.device_id} />
              ) : (
                <EmergencyCodeGenerator selectedDeviceId={activeWorkOrder.device_id} />
              )}
              <button
                onClick={() => setShowKeyGenerator(null)}
                className="mt-4 bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
              >
                Cerrar Generador
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Work Orders Panel */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-800 flex items-center">
            <ClipboardList className="h-6 w-6 mr-2 text-amber-500" />
            Gestión de órdenes de trabajo
            <span className="ml-2 text-sm font-normal text-gray-500">
              ({filteredWorkOrders.length} de {workOrders.length})
            </span>
            {activeOrdersCount > 0 && (
              <span className="ml-2 bg-amber-100 text-amber-800 text-xs px-2 py-1 rounded-full">
                {activeOrdersCount} activa{activeOrdersCount > 1 ? 's' : ''}
              </span>
            )}
          </h2>
          <div className="flex space-x-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors flex items-center ${showFilters
                ? 'bg-amber-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              <Filter className="h-4 w-4 mr-1" />
              Filtros
            </button>
            <button
              onClick={() => setShowCreateForm(true)}
              className="bg-gradient-to-r from-amber-500 to-orange-600 text-white px-4 py-2 rounded-lg font-semibold hover:from-amber-600 hover:to-orange-700 transition-all duration-200 flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              Nueva Orden de trabajo
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4 flex items-center">
            <AlertTriangle className="h-5 w-5 text-red-500 mr-2" />
            <span className="text-red-700">{error}</span>
            <button
              onClick={() => setError(null)}
              className="ml-auto text-red-500 hover:text-red-700"
            >
              ×
            </button>
          </div>
        )}

        {/* Advanced Filters */}
        {showFilters && (
          <div className="bg-gray-50 p-4 rounded-lg mb-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800">Filtros Avanzados</h3>
              <button
                onClick={clearFilters}
                className="text-red-600 hover:text-red-800 text-sm flex items-center"
              >
                <X className="h-4 w-4 mr-1" />
                Limpiar Filtros
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Search Text */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Búsqueda General
                </label>
                <div className="relative">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Número de orden, operador, empresa, usuario..."
                    value={filters.searchText}
                    onChange={(e) => setFilters({ ...filters, searchText: e.target.value })}
                    className="pl-10 pr-3 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  />
                </div>
              </div>

              {/* Device Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Dispositivo
                </label>
                <input
                  type="text"
                  placeholder="ID, nombre o nodo del dispositivo"
                  value={filters.deviceFilter}
                  onChange={(e) => setFilters({ ...filters, deviceFilter: e.target.value })}
                  className="px-3 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
              </div>

              {/* Operator Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Operador
                </label>
                <input
                  type="text"
                  placeholder="Nombre o documento del operador"
                  value={filters.operatorFilter}
                  onChange={(e) => setFilters({ ...filters, operatorFilter: e.target.value })}
                  className="px-3 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
              </div>

              {/* Company Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Empresa
                </label>
                <input
                  type="text"
                  placeholder="Nombre de la empresa"
                  value={filters.companyFilter}
                  onChange={(e) => setFilters({ ...filters, companyFilter: e.target.value })}
                  className="px-3 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
              </div>

              {/* Status Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Estado
                </label>
                <select
                  value={filters.statusFilter}
                  onChange={(e) => setFilters({ ...filters, statusFilter: e.target.value as any })}
                  className="px-3 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                >
                  <option value="all">Todos los estados</option>
                  <option value="OPEN">Abierto</option>
                  <option value="IN_PROGRESS">En Progreso</option>
                  <option value="COMPLETED">Completado</option>
                  <option value="CANCELLED">Cancelado</option>
                </select>
              </div>

              {/* Date Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Filtro de Fecha
                </label>
                <select
                  value={filters.dateFilter}
                  onChange={(e) => setFilters({ ...filters, dateFilter: e.target.value as any })}
                  className="px-3 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                >
                  <option value="all">Todas las fechas</option>
                  <option value="today">Hoy</option>
                  <option value="yesterday">Ayer</option>
                  <option value="custom">Rango personalizado</option>
                </select>
              </div>

              {/* Custom Date Range */}
              {filters.dateFilter === 'custom' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Fecha Desde
                    </label>
                    <input
                      type="date"
                      value={filters.customDateFrom}
                      onChange={(e) => setFilters({ ...filters, customDateFrom: e.target.value })}
                      className="px-3 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Fecha Hasta
                    </label>
                    <input
                      type="date"
                      value={filters.customDateTo}
                      onChange={(e) => setFilters({ ...filters, customDateTo: e.target.value })}
                      className="px-3 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Create Work Order Form */}
        {showCreateForm && (
          <div className="bg-gray-50 p-4 rounded-lg mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Crear Nueva Orden de Trabajo</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Numero de Orden: *"
                value={newWorkOrder.order_number}
                onChange={(e) => setNewWorkOrder({ ...newWorkOrder, order_number: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              />

              <select
                value={newWorkOrder.operator_id}
                onChange={(e) => setNewWorkOrder({ ...newWorkOrder, operator_id: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              >
                <option value="">Seleccione Operador *</option>
                {operators.map(operator => (
                  <option key={operator.id} value={operator.id}>
                    {operator.name} ({operator.identity_document})
                  </option>
                ))}
              </select>

              <select
                value={newWorkOrder.company_id}
                onChange={(e) => setNewWorkOrder({ ...newWorkOrder, company_id: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              >
                <option value="">Seleccione Empresa *</option>
                {companies.map(company => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </select>

              <select
                value={newWorkOrder.device_id}
                onChange={(e) => setNewWorkOrder({ ...newWorkOrder, device_id: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              >
                <option value="">Seleccione Dispositivo</option>
                {devices.map(device => (
                  <option key={device.id} value={device.device_id}>
                    {device.name} (ID: {device.device_id})
                  </option>
                ))}
              </select>

              <textarea
                placeholder="Observaciones (Opcional)"
                value={newWorkOrder.notes}
                onChange={(e) => setNewWorkOrder({ ...newWorkOrder, notes: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent md:col-span-2"
                rows={2}
              />
            </div>
            <div className="flex space-x-2 mt-4">
              <button
                onClick={handleCreateWorkOrder}
                className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
              >
                Crear Orden de Trabajo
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

        {/* Work Orders List */}
        <div className="space-y-3">
          {filteredWorkOrders.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <ClipboardList className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>
                {workOrders.length === 0
                  ? 'Aún no se han creado órdenes de trabajo'
                  : 'No se encontraron órdenes de trabajo'
                }
              </p>
              <p className="text-sm">
                {workOrders.length === 0
                  ? 'Crea tu primera orden de trabajo para comenzar'
                  : 'Intenta ajustar los filtros para ver más resultados'
                }
              </p>
            </div>
          ) : (
            filteredWorkOrders.map((workOrder) => (
              <div
                key={workOrder.id}
                className={`border rounded-lg p-4 hover:border-gray-300 transition-colors ${(workOrder.status === 'OPEN' || workOrder.status === 'IN_PROGRESS')
                  ? 'border-amber-200 bg-amber-50'
                  : 'border-gray-200'
                  }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      {getStatusIcon(workOrder.status)}
                      <h3 className="font-semibold text-gray-800">{workOrder.order_number}</h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(workOrder.status)}`}>
                        {workOrder.status}
                      </span>
                      {(workOrder.status === 'OPEN' || workOrder.status === 'IN_PROGRESS') && (
                        <span className="bg-amber-100 text-amber-800 text-xs px-2 py-1 rounded-full flex items-center">
                          <AlertCircle className="h-3 w-3 mr-1" />
                          Activa
                        </span>
                      )}
                      {/* Notes indicator */}
                      {workOrder.notesCount && workOrder.notesCount > 0 && (
                        <button
                          onClick={() => toggleNotesExpansion(workOrder.id)}
                          className="bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded-full flex items-center hover:bg-purple-200 transition-colors"
                        >
                          <MessageSquare className="h-3 w-3 mr-1" />
                          {workOrder.notesCount} observación{workOrder.notesCount > 1 ? 'es' : ''}
                          {expandedNotes.has(workOrder.id) ? (
                            <ChevronDown className="h-3 w-3 ml-1" />
                          ) : (
                            <ChevronRight className="h-3 w-3 ml-1" />
                          )}
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm text-gray-600 mb-2">
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-1" />
                        <span>{workOrder.operator?.name || 'Unknown'} ({workOrder.operator?.identity_document || 'N/A'})</span>
                      </div>
                      <div className="flex items-center">
                        <Building className="h-4 w-4 mr-1" />
                        <span>{workOrder.company?.name || 'Unknown Company'}</span>
                      </div>
                      <div className="flex items-center">
                        <Database className="h-4 w-4 mr-1" />
                        <span>
                          {workOrder.device
                            ? `${workOrder.device.name} (ID: ${workOrder.device.device_id})`
                            : workOrder.device_id
                              ? `Device ${workOrder.device_id}`
                              : 'No Device'
                          }
                        </span>
                      </div>
                    </div>

                    {/* Device additional info */}
                    {workOrder.device && workOrder.device.pole_reference_number && (
                      <div className="text-xs text-gray-500 mb-2">
                        <span className="font-medium">Nodo:</span> {workOrder.device.pole_reference_number}
                      </div>
                    )}

                    {workOrder.notes && (
                      <p className="text-sm text-gray-600 mb-2">
                        <strong>Observaciones:</strong> {workOrder.notes}
                      </p>
                    )}

                    {/* Creator information with role */}
                    {/* {workOrder.creator && (
                      <div className="flex items-center space-x-2 mb-2">
                        <span className="text-xs text-gray-500">Creado por:</span>
                        <span className="text-xs font-medium text-blue-600">{workOrder.creator.username}</span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRoleColor(workOrder.creator.primary_role)}`}>
                          {workOrder.creator.primary_role}
                          {workOrder.creator.secondary_role && ` / ${workOrder.creator.secondary_role}`}
                        </span>
                      </div>
                    )} */}

                    {/* Expandable Notes Section */}
                    {expandedNotes.has(workOrder.id) && (
                      <div className="mt-3 bg-purple-50 border border-purple-200 rounded-lg p-3">
                        <h4 className="text-sm font-semibold text-purple-800 mb-2 flex items-center">
                          <MessageSquare className="h-4 w-4 mr-1" />
                          Observaciones de la Orden de Trabajo
                        </h4>

                        {loadingNotes.has(workOrder.id) ? (
                          <div className="flex items-center justify-center py-4">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-600"></div>
                            <span className="ml-2 text-sm text-purple-600">Cargando observaciones...</span>
                          </div>
                        ) : (
                          <div className="space-y-2 max-h-40 overflow-y-auto">
                            {notesCache.get(workOrder.id)?.length === 0 ? (
                              <p className="text-sm text-gray-500 italic">No hay observaciones registradas</p>
                            ) : (
                              notesCache.get(workOrder.id)?.map((note) => (
                                <div key={note.id} className="bg-white p-2 rounded border border-purple-100">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-xs font-medium text-purple-600">{note.username}</span>
                                    <span className="text-xs text-gray-500">
                                      {new Date(note.created_at).toLocaleString('es-ES')}
                                    </span>
                                  </div>
                                  <p className="text-sm text-gray-700">{note.note}</p>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center space-x-4 text-xs text-gray-400">
                      <span>Creada: {new Date(workOrder.created_at).toLocaleString('es-ES')}</span>
                      {workOrder.completion_date && (
                        <span>Completa: {new Date(workOrder.completion_date).toLocaleString('es-ES')}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    {workOrder.status === 'OPEN' && (
                      <button
                        onClick={() => handleStartWorkOrder(workOrder)}
                        className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600 transition-colors"
                      >
                        Inicio
                      </button>
                    )}
                    {workOrder.status === 'IN_PROGRESS' && workOrder.id !== activeWorkOrder?.id && (
                      <button
                        onClick={() => {
                          setActiveWorkOrder(workOrder);
                          loadWorkOrderNotes(workOrder.id);
                        }}
                        className="bg-amber-500 text-white px-3 py-1 rounded text-sm hover:bg-amber-600 transition-colors"
                      >
                        Resumen
                      </button>
                    )}
                    {workOrder.device_id && (workOrder.status === 'OPEN' || workOrder.status === 'IN_PROGRESS') && (
                      <>
                        <button
                          onClick={() => sendTOTPToOperator(workOrder)}
                          disabled={sendingTOTP === workOrder.id}
                          className="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600 transition-colors disabled:opacity-50 flex items-center"
                          title="Enviar código TOTP al operario"
                        >
                          {sendingTOTP === workOrder.id ? (
                            <RefreshCw className="h-4 w-4 animate-spin mr-1" />
                          ) : (
                            <Send className="h-4 w-4 mr-1" />
                          )}
                          TOTP
                        </button>

                        {/* Botón para código de emergencia */}
                        <button
                          onClick={() => sendEmergencyCodeToOperator(workOrder)}
                          disabled={sendingTOTP === workOrder.id}
                          className="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center"
                          title="Enviar código de emergencia al operario"
                        >
                          {sendingTOTP === workOrder.id ? (
                            <RefreshCw className="h-4 w-4 animate-spin mr-1" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 mr-1" />
                          )}
                          Emergencia
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {filteredWorkOrders.length > 0 && (
          <div className="mt-4 text-center text-sm text-gray-500">
            Mostrando {filteredWorkOrders.length} de {workOrders.length} órdenes de trabajo
          </div>
        )}
      </div>
    </div>
  );
};