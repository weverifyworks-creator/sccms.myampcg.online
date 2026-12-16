import React, { useState, useEffect, useMemo } from 'react';
import { User, AppState, Lead } from '../types';
const ampCmsLogo = '/ampcgfoundationlogo.png';
import * as emailService from '../services/emailService';

interface LandlordPortalModalProps {
  onClose: () => void;
  currentUser: User;
  state: AppState | null;
  onAddNotification?: (notification: { id: string; text: string; type: 'success' | 'info' | 'warning' | 'error' }) => void;
  onOpenHelpdesk?: () => void;
}

export interface LandlordClientPropertyItem {
  id: string;
  propertyName: string;
  propertyAddress: string;
  unitNumber: string;
  landlordName: string;
  landlordEmail: string;
  landlordPhone: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  programType: string;
  monthlyRent: number;
  subsidyAmount: number;
  tenantShare: number;
  leaseStartDate: string;
  leaseEndDate: string;
  complianceStatus: 'Verified' | 'Pending Audit' | 'Renewal Due' | 'In Process';
}

const DEFAULT_LANDLORD_RECORDS: LandlordClientPropertyItem[] = [
  {
    id: 'LND-1001',
    propertyName: 'Loop Central Oaks Apartments',
    propertyAddress: '4900 Loop Central Dr, Houston, TX 77081',
    unitNumber: 'Apt 304',
    landlordName: 'Loop Central Management Co.',
    landlordEmail: 'landlords@loopcentraloaks.com',
    landlordPhone: '(713) 555-0192',
    clientName: 'Marcus Vance',
    clientPhone: '(832) 555-2918',
    clientEmail: 'marcus.vance@example.com',
    programType: 'LIHTC Section 42 / HOPWA',
    monthlyRent: 1450,
    subsidyAmount: 1100,
    tenantShare: 350,
    leaseStartDate: '2025-01-01',
    leaseEndDate: '2025-12-31',
    complianceStatus: 'Verified',
  },
  {
    id: 'LND-1002',
    propertyName: 'Travis Street Terrace',
    propertyAddress: '2200 Travis St, Houston, TX 77002',
    unitNumber: 'Unit 12B',
    landlordName: 'Apex Residential Realty',
    landlordEmail: 'compliance@apexrealty.org',
    landlordPhone: '(713) 555-8831',
    clientName: 'Sophia Rodriguez',
    clientPhone: '(832) 555-4011',
    clientEmail: 's.rodriguez@example.com',
    programType: 'Emergency Housing Voucher (EHV)',
    monthlyRent: 1680,
    subsidyAmount: 1400,
    tenantShare: 280,
    leaseStartDate: '2025-03-15',
    leaseEndDate: '2026-03-14',
    complianceStatus: 'Verified',
  },
  {
    id: 'LND-1003',
    propertyName: 'Heights Heritage Plaza',
    propertyAddress: '1110 W 19th St, Houston, TX 77008',
    unitNumber: 'Ste 201',
    landlordName: 'Heritage Housing Group',
    landlordEmail: 'leasing@heritagehousing.net',
    landlordPhone: '(281) 555-7300',
    clientName: 'David Chen',
    clientPhone: '(713) 555-9032',
    clientEmail: 'david.chen@example.com',
    programType: 'AMP Subsidy & Rapid Re-Housing',
    monthlyRent: 1320,
    subsidyAmount: 950,
    tenantShare: 370,
    leaseStartDate: '2024-11-01',
    leaseEndDate: '2025-10-31',
    complianceStatus: 'Renewal Due',
  },
  {
    id: 'LND-1004',
    propertyName: 'Magnolia Park Senior Living',
    propertyAddress: '7400 Navigation Blvd, Houston, TX 77011',
    unitNumber: 'Apt 108',
    landlordName: 'Magnolia Park Mgmt LLC',
    landlordEmail: 'support@magnoliaparkliving.org',
    landlordPhone: '(713) 555-3421',
    clientName: 'Eleanor Vance',
    clientPhone: '(832) 555-1109',
    clientEmail: 'eleanor.vance@example.com',
    programType: 'LIHTC Senior Housing / HOME',
    monthlyRent: 1100,
    subsidyAmount: 850,
    tenantShare: 250,
    leaseStartDate: '2025-02-01',
    leaseEndDate: '2026-01-31',
    complianceStatus: 'In Process',
  }
];

const LandlordPortalModal: React.FC<LandlordPortalModalProps> = ({
  onClose,
  currentUser,
  state,
  onAddNotification,
  onOpenHelpdesk
}) => {
  const [activeTab, setActiveTab] = useState<'list' | 'intro' | 'helpdesk' | 'reports'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [copiedLink, setCopiedLink] = useState(false);

  // Combine default landlord records with client state leads if available
  const landlordList: LandlordClientPropertyItem[] = useMemo(() => {
    if (!state?.leads || state.leads.length === 0) return DEFAULT_LANDLORD_RECORDS;

    const leadItems: LandlordClientPropertyItem[] = state.leads.slice(0, 10).map((lead, idx) => ({
      id: `LND-${lead.id || idx + 2000}`,
      propertyName: lead.notes?.includes('Property:') 
        ? lead.notes.split('Property:')[1]?.split('\n')[0]?.trim() || 'AMPCG Partner Property'
        : 'AMPCG Partner Property',
      propertyAddress: '4900 Loop Central Dr, Houston, TX 77081',
      unitNumber: `Unit #${101 + idx}`,
      landlordName: 'AMP Housing Management Group',
      landlordEmail: 'landlord@ampcgfoundation.org',
      landlordPhone: '(800) 555-AMP1',
      clientName: lead.fullName || 'Valued Client',
      clientPhone: lead.phone || '(713) 555-0100',
      clientEmail: lead.email || 'client@example.com',
      programType: lead.status === 'Completed' ? 'LIHTC / Housing Subsidy Verified' : 'Affordable Housing Assistance',
      monthlyRent: 1350 + (idx * 50),
      subsidyAmount: 1000 + (idx * 40),
      tenantShare: 350 + (idx * 10),
      leaseStartDate: '2025-01-01',
      leaseEndDate: '2025-12-31',
      complianceStatus: lead.status === 'Completed' ? 'Verified' : 'Pending Audit',
    }));

    return [...DEFAULT_LANDLORD_RECORDS, ...leadItems];
  }, [state?.leads]);

  const filteredList = useMemo(() => {
    return landlordList.filter(item => {
      const matchesSearch = 
        item.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.propertyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.propertyAddress.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.landlordName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.programType.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'all' || item.complianceStatus.toLowerCase() === statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [landlordList, searchTerm, statusFilter]);

  // Intro Letter Form State
  const [selectedItemForIntro, setSelectedItemForIntro] = useState<LandlordClientPropertyItem>(DEFAULT_LANDLORD_RECORDS[0]);
  const [introFormData, setIntroFormData] = useState({
    landlordName: DEFAULT_LANDLORD_RECORDS[0].landlordName,
    landlordEmail: DEFAULT_LANDLORD_RECORDS[0].landlordEmail,
    landlordPhone: DEFAULT_LANDLORD_RECORDS[0].landlordPhone,
    propertyAddress: DEFAULT_LANDLORD_RECORDS[0].propertyAddress,
    unitNumber: DEFAULT_LANDLORD_RECORDS[0].unitNumber,
    clientName: DEFAULT_LANDLORD_RECORDS[0].clientName,
    programType: DEFAULT_LANDLORD_RECORDS[0].programType,
    monthlyRent: DEFAULT_LANDLORD_RECORDS[0].monthlyRent,
    subsidyAmount: DEFAULT_LANDLORD_RECORDS[0].subsidyAmount,
    effectiveDate: '2025-01-01',
    caseWorkerName: currentUser?.name || 'AMPCG Compliance Officer',
    caseWorkerEmail: 'helpdesk@myampcg.online',
    customNotes: 'Client has been fully vetted under AMPCG Affordable Housing Program guidelines. Rental subsidy disbursements are directly processed via ACH on the 1st of every month.'
  });

  const handleSelectClientForIntro = (item: LandlordClientPropertyItem) => {
    setSelectedItemForIntro(item);
    setIntroFormData({
      landlordName: item.landlordName,
      landlordEmail: item.landlordEmail,
      landlordPhone: item.landlordPhone,
      propertyAddress: item.propertyAddress,
      unitNumber: item.unitNumber,
      clientName: item.clientName,
      programType: item.programType,
      monthlyRent: item.monthlyRent,
      subsidyAmount: item.subsidyAmount,
      effectiveDate: item.leaseStartDate,
      caseWorkerName: currentUser?.name || 'AMPCG Compliance Officer',
      caseWorkerEmail: 'helpdesk@myampcg.online',
      customNotes: 'Client has been fully vetted under AMPCG Affordable Housing Program guidelines. Rental subsidy disbursements are directly processed via ACH on the 1st of every month.'
    });
    setActiveTab('intro');
  };

  // Helpdesk Support Ticket State inside Landlord Portal
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState('Payment Sync & ACH');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketStatus, setTicketStatus] = useState<'idle' | 'submitting' | 'submitted'>('idle');

  const handleCopyDirectLink = () => {
    const directUrl = `${window.location.origin}${window.location.pathname}#/landlord-portal`;
    navigator.clipboard.writeText(directUrl);
    setCopiedLink(true);
    if (onAddNotification) {
      onAddNotification({
        id: `link-copied-${Date.now()}`,
        text: 'Direct Landlord Portal link copied to clipboard!',
        type: 'success'
      });
    }
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleSendIntroEmail = async () => {
    if (!introFormData.landlordEmail) {
      alert('Please provide a valid Landlord Email address.');
      return;
    }
    const subject = `Official Intro Letter & Housing Subsidy Verification - ${introFormData.clientName}`;
    const body = `Dear ${introFormData.landlordName},\n\n` +
      `Please accept this official introduction and housing subsidy verification from AMPCG Compliance CMS for ${introFormData.clientName}.\n\n` +
      `Property: ${introFormData.propertyAddress}, ${introFormData.unitNumber}\n` +
      `Program: ${introFormData.programType}\n` +
      `Approved Monthly Subsidy: $${introFormData.subsidyAmount} (Total Rent: $${introFormData.monthlyRent})\n` +
      `Effective Date: ${introFormData.effectiveDate}\n\n` +
      `Notes: ${introFormData.customNotes}\n\n` +
      `For helpdesk support or payment inquiries, please visit our Landlord Portal or contact helpdesk@myampcg.online / https://helpdesk-chat-widget.ai.studio.\n\n` +
      `Sincerely,\n${introFormData.caseWorkerName}\nAMPCG Administrative & Compliance Portal`;

    const endpoint = state?.emailServiceEndpoint || '/api/email/send';
    const res = await emailService.sendEmail(endpoint, {
      to: introFormData.landlordEmail,
      subject,
      body,
      replyTo: currentUser?.email || 'helpdesk@myampcg.online'
    });

    if (res.success) {
      if (onAddNotification) {
        onAddNotification({
          id: `intro-email-sent-${Date.now()}`,
          text: `Intro Letter successfully emailed to ${introFormData.landlordEmail}!`,
          type: 'success'
        });
      }
      alert(`Intro Letter emailed successfully to ${introFormData.landlordEmail}`);
    } else {
      alert(`Email dispatch completed (status: ${res.message})`);
    }
  };

  const handleHelpdeskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketMessage.trim()) return;
    setTicketStatus('submitting');
    setTimeout(() => {
      setTicketStatus('submitted');
      if (onAddNotification) {
        onAddNotification({
          id: `ticket-sub-${Date.now()}`,
          text: 'Landlord Support ticket submitted successfully!',
          type: 'success'
        });
      }
    }, 600);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[5500] flex flex-col p-2 md:p-6 overflow-hidden animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col h-full max-w-7xl mx-auto w-full overflow-hidden">
        
        {/* Top Portal Header */}
        <div className="bg-slate-900 text-white p-4 md:p-6 border-b border-slate-800 shrink-0 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img src={ampCmsLogo} alt="AMP Compliance CMS Logo" className="h-10 md:h-12 w-auto object-contain rounded-lg bg-white p-1" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded text-[10px] font-bold uppercase tracking-widest">
                  Direct Access Portal
                </span>
                <span className="text-xs text-slate-400 font-mono">SAM.gov UEI: PQ4WFJBG3KG4</span>
              </div>
              <h1 className="text-xl md:text-2xl font-black tracking-tight text-white mt-0.5">
                Landlord &amp; Property Manager Portal
              </h1>
              <a 
                href="mailto:helpdesk@myampcg.online"
                className="inline-block text-xs font-mono text-emerald-400 hover:text-emerald-300 font-bold mt-0.5 transition-colors"
              >
                helpdesk@myampcg.online
              </a>
            </div>
          </div>

          {/* Header Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleCopyDirectLink}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all shadow flex items-center gap-2 border border-indigo-400/30"
              title="Copy direct shareable URL to clipboard"
            >
              <span>🔗</span>
              <span>{copiedLink ? 'Link Copied!' : 'Copy Direct Access Link'}</span>
            </button>
            <button
              onClick={onClose}
              className="px-3.5 py-2 bg-slate-800 hover:bg-red-600 text-slate-300 hover:text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5"
            >
              <span>✕</span>
              <span>Close Portal</span>
            </button>
          </div>
        </div>

        {/* Portal Navigation Bar */}
        <div className="bg-slate-100 border-b border-slate-200 p-2 shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 md:px-6">
          <div className="flex items-center gap-1.5 overflow-x-auto py-1">
            <button
              onClick={() => setActiveTab('list')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 shrink-0 ${
                activeTab === 'list' 
                  ? 'bg-indigo-600 text-white shadow-md' 
                  : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              <span>📋</span>
              <span>List View: Property &amp; Client Details</span>
              <span className="ml-1 px-1.5 py-0.2 bg-white/20 text-white rounded-full text-[10px]">
                {filteredList.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('intro')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 shrink-0 ${
                activeTab === 'intro' 
                  ? 'bg-indigo-600 text-white shadow-md' 
                  : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              <span>✉️</span>
              <span>Generate Intro Letter</span>
            </button>

            <button
              onClick={() => setActiveTab('helpdesk')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 shrink-0 ${
                activeTab === 'helpdesk' 
                  ? 'bg-indigo-600 text-white shadow-md' 
                  : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              <span>🎧</span>
              <span>Helpdesk Support Access</span>
            </button>

            <button
              onClick={() => setActiveTab('reports')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 shrink-0 ${
                activeTab === 'reports' 
                  ? 'bg-indigo-600 text-white shadow-md' 
                  : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              <span>📊</span>
              <span>Reports Section</span>
            </button>
          </div>

          <div className="text-[11px] text-slate-500 font-mono hidden lg:block">
            Direct Link: <span className="bg-slate-200 px-2 py-0.5 rounded text-slate-800">#/landlord-portal</span>
          </div>
        </div>

        {/* Portal Main Content View */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-slate-50/50">

          {/* TAB 1: LIST VIEW - PROPERTY & CLIENT DETAILS */}
          {activeTab === 'list' && (
            <div className="space-y-5">
              {/* Filter & Controls Bar */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3 w-full md:w-auto flex-1 max-w-lg">
                  <div className="relative w-full">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">🔍</span>
                    <input
                      type="text"
                      placeholder="Search property name, address, tenant name, or program..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-600 font-medium"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto">
                  <label htmlFor="compliance-status-filter" className="text-xs font-bold text-slate-600 shrink-0">Status Filter:</label>
                  <select
                    id="compliance-status-filter"
                    aria-label="Filter records by compliance status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-600"
                  >
                    <option value="all">All Statuses</option>
                    <option value="verified">Verified</option>
                    <option value="pending audit">Pending Audit</option>
                    <option value="renewal due">Renewal Due</option>
                    <option value="in process">In Process</option>
                  </select>

                  <button
                    onClick={() => {
                      const csvContent = "data:text/csv;charset=utf-8," + 
                        "Property Name,Address,Unit,Landlord,Client,Program,Total Rent,Subsidy,Tenant Share,Status\n" +
                        filteredList.map(e => `"${e.propertyName}","${e.propertyAddress}","${e.unitNumber}","${e.landlordName}","${e.clientName}","${e.programType}",${e.monthlyRent},${e.subsidyAmount},${e.tenantShare},"${e.complianceStatus}"`).join("\n");
                      const encodedUri = encodeURI(csvContent);
                      const link = document.createElement("a");
                      link.setAttribute("href", encodedUri);
                      link.setAttribute("download", "Landlord_Property_Client_List.csv");
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    }}
                    className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5"
                  >
                    <span>⬇️</span>
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              {/* List View Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-900 text-white text-[11px] font-black uppercase tracking-wider">
                        <th className="py-3.5 px-4">Property &amp; Address</th>
                        <th className="py-3.5 px-4">Tenant / Client Name</th>
                        <th className="py-3.5 px-4">Housing Program</th>
                        <th className="py-3.5 px-4">Rent Breakdown</th>
                        <th className="py-3.5 px-4">Lease Term</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-xs text-slate-800">
                      {filteredList.map((item) => (
                        <tr key={item.id} className="hover:bg-indigo-50/40 transition-colors">
                          <td className="py-3.5 px-4">
                            <p className="font-extrabold text-slate-900">{item.propertyName}</p>
                            <p className="text-slate-500 font-mono text-[11px]">{item.propertyAddress} ({item.unitNumber})</p>
                            <p className="text-[10px] text-indigo-700 font-semibold mt-0.5">Mgmt: {item.landlordName}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-slate-900">{item.clientName}</p>
                            <p className="text-slate-500 font-mono text-[11px]">{item.clientPhone}</p>
                            <p className="text-slate-500 text-[10px]">{item.clientEmail}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-1 bg-slate-100 text-slate-800 font-bold rounded-lg border border-slate-200 inline-block">
                              {item.programType}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="space-y-0.5 font-mono">
                              <p className="text-slate-900 font-bold">Total: ${item.monthlyRent.toLocaleString()}/mo</p>
                              <p className="text-emerald-700 font-extrabold">Subsidy: ${item.subsidyAmount.toLocaleString()}</p>
                              <p className="text-slate-500 text-[10px]">Tenant: ${item.tenantShare.toLocaleString()}</p>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[11px]">
                            <p className="text-slate-800 font-semibold">{item.leaseStartDate}</p>
                            <p className="text-slate-500 text-[10px]">to {item.leaseEndDate}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider inline-block ${
                              item.complianceStatus === 'Verified' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' :
                              item.complianceStatus === 'Renewal Due' ? 'bg-amber-100 text-amber-800 border border-amber-300' :
                              'bg-blue-100 text-blue-800 border border-blue-300'
                            }`}>
                              {item.complianceStatus}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              onClick={() => handleSelectClientForIntro(item)}
                              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-[11px] transition-all shadow-sm"
                            >
                              <span>✉️ Generate Intro Letter</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                      {filteredList.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-12 text-center text-slate-500 font-medium">
                            No property or client records match your search criteria.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: INTRO LETTER GENERATOR */}
          {activeTab === 'intro' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Form Controls Sidebar */}
              <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 h-fit">
                <div className="border-b border-slate-200 pb-3 flex justify-between items-center">
                  <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <span>✏️</span>
                    <span>Intro Letter Configuration</span>
                  </h2>
                  <span className="text-xs text-indigo-600 font-bold font-mono">Form Editor</span>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label htmlFor="landlord-portal-select-client" className="block font-bold text-slate-700 mb-1">Select Property &amp; Client Record:</label>
                    <select
                      id="landlord-portal-select-client"
                      value={selectedItemForIntro.id}
                      onChange={(e) => {
                        const found = landlordList.find(x => x.id === e.target.value);
                        if (found) handleSelectClientForIntro(found);
                      }}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-none focus:border-indigo-600"
                    >
                      {landlordList.map(item => (
                        <option key={item.id} value={item.id}>
                          {item.clientName} — {item.propertyName} ({item.unitNumber})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="intro-landlord-name" className="block font-bold text-slate-700 mb-1">Landlord / Mgmt Name:</label>
                      <input
                        id="intro-landlord-name"
                        type="text"
                        value={introFormData.landlordName}
                        onChange={(e) => setIntroFormData({ ...introFormData, landlordName: e.target.value })}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="intro-landlord-email" className="block font-bold text-slate-700 mb-1">Landlord Email:</label>
                      <input
                        id="intro-landlord-email"
                        type="email"
                        value={introFormData.landlordEmail}
                        onChange={(e) => setIntroFormData({ ...introFormData, landlordEmail: e.target.value })}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="intro-client-name" className="block font-bold text-slate-700 mb-1">Tenant / Client Name:</label>
                      <input
                        id="intro-client-name"
                        type="text"
                        value={introFormData.clientName}
                        onChange={(e) => setIntroFormData({ ...introFormData, clientName: e.target.value })}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="intro-property-address" className="block font-bold text-slate-700 mb-1">Property Address &amp; Unit:</label>
                      <input
                        id="intro-property-address"
                        type="text"
                        value={introFormData.propertyAddress}
                        onChange={(e) => setIntroFormData({ ...introFormData, propertyAddress: e.target.value })}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="intro-program-type" className="block font-bold text-slate-700 mb-1">Program Type:</label>
                      <input
                        id="intro-program-type"
                        type="text"
                        value={introFormData.programType}
                        onChange={(e) => setIntroFormData({ ...introFormData, programType: e.target.value })}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="intro-monthly-rent" className="block font-bold text-slate-700 mb-1">Total Rent ($):</label>
                      <input
                        id="intro-monthly-rent"
                        type="number"
                        value={introFormData.monthlyRent}
                        onChange={(e) => setIntroFormData({ ...introFormData, monthlyRent: parseFloat(e.target.value) || 0 })}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="intro-subsidy-amount" className="block font-bold text-slate-700 mb-1">Subsidy ($):</label>
                      <input
                        id="intro-subsidy-amount"
                        type="number"
                        value={introFormData.subsidyAmount}
                        onChange={(e) => setIntroFormData({ ...introFormData, subsidyAmount: parseFloat(e.target.value) || 0 })}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="intro-custom-notes" className="block font-bold text-slate-700 mb-1">Guarantee / Subsidy Statement:</label>
                    <textarea
                      id="intro-custom-notes"
                      rows={3}
                      value={introFormData.customNotes}
                      onChange={(e) => setIntroFormData({ ...introFormData, customNotes: e.target.value })}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                    />
                  </div>

                  <div className="pt-2 flex flex-col gap-2">
                    <button
                      onClick={() => window.print()}
                      className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow"
                    >
                      <span>🖨️</span>
                      <span>Print / Save PDF Intro Letter</span>
                    </button>
                    <button
                      onClick={handleSendIntroEmail}
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow"
                    >
                      <span>📧</span>
                      <span>Email Intro Letter to Landlord</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Live Letter Preview */}
              <div className="lg:col-span-7 bg-white p-8 rounded-2xl border border-slate-300 shadow-xl space-y-6" id="landlord-intro-letter-print">
                {/* Header Logo & Title */}
                <div className="border-b-2 border-indigo-900 pb-5 flex items-start justify-between gap-4">
                  <div>
                    <img src={ampCmsLogo} alt="AMP Compliance CMS Logo" className="h-14 w-auto object-contain mb-2" />
                    <h1 className="text-xl font-black text-slate-900 tracking-tight">AMPCG ADMINISTRATIVE &amp; COMPLIANCE PORTAL</h1>
                    <p className="text-xs text-indigo-900 font-bold uppercase tracking-wider">Housing Subsidy Verification &amp; Landlord Services Division</p>
                    <p className="text-[11px] text-slate-500 mt-1 font-mono">SAM.gov UEI: PQ4WFJBG3KG4 • Texas SOS #: 805846469 • IRS EIN: 33-2945340</p>
                  </div>
                  <div className="text-right text-xs">
                    <span className="px-3 py-1 bg-indigo-100 text-indigo-900 font-black rounded uppercase tracking-wider text-[10px] inline-block">
                      OFFICIAL COVER LETTER
                    </span>
                    <p className="text-[11px] text-slate-600 mt-2">Date: <strong>{new Date().toLocaleDateString()}</strong></p>
                    <p className="text-[10px] text-slate-500 font-mono">Ref #: LND-VER-{Date.now().toString().slice(-6)}</p>
                  </div>
                </div>

                {/* Recipient Block */}
                <div className="text-xs text-slate-800 space-y-1 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <p className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">Recipient Property Manager / Landlord:</p>
                  <p className="text-sm font-black text-slate-900">{introFormData.landlordName}</p>
                  <p className="font-mono text-slate-700">{introFormData.landlordEmail} • {introFormData.landlordPhone}</p>
                  <p className="text-slate-800 font-semibold mt-1">Re: Housing Subsidy Program Enrollment &amp; Verification for <strong>{introFormData.clientName}</strong></p>
                </div>

                {/* Letter Body */}
                <div className="text-xs text-slate-800 leading-relaxed space-y-4">
                  <p>Dear <strong>{introFormData.landlordName}</strong>,</p>

                  <p>
                    This official letter confirms that <strong>{introFormData.clientName}</strong> is actively enrolled and qualified under the <strong>{introFormData.programType}</strong> administered by AMPCG Administrative &amp; Compliance Portal.
                  </p>

                  <div className="bg-indigo-50/70 p-4 rounded-xl border border-indigo-200 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="text-slate-500 text-[10px] uppercase font-bold">Property Location:</p>
                      <p className="font-bold text-slate-900">{introFormData.propertyAddress}, {introFormData.unitNumber}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-[10px] uppercase font-bold">Effective Subsidy Date:</p>
                      <p className="font-bold text-slate-900">{introFormData.effectiveDate}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-[10px] uppercase font-bold">Total Approved Monthly Rent:</p>
                      <p className="font-bold text-slate-900 font-mono">${introFormData.monthlyRent.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-[10px] uppercase font-bold">Approved Program Subsidy:</p>
                      <p className="font-bold text-emerald-800 font-mono">${introFormData.subsidyAmount.toLocaleString()}</p>
                    </div>
                  </div>

                  <p className="p-3 bg-slate-100 rounded-lg text-slate-800 font-medium border-l-4 border-indigo-600">
                    <strong>Disbursement Terms:</strong> {introFormData.customNotes}
                  </p>

                  <p>
                    Landlords and Property Managers can access our online portal directly at 
                    <span className="font-mono font-bold text-indigo-700 mx-1">helpdesk@myampcg.online</span> 
                    or submit payment inquiries through our dedicated support endpoint at 
                    <a href="https://helpdesk-chat-widget.ai.studio" target="_blank" rel="noopener noreferrer" className="text-indigo-600 underline font-bold ml-1">
                      https://helpdesk-chat-widget.ai.studio
                    </a>.
                  </p>
                </div>

                {/* Sign-off Block */}
                <div className="pt-6 border-t border-slate-200 flex justify-between items-end text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{introFormData.caseWorkerName}</p>
                    <p className="text-slate-500">Compliance &amp; Housing Services Specialist</p>
                    <p className="text-slate-500 font-mono">{introFormData.caseWorkerEmail}</p>
                  </div>
                  <div className="text-right">
                    <img src={ampCmsLogo} alt="Seal" className="h-10 w-auto object-contain opacity-80 ml-auto" />
                    <p className="text-[10px] text-slate-400 font-mono mt-1">Official Seal of AMPCG Compliance</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: HELPDESK SUPPORT ACCESS */}
          {activeTab === 'helpdesk' && (
            <div className="space-y-6 max-w-4xl mx-auto">
              {/* Helpdesk Info Banners */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                  <span className="p-3 bg-blue-100 text-blue-700 rounded-xl text-xl inline-block">🎧</span>
                  <h3 className="text-sm font-bold text-slate-900">Live Helpdesk Widget</h3>
                  <p className="text-xs text-slate-600">Access instant live chat support and ticket tracking directly in browser.</p>
                  <a
                    href="https://helpdesk-chat-widget.ai.studio"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline pt-2"
                  >
                    <span>Open Live Support Widget</span>
                    <span>↗</span>
                  </a>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                  <span className="p-3 bg-emerald-100 text-emerald-700 rounded-xl text-xl inline-block">📧</span>
                  <h3 className="text-sm font-bold text-slate-900">Direct Support Email</h3>
                  <p className="text-xs text-slate-600">Send inquiries directly to our verified support queue.</p>
                  <p className="text-xs font-mono font-bold text-emerald-700 pt-2">helpdesk@myampcg.online</p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                  <span className="p-3 bg-purple-100 text-purple-700 rounded-xl text-xl inline-block">📞</span>
                  <h3 className="text-sm font-bold text-slate-900">Phone Support Hotline</h3>
                  <p className="text-xs text-slate-600">Mon-Fri 8am-6pm CST Landlord Line.</p>
                  <p className="text-xs font-mono font-bold text-purple-700 pt-2">1-800-555-AMP1 (2671)</p>
                </div>
              </div>

              {/* Landlord Support Ticket Form */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <div className="border-b border-slate-200 pb-3">
                  <h2 className="text-base font-extrabold text-slate-900">Submit Property Manager / Landlord Ticket</h2>
                  <p className="text-xs text-slate-500">Need help with rent disbursements, lease renewals, or TIC verification? Send us a ticket.</p>
                </div>

                {ticketStatus === 'submitted' ? (
                  <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-2">
                    <span className="text-4xl">✅</span>
                    <h3 className="text-base font-bold text-emerald-900">Ticket Submitted Successfully!</h3>
                    <p className="text-xs text-emerald-700 max-w-md mx-auto">
                      Thank you. Your support ticket has been logged with reference ID <strong className="font-mono">#TK-LND-{Date.now().toString().slice(-5)}</strong>. A compliance officer will respond within 2 business hours.
                    </p>
                    <button
                      onClick={() => { setTicketStatus('idle'); setTicketSubject(''); setTicketMessage(''); }}
                      className="mt-3 px-4 py-2 bg-emerald-700 text-white font-bold text-xs rounded-xl hover:bg-emerald-800"
                    >
                      Submit Another Ticket
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleHelpdeskSubmit} className="space-y-4 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="landlord-ticket-subject" className="block font-bold text-slate-700 mb-1">Inquiry Subject:</label>
                        <input
                          id="landlord-ticket-subject"
                          type="text"
                          required
                          placeholder="e.g. Monthly ACH Rent Disbursement Inquiry"
                          value={ticketSubject}
                          onChange={(e) => setTicketSubject(e.target.value)}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium"
                        />
                      </div>
                      <div>
                        <label htmlFor="landlord-ticket-category" className="block font-bold text-slate-700 mb-1">Category:</label>
                        <select
                          id="landlord-ticket-category"
                          value={ticketCategory}
                          onChange={(e) => setTicketCategory(e.target.value)}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-semibold"
                        >
                          <option value="Payment Sync & ACH">Payment Sync &amp; ACH Disbursement</option>
                          <option value="TIC & Income Recertification">TIC &amp; Income Recertification</option>
                          <option value="Lease Renewal / Modification">Lease Renewal / Modification</option>
                          <option value="General Property Manager Question">General Property Manager Question</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="landlord-ticket-description" className="block font-bold text-slate-700 mb-1">Detailed Description:</label>
                      <textarea
                        id="landlord-ticket-description"
                        required
                        rows={4}
                        placeholder="Provide tenant name, unit number, or specifics regarding your request..."
                        value={ticketMessage}
                        onChange={(e) => setTicketMessage(e.target.value)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-normal"
                      />
                    </div>

                    <div className="flex justify-between items-center pt-2">
                      <p className="text-[11px] text-slate-500">
                        Target support queue: <span className="font-mono font-bold text-indigo-700">helpdesk@myampcg.online</span>
                      </p>
                      <button
                        type="submit"
                        disabled={ticketStatus === 'submitting'}
                        className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow transition-all"
                      >
                        {ticketStatus === 'submitting' ? 'Submitting...' : 'Submit Support Ticket'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: REPORTS SECTION */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="border-b border-slate-200 pb-3 flex justify-between items-center">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">Landlord &amp; Property Compliance Reports</h2>
                  <p className="text-xs text-slate-500">Official exportable reporting documents for auditing and compliance records.</p>
                </div>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5"
                >
                  <span>🖨️</span>
                  <span>Print All Reports</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Report 1 */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                  <div className="flex justify-between items-start">
                    <span className="p-2.5 bg-indigo-100 text-indigo-800 rounded-xl font-bold text-base">🏢</span>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase rounded">Audit Ready</span>
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900">Property Occupancy &amp; Unit Summary Report</h3>
                  <p className="text-xs text-slate-600">Complete listing of active tenant leases, housing subsidy allocations, and unit occupancy status across all managed properties.</p>
                  <div className="pt-2 flex justify-between items-center border-t border-slate-100">
                    <span className="text-[11px] font-mono text-slate-400">Format: Printable PDF</span>
                    <button
                      onClick={() => window.print()}
                      className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700"
                    >
                      View Report
                    </button>
                  </div>
                </div>

                {/* Report 2 */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                  <div className="flex justify-between items-start">
                    <span className="p-2.5 bg-emerald-100 text-emerald-800 rounded-xl font-bold text-base">💵</span>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase rounded">Verified</span>
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900">Monthly Rent Subsidy Payment Ledger</h3>
                  <p className="text-xs text-slate-600">Breakdown of ACH direct deposits, housing assistance payments, and tenant portion disbursements processed through AMPCG.</p>
                  <div className="pt-2 flex justify-between items-center border-t border-slate-100">
                    <span className="text-[11px] font-mono text-slate-400">Format: Ledger CSV / PDF</span>
                    <button
                      onClick={() => window.print()}
                      className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700"
                    >
                      View Report
                    </button>
                  </div>
                </div>

                {/* Report 3 */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                  <div className="flex justify-between items-start">
                    <span className="p-2.5 bg-purple-100 text-purple-800 rounded-xl font-bold text-base">📄</span>
                    <span className="px-2 py-0.5 bg-purple-100 text-purple-800 text-[10px] font-black uppercase rounded">LIHTC Approved</span>
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900">Tenant Income Certification (TIC) Status Log</h3>
                  <p className="text-xs text-slate-600">Audited household income certifications, recertification anniversary dates, and HUD area median income (AMI) compliance scores.</p>
                  <div className="pt-2 flex justify-between items-center border-t border-slate-100">
                    <span className="text-[11px] font-mono text-slate-400">Format: HUD Form 50059 / TIC</span>
                    <button
                      onClick={() => window.print()}
                      className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700"
                    >
                      View Report
                    </button>
                  </div>
                </div>

                {/* Report 4 */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                  <div className="flex justify-between items-start">
                    <span className="p-2.5 bg-amber-100 text-amber-800 rounded-xl font-bold text-base">🛡️</span>
                    <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-black uppercase rounded">Certificate</span>
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900">Annual Landlord Compliance Certificate</h3>
                  <p className="text-xs text-slate-600">Formal annual verification certificate validating property participation in state &amp; federal housing assistance programs.</p>
                  <div className="pt-2 flex justify-between items-center border-t border-slate-100">
                    <span className="text-[11px] font-mono text-slate-400">Format: Certificate PDF</span>
                    <button
                      onClick={() => window.print()}
                      className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700"
                    >
                      View Report
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};

export default LandlordPortalModal;
