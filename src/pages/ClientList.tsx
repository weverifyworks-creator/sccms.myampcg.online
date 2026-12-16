import { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Users, Search, Filter, ChevronRight, FileCheck2, AlertCircle, 
  Clock, Calendar, X, RotateCcw, ChevronDown, SlidersHorizontal, 
  FileText, Play, Check, Database, ShieldCheck, Eye 
} from 'lucide-react';
import { useClients, updateClient } from '../store';
import { Client } from '../types';
import { OfficialTicDocument } from '../components/OfficialTicDocument';
import { DataBackupModal } from '../components/DataBackupModal';
import { triggerAutoBackupOnStatusChange } from '../services/backupService';

export function ClientList() {
  const clients = useClients();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [programFilter, setProgramFilter] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [datePreset, setDatePreset] = useState<string>('all');
  const [showFilters, setShowFilters] = useState<boolean>(true);

  // Actions & Modals state
  const [activeActionMenuId, setActiveActionMenuId] = useState<string | null>(null);
  const [modifyingStatusClient, setModifyingStatusClient] = useState<Client | null>(null);
  const [statusChoice, setStatusChoice] = useState<string>('approved');
  const [statusNote, setStatusNote] = useState<string>('');
  const [viewingTicClient, setViewingTicClient] = useState<Client | null>(null);
  const [showBackupModal, setShowBackupModal] = useState<boolean>(false);

  // Close dropdown on outside click
  useEffect(() => {
    const handleGlobalClick = () => setActiveActionMenuId(null);
    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, []);

  const handleUpdateStatusConfirm = () => {
    if (!modifyingStatusClient) return;
    const clientToUpdate = modifyingStatusClient;
    updateClient(clientToUpdate.id, {
      status: statusChoice as any,
      complianceNotes: statusNote 
        ? `${statusNote} (Status updated to ${statusChoice} on ${new Date().toLocaleString()})`
        : `Status modified to ${statusChoice}`
    });
    triggerAutoBackupOnStatusChange(`${clientToUpdate.firstName} ${clientToUpdate.lastName}`, statusChoice);
    setModifyingStatusClient(null);
    setStatusNote('');
  };

  // Available programs derived from data or standard list
  const availablePrograms = useMemo(() => {
    const defaultPrograms = [
      'HUD Section 8',
      'LIHTC',
      'HOPWA Housing Assistance',
      'Emergency Housing Voucher (EHV)',
      'HOME Investment Partnerships',
      'RAD Rental Assistance',
      'Lifeline Benefit',
      'CDBG Housing Support'
    ];
    const fromClients = clients.map(c => c.program).filter(Boolean) as string[];
    return Array.from(new Set([...defaultPrograms, ...fromClients]));
  }, [clients]);

  // Handle Date presets
  const handleDatePreset = (preset: string) => {
    setDatePreset(preset);
    const now = new Date();
    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'today') {
      const todayStr = now.toISOString().split('T')[0];
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (preset === '7days') {
      const past = new Date(now.getTime() - 7 * 86400000);
      setStartDate(past.toISOString().split('T')[0]);
      setEndDate(now.toISOString().split('T')[0]);
    } else if (preset === '30days') {
      const past = new Date(now.getTime() - 30 * 86400000);
      setStartDate(past.toISOString().split('T')[0]);
      setEndDate(now.toISOString().split('T')[0]);
    } else if (preset === 'year') {
      const startOfYear = new Date(now.getFullYear(), 0, 1);
      setStartDate(startOfYear.toISOString().split('T')[0]);
      setEndDate(now.toISOString().split('T')[0]);
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setProgramFilter('all');
    setStartDate('');
    setEndDate('');
    setDatePreset('all');
  };

  const filteredClients = useClients().filter(c => {
    // 1. Text search
    const query = search.toLowerCase();
    const fullName = `${c.firstName} ${c.lastName}`.toLowerCase();
    const matchesSearch = !query || 
      fullName.includes(query) ||
      c.id.toLowerCase().includes(query) ||
      c.email.toLowerCase().includes(query) ||
      (c.program && c.program.toLowerCase().includes(query)) ||
      c.city.toLowerCase().includes(query) ||
      c.state.toLowerCase().includes(query);

    if (!matchesSearch) return false;

    // 2. Status filter
    if (statusFilter !== 'all' && c.status !== statusFilter) {
      return false;
    }

    // 3. Program filter
    if (programFilter !== 'all') {
      if (!c.program || c.program !== programFilter) {
        return false;
      }
    }

    // 4. Date filter
    if (startDate) {
      const clientDate = new Date(c.createdAt).getTime();
      const start = new Date(startDate).getTime();
      if (clientDate < start) return false;
    }

    if (endDate) {
      const clientDate = new Date(c.createdAt).getTime();
      // include the entire end day
      const end = new Date(endDate).getTime() + 86400000;
      if (clientDate > end) return false;
    }

    return true;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800"><FileCheck2 className="w-3 h-3 mr-1" /> Certified</span>;
      case 'over income':
      case 'over_income':
        return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-300 animate-pulse"><AlertCircle className="w-3 h-3 mr-1" /> Over Income</span>;
      case 'pending':
        return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800"><Clock className="w-3 h-3 mr-1" /> Pending</span>;
      case 'denied':
        return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800"><AlertCircle className="w-3 h-3 mr-1" /> Denied</span>;
      case 'needs_review':
        return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800"><AlertCircle className="w-3 h-3 mr-1" /> Review</span>;
      default:
        return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800">{status}</span>;
    }
  };

  const getDocChip = (label: string, status: string) => {
    const isVerified = status === 'verified';
    const isPending = status === 'pending' || status === 'submitted';
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider ${
        isVerified ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
        isPending ? 'bg-amber-50 text-amber-700 border border-amber-200' :
        'bg-rose-50 text-rose-700 border border-rose-200'
      }`}>
        {label}: {status}
      </span>
    );
  };

  const activeFiltersCount = (statusFilter !== 'all' ? 1 : 0) + 
    (programFilter !== 'all' ? 1 : 0) + 
    (startDate || endDate ? 1 : 0) + 
    (search ? 1 : 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center">
            <Users className="w-6 h-6 mr-2 text-blue-600" />
            Client Roster &amp; Intakes
          </h1>
          <p className="text-slate-500 mt-1">
            Displaying {filteredClients.length} of {clients.length} inputted intakes
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <button
            onClick={() => setShowBackupModal(true)}
            className="inline-flex items-center justify-center px-4 py-2 border border-slate-700 text-sm font-semibold rounded-lg shadow-sm text-teal-300 bg-slate-900 hover:bg-slate-800 transition-colors"
            title="Open Routine Data Backup & Disaster Recovery Vault"
          >
            <Database className="w-4 h-4 mr-2 text-teal-400" />
            <span>Data Backup</span>
          </button>
          <Link to="/intake" className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-semibold rounded-lg shadow-sm text-white bg-blue-600 hover:bg-blue-700 transition-colors">
            + New Intake
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Search & Filter Header */}
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-4 justify-between items-center bg-slate-50">
          <div className="relative w-full sm:w-96">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              type="text"
              placeholder="Search intakes by name, ID, email, or program..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg leading-5 bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm transition-shadow"
            />
          </div>
          <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
            <button 
              onClick={() => setShowFilters(!showFilters)}
              className={`inline-flex items-center px-3 py-2 border text-sm font-medium rounded-lg transition-colors ${
                showFilters || activeFiltersCount > 0
                  ? 'bg-blue-50 border-blue-200 text-blue-700 font-semibold' 
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Filter className="h-4 w-4 mr-2" />
              Filters {activeFiltersCount > 0 && `(${activeFiltersCount})`}
            </button>
            {activeFiltersCount > 0 && (
              <button
                onClick={handleResetFilters}
                className="inline-flex items-center px-3 py-2 border border-slate-200 text-sm font-medium rounded-lg text-slate-600 bg-white hover:bg-slate-50 transition-colors"
                title="Reset all filters"
              >
                <RotateCcw className="h-4 w-4 mr-1 text-slate-400" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Filter Controls Bar */}
        {showFilters && (
          <div className="p-4 bg-slate-100/70 border-b border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4 animate-in slide-in-from-top-2 duration-200">
            {/* Status Filter */}
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
                Filter by Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Statuses ({clients.length})</option>
                <option value="over income">Over Income ({clients.filter(c => c.status === 'over income' || (c.status as any) === 'over_income').length})</option>
                <option value="approved">Certified / Approved</option>
                <option value="pending">Pending Application</option>
                <option value="needs_review">Needs Review</option>
                <option value="denied">Denied</option>
              </select>
            </div>

            {/* Program Filter */}
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
                Filter by Program
              </label>
              <select
                value={programFilter}
                onChange={(e) => setProgramFilter(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Housing &amp; Subsidy Programs</option>
                {availablePrograms.map(prog => (
                  <option key={prog} value={prog}>{prog}</option>
                ))}
              </select>
            </div>

            {/* Date Filters & Presets */}
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1 flex items-center justify-between">
                <span>Filter by Dates</span>
                <span className="text-[10px] text-slate-400 font-normal">Created date</span>
              </label>
              <div className="flex flex-col space-y-2">
                <div className="flex items-center space-x-1">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'today', label: 'Today' },
                    { id: '7days', label: '7D' },
                    { id: '30days', label: '30D' },
                    { id: 'year', label: 'Year' }
                  ].map(p => (
                    <button
                      key={p.id}
                      onClick={() => handleDatePreset(p.id)}
                      className={`px-2 py-1 text-xs rounded font-medium transition-colors ${
                        datePreset === p.id 
                          ? 'bg-blue-600 text-white' 
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => { setStartDate(e.target.value); setDatePreset('custom'); }}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="From"
                  />
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => { setEndDate(e.target.value); setDatePreset('custom'); }}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="To"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Client Info</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Program</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">ID &amp; Date</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Financials</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Required Docs</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {filteredClients.map((client) => (
                <tr key={client.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-10 w-10 flex-shrink-0">
                        <div className="h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-700 font-bold border border-blue-200">
                          {client.firstName[0]}{client.lastName[0]}
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-semibold text-slate-900">{client.firstName} {client.lastName}</div>
                        <div className="text-xs text-slate-500">{client.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200">
                      {client.program || 'HUD Section 8'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-slate-900 font-mono font-medium">{client.id}</div>
                    <div className="text-xs text-slate-500 flex items-center mt-0.5">
                      <Calendar className="w-3 h-3 mr-1 text-slate-400" />
                      {new Date(client.createdAt).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-semibold text-slate-900">${client.annualIncome.toLocaleString()}/yr</div>
                    <div className="text-xs text-slate-500">Household: {client.householdSize} member(s)</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col space-y-1">
                      {getDocChip('TIC', client.ticStatus)}
                      {getDocChip('W-9', client.w9Status)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div
                      onClick={() => {
                        setModifyingStatusClient(client);
                        setStatusChoice(client.status);
                      }}
                      className="inline-block cursor-pointer hover:opacity-80 transition-opacity"
                      title="Click to modify status"
                    >
                      {getStatusBadge(client.status)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                    {/* Functioning Actions Menu */}
                    <div className="relative inline-block text-left" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => setActiveActionMenuId(activeActionMenuId === client.id ? null : client.id)}
                        className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold inline-flex items-center space-x-1 shadow-xs transition-all hover:scale-105"
                        title="Client Actions"
                      >
                        <span>Actions</span>
                        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${activeActionMenuId === client.id ? 'rotate-180' : ''}`} />
                      </button>

                      {activeActionMenuId === client.id && (
                        <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95 text-left">
                          <div className="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 flex justify-between items-center">
                            <span>Client Actions</span>
                            <span className="font-mono text-slate-500">{client.id}</span>
                          </div>

                          <button
                            onClick={() => {
                              setActiveActionMenuId(null);
                              setModifyingStatusClient(client);
                              setStatusChoice(client.status);
                            }}
                            className="w-full px-4 py-2.5 text-left text-xs font-bold text-indigo-700 hover:bg-indigo-50 flex items-center transition-colors"
                          >
                            <SlidersHorizontal className="w-4 h-4 mr-2.5 text-indigo-600" />
                            <span>Modify Status</span>
                          </button>

                          <button
                            onClick={() => {
                              setActiveActionMenuId(null);
                              navigate('/certifications');
                            }}
                            className="w-full px-4 py-2.5 text-left text-xs font-bold text-teal-700 hover:bg-teal-50 flex items-center transition-colors"
                          >
                            <Play className="w-4 h-4 mr-2.5 text-teal-600 fill-teal-600" />
                            <span>Launch TIC Engine</span>
                          </button>

                          <button
                            onClick={() => {
                              setActiveActionMenuId(null);
                              setViewingTicClient(client);
                            }}
                            className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-800 hover:bg-slate-50 flex items-center transition-colors"
                          >
                            <FileText className="w-4 h-4 mr-2.5 text-blue-600" />
                            <span>View Official Form TIC</span>
                          </button>

                          <Link
                            to={`/client/${client.id}`}
                            onClick={() => setActiveActionMenuId(null)}
                            className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center transition-colors border-t border-slate-100"
                          >
                            <Eye className="w-4 h-4 mr-2.5 text-slate-500" />
                            <span>Review Full Profile</span>
                          </Link>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => setViewingTicClient(client)}
                      className="px-2.5 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-lg text-xs font-bold inline-flex items-center space-x-1 transition-colors"
                      title="View Official Section 42 TIC"
                    >
                      <FileText className="w-3.5 h-3.5 text-teal-600" />
                      <span>TIC</span>
                    </button>

                    <Link 
                      to={`/client/${client.id}`} 
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold inline-flex items-center space-x-1 transition-colors"
                    >
                      <span>Review</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
              {filteredClients.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-slate-700 font-medium text-base">No intakes found matching the criteria.</p>
                    <p className="text-slate-400 text-xs mt-1">Try loosening your search query, status, dates, or program filters.</p>
                    <button 
                      onClick={handleResetFilters}
                      className="mt-3 px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors"
                    >
                      Clear All Filters
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Official Form TIC Document Modal */}
      {viewingTicClient && (
        <OfficialTicDocument
          client={viewingTicClient}
          onClose={() => setViewingTicClient(null)}
        />
      )}

      {/* Modify Status Modal */}
      {modifyingStatusClient && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 p-6 animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setModifyingStatusClient(null)}
              className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-900 rounded-full hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900">Modify Client Status</h3>
                <p className="text-xs text-slate-500">{modifyingStatusClient.firstName} {modifyingStatusClient.lastName} ({modifyingStatusClient.id})</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Select New Disposition Status:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['approved', 'over income', 'pending', 'needs_review', 'denied'] as const).map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusChoice(st)}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-left flex items-center justify-between ${
                        statusChoice === st
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-500/20'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="capitalize">{st.replace('_', ' ')}</span>
                      {statusChoice === st && <Check className="w-4 h-4 text-indigo-600" />}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Auditor Reason / Compliance Note:
                </label>
                <textarea
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="e.g., Household income certified under 60% LIHTC limit; status set to approved."
                  rows={3}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-[11px] text-teal-800 flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" />
                <span>Status changes trigger an automated encrypted routine data backup.</span>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModifyingStatusClient(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleUpdateStatusConfirm}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition-colors"
                >
                  Save Status
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Routine Data Backup Modal */}
      <DataBackupModal
        isOpen={showBackupModal}
        onClose={() => setShowBackupModal(false)}
      />
    </div>
  );
}

