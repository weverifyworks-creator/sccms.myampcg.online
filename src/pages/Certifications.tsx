import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  Search, Building, FileCheck2, AlertCircle, ShieldCheck, 
  Users, CheckCircle2, AlertTriangle, ArrowRight, Play, RefreshCw, 
  FileText, Sliders, DollarSign, Filter, Plus, ChevronDown, Check, 
  X, Database, SlidersHorizontal, Eye
} from 'lucide-react';
import { SAMEntity, Client } from '../types';
import { useClients, updateClient } from '../store';
import { CertificationProgressBar } from '../components/CertificationProgressBar';
import { OfficialTicDocument } from '../components/OfficialTicDocument';
import { DataBackupModal } from '../components/DataBackupModal';
import { triggerAutoBackupOnStatusChange } from '../services/backupService';
import { compareTicIncomeToLihtc } from '../utils/lihtcIncomeLimits';
import { PendingComplianceReviewsWidget } from '../components/PendingComplianceReviewsWidget';

export default function Certifications() {
  const clients = useClients();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<'tic_engine' | 'external_apis'>('tic_engine');
  
  // Selected Client for Certification Progress Bar
  const [selectedClient, setSelectedClient] = useState<Client | null>(clients[0] || null);
  const [isGeneratingTic, setIsGeneratingTic] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modals & Actions states
  const [modifyingStatusClient, setModifyingStatusClient] = useState<Client | null>(null);
  const [statusChoice, setStatusChoice] = useState<string>('approved');
  const [statusNote, setStatusNote] = useState<string>('');
  const [viewingTicClient, setViewingTicClient] = useState<Client | null>(null);
  const [showBackupModal, setShowBackupModal] = useState<boolean>(false);
  const [activeActionMenuId, setActiveActionMenuId] = useState<string | null>(null);

  // Auto-jump to client review if provided in URL (e.g. from Pending Compliance Reviews widget)
  useEffect(() => {
    const reviewId = searchParams.get('review') || searchParams.get('client') || searchParams.get('id');
    if (reviewId) {
      const target = clients.find(c => c.id === reviewId);
      if (target) {
        setSelectedClient(target);
        setIsGeneratingTic(true);
        setTimeout(() => {
          document.getElementById('certification-engine-area')?.scrollIntoView({ behavior: 'smooth' });
        }, 150);
      }
    }
  }, [searchParams, clients]);

  // Close actions dropdown on global click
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

  // SAM.gov state
  const [samQuery, setSamQuery] = useState('');
  const [samResult, setSamResult] = useState<SAMEntity[] | null>(null);
  const [samLoading, setSamLoading] = useState(false);
  const [samError, setSamError] = useState('');

  // HUD.gov state
  const [hudZip, setHudZip] = useState('');
  const [hudResult, setHudResult] = useState<any | null>(null);
  const [hudLoading, setHudLoading] = useState(false);
  const [hudError, setHudError] = useState('');

  const handleSamSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSamLoading(true);
    setSamError('');
    setSamResult(null);

    try {
      const res = await fetch(`/api/sam/exclusions?name=${encodeURIComponent(samQuery)}`);
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Failed to fetch SAM.gov data');
      
      setSamResult(data.entityData || []);
    } catch (err: any) {
      setSamError(err.message);
    } finally {
      setSamLoading(false);
    }
  };

  const handleHudSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setHudLoading(true);
    setHudError('');
    setHudResult(null);

    try {
      const res = await fetch(`/api/hud/fmr?zip=${encodeURIComponent(hudZip)}`);
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Failed to fetch HUD.gov data');
      
      setHudResult(data);
    } catch (err: any) {
      setHudError(err.message);
    } finally {
      setHudLoading(false);
    }
  };

  const handleStartCertification = (client: Client) => {
    setSelectedClient(client);
    setIsGeneratingTic(true);
    // Smooth scroll to certification progress area
    setTimeout(() => {
      document.getElementById('certification-engine-area')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const filteredClients = clients.filter(c => {
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'OVER_INCOME') return c.status === 'over income' || (c.status as any) === 'over_income';
    return c.status === statusFilter.toLowerCase();
  });

  const overIncomeCount = clients.filter(c => c.status === 'over income' || (c.status as any) === 'over_income').length;
  const approvedCount = clients.filter(c => c.status === 'approved').length;
  const pendingCount = clients.filter(c => c.status === 'pending' || c.status === 'needs_review').length;

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-16">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-teal-100 text-teal-800 tracking-wider">
              Section 42 & HUD Standards
            </span>
            <span className="text-xs text-slate-400 font-medium">• Automated Audit Lifecycles</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
            Certifications & LIHTC Compliance Engine
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Generate Tenant Income Certifications (TIC), execute multi-step progress bar routines, audit file checklists, and compare household income against LIHTC limits.
          </p>
        </div>

        {/* Actions & Tab Switcher */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setShowBackupModal(true)}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-teal-300 rounded-xl text-xs font-black uppercase tracking-wider flex items-center space-x-1.5 shadow-sm transition-all hover:scale-105"
            title="Open Data Backup & Disaster Recovery Manager"
          >
            <Database className="w-4 h-4 text-teal-400" />
            <span>Data Backup</span>
          </button>

          {/* Tab Switcher */}
          <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200 self-start md:self-auto">
            <button
              onClick={() => setActiveTab('tic_engine')}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center space-x-2 ${
                activeTab === 'tic_engine' 
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <ShieldCheck className={`w-4 h-4 ${activeTab === 'tic_engine' ? 'text-teal-600' : ''}`} />
              <span>TIC Certification Engine</span>
            </button>

            <button
              onClick={() => setActiveTab('external_apis')}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center space-x-2 ${
                activeTab === 'external_apis' 
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Building className={`w-4 h-4 ${activeTab === 'external_apis' ? 'text-blue-600' : ''}`} />
              <span>External Lookups</span>
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'tic_engine' && (
        <div className="space-y-8" id="certification-engine-area">
          
          {/* Key Metric Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-1">Total Client Files</span>
              <div className="text-2xl font-black text-slate-900">{clients.length}</div>
              <span className="text-[11px] text-slate-400 mt-1 block">Active certification tracking</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-rose-200 bg-rose-50/20 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-600 block mb-1">Over Income Clients</span>
              <div className="text-2xl font-black text-rose-700">{overIncomeCount}</div>
              <span className="text-[11px] text-rose-600/80 mt-1 block">Exceeds or triggered by LIHTC limits</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-emerald-200 bg-emerald-50/20 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 block mb-1">Approved & Certified</span>
              <div className="text-2xl font-black text-emerald-700">{approvedCount}</div>
              <span className="text-[11px] text-emerald-600/80 mt-1 block">Within program guidelines</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-amber-200 bg-amber-50/20 shadow-xs">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600 block mb-1">Pending Review</span>
              <div className="text-2xl font-black text-amber-700">{pendingCount}</div>
              <span className="text-[11px] text-amber-600/80 mt-1 block">Awaiting file review sign-off</span>
            </div>
          </div>

          {/* ACTIVE PROGRESS BAR (When a client is selected for certification) */}
          {selectedClient && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-500 animate-pulse" />
                  <h3 className="text-base font-black text-slate-900 uppercase tracking-wider">
                    Active Certification Session: {selectedClient.firstName} {selectedClient.lastName}
                  </h3>
                </div>
                <span className="text-xs text-slate-500 font-mono">
                  Current Status in CMS: <strong className="uppercase font-bold text-slate-800">{selectedClient.status}</strong>
                </span>
              </div>

              <CertificationProgressBar
                key={selectedClient.id}
                client={selectedClient}
                onStatusUpdated={(newStatus) => {
                  setSelectedClient(prev => prev ? { ...prev, status: newStatus as any } : null);
                }}
              />
            </div>
          )}

          {/* Pending Compliance Reviews Widget for Supervisors */}
          <PendingComplianceReviewsWidget onSelectClient={handleStartCertification} />

          {/* Client Roster Table to Select and Launch Certification Progress */}
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Client Intake Roster for TIC Certification</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select any applicant below to generate their Section 42 Tenant Income Certification and run the progress routines.
                </p>
              </div>

              {/* Status Filter */}
              <div className="flex items-center space-x-2">
                <Filter className="w-4 h-4 text-slate-400" />
                <span className="text-xs font-bold text-slate-600">Filter:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="ALL">All Clients ({clients.length})</option>
                  <option value="OVER_INCOME">Over Income ({overIncomeCount})</option>
                  <option value="APPROVED">Approved ({approvedCount})</option>
                  <option value="PENDING">Pending</option>
                  <option value="NEEDS_REVIEW">Needs Review</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100/70 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Applicant & ID</th>
                    <th className="py-3 px-4">Programs</th>
                    <th className="py-3 px-4">Household</th>
                    <th className="py-3 px-4">Annual Income</th>
                    <th className="py-3 px-4">TIC Status</th>
                    <th className="py-3 px-4">CMS Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredClients.map((client) => {
                    const isSelected = selectedClient?.id === client.id;
                    const isOverIncome = client.status === 'over income' || (client.status as any) === 'over_income';
                    const clientPrograms = client.programs && client.programs.length > 0 
                      ? client.programs 
                      : [client.program || 'HUD Section 8'];
                    return (
                      <tr 
                        key={client.id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          isSelected ? 'bg-teal-50/50' : ''
                        }`}
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900 text-sm">
                            {client.firstName} {client.lastName}
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {client.id} {client.unitNumber ? `• ${client.unitNumber}` : ''} • {client.city}, {client.state}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-slate-700">
                          <div className="flex flex-wrap gap-1 max-w-[200px]">
                            {clientPrograms.map((p) => (
                              <span key={p} className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700 text-[10px] font-semibold">
                                {p}
                              </span>
                            ))}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-slate-700">
                          {client.householdSize} Person(s)
                        </td>

                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                          ${client.annualIncome.toLocaleString()}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            client.ticStatus === 'verified' ? 'bg-emerald-100 text-emerald-800' :
                            client.ticStatus === 'submitted' ? 'bg-blue-100 text-blue-800' :
                            client.ticStatus === 'pending' ? 'bg-amber-100 text-amber-800' :
                            'bg-rose-100 text-rose-800'
                          }`}>
                            {client.ticStatus}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => {
                              setModifyingStatusClient(client);
                              setStatusChoice(client.status);
                            }}
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border cursor-pointer hover:opacity-80 transition-all ${
                              isOverIncome
                                ? 'bg-rose-100 text-rose-800 border-rose-300 animate-pulse'
                                : client.status === 'approved'
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                : client.status === 'needs_review'
                                ? 'bg-purple-100 text-purple-800 border-purple-300'
                                : 'bg-amber-100 text-amber-800 border-amber-300'
                            }`}
                            title="Click to modify status"
                          >
                            <span>{client.status.replace('_', ' ')}</span>
                          </button>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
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
                                  <span>Modify CMS Status</span>
                                </button>

                                <button
                                  onClick={() => {
                                    setActiveActionMenuId(null);
                                    handleStartCertification(client);
                                  }}
                                  className="w-full px-4 py-2.5 text-left text-xs font-bold text-teal-700 hover:bg-teal-50 flex items-center transition-colors"
                                >
                                  <Play className="w-4 h-4 mr-2.5 text-teal-600 fill-teal-600" />
                                  <span>{isSelected ? 'Resume TIC Engine' : 'Launch TIC Engine'}</span>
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
                              </div>
                            )}
                          </div>

                          <button
                            onClick={() => handleStartCertification(client)}
                            className="px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-lg text-xs font-bold inline-flex items-center shadow-xs transition-all"
                          >
                            <Play className="w-3.5 h-3.5 mr-1 text-teal-600 fill-teal-600" />
                            <span>{isSelected ? 'Resume TIC' : 'Generate TIC'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* EXTERNAL LOOKUPS TAB */}
      {activeTab === 'external_apis' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* SAM.gov Card */}
          <div className="bg-white rounded-xl shadow-sm ring-1 ring-slate-200 overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-5 bg-slate-50">
              <div className="flex items-center space-x-3">
                <Building className="h-5 w-5 text-slate-500" />
                <h3 className="text-base font-semibold leading-6 text-slate-900">SAM.gov Entity Verification</h3>
              </div>
              <p className="mt-1 text-sm text-slate-500">Check for entity exclusions before proceeding.</p>
            </div>
            <div className="p-6">
              <form onSubmit={handleSamSearch} className="flex gap-4">
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="Entity Legal Business Name"
                    required
                    value={samQuery}
                    onChange={e => setSamQuery(e.target.value)}
                    className="block w-full rounded-md border-0 py-2 px-3 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6"
                  />
                </div>
                <button
                  type="submit"
                  disabled={samLoading}
                  className="inline-flex justify-center items-center rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-50"
                >
                  {samLoading ? 'Searching...' : <><Search className="h-4 w-4 mr-2" /> Verify</>}
                </button>
              </form>

              <div className="mt-6">
                {samError && (
                  <div className="text-sm text-amber-700 bg-amber-50 p-4 rounded-md border border-amber-200 flex items-start">
                    <AlertCircle className="h-5 w-5 mr-2 flex-shrink-0" />
                    <p>
                      {samError}
                      <br/><span className="text-xs mt-1 block">Ensure SAM_API_KEY is set in your environment variables.</span>
                    </p>
                  </div>
                )}
                {samResult && samResult.length === 0 && (
                  <p className="text-sm text-slate-500 text-center py-4">No entities found.</p>
                )}
                {samResult && samResult.length > 0 && (
                  <ul className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                    {samResult.map((entity, i) => (
                      <li key={i} className="p-4 flex justify-between items-center">
                        <div>
                          <p className="text-sm font-medium text-slate-900">{entity.legalBusinessName || 'Unknown Entity'}</p>
                          <p className="text-xs text-slate-500">UEI: {entity.ueiSAM} | CAGE: {entity.cageCode}</p>
                        </div>
                        <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                          {entity.exclusionStatusFlag === 'Y' ? 'Excluded' : 'Clear'}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          {/* HUD.gov Card */}
          <div className="bg-white rounded-xl shadow-sm ring-1 ring-slate-200 overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-5 bg-slate-50">
              <div className="flex items-center space-x-3">
                <FileCheck2 className="h-5 w-5 text-slate-500" />
                <h3 className="text-base font-semibold leading-6 text-slate-900">HUD.gov Fair Market Rent</h3>
              </div>
              <p className="mt-1 text-sm text-slate-500">Calculate housing assistance limits by ZIP code.</p>
            </div>
            <div className="p-6">
              <form onSubmit={handleHudSearch} className="flex gap-4">
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="Enter 5-digit ZIP Code"
                    required
                    pattern="[0-9]{5}"
                    value={hudZip}
                    onChange={e => setHudZip(e.target.value)}
                    className="block w-full rounded-md border-0 py-2 px-3 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6"
                  />
                </div>
                <button
                  type="submit"
                  disabled={hudLoading}
                  className="inline-flex justify-center items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 disabled:opacity-50"
                >
                  {hudLoading ? 'Fetching...' : <><Search className="h-4 w-4 mr-2" /> Lookup</>}
                </button>
              </form>

              <div className="mt-6">
                {hudError && (
                  <div className="text-sm text-amber-700 bg-amber-50 p-4 rounded-md border border-amber-200 flex items-start">
                    <AlertCircle className="h-5 w-5 mr-2 flex-shrink-0" />
                    <p>
                      {hudError}
                      <br/><span className="text-xs mt-1 block">Ensure HUD_API_KEY is set in your environment variables.</span>
                    </p>
                  </div>
                )}
                {hudResult && hudResult.data && (
                  <div className="bg-slate-50 p-4 rounded-md border border-slate-200">
                    <h4 className="text-sm font-medium text-slate-900 mb-4">FMR Rates for {hudZip}</h4>
                    <dl className="grid grid-cols-2 gap-4">
                      <div className="bg-white p-3 rounded shadow-sm border border-slate-100 text-center">
                        <dt className="text-xs text-slate-500">Studio</dt>
                        <dd className="text-lg font-semibold text-slate-900">${hudResult.data.basicdata?.['Studio'] || 'N/A'}</dd>
                      </div>
                      <div className="bg-white p-3 rounded shadow-sm border border-slate-100 text-center">
                        <dt className="text-xs text-slate-500">1 Bedroom</dt>
                        <dd className="text-lg font-semibold text-slate-900">${hudResult.data.basicdata?.['1 BR'] || 'N/A'}</dd>
                      </div>
                      <div className="bg-white p-3 rounded shadow-sm border border-slate-100 text-center">
                        <dt className="text-xs text-slate-500">2 Bedroom</dt>
                        <dd className="text-lg font-semibold text-slate-900">${hudResult.data.basicdata?.['2 BR'] || 'N/A'}</dd>
                      </div>
                      <div className="bg-white p-3 rounded shadow-sm border border-slate-100 text-center">
                        <dt className="text-xs text-slate-500">3 Bedroom</dt>
                        <dd className="text-lg font-semibold text-slate-900">${hudResult.data.basicdata?.['3 BR'] || 'N/A'}</dd>
                      </div>
                    </dl>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Form TIC Modal */}
      {viewingTicClient && (
        <OfficialTicDocument
          client={viewingTicClient}
          onClose={() => setViewingTicClient(null)}
        />
      )}

      {/* Status Modification Modal */}
      {modifyingStatusClient && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 p-6 animate-in zoom-in-95 duration-200">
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
                <h3 className="text-lg font-black text-slate-900">Modify Client CMS Status</h3>
                <p className="text-xs text-slate-500">{modifyingStatusClient.firstName} {modifyingStatusClient.lastName} ({modifyingStatusClient.id})</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Select New Client Status:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['approved', 'over income', 'needs_review', 'pending', 'denied'] as const).map(st => (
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
                      <span>{st.replace('_', ' ').toUpperCase()}</span>
                      {statusChoice === st && <Check className="w-4 h-4 text-indigo-600" />}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Auditor Reason / Compliance Note (Optional):
                </label>
                <textarea
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="e.g., Household income compared to LIHTC income limits table; status revised per compliance review."
                  rows={3}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-[11px] text-teal-800 flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" />
                <span>Modifying status automatically executes a routine backup to persistent storage.</span>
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
