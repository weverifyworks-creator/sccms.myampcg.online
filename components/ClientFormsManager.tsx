
import React, { useState, useMemo } from 'react';
import { ClientFormTemplate, FormSubmission, User } from '../types';
import LandlordLetterCompilerModal from './LandlordLetterCompilerModal';

interface ClientFormsManagerProps {
  onClose: () => void;
  templates: ClientFormTemplate[];
  submissions: FormSubmission[];
  onUpdateTemplates: (templates: ClientFormTemplate[]) => void;
  onAddSubmission: (submission: FormSubmission) => void;
  onUpdateSubmission: (submission: FormSubmission) => void;
  onSendForm: (templateId: string, clientEmail: string, clientName: string, customSubject?: string, customBody?: string) => void;
  onOpenAgencyProof?: () => void;
  onOpenLandlordPortal?: () => void;
}

const ClientFormsManager: React.FC<ClientFormsManagerProps> = ({
  onClose,
  templates,
  submissions,
  onUpdateTemplates,
  onAddSubmission,
  onUpdateSubmission,
  onSendForm,
  onOpenAgencyProof,
  onOpenLandlordPortal
}) => {
  const [activeTab, setActiveTab ] = useState<'templates' | 'submissions'>('templates');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSubmission, setSelectedSubmission] = useState<FormSubmission | null>(null);

  // Send Modals State
  const [sendingTemplate, setSendingTemplate] = useState<ClientFormTemplate | null>(null);
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [customFormUrl, setCustomFormUrl] = useState('');
  const [agentName, setAgentName] = useState('A.M.L. Penn');
  const [agentEmpId, setAgentEmpId] = useState('ADMIN-01');

  // Edit Modals State
  const [editingTemplate, setEditingTemplate] = useState<ClientFormTemplate | null>(null);
  const [editName, setEditName] = useState('');
  const [editSubject, setEditSubject] = useState('');
  const [editBody, setEditBody ] = useState('');

  // Landlord Letter Compiler Modal State
  const [showLandlordLetterModal, setShowLandlordLetterModal] = useState(false);
  const [prefilledClientName, setPrefilledClientName] = useState('');
  const [prefilledClientEmail, setPrefilledClientEmail] = useState('');

  const filteredTemplates = useMemo(() => {
    return templates.filter(t => 
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.subject.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [templates, searchTerm]);

  const filteredSubmissions = useMemo(() => {
    return submissions.filter(s => 
      s.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.clientEmail.toLowerCase().includes(searchTerm.toLowerCase())
    ).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [submissions, searchTerm]);

  const handleToggleTemplate = (id: string) => {
    onUpdateTemplates(templates.map(t => t.id === id ? { ...t, isEnabled: !t.isEnabled } : t));
  };

  const interpolatedSubject = useMemo(() => {
    if (!sendingTemplate) return '';
    return sendingTemplate.subject
      .replaceAll('{{CLIENT_NAME}}', clientName || '[Client Name]')
      .replaceAll('{{AGENT_NAME}}', agentName)
      .replaceAll('{{AGENT_EMP_ID}}', agentEmpId);
  }, [sendingTemplate, clientName, agentName, agentEmpId]);

  const interpolatedBody = useMemo(() => {
    if (!sendingTemplate) return '';
    let body = sendingTemplate.body;
    body = body.replaceAll('{{CLIENT_NAME}}', clientName || '[Client Name]');
    body = body.replaceAll('{{FORM_URL}}', customFormUrl || '[Form URL]');
    body = body.replaceAll('{{AGENT_NAME}}', agentName);
    body = body.replaceAll('{{AGENT_EMP_ID}}', agentEmpId);
    return body;
  }, [sendingTemplate, clientName, customFormUrl, agentName, agentEmpId]);

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl border-t-8 border-blue-600 max-h-[90vh] flex flex-col overflow-hidden">
      <header className="p-6 border-b flex justify-between items-center bg-slate-50">
        <div>
          <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Client Forms & Intake Manager</h1>
          <p className="text-[10px] text-blue-600 font-bold uppercase tracking-widest mt-1">Regulatory & Operational Documentation Hub</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex bg-slate-200 p-1 rounded-xl">
            <button 
              onClick={() => setActiveTab('templates')}
              className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'templates' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Templates
            </button>
            <button 
              onClick={() => setActiveTab('submissions')}
              className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'submissions' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Submissions
              {submissions.filter(s => s.status === 'Pending').length > 0 && (
                <span className="ml-2 bg-red-500 text-white px-1.5 py-0.5 rounded-full text-[8px]">
                  {submissions.filter(s => s.status === 'Pending').length}
                </span>
              )}
            </button>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-red-500 text-3xl font-light">&times;</button>
        </div>
      </header>

      <div className="p-4 bg-slate-100 border-b flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
          <input 
            type="text" 
            placeholder={`Search ${activeTab}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/?portal=client"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[11px] font-bold flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <span>myampcg.online Portal</span>
            <span className="text-sky-300">&rarr;</span>
          </a>
          <a
            href="/?portal=helpdesk"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[11px] font-bold flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <span>helpdesk.myampcg.online</span>
            <span className="text-blue-200">&rarr;</span>
          </a>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6 space-y-6">
        {activeTab === 'templates' ? (
          <>
            {/* Featured Banners Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Banner 1: Landlord Letter & Award Proof (SAM.GOV) */}
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 border border-blue-500/40 rounded-2xl p-5 text-white shadow-lg flex flex-col justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-400/50 text-blue-300 flex items-center justify-center font-black text-xl shrink-0">
                    📝
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-black uppercase tracking-widest bg-blue-950 text-blue-300 px-2 py-0.5 rounded border border-blue-800">
                        SAM.gov • Award Proof
                      </span>
                      <span className="text-[9px] font-mono text-emerald-400">UEI: PQ4WFJBG3KG4</span>
                    </div>
                    <h2 className="text-sm font-bold mt-1">Landlord Letter & Award Proof</h2>
                    <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                      Compile official Landlord Notice of Award letters with SAM.gov entity certification, TX SOS #805846469, and attached proof letters.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPrefilledClientName('');
                    setPrefilledClientEmail('');
                    setShowLandlordLetterModal(true);
                  }}
                  className="w-full py-2.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>📝 Compile Landlord Letter</span>
                  <span>→</span>
                </button>
              </div>

              {/* Banner 2: Agency Proof Presentation */}
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/40 rounded-2xl p-5 text-white shadow-lg flex flex-col justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600/30 border border-indigo-400/50 text-indigo-300 flex items-center justify-center font-black text-xl shrink-0">
                    🛡️
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-black uppercase tracking-widest bg-indigo-950 text-indigo-300 px-2 py-0.5 rounded border border-indigo-800">
                        Agency Proof & Vendor Hub
                      </span>
                      <span className="text-[9px] font-mono text-emerald-400">helpdesk@myampcg.online</span>
                    </div>
                    <h2 className="text-sm font-bold mt-1">Proof of Agency Presentation & Link</h2>
                    <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                      SAM.gov & HUD.gov agency certifications, owner rep / vendor checklist (W-9, COI), and shareable upload link.
                    </p>
                  </div>
                </div>

                {onOpenAgencyProof && (
                  <button
                    onClick={onOpenAgencyProof}
                    className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
                  >
                    <span>🎥 Launch Agency Proof Presentation</span>
                    <span>→</span>
                  </button>
                )}
              </div>

              {/* Banner 3: Landlord Portal & LP Intro Letter */}
              <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 border border-emerald-500/40 rounded-2xl p-5 text-white shadow-lg flex flex-col justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600/30 border border-emerald-400/50 text-emerald-300 flex items-center justify-center font-black text-xl shrink-0">
                    🏢
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-black uppercase tracking-widest bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded border border-emerald-800">
                        Landlord Portal & Intro Letter Hub
                      </span>
                      <span className="text-[9px] font-mono text-emerald-300">#landlord-portal</span>
                    </div>
                    <h2 className="text-sm font-bold mt-1">Landlord Portal & LP Intro Letter</h2>
                    <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                      Official Property Manager & Landlord introduction letters, subsidy sync landlord approval, and portal access.
                    </p>
                  </div>
                </div>

                {onOpenLandlordPortal && (
                  <button
                    onClick={onOpenLandlordPortal}
                    className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
                  >
                    <span>🏢 Launch Landlord Portal & LP Intro Letter</span>
                    <span>→</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTemplates.map(template => (
                <div key={template.id} className={`p-5 rounded-2xl border-2 transition-all ${template.isEnabled ? 'bg-white border-slate-100 shadow-sm hover:shadow-md' : 'bg-slate-50 border-slate-200 opacity-60'}`}>
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                      </svg>
                    </div>
                    <div className="flex items-center gap-1">
                      {template.id === 'landlord_letter' && (
                        <span className="text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
                          SAM.GOV
                        </span>
                      )}
                      <button 
                        onClick={() => handleToggleTemplate(template.id)}
                        className={`text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded-full border ${template.isEnabled ? 'bg-green-50 text-green-600 border-green-200' : 'bg-slate-100 text-slate-400 border-slate-200'}`}
                      >
                        {template.isEnabled ? 'Active' : 'Disabled'}
                      </button>
                    </div>
                  </div>
                  <h3 className="font-black text-slate-800 uppercase text-xs tracking-tight mb-1">{template.name}</h3>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-3 truncate">{template.subject}</p>
                  <div className="bg-slate-50 p-3 rounded-xl mb-4 h-24 overflow-hidden relative">
                    <p className="text-[10px] text-slate-600 leading-relaxed whitespace-pre-wrap">{template.body}</p>
                    <div className="absolute bottom-0 left-0 w-full h-8 bg-gradient-to-t from-slate-50 to-transparent"></div>
                  </div>
                  <div className="flex gap-2">
                    {template.id === 'landlord_letter' && (
                      <button 
                        onClick={() => {
                          setPrefilledClientName('');
                          setPrefilledClientEmail('');
                          setShowLandlordLetterModal(true);
                        }}
                        className="flex-1 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg text-[9px] font-black uppercase tracking-widest hover:from-blue-500 hover:to-indigo-500 transition-all active:scale-95 shadow-sm flex items-center justify-center gap-1"
                        title="Compile and preview formal landlord award letter with SAM.gov verification"
                      >
                        <span>📝</span>
                        <span>Compile</span>
                      </button>
                    )}
                    <button 
                      onClick={() => {
                        let defaultUrl = '';
                        if (template.id === 'tic_0059_external') defaultUrl = `${window.location.origin}/?apply=0059`;
                        else if (template.id === 'intake') defaultUrl = 'https://www.ampcgfoundation.org/intake.html';
                        else if (template.id === 'directive') defaultUrl = 'https://directive.myadvancedirective.life';
                        else if (template.id === 'policy') defaultUrl = 'https://www.ampcgfoundation.org/policy-agreement-form.html';
                        else if (template.id.includes('notarization')) defaultUrl = 'https://proof.ampcgllp.online';
                        else if (template.id === 'agency_proof_upload') defaultUrl = 'https://weverify.works/upload-verification?recipient=helpdesk@myampcg.online';
                        else if (template.id === 'landlord_letter') defaultUrl = 'https://weverify.works/upload-verification?recipient=helpdesk@myampcg.online';
                        setCustomFormUrl(defaultUrl);
                        setSendingTemplate(template);
                        setClientName('');
                        setClientEmail('');
                      }}
                      className={`${template.id === 'landlord_letter' ? 'px-3' : 'flex-1'} py-2 bg-blue-600 text-white rounded-lg text-[9px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all active:scale-95`}
                    >
                      Send Link
                    </button>
                  <button 
                    onClick={() => {
                      setEditingTemplate(template);
                      setEditName(template.name);
                      setEditSubject(template.subject);
                      setEditBody(template.body);
                    }}
                    className="p-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-all"
                    title="Edit Template Description & Text"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
        ) : (
          <div className="space-y-4">
            {filteredSubmissions.length > 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="p-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Client</th>
                      <th className="p-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Form Type</th>
                      <th className="p-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Submitted</th>
                      <th className="p-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Status</th>
                      <th className="p-4 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSubmissions.map(submission => (
                      <tr key={submission.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                        <td className="p-4">
                          <p className="text-xs font-black text-slate-800 uppercase">{submission.clientName}</p>
                          <p className="text-[9px] text-slate-400 font-bold">{submission.clientEmail}</p>
                        </td>
                        <td className="p-4">
                          <span className="px-2 py-1 bg-blue-50 text-blue-600 rounded text-[9px] font-black uppercase tracking-tighter">
                            {templates.find(t => t.id === submission.templateId)?.name || 'Unknown Form'}
                          </span>
                        </td>
                        <td className="p-4">
                          <p className="text-[10px] text-slate-600 font-bold">{new Date(submission.timestamp).toLocaleDateString()}</p>
                          <p className="text-[8px] text-slate-400 uppercase tracking-widest">{new Date(submission.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded text-[8px] font-black uppercase tracking-widest ${
                            submission.status === 'Pending' ? 'bg-amber-100 text-amber-600' :
                            submission.status === 'Reviewed' ? 'bg-green-100 text-green-600' :
                            'bg-slate-100 text-slate-400'
                          }`}>
                            {submission.status}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <button 
                            onClick={() => setSelectedSubmission(submission)}
                            className="p-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-blue-600 hover:text-white transition-all active:scale-95"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-16 text-center bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                  </svg>
                </div>
                <h3 className="text-slate-400 font-black uppercase tracking-widest text-xs">No submissions found</h3>
                <p className="text-slate-400 text-[10px] mt-1">Dispatch forms to clients to begin collecting data.</p>
              </div>
            )}
          </div>
        )}
      </div>


      {sendingTemplate && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[1100] flex items-center justify-center p-6 animate-fade-in text-left">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-scale-in">
            <header className="p-6 bg-slate-50 border-b flex justify-between items-center">
              <div>
                <h2 className="text-lg font-black text-slate-800 uppercase tracking-tighter">Construct client form invite</h2>
                <p className="text-[10px] text-blue-600 font-bold uppercase tracking-widest mt-1">Template: {sendingTemplate.name}</p>
              </div>
              <button onClick={() => setSendingTemplate(null)} className="text-slate-400 hover:text-red-500 text-3xl font-light">&times;</button>
            </header>
            <div className="p-8 space-y-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Client Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. John Doe"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full px-4 py-2 border rounded-xl text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Client Email</label>
                  <input 
                    type="email" 
                    placeholder="e.g. john@example.com"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    className="w-full px-4 py-2 border rounded-xl text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              {sendingTemplate.body.includes('{{FORM_URL}}') && (
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Form URL</label>
                  <input 
                    type="text" 
                    placeholder="https://..."
                    value={customFormUrl}
                    onChange={(e) => setCustomFormUrl(e.target.value)}
                    className="w-full px-4 py-2 border rounded-xl text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Agent Representative Name</label>
                  <input 
                    type="text"
                    value={agentName}
                    onChange={(e) => setAgentName(e.target.value)}
                    className="w-full px-4 py-2 border rounded-xl text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Agent Employee ID</label>
                  <input 
                    type="text"
                    value={agentEmpId}
                    onChange={(e) => setAgentEmpId(e.target.value)}
                    className="w-full px-4 py-2 border rounded-xl text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              <div className="p-5 bg-blue-50 rounded-2xl border border-blue-100">
                <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-3">Live Email Preview</p>
                <div className="space-y-3 bg-white p-4 rounded-xl border border-blue-100 shadow-sm">
                  <div className="flex items-center">
                    <span className="text-[9px] font-black text-slate-400 uppercase mr-2">Subject:</span>
                    <span className="text-xs font-bold text-slate-800">{interpolatedSubject}</span>
                  </div>
                  <hr className="border-slate-100" />
                  <div className="text-slate-600 text-[11px] leading-relaxed whitespace-pre-wrap max-h-40 overflow-y-auto font-sans">
                    {interpolatedBody}
                  </div>
                </div>
              </div>
            </div>
            <footer className="p-6 bg-slate-50 border-t flex justify-between gap-4">
              <button 
                onClick={() => setSendingTemplate(null)} 
                className="px-6 py-2 bg-slate-200 text-slate-600 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-300 transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  onSendForm(sendingTemplate.id, clientEmail, clientName, interpolatedSubject, interpolatedBody);
                  setSendingTemplate(null);
                }}
                disabled={!clientEmail}
                className="px-6 py-2 bg-blue-600 disabled:opacity-50 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all active:scale-95 shadow-lg shadow-blue-600/20"
              >
                Construct & Launch Compose
              </button>
            </footer>
          </div>
        </div>
      )}

      {editingTemplate && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[1100] flex items-center justify-center p-6 animate-fade-in text-left">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-scale-in">
            <header className="p-6 bg-slate-50 border-b flex justify-between items-center">
              <div>
                <h2 className="text-lg font-black text-slate-800 uppercase tracking-tighter">Edit Client Form Template</h2>
                <p className="text-[10px] text-blue-600 font-bold uppercase tracking-widest mt-1">ID: {editingTemplate.id}</p>
              </div>
              <button onClick={() => setEditingTemplate(null)} className="text-slate-400 hover:text-red-500 text-3xl font-light">&times;</button>
            </header>
            <div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Template Name</label>
                <input 
                  type="text" 
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-4 py-2 border rounded-xl text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Email Subject Header</label>
                <input 
                  type="text" 
                  value={editSubject}
                  onChange={(e) => setEditSubject(e.target.value)}
                  className="w-full px-4 py-2 border rounded-xl text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Email Body</label>
                  <span className="text-[9px] text-slate-400 font-bold">Variables: {"{{CLIENT_NAME}}, {{FORM_URL}}, {{AGENT_NAME}}, {{AGENT_EMP_ID}}"}</span>
                </div>
                <textarea 
                  rows={8}
                  value={editBody}
                  onChange={(e) => setEditBody(e.target.value)}
                  className="w-full px-4 py-2 border rounded-xl text-xs focus:ring-1 focus:ring-slate-300 outline-none font-mono"
                />
              </div>
            </div>
            <footer className="p-6 bg-slate-50 border-t flex justify-between gap-4">
              <button 
                onClick={() => setEditingTemplate(null)} 
                className="px-6 py-2 bg-slate-200 text-slate-600 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-300 transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  onUpdateTemplates(templates.map(t => t.id === editingTemplate.id ? { ...t, name: editName, subject: editSubject, body: editBody } : t));
                  setEditingTemplate(null);
                }}
                className="px-6 py-2 bg-green-600 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-green-700 transition-all active:scale-95 shadow-lg shadow-green-600/20"
              >
                Save Changes
              </button>
            </footer>
          </div>
        </div>
      )}

      {selectedSubmission && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[1100] flex items-center justify-center p-6 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-scale-in">
            <header className="p-6 bg-slate-50 border-b flex justify-between items-center">
              <div>
                <h2 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Submission Detail</h2>
                <p className="text-[10px] text-blue-600 font-bold uppercase tracking-widest mt-1">Ref: {selectedSubmission.id}</p>
              </div>
              <button onClick={() => setSelectedSubmission(null)} className="text-slate-400 hover:text-red-500 text-3xl font-light">&times;</button>
            </header>
            <div className="p-8 space-y-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-2 gap-6">
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Client Name</p>
                  <p className="text-sm font-black text-slate-800 uppercase">{selectedSubmission.clientName}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Client Email</p>
                  <p className="text-sm font-black text-slate-800">{selectedSubmission.clientEmail}</p>
                </div>
              </div>
              <div className="p-6 bg-blue-50 rounded-2xl border border-blue-100">
                <p className="text-[8px] font-black text-blue-400 uppercase tracking-widest mb-4">Form Data Payload</p>
                <div className="space-y-4">
                  {Object.entries(selectedSubmission.data).map(([key, value]: [string, any]) => (
                    <div key={key} className="border-b border-blue-100 pb-2 last:border-0">
                      <p className="text-[9px] font-black text-blue-600 uppercase tracking-tighter mb-1">{key.replace(/([A-Z])/g, ' $1').trim()}</p>
                      <p className="text-xs text-slate-700 font-medium">{String(value)}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <footer className="p-6 bg-slate-50 border-t flex justify-between gap-4">
              <div className="flex gap-2">
                <button 
                  onClick={() => {
                    onUpdateSubmission({ ...selectedSubmission, status: 'Reviewed' });
                    setSelectedSubmission(null);
                  }}
                  className="px-6 py-2 bg-green-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-green-700 transition-all active:scale-95 shadow-lg shadow-green-900/20"
                >
                  Mark Reviewed
                </button>
                <button 
                  onClick={() => {
                    onUpdateSubmission({ ...selectedSubmission, status: 'Archived' });
                    setSelectedSubmission(null);
                  }}
                  className="px-6 py-2 bg-slate-200 text-slate-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-300 transition-all"
                >
                  Archive
                </button>
              </div>
              <button onClick={() => setSelectedSubmission(null)} className="px-6 py-2 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-black transition-all">Close</button>
            </footer>
          </div>
        </div>
      )}

      <footer className="p-6 bg-slate-50 border-t flex justify-between items-center">
        <div className="flex items-center gap-4">
          <div className="px-4 py-2 bg-white border rounded-lg shadow-sm">
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Active Templates</p>
            <p className="text-xl font-black text-blue-600 leading-none mt-1">{templates.filter(t => t.isEnabled).length}</p>
          </div>
          <div className="px-4 py-2 bg-white border rounded-lg shadow-sm">
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Total Submissions</p>
            <p className="text-xl font-black text-slate-800 leading-none mt-1">{submissions.length}</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="px-6 py-2 bg-slate-200 text-slate-700 rounded-lg font-black uppercase tracking-widest text-[10px] hover:bg-slate-300 transition-all">Close</button>
          <button 
            onClick={() => {
              const mock: FormSubmission = {
                id: `SUB-${Date.now()}`,
                templateId: 'lihtc_initial',
                clientName: 'Test Client',
                clientEmail: 'test@example.com',
                timestamp: new Date().toISOString(),
                data: {
                  fullName: 'Test Client',
                  householdSize: 3,
                  annualIncome: 45000,
                  assets: 'None',
                  unitPreference: '2BR'
                },
                status: 'Pending'
              };
              onAddSubmission(mock);
            }}
            className="px-6 py-2 bg-slate-900 text-white rounded-lg font-black uppercase tracking-widest text-[10px] hover:bg-black shadow-lg shadow-slate-900/20 transition-all active:scale-95"
          >
            Simulate Submission
          </button>
        </div>
      </footer>

      {showLandlordLetterModal && (
        <LandlordLetterCompilerModal
          isOpen={showLandlordLetterModal}
          onClose={() => setShowLandlordLetterModal(false)}
          onOpenAgencyProof={onOpenAgencyProof}
          initialClientName={prefilledClientName}
          initialClientEmail={prefilledClientEmail}
          onSendEmail={(toEmail, cName, subject, body) => {
            setShowLandlordLetterModal(false);
            onSendForm('landlord_letter', toEmail, cName, subject, body);
          }}
        />
      )}
    </div>
  );
};

export default ClientFormsManager;
