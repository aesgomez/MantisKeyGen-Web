// src/components/OperatorSessionHistory.tsx
import React, { useState, useEffect } from 'react';
import {
    Calendar, Clock, User, Search, Filter, RefreshCw,
    Building, Smartphone, MapPin, CheckCircle, XCircle,
    Download, Eye, ChevronDown, ChevronRight, AlertCircle
} from 'lucide-react';
import { OperatorAccessLog, Operator, Company, Device } from '../types/supabase';
import { databaseService } from '../utils/supabase';

interface OperatorSessionHistoryProps {
    currentUser: any;
}

interface EnhancedAccessLog extends OperatorAccessLog {
    [x: string]: any;
     operators?: Operator & { companies?: Company };
    device?: Device;
}

export const OperatorSessionHistory: React.FC<OperatorSessionHistoryProps> = ({ currentUser }) => {
    const [accessLogs, setAccessLogs] = useState<EnhancedAccessLog[]>([]);
    const [filteredLogs, setFilteredLogs] = useState<EnhancedAccessLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

    // Estados para filtros
    const [searchTerm, setSearchTerm] = useState('');
    const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'yesterday' | 'week' | 'month'>('all');
    const [statusFilter, setStatusFilter] = useState<'all' | 'success' | 'failed'>('all');
    const [typeFilter, setTypeFilter] = useState<'all' | 'NORMAL' | 'EMERGENCY'>('all');
    const [operatorFilter, setOperatorFilter] = useState<string>('all');
    const [companyFilter, setCompanyFilter] = useState<string>('all');
    const [showFilters, setShowFilters] = useState(false);

    // Estados para datos de filtros
    const [operators, setOperators] = useState<Operator[]>([]);
    const [companies, setCompanies] = useState<Company[]>([]);

    // Cargar datos iniciales
    const loadData = async () => {
        try {
            setLoading(true);
            //console.log('🔄 Cargando datos del historial...');

            // Obtener logs que ya incluyen las relaciones
            const logsData = await databaseService.getAllAccessLogs(200);

            //console.log('📊 Datos recibidos:', {
            //    logs: logsData?.length || 0,
            //    sampleLog: logsData[0] // Para debug
            //});

            // Los logs ya vienen enriquecidos desde el servicio
            setAccessLogs(logsData);
            setFilteredLogs(logsData);
            setError(null);

        } catch (err) {
            console.error('❌ Error cargando historial:', err);
            setError(err instanceof Error ? err.message : 'Error cargando historial de sesiones');
        } finally {
            setLoading(false);
            //console.log('🏁 Carga completada');
        }
    };

    // Aplicar filtros
    useEffect(() => {
        //console.log('🎯 Aplicando filtros...');
        let filtered = [...accessLogs];

        // Filtro de búsqueda
        if (searchTerm) {
            filtered = filtered.filter(log =>
                log.operators?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                log.operators?.identity_document?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                log.devices?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                log.devices?.pole_reference_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                log.access_code?.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        // Filtro de fecha
        if (dateFilter !== 'all') {
            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            const weekAgo = new Date(today);
            weekAgo.setDate(weekAgo.getDate() - 7);
            const monthAgo = new Date(today);
            monthAgo.setDate(monthAgo.getDate() - 30);

            filtered = filtered.filter(log => {
                const logDate = new Date(log.access_timestamp);

                switch (dateFilter) {
                    case 'today':
                        return logDate >= today;
                    case 'yesterday':
                        return logDate >= yesterday && logDate < today;
                    case 'week':
                        return logDate >= weekAgo;
                    case 'month':
                        return logDate >= monthAgo;
                    default:
                        return true;
                }
            });
        }

        // Filtro de estado
        if (statusFilter !== 'all') {
            filtered = filtered.filter(log =>
                statusFilter === 'success' ? log.validation_result : !log.validation_result
            );
        }

        // Filtro de tipo
        if (typeFilter !== 'all') {
            filtered = filtered.filter(log => log.access_type === typeFilter);
        }

        // Filtro de operario
        if (operatorFilter !== 'all') {
            filtered = filtered.filter(log => log.operator_id === parseInt(operatorFilter));
        }

        // Filtro de empresa
        if (companyFilter !== 'all') {
            filtered = filtered.filter(log =>
                log.operators?.company_id === parseInt(companyFilter) // operators
            );
        }

        setFilteredLogs(filtered);
        //console.log('✅ Filtros aplicados. Resultados:', filtered.length);
    }, [accessLogs, searchTerm, dateFilter, statusFilter, typeFilter, operatorFilter, companyFilter]);

    // Cargar datos al montar el componente
    useEffect(() => {
        loadData();
    }, []);

    // Recargar datos
    const handleRefresh = async () => {
        setRefreshing(true);
        await loadData();
        setRefreshing(false);
    };

    // Toggle para expandir/fila
    const toggleRowExpansion = (logId: number) => {
        setExpandedRows(prev => {
            const newSet = new Set(prev);
            if (newSet.has(logId)) {
                newSet.delete(logId);
            } else {
                newSet.add(logId);
            }
            return newSet;
        });
    };

    // Descargar reporte
    const downloadReport = () => {
        const headers = ['Fecha', 'Hora', 'Operario', 'Documento', 'Empresa', 'Dispositivo', 'Tipo', 'Código', 'Resultado', 'Ubicación'];
        const csvData = filteredLogs.map(log => [
            new Date(log.access_timestamp).toLocaleDateString('es-ES'),
            new Date(log.access_timestamp).toLocaleTimeString('es-ES'),
            log.operators?.name || 'N/A',
            log.operators?.identity_document || 'N/A',
            log.companies?.name || 'Sin empresa',
            log.devices?.name || 'N/A',
            log.access_type,
            log.access_code,
            log.validation_result ? 'Éxito' : 'Fallido',
            log.latitude && log.longitude ? `${log.latitude}, ${log.longitude}` : 'No disponible'
        ]);

        const csvContent = [
            headers.join(','),
            ...csvData.map(row => row.map(field => `"${field}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `historial-sesiones-${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    // Formatear fecha
    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('es-ES', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
    };

    // Formatear hora
    const formatTime = (dateString: string) => {
        return new Date(dateString).toLocaleTimeString('es-ES', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    };

    // Limpiar filtros
    const clearFilters = () => {
        setSearchTerm('');
        setDateFilter('all');
        setStatusFilter('all');
        setTypeFilter('all');
        setOperatorFilter('all');
        setCompanyFilter('all');
    };

    const debugData = () => {
        //console.log('=== DEBUG OPERATOR SESSION HISTORY ===');
        //console.log('Access Logs:', accessLogs);
        //console.log('Filtered Logs:', filteredLogs);
        //console.log('Operators:', operators);
        //console.log('Companies:', companies);

        // Mostrar en UI también
        alert(`Datos de debug:\n- Logs: ${accessLogs.length}\n- Filtrados: ${filteredLogs.length}\n- Primer log: ${JSON.stringify(accessLogs[0] || 'No hay datos')}`);
    };

    const hasActiveFilters = searchTerm || dateFilter !== 'all' || statusFilter !== 'all' ||
        typeFilter !== 'all' || operatorFilter !== 'all' || companyFilter !== 'all';

    if (loading) {
        return (
            <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                    <span className="ml-2 text-gray-600">Cargando historial de sesiones...</span>
                </div>
                <div className="text-center text-sm text-gray-500 mt-4">
                    <p>Obteniendo datos de acceso de los operarios...</p>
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
                        <Clock className="h-6 w-6 mr-2 text-purple-500" />
                        Historial de Sesiones y Accesos
                    </h2>
                    <p className="text-sm text-gray-600 mt-1">
                        Trazabilidad completa de inicios de sesión y accesos a dispositivos
                    </p>
                </div>
                <div className="flex space-x-2">
                    <button
                        onClick={downloadReport}
                        disabled={filteredLogs.length === 0}
                        className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Download className="h-4 w-4 mr-2" />
                        Exportar
                    </button>
                    <button
                        onClick={handleRefresh}
                        disabled={refreshing}
                        className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors flex items-center disabled:opacity-50"
                    >
                        <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                        Actualizar
                    </button>
                </div>
            </div>

            {/* Mensajes de error */}
            {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4 flex items-center">
                    <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
                    <div className="flex-1">
                        <span className="text-red-700 font-medium">Error:</span>
                        <span className="text-red-700 ml-2">{error}</span>
                    </div>
                    <button
                        onClick={() => setError(null)}
                        className="ml-auto text-red-500 hover:text-red-700"
                    >
                        ×
                    </button>
                </div>
            )}

            {/* Información de depuración */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="font-semibold text-blue-800">Información del Sistema</h3>
                        <p className="text-sm text-blue-700">
                            Total de registros: {accessLogs.length} | Filtrados: {filteredLogs.length}
                            {accessLogs.length > 0 && (
                                <span className="ml-2">
                                    | Último: {new Date(accessLogs[0].access_timestamp).toLocaleDateString()}
                                </span>
                            )}
                        </p>
                    </div>
                    <div className="flex space-x-2">
                        <button
                            onClick={debugData}
                            className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
                        >
                            Debug
                        </button>
                        <button
                            onClick={() => loadData()}
                            className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                        >
                            Recargar
                        </button>
                    </div>
                </div>

                {/* Información adicional de debug */}
                {accessLogs.length === 0 && (
                    <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
                        <p className="text-yellow-700 text-sm">
                            No hay registros de acceso. Esto puede ser porque:
                        </p>
                        <ul className="text-yellow-700 text-sm list-disc list-inside mt-1">
                            <li>No hay datos en la base de datos</li>
                            <li>Hay un error en la consulta</li>
                            <li>Los permisos no permiten leer los datos</li>
                        </ul>
                    </div>
                )}
            </div>

            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-6">
                <div className="flex items-start">
                    <Eye className="h-5 w-5 text-purple-500 mr-2 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                        <h3 className="font-semibold text-purple-800 mb-2">Información del Historial</h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-purple-700">
                            <div>
                                <p className="font-medium mb-1">📊 Datos Registrados:</p>
                                <ul className="list-disc list-inside space-y-1">
                                    <li>Fecha y hora exacta de acceso</li>
                                    <li>Operario y empresa asociada</li>
                                    <li>Dispositivo accedido</li>
                                    <li>Resultado de la validación</li>
                                </ul>
                            </div>
                            <div>
                                <p className="font-medium mb-1">📍 Información Geográfica:</p>
                                <ul className="list-disc list-inside space-y-1">
                                    <li>Coordenadas GPS (si disponibles)</li>
                                    <li>Tipo de acceso (Normal/Emergencia)</li>
                                    <li>Código TOTP utilizado</li>
                                </ul>
                            </div>
                            <div>
                                <p className="font-medium mb-1">🔍 Filtros Disponibles:</p>
                                <ul className="list-disc list-inside space-y-1">
                                    <li>Por fecha y rango temporal</li>
                                    <li>Por operario o empresa</li>
                                    <li>Por resultado de acceso</li>
                                    <li>Por tipo de código</li>
                                </ul>
                            </div>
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
                            placeholder="Buscar por operario, documento, dispositivo, código..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                    </div>

                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${showFilters || hasActiveFilters
                            ? 'bg-purple-100 text-purple-700 border border-purple-300'
                            : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                            }`}
                    >
                        <Filter className="h-4 w-4" />
                        <span>Filtros</span>
                        {hasActiveFilters && (
                            <span className="bg-purple-500 text-white text-xs rounded-full px-2 py-1">
                                {[
                                    searchTerm,
                                    dateFilter !== 'all',
                                    statusFilter !== 'all',
                                    typeFilter !== 'all',
                                    operatorFilter !== 'all',
                                    companyFilter !== 'all'
                                ].filter(Boolean).length}
                            </span>
                        )}
                    </button>
                </div>

                {showFilters && (
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Fecha</label>
                            <select
                                value={dateFilter}
                                onChange={(e) => setDateFilter(e.target.value as any)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            >
                                <option value="all">Todas las fechas</option>
                                <option value="today">Hoy</option>
                                <option value="yesterday">Ayer</option>
                                <option value="week">Última semana</option>
                                <option value="month">Último mes</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Estado</label>
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value as any)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            >
                                <option value="all">Todos</option>
                                <option value="success">Exitosos</option>
                                <option value="failed">Fallidos</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Tipo</label>
                            <select
                                value={typeFilter}
                                onChange={(e) => setTypeFilter(e.target.value as any)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            >
                                <option value="all">Todos</option>
                                <option value="NORMAL">Normal</option>
                                <option value="EMERGENCY">Emergencia</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Operario</label>
                            <select
                                value={operatorFilter}
                                onChange={(e) => setOperatorFilter(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            >
                                <option value="all">Todos los operarios</option>
                                {operators.map(operator => (
                                    <option key={operator.id} value={operator.id}>
                                        {operator.name} ({operator.identity_document})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Empresa</label>
                            <select
                                value={companyFilter}
                                onChange={(e) => setCompanyFilter(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            >
                                <option value="all">Todas las empresas</option>
                                {companies.map(company => (
                                    <option key={company.id} value={company.id}>
                                        {company.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex items-end">
                            {hasActiveFilters && (
                                <button
                                    onClick={clearFilters}
                                    className="flex items-center space-x-2 px-4 py-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                                >
                                    <XCircle className="h-4 w-4" />
                                    <span>Limpiar</span>
                                </button>
                            )}
                        </div>
                    </div>
                )}

                <div className="mt-3 text-sm text-gray-600">
                    Mostrando {filteredLogs.length} de {accessLogs.length} registros
                    {hasActiveFilters && <span className="text-purple-600 ml-1">(filtrado)</span>}
                </div>
            </div>

            {/* Tabla de Historial */}
            <div className="overflow-x-auto">
                <table className="w-full">
                    <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Operario
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Fecha y Hora
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Dispositivo
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Tipo / Código
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Resultado
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Acciones
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {filteredLogs.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                                    <Clock className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                                    <p>No se encontraron registros de sesiones</p>
                                    <p className="text-sm">Ajusta los criterios de búsqueda o verifica que existan datos</p>
                                    {accessLogs.length === 0 && (
                                        <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                                            <p className="text-yellow-700 text-sm">
                                                No hay registros de acceso en la base de datos.
                                            </p>
                                        </div>
                                    )}
                                </td>
                            </tr>
                        ) : (
                            filteredLogs.map((log) => (
                                <React.Fragment key={log.id}>
                                    <tr
                                        className="hover:bg-gray-50 cursor-pointer transition-colors"
                                        onClick={() => toggleRowExpansion(log.id)}
                                    >
                                        <td className="px-4 py-4">
                                            <div className="flex items-center">
                                                <User className="h-8 w-8 p-1 bg-blue-100 text-blue-600 rounded-full mr-3" />
                                                <div>
                                                    <div className="font-medium text-gray-900">
                                                        {log.operators?.name || 'N/A'}
                                                    </div>
                                                    <div className="text-sm text-gray-500">
                                                        {log.operators?.identity_document || 'N/A'}
                                                    </div>
                                                    {log.operators?.companies && (
                                                        <div className="text-xs text-gray-400 flex items-center mt-1">
                                                            <Building className="h-3 w-3 mr-1" />
                                                            {log.operators.companies.name}
                                                        </div>

                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4">
                                            <div className="text-sm text-gray-900 flex items-center">
                                                <Calendar className="h-4 w-4 mr-1 text-gray-400" />
                                                {formatDate(log.access_timestamp)}
                                            </div>
                                            <div className="text-sm text-gray-500 flex items-center">
                                                <Clock className="h-4 w-4 mr-1 text-gray-400" />
                                                {formatTime(log.access_timestamp)}
                                            </div>
                                        </td>
                                        <td className="px-4 py-4">
                                            {log.devices ? (
                                                <div>
                                                    <div className="text-sm font-medium text-gray-900">{log.devices.name}</div>
                                                    <div className="text-sm text-gray-500">ID: {log.devices.device_id}</div>
                                                    {log.devices.pole_reference_number && (
                                                        <div className="text-xs text-gray-400">Nodo: {log.devices.pole_reference_number}</div>
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-sm text-gray-500">No especificado</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-4">
                                            <div className="flex flex-col space-y-1">
                                                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${log.access_type === 'NORMAL'
                                                    ? 'bg-blue-100 text-blue-800'
                                                    : 'bg-orange-100 text-orange-800'
                                                    }`}>
                                                    <Smartphone className="h-3 w-3 mr-1" />
                                                    {log.access_type === 'NORMAL' ? 'Normal' : 'Emergencia'}
                                                </span>
                                                <code className="text-xs bg-gray-100 px-2 py-1 rounded font-mono">
                                                    {log.access_code}
                                                </code>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4">
                                            <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${log.validation_result
                                                ? 'bg-green-100 text-green-800'
                                                : 'bg-red-100 text-red-800'
                                                }`}>
                                                {log.validation_result ? (
                                                    <>
                                                        <CheckCircle className="h-4 w-4 mr-1" />
                                                        Éxito
                                                    </>
                                                ) : (
                                                    <>
                                                        <XCircle className="h-4 w-4 mr-1" />
                                                        Fallido
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-4 py-4">
                                            <div className="flex items-center space-x-2">
                                                <span className="text-sm text-gray-500">Ver detalles</span>
                                                {expandedRows.has(log.id) ? (
                                                    <ChevronDown className="h-4 w-4 text-gray-400" />
                                                ) : (
                                                    <ChevronRight className="h-4 w-4 text-gray-400" />
                                                )}
                                            </div>
                                        </td>
                                    </tr>

                                    {/* Fila expandida con detalles */}
                                    {
                                        expandedRows.has(log.id) && (
                                            <tr className="bg-blue-50">
                                                <td colSpan={6} className="px-4 py-4">
                                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                                                        <div>
                                                            <h4 className="font-semibold text-gray-700 mb-2">Información de Ubicación</h4>
                                                            {log.latitude && log.longitude ? (
                                                                <div className="flex items-center text-green-600">
                                                                    <MapPin className="h-4 w-4 mr-1" />
                                                                    <span>GPS: {log.latitude.toFixed(6)}, {log.longitude.toFixed(6)}</span>
                                                                </div>
                                                            ) : (
                                                                <span className="text-gray-500">Ubicación no disponible</span>
                                                            )}
                                                        </div>

                                                        <div>
                                                            <h4 className="font-semibold text-gray-700 mb-2">Respuesta del Dispositivo</h4>
                                                            <p className={log.validation_result ? 'text-green-600' : 'text-red-600'}>
                                                                {log.device_response || 'Sin respuesta registrada'}
                                                            </p>
                                                        </div>

                                                        <div>
                                                            <h4 className="font-semibold text-gray-700 mb-2">Información Adicional</h4>
                                                            {log.reference_number && (
                                                                <p className="text-gray-600">
                                                                    Referencia: {log.reference_number}
                                                                </p>
                                                            )}
                                                            {log.notes && (
                                                                <p className="text-gray-600 mt-1">
                                                                    Notas: {log.notes}
                                                                </p>
                                                            )}
                                                        </div>

                                                        <div>
                                                            <h4 className="font-semibold text-gray-700 mb-2">Trazabilidad</h4>
                                                            <p className="text-gray-600">
                                                                ID de registro: {log.id}
                                                            </p>
                                                            <p className="text-gray-600 text-xs mt-1">
                                                                {new Date(log.access_timestamp).toLocaleString('es-ES', {
                                                                    weekday: 'long',
                                                                    year: 'numeric',
                                                                    month: 'long',
                                                                    day: 'numeric',
                                                                    hour: '2-digit',
                                                                    minute: '2-digit',
                                                                    second: '2-digit'
                                                                })}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    }
                                </React.Fragment>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Estadísticas rápidas */}
            {
                filteredLogs.length > 0 && (
                    <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                            <div className="text-2xl font-bold text-blue-600">{filteredLogs.length}</div>
                            <div className="text-sm text-blue-700">Total registros</div>
                        </div>
                        <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                            <div className="text-2xl font-bold text-green-600">
                                {filteredLogs.filter(log => log.validation_result).length}
                            </div>
                            <div className="text-sm text-green-700">Accesos exitosos</div>
                        </div>
                        <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                            <div className="text-2xl font-bold text-red-600">
                                {filteredLogs.filter(log => !log.validation_result).length}
                            </div>
                            <div className="text-sm text-red-700">Accesos fallidos</div>
                        </div>
                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                            <div className="text-2xl font-bold text-purple-600">
                                {new Set(filteredLogs.map(log => log.operator_id)).size}
                            </div>
                            <div className="text-sm text-purple-700">Operarios únicos</div>
                        </div>
                    </div>
                )
            }
        </div >
    );
};