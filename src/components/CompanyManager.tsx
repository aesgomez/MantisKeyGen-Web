import React, { useState, useEffect } from 'react';
import { Building, Plus, Edit3, Trash2, AlertCircle, Phone, Mail, MapPin, User, Save, X, Search, Filter, Eye, EyeOff } from 'lucide-react';
import { Company, CompanyInsert, CompanyUpdate } from '../types/supabase';
import { User as UserType } from '../types/supabase';
import { databaseService } from '../utils/supabase';

interface CompanyManagerProps {
  currentUser: UserType;
}

interface CompanyStats {
  activeOperators: number;
  inactiveOperators: number;
  workOrders: number;
}

export const CompanyManager: React.FC<CompanyManagerProps> = ({ currentUser }) => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [filteredCompanies, setFilteredCompanies] = useState<Company[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [newCompany, setNewCompany] = useState({
    name: '',
    nit: '',
    address: '',
    phone: '',
    email: '',
    contact_person: ''
  });
  const [editForm, setEditForm] = useState({
    name: '',
    nit: '',
    address: '',
    phone: '',
    email: '',
    contact_person: '',
    is_active: true
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [contactFilter, setContactFilter] = useState<'all' | 'with_contact' | 'without_contact'>('all');
  const [locationFilter, setLocationFilter] = useState<'all' | 'with_address' | 'without_address'>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [deletingCompany, setDeletingCompany] = useState<Company | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [companyStats, setCompanyStats] = useState<CompanyStats | null>(null);


  const loadCompanies = async () => {
    try {
      setLoading(true);
      const companiesData = await databaseService.getAllCompanies();
      setCompanies(companiesData);
      setError(null);
    } catch (err) {
      console.error('Error loading companies:', err);
      setError(err instanceof Error ? err.message : 'Error cargando empresas');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleCompanyStatus = async (company: Company) => {
    try {
      const updates: CompanyUpdate = {
        is_active: !company.is_active
      };

      await databaseService.updateCompany(company.id, updates);

      setCompanies(prevCompanies =>
        prevCompanies.map(c =>
          c.id === company.id ? { ...c, ...updates } : c
        )
      );

      setSuccess(`Empresa ${company.is_active ? 'desactivada' : 'activada'} exitosamente`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cambiar el estado de la empresa');
    }
  }

  // Filter companies based on search and filter criteria
  useEffect(() => {
    let filtered = companies;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(company =>
        company.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        company.nit?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        company.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        company.phone?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        company.contact_person?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        company.address?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(company =>
        statusFilter === 'active' ? company.is_active : !company.is_active
      );
    }

    // Contact filter
    if (contactFilter !== 'all') {
      filtered = filtered.filter(company => {
        const hasContact = company.contact_person && company.contact_person.trim() !== '';
        return contactFilter === 'with_contact' ? hasContact : !hasContact;
      });
    }

    // Location filter
    if (locationFilter !== 'all') {
      filtered = filtered.filter(company => {
        const hasAddress = company.address && company.address.trim() !== '';
        return locationFilter === 'with_address' ? hasAddress : !hasAddress;
      });
    }

    setFilteredCompanies(filtered);
  }, [companies, searchTerm, statusFilter, contactFilter, locationFilter]);

  useEffect(() => {
    loadCompanies();
  }, []);

  // Set edit form when editing company changes
  useEffect(() => {
    if (editingCompany) {
      setEditForm({
        name: editingCompany.name,
        nit: editingCompany.nit || '',
        address: editingCompany.address || '',
        phone: editingCompany.phone || '',
        email: editingCompany.email || '',
        contact_person: editingCompany.contact_person || '',
        is_active: editingCompany.is_active
      });
    }
  }, [editingCompany]);

  const handleCreateCompany = async () => {
    if (!newCompany.name) {
      setError('El nombre de la empresa es obligatorio');
      return;
    }

    if (!currentUser?.id) {
      setError('Error: Usuario no autenticado correctamente');
      return;
    }

    try {
      const companyData: CompanyInsert = {
        name: newCompany.name,
        nit: newCompany.nit || undefined,
        address: newCompany.address || undefined,
        phone: newCompany.phone || undefined,
        email: newCompany.email || undefined,
        contact_person: newCompany.contact_person || undefined,
        is_active: true,
        created_by: currentUser.id
      };

      //console.log('Creating company with data:', companyData);

      await databaseService.addCompany(companyData);

      setNewCompany({
        name: '',
        nit: '',
        address: '',
        phone: '',
        email: '',
        contact_person: ''
      });
      setShowCreateForm(false);
      await loadCompanies();
      setError(null);
    } catch (err) {
      console.error('Error creating company:', err);
      setError(err instanceof Error ? err.message : 'Error creando empresa');
    }
  };

  const handleUpdateCompany = async () => {
    if (!editingCompany || !editForm.name) {
      setError('El nombre de la empresa es obligatorio');
      return;
    }

    try {
      const updates: CompanyUpdate = {
        name: editForm.name,
        nit: editForm.nit || undefined,
        address: editForm.address || undefined,
        phone: editForm.phone || undefined,
        email: editForm.email || undefined,
        contact_person: editForm.contact_person || undefined,
        is_active: editForm.is_active
      };

      await databaseService.updateCompany(editingCompany.id, updates);

      setEditingCompany(null);
      await loadCompanies();
      setError(null);
    } catch (err) {
      console.error('Error updating company:', err);
      setError(err instanceof Error ? err.message : 'Error al actualizar la empresa');
    }
  };

  const handleCancelEdit = () => {
    setEditingCompany(null);
    setEditForm({
      name: '',
      nit: '',
      address: '',
      phone: '',
      email: '',
      contact_person: '',
      is_active: true
    });
  };

  const handleDeleteCompany = async (company: Company) => {
    setDeletingCompany(company);

    try {
      const stats = await databaseService.getCompanyStats(company.id);
      setCompanyStats(stats);
      setDeleteConfirm(true);
    } catch (err) {
      setError('Error obteniendo estadísticas de la empresa');
    }
  };

  const confirmDelete = async () => {
    if (!deletingCompany) return;

    setDeleteLoading(true);
    try {
      await databaseService.deleteCompany(deletingCompany.id);
      setDeleteConfirm(false);
      setDeletingCompany(null);
      await loadCompanies();
      setError(null);
    } catch (err) {
      console.error('Error eliminando compañia:', err);
      setError(err instanceof Error ? err.message : 'Error eliminando la empresa');
    } finally {
      setDeleteLoading(false);
    }
  };

  const cancelDelete = () => {
    setDeleteConfirm(false);
    setDeletingCompany(null);
  }
  const clearAllFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setContactFilter('all');
    setLocationFilter('all');
  };

  const hasActiveFilters = searchTerm || statusFilter !== 'all' || contactFilter !== 'all' || locationFilter !== 'all';

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
          <span className="ml-2 text-gray-600">Cargando empresas...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800 flex items-center">
          <Building className="h-6 w-6 mr-2 text-teal-500" />
          Gestión de empresas
        </h2>
        <button
          onClick={() => setShowCreateForm(true)}
          className="bg-gradient-to-r from-teal-500 to-green-600 text-white px-4 py-2 rounded-lg font-semibold hover:from-teal-600 hover:to-green-700 transition-all duration-200 flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Añadir empresa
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

      {/* Search and Filters */}
      <div className="bg-gray-50 p-4 rounded-lg mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search Bar */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Buscar por nombre, NIT, email, teléfono, contacto o dirección..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          {/* Filter Toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${showFilters || hasActiveFilters
              ? 'bg-teal-100 text-teal-700 border border-teal-300'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
          >
            <Filter className="h-4 w-4" />
            <span>Filtros</span>
            {hasActiveFilters && (
              <span className="bg-teal-500 text-white text-xs rounded-full px-2 py-1">
                {[searchTerm, statusFilter !== 'all', contactFilter !== 'all', locationFilter !== 'all'].filter(Boolean).length}
              </span>
            )}
          </button>
        </div>

        {/* Filter Options */}
        {showFilters && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Estado</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              >
                <option value="all">Todos los estados</option>
                <option value="active">Solo activas</option>
                <option value="inactive">Solo inactivas</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Contacto</label>
              <select
                value={contactFilter}
                onChange={(e) => setContactFilter(e.target.value as 'all' | 'with_contact' | 'without_contact')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              >
                <option value="all">Todos</option>
                <option value="with_contact">Con persona de contacto</option>
                <option value="without_contact">Sin persona de contacto</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Dirección</label>
              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value as 'all' | 'with_address' | 'without_address')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              >
                <option value="all">Todas</option>
                <option value="with_address">Con dirección</option>
                <option value="without_address">Sin dirección</option>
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
          Mostrando {filteredCompanies.length} de {companies.length} empresas
          {hasActiveFilters && (
            <span className="text-teal-600 ml-1">(filtrado)</span>
          )}
        </div>
      </div>

      {/* Create Company Form */}
      {showCreateForm && (
        <div className="bg-gray-50 p-4 rounded-lg mb-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Añadir nueva empresa</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre de la Empresa *
              </label>
              <input
                type="text"
                placeholder="Nombre de empresa"
                value={newCompany.name}
                onChange={(e) => setNewCompany({ ...newCompany, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                NIT
              </label>
              <input
                type="text"
                placeholder="NIT (opcional)"
                value={newCompany.nit}
                onChange={(e) => setNewCompany({ ...newCompany, nit: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Dirección
              </label>
              <input
                type="text"
                placeholder="Dirección (opcional)"
                value={newCompany.address}
                onChange={(e) => setNewCompany({ ...newCompany, address: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Teléfono
              </label>
              <input
                type="tel"
                placeholder="Teléfono (opcional)"
                value={newCompany.phone}
                onChange={(e) => setNewCompany({ ...newCompany, phone: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                placeholder="Email (opcional)"
                value={newCompany.email}
                onChange={(e) => setNewCompany({ ...newCompany, email: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Persona de Contacto
              </label>
              <input
                type="text"
                placeholder="Persona de contacto (opcional)"
                value={newCompany.contact_person}
                onChange={(e) => setNewCompany({ ...newCompany, contact_person: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
          </div>
          <div className="flex space-x-2 mt-4">
            <button
              onClick={handleCreateCompany}
              className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
            >
              Crear empresa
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

      {/* Edit Company Form */}
      {editingCompany && (
        <div className="bg-teal-50 p-4 rounded-lg mb-6 border border-teal-200">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Editar empresa</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre de la Empresa *
              </label>
              <input
                type="text"
                placeholder="Nombre de empresa"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                NIT
              </label>
              <input
                type="text"
                placeholder="NIT (opcional)"
                value={editForm.nit}
                onChange={(e) => setEditForm({ ...editForm, nit: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Dirección
              </label>
              <input
                type="text"
                placeholder="Dirección (opcional)"
                value={editForm.address}
                onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Teléfono
              </label>
              <input
                type="tel"
                placeholder="Teléfono (opcional)"
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                placeholder="Email (opcional)"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Persona de Contacto
              </label>
              <input
                type="text"
                placeholder="Persona de contacto (opcional)"
                value={editForm.contact_person}
                onChange={(e) => setEditForm({ ...editForm, contact_person: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="company_is_active"
                checked={editForm.is_active}
                onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                className="rounded border-gray-300 text-teal-600 focus:ring-teal-500"
              />
              <label htmlFor="company_is_active" className="text-sm text-gray-700">
                Empresa activa
              </label>
            </div>
          </div>
          <div className="flex space-x-2 mt-4">
            <button
              onClick={handleUpdateCompany}
              className="bg-teal-500 text-white px-4 py-2 rounded-lg hover:bg-teal-600 transition-colors flex items-center"
            >
              <Save className="h-4 w-4 mr-2" />
              Guardar Cambios
            </button>
            <button
              onClick={handleCancelEdit}
              className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors flex items-center"
            >
              <X className="h-4 w-4 mr-2" />
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Companies List */}
      <div className="space-y-3">
        {filteredCompanies.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Building className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            {companies.length === 0 ? (
              <>
                <p>No hay empresas registradas aún</p>
                <p className="text-sm">Añade la primera empresa para comenzar</p>
              </>
            ) : (
              <>
                <p>No se encontraron empresas con los filtros aplicados</p>
                <p className="text-sm">Intenta ajustar los criterios de búsqueda</p>
              </>
            )}
          </div>
        ) : (
          filteredCompanies.map((company) => (
            <div
              key={company.id}
              className={`border rounded-lg p-4 transition-all duration-200 ${!company.is_active ? 'opacity-60 border-red-200' : 'border-gray-200 hover:border-gray-300'
                } ${editingCompany?.id === company.id ? 'ring-2 ring-teal-500 border-teal-300' : ''}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <Building className="h-5 w-5 text-teal-500" />
                    <h3 className="font-semibold text-gray-800">{company.name}</h3>
                    {!company.is_active && (
                      <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded">
                        INACTIVO
                      </span>
                    )}
                    {editingCompany?.id === company.id && (
                      <span className="text-xs bg-teal-100 text-teal-600 px-2 py-1 rounded">
                        EDITANDO
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-600">
                    {company.nit && (
                      <div className="flex items-center">
                        <span className="font-medium w-16">NIT:</span>
                        <span className="font-mono">{company.nit}</span>
                      </div>
                    )}

                    {company.email && (
                      <div className="flex items-center">
                        <Mail className="h-4 w-4 mr-1" />
                        <span>{company.email}</span>
                      </div>
                    )}

                    {company.phone && (
                      <div className="flex items-center">
                        <Phone className="h-4 w-4 mr-1" />
                        <span>{company.phone}</span>
                      </div>
                    )}

                    {company.contact_person && (
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-1" />
                        <span>{company.contact_person}</span>
                      </div>
                    )}

                    {company.address && (
                      <div className="flex items-center md:col-span-2">
                        <MapPin className="h-4 w-4 mr-1" />
                        <span>{company.address}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-4 mt-2 text-xs text-gray-400">
                    <span>Creado: {new Date(company.created_at).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleToggleCompanyStatus(company)}
                    className={`p-2 rounded-lg transition-colors ${company.is_active
                        ? 'text-green-600 hover:bg-green-50'
                        : 'text-red-600 hover:bg-red-50'
                      }`}
                    title={company.is_active ? 'Desactivar empresa' : 'Activar empresa'}
                  >
                    {company.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => setEditingCompany(company)}
                    disabled={editingCompany?.id === company.id}
                    className={`p-1 ${editingCompany?.id === company.id
                      ? 'text-teal-600 cursor-not-allowed'
                      : 'text-blue-600 hover:text-blue-800'
                      }`}
                    title="Editar empresa"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  {/* AÑADE ESTE BOTÓN DE ELIMINAR */}
                  {/* <button
                    onClick={() => handleDeleteCompany(company)}
                    disabled={editingCompany?.id === company.id}
                    className={`p-1 ${editingCompany?.id === company.id
                      ? 'text-red-300 cursor-not-allowed'
                      : 'text-red-600 hover:text-red-800'
                      }`}
                    title="Eliminar empresa"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button> */}
                </div>
              </div>
            </div>
          ))
        )}
      </div> {/* CIERRA EL DIV DE LA LISTA AQUÍ */}

      {/* Delete Confirmation Modal with Stats - FUERA de la lista */}
      {deleteConfirm && deletingCompany && companyStats && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md mx-4">
            <div className="flex items-center mb-4">
              <AlertCircle className="h-6 w-6 text-red-500 mr-2" />
              <h3 className="text-lg font-semibold text-gray-800">Confirmar eliminación</h3>
            </div>

            <p className="text-gray-600 mb-4">
              ¿Estás seguro de que quieres eliminar la empresa <strong>"{deletingCompany.name}"</strong>?
            </p>

            {/* Estadísticas de la empresa */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4">
              <h4 className="font-medium text-gray-700 mb-2">Resumen de datos asociados:</h4>
              <div className="text-sm text-gray-600 space-y-1">
                <div className="flex justify-between">
                  <span>Operarios activos:</span>
                  <span className={companyStats.activeOperators > 0 ? "text-red-600 font-medium" : "text-green-600"}>
                    {companyStats.activeOperators}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Operarios inactivos:</span>
                  <span>{companyStats.inactiveOperators}</span>
                </div>
                <div className="flex justify-between">
                  <span>Órdenes de trabajo:</span>
                  <span>{companyStats.workOrders}</span>
                </div>
              </div>
            </div>

            {/* Información sobre el impacto */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
              <p className="text-yellow-700 text-sm">
                <strong>¿Qué pasará con los datos?</strong>
                <br />
                • Las órdenes de trabajo se mantendrán pero sin empresa asignada
                <br />
                • Los operarios inactivos se desvincularán automáticamente
                <br />
                {companyStats.activeOperators > 0 && (
                  <span className="text-red-600 font-medium">
                    • Debes desactivar o reasignar {companyStats.activeOperators} operario(s) activo(s) primero
                  </span>
                )}
              </p>
            </div>

            <div className="flex space-x-3 justify-end">
              <button
                onClick={cancelDelete}
                disabled={deleteLoading}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleteLoading || companyStats.activeOperators > 0}
                className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 disabled:opacity-50 disabled:bg-gray-400 flex items-center"
              >
                {deleteLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Eliminando...
                  </>
                ) : companyStats.activeOperators > 0 ? (
                  'Operarios Activos - No se puede eliminar'
                ) : (
                  'Eliminar Empresa'
                )}
              </button>
            </div>
          </div> // CIERRE DEL CONTENEDOR DEL MODAL
        </div> // CIERRE DEL MODAL DE CONFIRMACIÓN
      )}
    </div> // CIERRE DEL CONTENEDOR PRINCIPAL
  );
};