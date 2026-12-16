import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, User, MapPin, Building, AlertTriangle, CheckCircle, RefreshCw, 
  AlertCircle, Calendar, FileText, Check, FileCheck2, FileSignature, Play, 
  X, SlidersHorizontal, GitCompare, Plus, Tag, Eye, CheckSquare, Square, 
  Printer, Download, Sparkles, FileSpreadsheet, Activity, Award 
} from 'lucide-react';
import { 
  clients, 
  updateClient, 
  updateDocumentStatus, 
  updateClientPrograms,
  addGeneratedDocumentToChecklist,
  toggleClientChecklistItem 
} from '../store';
import { Client, VerificationResult, ComplianceDocStatus } from '../types';
import { IntegrationService } from '../services/integrationService';
import { calculateClientScore } from '../utils/complianceScore';
import { CertificationProgressBar } from '../components/CertificationProgressBar';
import { OfficialTicDocument } from '../components/OfficialTicDocument';
import { ComplianceLifecycleProgressBar } from '../components/ComplianceLifecycleProgressBar';
import { ParticipationStatWidget } from '../components/ParticipationStatWidget';
import { triggerAutoBackupOnStatusChange } from '../services/backupService';
import { NoteDataDifferentialsPanel, UnifiedIntake } from '../weverify/components/CmsIntakeManager';

export function ClientDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [client, setClient] = useState<Client | null>(null);
  
  const [verifyingHUD, setVerifyingHUD] = useState(false);
  const [verifyingSAM, setVerifyingSAM] = useState(false);
  const [showCertificationModal, setShowCertificationModal] = useState(false);
  const [showOfficialTicModal, setShowOfficialTicModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [statusSelection, setStatusSelection] = useState<string>('approved');
  const [statusNote, setStatusNote] = useState<string>('');
  
  // Document generation & preview
  const [previewDocModal, setPreviewDocModal] = useState<{ title: string; contentHtml: string } | null>(null);
  const [standardChecklistState, setStandardChecklistState] = useState<Record<string, boolean>>({
    'doc-id': false,
    'doc-paystubs': false,
    'doc-bank': false,
    'doc-student': false,
    'doc-assets': false,
    'doc-lease': false,
    'doc-util': false
  });
  
  // Programs selection & adding
  const [showAddProgramInput, setShowAddProgramInput] = useState(false);
  const [newProgramName, setNewProgramName] = useState('');
  const [availablePrograms, setAvailablePrograms] = useState<string[]>([
    'LIHTC § 42',
    'HUD Section 8',
    'Tax-Exempt Bond (IRC § 142(d))',
    'HOME Investment Partnerships',
    'Housing Trust Fund (HTF)',
    'USDA Rural Development 515',
    'Emergency Housing Voucher (EHV)',
    'HOPWA Housing Assistance'
  ]);

  useEffect(() => {
    const found = clients.find(c => c.id === id);
    if (found) {
      setClient(found);
      setStatusSelection(found.status);
    }
  }, [id]);

  const unifiedClient = useMemo<UnifiedIntake | null>(() => {
    if (!client) return null;
    return {
      id: client.id,
      source: 'clients',
      applicantName: `${client.firstName} ${client.lastName}`.trim(),
      email: client.email || 'N/A',
      phone: client.phone || 'N/A',
      program: client.program || 'HUD Section 8',
      status: (client.status === 'over income' ? 'OVER_INCOME' : client.status.toUpperCase()) as any,
      date: client.createdAt || new Date().toISOString(),
      householdSize: client.householdSize,
      annualIncome: client.annualIncome,
      city: client.city,
      state: client.state,
      notes: client.complianceNotes,
      ticStatus: (client.ticStatus as any) || 'pending',
      ticCertification: client.ticCertification,
      raw: client
    };
  }, [client]);

  const handleStatusUpdateConfirm = () => {
    if (!client) return;
    updateClient(client.id, {
      status: statusSelection as any,
      complianceNotes: statusNote 
        ? `${statusNote} (Updated to ${statusSelection} on ${new Date().toLocaleString()})`
        : `Status modified to ${statusSelection}`
    });
    setClient(prev => prev ? { ...prev, status: statusSelection as any } : null);
    triggerAutoBackupOnStatusChange(`${client.firstName} ${client.lastName}`, statusSelection);
    setShowStatusModal(false);
    setStatusNote('');
  };

  if (!client) {
    return <div className="p-8 text-center text-slate-500">Client not found</div>;
  }

  const runSAMVerification = async () => {
    setVerifyingSAM(true);
    try {
      const result = await IntegrationService.verifySAM(client);
      const updatedClient = { ...client, samVerification: result };
      updateStatusIfComplete(updatedClient);
    } finally {
      setVerifyingSAM(false);
    }
  };

  const runHUDVerification = async () => {
    setVerifyingHUD(true);
    try {
      const result = await IntegrationService.verifyHUD(client);
      const updatedClient = { ...client, hudVerification: result };
      updateStatusIfComplete(updatedClient);
    } finally {
      setVerifyingHUD(false);
    }
  };

  const updateStatusIfComplete = (updatedData: Client) => {
    if (updatedData.samVerification && updatedData.hudVerification) {
      if (updatedData.samVerification.status === 'passed' && updatedData.hudVerification.status === 'passed') {
        updatedData.status = 'approved';
      } else if (updatedData.samVerification.status === 'failed' || updatedData.hudVerification.status === 'failed') {
        updatedData.status = 'denied';
      } else {
        updatedData.status = 'needs_review';
      }
    }
    updateClient(updatedData.id, updatedData);
    setClient(updatedData);
  };

  const handleToggleStandardCheck = (docId: string) => {
    setStandardChecklistState(prev => ({
      ...prev,
      [docId]: !prev[docId]
    }));
  };

  const handleToggleGeneratedDoc = (itemId: string) => {
    if (!client) return;
    toggleClientChecklistItem(client.id, itemId);
    const updated = clients.find(c => c.id === client.id);
    if (updated) setClient({ ...updated });
  };

  const handleGenerateVerificationForm = (title: string) => {
    if (!client) return;
    const dateStr = new Date().toLocaleDateString();
    const timeStr = new Date().toLocaleTimeString();

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${title} - ${client.firstName} ${client.lastName}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 30px; color: #1e293b; background: #fff; }
          .header { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 20px; }
          .title { font-size: 20px; font-weight: bold; color: #0f172a; text-transform: uppercase; }
          .meta { font-size: 11px; color: #64748b; margin-top: 4px; font-weight: bold; }
          .box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 16px; margin-bottom: 16px; }
          .row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px; }
          .label { font-weight: 600; color: #475569; }
          .val { font-weight: bold; color: #0f172a; }
          .sig-box { margin-top: 30px; border-top: 1px dashed #94a3b8; padding-top: 16px; display: flex; justify-content: space-between; }
          .notice { font-size: 10px; color: #64748b; background: #f8fafc; padding: 10px; border-radius: 4px; border: 1px solid #e2e8f0; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">${title}</div>
          <div class="meta">OFFICIAL REGULATORY COMPLIANCE VERIFICATION • GENERATED: ${dateStr} at ${timeStr}</div>
        </div>
        <div class="box">
          <div class="row"><span class="label">Applicant / Tenant:</span><span class="val">${client.firstName} ${client.lastName}</span></div>
          <div class="row"><span class="label">Client ID:</span><span class="val">${client.id}</span></div>
          <div class="row"><span class="label">Unit Number:</span><span class="val">${client.unitNumber || 'Unit 402-B'}</span></div>
          <div class="row"><span class="label">Program(s):</span><span class="val">${(client.programs || [client.program || 'HUD / LIHTC']).join(', ')}</span></div>
          <div class="row"><span class="label">Household Size:</span><span class="val">${client.householdSize} Member(s)</span></div>
          <div class="row"><span class="label">Annual Household Income:</span><span class="val">$${client.annualIncome?.toLocaleString()}</span></div>
        </div>
        <div class="box">
          <h4 style="margin: 0 0 10px 0; font-size: 13px; text-transform: uppercase; color: #0f172a;">Verification Statement &amp; Program Certification</h4>
          <p style="font-size: 12px; line-height: 1.6; color: #334155;">
            This official verification schedule is executed in full compliance with HUD Handbook 4350.3 REV-1 and Section 42 of the Internal Revenue Code. The information certified herein is utilized exclusively for determining household program eligibility, subsidy determination, and low-income tax credit compliance.
          </p>
        </div>
        <div class="sig-box">
          <div>
            <div style="width: 220px; border-bottom: 1px solid #000; height: 35px;"></div>
            <div style="font-size: 11px; margin-top: 4px; font-weight: bold;">Authorized Verifier / Employer Signature</div>
            <div style="font-size: 10px; color: #64748b;">Date: ________________________</div>
          </div>
          <div>
            <div style="width: 220px; border-bottom: 1px solid #000; height: 35px;"></div>
            <div style="font-size: 11px; margin-top: 4px; font-weight: bold;">Compliance Officer Audit Sign-off</div>
            <div style="font-size: 10px; color: #64748b;">Date: ${dateStr}</div>
          </div>
        </div>
        <div class="notice" style="margin-top: 24px;">
          Title 18, Section 1001 of the U.S. Code makes it a criminal offense to make willful false statements or misrepresentations to any department or agency of the United States as to any matter within its jurisdiction.
        </div>
      </body>
      </html>
    `;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const blobUrl = URL.createObjectURL(blob);

    addGeneratedDocumentToChecklist(client.id, {
      label: title,
      category: 'Generated Verification Forms',
      requirement: `Executed ${title} required for compliance checklist`,
      generatedDate: dateStr,
      fileBlobUrl: blobUrl,
      notes: `Generated on ${dateStr} at ${timeStr}. Unselected by default - select upon form completion.`
    });

    const updated = clients.find(c => c.id === client.id);
    if (updated) setClient({ ...updated });

    setPreviewDocModal({
      title,
      contentHtml: htmlContent
    });
  };

  const ResultCard = ({ title, type, result, loading, onRun }: { title: string, type: 'HUD' | 'SAM', result?: VerificationResult, loading: boolean, onRun: () => void }) => {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-slate-600" />
            <h3 className="font-semibold text-slate-800">{title}</h3>
          </div>
          <button 
            onClick={onRun} 
            disabled={loading || result?.status === 'passed'}
            className="text-xs px-3 py-1.5 bg-white border border-slate-300 rounded shadow-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 flex items-center"
          >
            {loading ? <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> : null}
            {loading ? 'Verifying...' : result ? 'Run Again' : 'Run Verification'}
          </button>
        </div>
        <div className="p-5">
          {!result && !loading && (
            <div className="text-center py-6 text-slate-500 text-sm">
              Verification not yet performed.
            </div>
          )}
          {loading && (
             <div className="text-center py-6 text-blue-600 text-sm flex flex-col items-center">
               <RefreshCw className="w-6 h-6 animate-spin mb-2" />
               Connecting to {type} integration...
             </div>
          )}
          {result && !loading && (
            <div className="space-y-4">
              <div className="flex items-center">
                {result.status === 'passed' ? <CheckCircle className="w-6 h-6 text-emerald-500 mr-2" /> :
                 result.status === 'failed' ? <AlertCircle className="w-6 h-6 text-red-500 mr-2" /> :
                 <AlertTriangle className="w-6 h-6 text-amber-500 mr-2" />}
                <span className={`font-semibold ${
                  result.status === 'passed' ? 'text-emerald-700' :
                  result.status === 'failed' ? 'text-red-700' : 'text-amber-700'
                }`}>
                  {result.status.toUpperCase()}
                </span>
              </div>
              <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100">{result.details}</p>
              <div className="text-xs text-slate-500 grid grid-cols-2 gap-2 mt-2">
                <div><span className="font-medium">Ref ID:</span> {result.referenceId}</div>
                <div><span className="font-medium">Date:</span> {new Date(result.verifiedAt).toLocaleString()}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Profile Header with Participation Stat in Upper Right Corner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <button onClick={() => navigate('/clients')} className="text-sm text-blue-600 hover:underline mb-2 inline-block">&larr; Back to Roster</button>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center">
            {client.firstName} {client.lastName}
            {client.unitNumber && (
              <span className="ml-3 text-xs font-bold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                {client.unitNumber}
              </span>
            )}
          </h1>
          <p className="text-slate-500 mt-1">Client ID: {client.id} • Applied {new Date(client.createdAt).toLocaleDateString()}</p>
        </div>

        {/* Upper Right Corner of Profile: Participation Stat & Quick Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <ParticipationStatWidget client={client} variant="header-badge" />

          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold capitalize border
              ${(client.status === 'over income' || (client.status as any) === 'over_income') ? 'bg-rose-100 text-rose-800 border-rose-300' :
                client.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 
                client.status === 'pending' ? 'bg-amber-50 text-amber-700 border-amber-200' : 
                client.status === 'needs_review' ? 'bg-purple-50 text-purple-700 border-purple-200' : 
                'bg-red-50 text-red-700 border-red-200'}`}>
              Status: {client.status.replace('_', ' ')}
            </span>

            <button
              onClick={() => setShowStatusModal(true)}
              className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-bold flex items-center transition-colors shadow-xs"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 mr-1" />
              Modify Status
            </button>

            <button
              onClick={() => setShowOfficialTicModal(true)}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-teal-300 rounded-lg text-xs font-bold flex items-center transition-colors shadow-xs"
            >
              <FileText className="w-3.5 h-3.5 mr-1 text-teal-400" />
              View Official TIC
            </button>
          </div>
        </div>
      </div>

      {/* Progress Bar Detailing: 1. Required Items, 2. Action Submitted to Compliance, 3. Approval / Denial */}
      <ComplianceLifecycleProgressBar 
        client={client}
        onRefresh={() => {
          const fresh = clients.find(c => c.id === id);
          if (fresh) setClient(fresh);
        }}
        onLaunchTicModal={() => setShowCertificationModal(true)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Profile Card with Participation Stat in Upper Right Corner */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 relative">
            <div className="flex items-start justify-between mb-4 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-800">Profile Data</h2>
                <p className="text-[11px] text-slate-400">Demographic &amp; Household Registry</p>
              </div>
              {/* Participation stat in upper right corner of profile */}
              <ParticipationStatWidget client={client} variant="card-corner" />
            </div>
            <div className="space-y-4">
              <div className="flex items-start">
                <User className="w-4 h-4 mt-0.5 text-slate-400 mr-3" />
                <div>
                  <p className="text-xs font-medium text-slate-500">SSN (Last 4)</p>
                  <p className="text-sm font-semibold text-slate-900">***-**-{client.ssnLast4}</p>
                </div>
              </div>
              <div className="flex items-start">
                <Calendar className="w-4 h-4 mt-0.5 text-slate-400 mr-3" />
                <div>
                  <p className="text-xs font-medium text-slate-500">Date of Birth</p>
                  <p className="text-sm font-semibold text-slate-900">{client.dob}</p>
                </div>
              </div>
              <div className="flex items-start">
                <MapPin className="w-4 h-4 mt-0.5 text-slate-400 mr-3" />
                <div>
                  <p className="text-xs font-medium text-slate-500">Address</p>
                  <p className="text-sm font-semibold text-slate-900">{client.address}</p>
                  <p className="text-sm text-slate-600">{client.city}, {client.state} {client.zip}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-4 border-b border-slate-100 pb-2">Financial Summary</h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border border-slate-100">
                <div className="flex items-center">
                  <Building className="w-4 h-4 text-slate-500 mr-2" />
                  <span className="text-sm text-slate-700">Household Size</span>
                </div>
                <span className="font-bold text-slate-900">{client.householdSize}</span>
              </div>
              <div className="flex justify-between items-center bg-blue-50/50 p-3 rounded-lg border border-blue-100">
                <div className="flex items-center">
                  <span className="text-sm text-blue-800 font-medium">Annual Income</span>
                </div>
                <span className="font-bold text-blue-900">${client.annualIncome.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Verifications & Compliance Documents */}
        <div className="lg:col-span-2 space-y-6">
          {/* Required Compliance Documents: TIC and W-9 */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                <h3 className="font-semibold text-slate-800">Required Compliance Documents</h3>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-xs text-slate-500 font-medium">Readiness Score:</span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  calculateClientScore(client) >= 80 ? 'bg-emerald-100 text-emerald-800' :
                  calculateClientScore(client) >= 50 ? 'bg-amber-100 text-amber-800' :
                  'bg-rose-100 text-rose-800'
                }`}>
                  {calculateClientScore(client)}%
                </span>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {/* Certification Documents: Program Selection & Addition */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                  <div>
                    <div className="flex items-center space-x-1.5">
                      <Tag className="w-4 h-4 text-indigo-600" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                        Certification Documents: Regulatory Programs
                      </h4>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Select compliance programs or add custom programs to be certified for this client file.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAddProgramInput(!showAddProgramInput)}
                    className="px-2.5 py-1 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-lg flex items-center self-start sm:self-auto transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1 text-teal-600" />
                    <span>{showAddProgramInput ? 'Cancel' : 'Add Program'}</span>
                  </button>
                </div>

                {showAddProgramInput && (
                  <div className="p-2.5 bg-white rounded-lg border border-teal-300 shadow-xs flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      placeholder="Enter custom program name (e.g. State Housing Tax Credit, Inclusionary Housing)..."
                      value={newProgramName}
                      onChange={(e) => setNewProgramName(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded text-xs text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const trimmed = newProgramName.trim();
                        if (!trimmed) return;
                        if (!availablePrograms.includes(trimmed)) {
                          setAvailablePrograms(prev => [...prev, trimmed]);
                        }
                        const current = client.programs || (client.program ? [client.program] : []);
                        if (!current.includes(trimmed)) {
                          const updated = [...current, trimmed];
                          updateClientPrograms(client.id, updated);
                          setClient(prev => prev ? { ...prev, programs: updated, program: updated[0] } : null);
                        }
                        setNewProgramName('');
                        setShowAddProgramInput(false);
                      }}
                      className="px-3 py-1.5 bg-teal-600 text-white text-xs font-bold rounded"
                    >
                      Add &amp; Select
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {availablePrograms.map(prog => {
                    const currentPrograms = client.programs || (client.program ? [client.program] : []);
                    const isSelected = currentPrograms.includes(prog);
                    return (
                      <button
                        key={prog}
                        type="button"
                        onClick={() => {
                          const next = isSelected 
                            ? currentPrograms.filter(p => p !== prog)
                            : [...currentPrograms, prog];
                          updateClientPrograms(client.id, next);
                          setClient(prev => prev ? { ...prev, programs: next, program: next[0] || '' } : null);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center space-x-1 ${
                          isSelected 
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {isSelected ? <Check className="w-3 h-3 text-white" /> : <Plus className="w-3 h-3 text-slate-400" />}
                        <span>{prog}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Generate Verification & Compliance Forms Toolbar */}
              <div className="p-4 rounded-xl border border-teal-200 bg-gradient-to-r from-teal-50/70 via-indigo-50/40 to-slate-50 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1.5">
                    <Sparkles className="w-4 h-4 text-teal-600" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                      Generate Verification &amp; Compliance Forms
                    </h4>
                  </div>
                  <span className="text-[10px] font-bold text-teal-700 bg-teal-100/70 px-2 py-0.5 rounded-full">
                    Auto-Appends to Checklist Below
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Select a required form to generate. Generated forms appear under the document checklist with the generation timestamp, unselected by default, ready to be checked off upon execution.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  {[
                    { label: 'Employment Verification Form', desc: 'EV-100 Wage Schedule' },
                    { label: 'Asset / Bank Verification Form', desc: 'BV-200 Account Balance' },
                    { label: 'Under $5,000 Asset Self-Cert', desc: 'HUD Under $5K Exemption' },
                    { label: 'Student Status Affidavit', desc: 'IRC § 42(i)(3)(D)' },
                    { label: 'Zero Income Certification', desc: 'Affidavit of Non-Employment' },
                    { label: 'Form W-9 Request Form', desc: 'Taxpayer ID Certification' }
                  ].map((frm) => (
                    <button
                      key={frm.label}
                      type="button"
                      onClick={() => handleGenerateVerificationForm(frm.label)}
                      className="p-2.5 bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-300 rounded-lg text-left transition-all group shadow-2xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 group-hover:text-teal-700 truncate">
                          + {frm.label.replace(' Form', '')}
                        </span>
                        <FileText className="w-3.5 h-3.5 text-slate-400 group-hover:text-teal-600 shrink-0 ml-1" />
                      </div>
                      <span className="text-[10px] text-slate-400 block mt-0.5">{frm.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Document Checklist Items (Unselected by default; alternating highlights; includes generated documents) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center space-x-1.5">
                    <FileCheck2 className="w-4 h-4 text-blue-600" />
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                      Required Document Checklist
                    </h4>
                  </div>
                  <span className="text-[11px] text-slate-500 font-medium">
                    Unselected by default • Check off upon completion
                  </span>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200 shadow-2xs">
                  {/* Item 1: TIC */}
                  <div className="p-3.5 bg-white hover:bg-slate-50 flex items-center justify-between gap-3 transition-colors">
                    <div className="flex items-center space-x-3">
                      <button
                        type="button"
                        onClick={() => {
                          const nextStatus = client.ticStatus === 'verified' ? 'pending' : 'verified';
                          updateDocumentStatus(client.id, 'TIC', nextStatus, nextStatus === 'verified' ? 'Verified by auditor' : 'Pending review');
                          setClient(prev => prev ? { ...prev, ticStatus: nextStatus } : null);
                        }}
                        className="text-slate-400 hover:text-indigo-600 focus:outline-hidden"
                      >
                        {client.ticStatus === 'verified' ? (
                          <CheckSquare className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <Square className="w-5 h-5 text-slate-300 hover:text-slate-400" />
                        )}
                      </button>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-xs text-slate-900">Tenant Income Certification (TIC)</span>
                          <span className="text-[10px] font-black uppercase px-2 py-0.2 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                            Required Core
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Section 42 &amp; HUD income qualification schedule and certification of household eligibility.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setShowOfficialTicModal(true)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg flex items-center transition-colors"
                        title="View TIC temporary blob preview"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1 text-blue-600" />
                        <span>Inspect (Blob)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCertificationModal(true)}
                        className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg flex items-center transition-colors"
                      >
                        <Play className="w-3 h-3 mr-1 text-teal-400 fill-teal-400" />
                        <span>Audit Engine</span>
                      </button>
                    </div>
                  </div>

                  {/* Item 2: Form W-9 */}
                  <div className="p-3.5 bg-slate-50/70 hover:bg-slate-100 flex items-center justify-between gap-3 transition-colors">
                    <div className="flex items-center space-x-3">
                      <button
                        type="button"
                        onClick={() => {
                          const nextStatus = client.w9Status === 'verified' ? 'missing' : 'verified';
                          updateDocumentStatus(client.id, 'W-9', nextStatus, nextStatus === 'verified' ? 'TIN verified' : 'Unselected / missing');
                          setClient(prev => prev ? { ...prev, w9Status: nextStatus } : null);
                        }}
                        className="text-slate-400 hover:text-indigo-600 focus:outline-hidden"
                      >
                        {client.w9Status === 'verified' ? (
                          <CheckSquare className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <Square className="w-5 h-5 text-slate-300 hover:text-slate-400" />
                        )}
                      </button>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-xs text-slate-900">IRS Form W-9</span>
                          <span className="text-[10px] font-black uppercase px-2 py-0.2 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                            Required Core
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Request for Taxpayer Identification Number and Certification signed by head of household.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 shrink-0">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        client.w9Status === 'verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                      }`}>
                        {client.w9Status === 'verified' ? 'Verified' : 'Pending Selection'}
                      </span>
                    </div>
                  </div>

                  {/* Standard Checklist Items (Unselected by default; alternating highlights) */}
                  {[
                    { id: 'doc-id', label: 'Government-Issued Photo ID', req: 'Valid Driver License, State ID, or Passport for all adult household members' },
                    { id: 'doc-paystubs', label: '3 Consecutive Recent Paystubs / Income Records', req: 'Consecutive pay stubs reflecting gross pay, YTD earnings, and employer frequency' },
                    { id: 'doc-bank', label: '6 Months Bank Checking / Savings Statements', req: 'Complete monthly account statements showing average balances and transaction history' },
                    { id: 'doc-student', label: 'Student Status Affidavit & Verification', req: 'IRC § 42 full-time student exception certification (married, single parent, TANF, WIOA)' },
                    { id: 'doc-assets', label: 'Under $5,000 Asset Self-Certification', req: 'HUD Handbook 4350.3 Exhibit 5-2 asset declaration form' },
                    { id: 'doc-lease', label: 'Executed Lease Agreement & Rent Roll Schedule', req: 'Current signed tenant lease agreement and utility allowance schedule' },
                    { id: 'doc-util', label: 'Utility Allowance Schedule Verification', req: 'Local PHA or agency utility allowance documentation' }
                  ].map((doc, idx) => {
                    const isChecked = !!standardChecklistState[doc.id];
                    const isEven = idx % 2 === 0;
                    return (
                      <div 
                        key={doc.id}
                        className={`p-3.5 flex items-center justify-between gap-3 transition-colors ${
                          isEven ? 'bg-white hover:bg-slate-50' : 'bg-slate-50/70 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <button
                            type="button"
                            onClick={() => handleToggleStandardCheck(doc.id)}
                            className="text-slate-400 hover:text-indigo-600 focus:outline-hidden"
                          >
                            {isChecked ? (
                              <CheckSquare className="w-5 h-5 text-emerald-600" />
                            ) : (
                              <Square className="w-5 h-5 text-slate-300 hover:text-slate-400" />
                            )}
                          </button>
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-xs text-slate-900">{doc.label}</span>
                              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                Required
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">{doc.req}</p>
                          </div>
                        </div>
                        <div className="shrink-0">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            isChecked ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {isChecked ? 'Verified' : 'Unselected'}
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {/* Dynamically Generated Verification Documents with Generated Date Badge */}
                  {(client.generatedChecklistItems || []).map((genDoc: any, gIdx: number) => {
                    const isChecked = !!genDoc.passed;
                    const isEven = (gIdx + 7) % 2 === 0;
                    return (
                      <div 
                        key={genDoc.id || gIdx}
                        className={`p-3.5 flex items-center justify-between gap-3 border-l-4 border-l-teal-500 transition-colors ${
                          isEven ? 'bg-white hover:bg-teal-50/30' : 'bg-teal-50/40 hover:bg-teal-50/70'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <button
                            type="button"
                            onClick={() => handleToggleGeneratedDoc(genDoc.id)}
                            className="text-slate-400 hover:text-teal-600 focus:outline-hidden"
                          >
                            {isChecked ? (
                              <CheckSquare className="w-5 h-5 text-emerald-600" />
                            ) : (
                              <Square className="w-5 h-5 text-teal-400 hover:text-teal-500" />
                            )}
                          </button>
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-xs text-slate-900">{genDoc.label}</span>
                              {/* Display Generated Date Badge */}
                              <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-teal-100 text-teal-800 border border-teal-300 flex items-center space-x-1">
                                <Clock className="w-3 h-3 text-teal-600" />
                                <span>Generated: {genDoc.generatedDate || new Date().toLocaleDateString()}</span>
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 mt-0.5">
                              {genDoc.notes || genDoc.requirement || 'Generated compliance verification document. Select upon completion of form.'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              handleGenerateVerificationForm(genDoc.label);
                            }}
                            className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold rounded-lg flex items-center transition-colors shadow-2xs"
                            title="Inspect generated form temporary blob"
                          >
                            <Eye className="w-3.5 h-3.5 mr-1 text-teal-600" />
                            <span>Inspect (Blob)</span>
                          </button>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            isChecked ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {isChecked ? 'Completed' : 'Pending Selection'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <ResultCard 
            title="SAM.gov Exclusion Verification" 
            type="SAM"
            result={client.samVerification} 
            loading={verifyingSAM} 
            onRun={runSAMVerification} 
          />
          
          <ResultCard 
            title="HUD.gov Eligibility Assessment" 
            type="HUD"
            result={client.hudVerification} 
            loading={verifyingHUD} 
            onRun={runHUDVerification} 
          />

          {unifiedClient && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden p-6">
              <NoteDataDifferentialsPanel intake={unifiedClient} />
            </div>
          )}

          <div className="bg-slate-900 rounded-xl p-6 text-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold text-lg">Final TIC Certification Action</h3>
              <p className="text-slate-400 text-sm mt-1 max-w-md">
                Launch the multi-step Tenant Income Certification progress bar, execute file review, and evaluate household LIHTC limits.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button 
                onClick={() => setShowOfficialTicModal(true)}
                className="px-4 py-2.5 bg-slate-800 text-teal-300 border border-slate-700 font-bold rounded-lg hover:bg-slate-700 transition-all flex items-center space-x-2 text-xs"
              >
                <FileText className="w-4 h-4 text-teal-400" />
                <span>View Official TIC</span>
              </button>
              <button 
                onClick={() => setShowCertificationModal(true)}
                className="px-5 py-2.5 bg-teal-500 text-slate-950 font-bold rounded-lg shadow-lg hover:bg-teal-400 transition-all flex items-center space-x-2 text-xs uppercase tracking-wider"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                <span>Launch TIC Progress Engine</span>
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Certification Progress Modal */}
      {showCertificationModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="max-w-4xl w-full my-8">
            <CertificationProgressBar
              client={client}
              onClose={() => setShowCertificationModal(false)}
              onStatusUpdated={(newStatus) => {
                setClient(prev => prev ? { ...prev, status: newStatus as any } : null);
              }}
            />
          </div>
        </div>
      )}

      {/* Official Form TIC Modal */}
      {showOfficialTicModal && (
        <OfficialTicDocument
          client={client}
          onClose={() => setShowOfficialTicModal(false)}
        />
      )}

      {/* Status Modification Modal */}
      {showStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 p-6 animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowStatusModal(false)}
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
                <p className="text-xs text-slate-500">{client.firstName} {client.lastName} ({client.id})</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Select New Disposition Status:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['approved', 'over income', 'needs_review', 'pending', 'denied'] as const).map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusSelection(st)}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-left flex items-center justify-between ${
                        statusSelection === st
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-500/20'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{st.replace('_', ' ').toUpperCase()}</span>
                      {statusSelection === st && <Check className="w-4 h-4 text-indigo-600" />}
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
                  placeholder="e.g., Status updated per annual recertification and Section 42 income threshold assessment."
                  rows={3}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowStatusModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleStatusUpdateConfirm}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition-colors"
                >
                  Save Status
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Temporary Blob Document Preview Modal (No email, print/save only) */}
      {previewDocModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <FileText className="w-4 h-4 text-teal-400" />
                <h3 className="font-bold text-sm tracking-tight">{previewDocModal.title} (Temporary Blob Preview)</h3>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    const iframe = document.getElementById('temp-blob-iframe') as HTMLIFrameElement;
                    if (iframe && iframe.contentWindow) {
                      iframe.contentWindow.print();
                    }
                  }}
                  className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-teal-300 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-colors border border-slate-700"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / Save</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDocModal(null)}
                  className="text-slate-400 hover:text-white text-base font-bold px-2 py-0.5 rounded"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 bg-slate-100">
              <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden min-h-[500px]">
                <iframe
                  id="temp-blob-iframe"
                  srcDoc={previewDocModal.contentHtml}
                  title="Document Preview"
                  className="w-full h-[520px] border-0"
                />
              </div>
            </div>

            <div className="px-6 py-3 bg-white border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>Security Note: Rendered via temporary memory blob. Form has been appended to checklist below.</span>
              <button
                type="button"
                onClick={() => setPreviewDocModal(null)}
                className="px-4 py-1.5 bg-slate-900 text-white font-bold rounded-lg hover:bg-slate-800 transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
