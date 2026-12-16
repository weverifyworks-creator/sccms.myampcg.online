
import React, { useState, useMemo } from 'react';
import { ClientProgramProfile, CustomComplianceChecklistTemplate, LihtcDocument, LihtcProperty, ManagedFile, User } from '../types';
import TransactionalSpreadsheetSummary from './TransactionalSpreadsheetSummary';
import {
  COMPLIANCE_REVIEW_SPREADSHEET_EMBED_URL,
  COMPLIANCE_REVIEW_SPREADSHEET_URL,
} from '../services/sheetsService';

interface ComplianceDashboardProps {
  documents: LihtcDocument[];
  properties: LihtcProperty[];
  files: ManagedFile[];
  users: User[];
  currentUser?: User | null;
  clientProfiles?: ClientProgramProfile[];
  onUpdateClientProfiles?: (profiles: ClientProgramProfile[]) => void;
  onGenerateTic?: (profile: ClientProgramProfile) => void;
  onOpenFile: (file: ManagedFile) => void;
  onAction: (action: string) => void;
  onEditTic: (doc: LihtcDocument) => void;
  onViewTic: (doc: LihtcDocument) => void;
  onUpdateDocument: (document: LihtcDocument) => void;
  customChecklistItems?: CustomComplianceChecklistTemplate[];
  onUpdateCustomChecklistItems?: (items: CustomComplianceChecklistTemplate[]) => void;
  onClose?: () => void;
}

const statusStyles = {
    'Pending Review': 'bg-blue-100 text-blue-800',
    'Approved': 'bg-emerald-600 text-white font-bold',
    'Awaiting Corrections': 'bg-yellow-400 text-slate-950 border border-yellow-500 font-bold',
    'Denied': 'bg-red-600 text-white font-bold',
};

const formatComplianceStatusLabel = (status: LihtcDocument['status']): string => {
    if (status === 'Approved') return 'Compliance Approved';
    if (status === 'Awaiting Corrections') return 'Reviewed Needs Corrections';
    if (status === 'Denied') return 'Compliance Reviewed Denied';
    return status;
};

const rowHighlightStyles: { [key: string]: string } = {
    'pending': 'bg-amber-50/65 border-l-4 border-l-amber-400',
    'correction': 'bg-amber-50/90 border-l-4 border-l-amber-500',
    'approved': 'bg-emerald-50/80 border-l-4 border-l-emerald-500',
    'denied': 'bg-rose-50/85 border-l-4 border-l-rose-500',
};

const ComplianceDashboard: React.FC<ComplianceDashboardProps> = ({ documents, properties, files, users, currentUser, clientProfiles = [], onUpdateClientProfiles, onGenerateTic, onOpenFile, onAction, onEditTic, onViewTic, onUpdateDocument, customChecklistItems = [], onUpdateCustomChecklistItems, onClose }) => {
  const [showTransactionalSummary, setShowTransactionalSummary] = useState(false);
  const [activeDashboardTab, setActiveDashboardTab] = useState<'all' | 'pending' | 'reviewed' | 'worksheet' | 'checklistBuilder'>('all');
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('Admin Requirement');
  const [newItemDescription, setNewItemDescription] = useState('');
  const [newItemRequired, setNewItemRequired] = useState<boolean>(true);
  const [checklistAdminFeedback, setChecklistAdminFeedback] = useState<string | null>(null);

  const handleAddCustomChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = newItemTitle.trim();
    if (!trimmedTitle || !onUpdateCustomChecklistItems) return;
    const slug = trimmedTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 28);
    const id = `custom-chk-${Date.now()}`;
    const key = `custom_${slug || 'item'}_${String(Date.now()).slice(-4)}`;
    const newItem: CustomComplianceChecklistTemplate = {
      id,
      key,
      title: trimmedTitle,
      category: newItemCategory.trim() || 'Admin Requirement',
      description: newItemDescription.trim() || undefined,
      required: newItemRequired,
      createdAt: new Date().toISOString(),
      createdBy: currentUser?.name || 'Compliance Admin',
    };
    onUpdateCustomChecklistItems([...customChecklistItems, newItem]);
    setNewItemTitle('');
    setNewItemDescription('');
    setNewItemRequired(true);
    setChecklistAdminFeedback(`Added checklist item "${newItem.title}" (${newItem.required ? 'Required' : 'Optional'}).`);
    setTimeout(() => setChecklistAdminFeedback(null), 4000);
  };

  const handleToggleCustomItemRequired = (id: string, requiredVal: boolean) => {
    if (!onUpdateCustomChecklistItems) return;
    onUpdateCustomChecklistItems(
      customChecklistItems.map((item) => (item.id === id ? { ...item, required: requiredVal } : item))
    );
  };

  const handleDeleteCustomChecklistItem = (id: string) => {
    if (!onUpdateCustomChecklistItems) return;
    onUpdateCustomChecklistItems(customChecklistItems.filter((item) => item.id !== id));
  };
  
  const userMap = useMemo(() => users.reduce((map, user) => { map[user.id] = user; return map; }, {} as Record<number, User>), [users]);
  const propertyMap = useMemo(() => properties.reduce((map, prop) => { map[prop.id] = prop; return map; }, {} as Record<string, LihtcProperty>), [properties]);

  const findLinkedProfile = (d: LihtcDocument): ClientProgramProfile | undefined => {
    const docCf = (d.data?.clientFileNumber || '').trim();
    if (docCf) {
      return (clientProfiles || []).find((p) => p.clientFileNumber === docCf);
    }
    if (d.fileId) {
      const byFile = (clientProfiles || []).find(
        (p) => p.documents?.ticId === d.fileId || p.combinedPacketFileId === d.fileId
      );
      if (byFile) return byFile;
    }
    const unit = (d.unitId || '').trim();
    const isRealUnit = Boolean(unit && !['tbd', 'n/a', 'na', 'pending', 'none', '-'].includes(unit.toLowerCase()));
    return (clientProfiles || []).find(
      (p) =>
        isRealUnit &&
        p.ticData?.unitNumber?.trim() === unit &&
        (!d.lastName || p.clientName?.toLowerCase().includes(d.lastName.toLowerCase()))
    );
  };

  const submittedDocuments = useMemo(() => {
    return documents.filter((d) => {
      if (d.submittedToCompliance === false) return false;
      const linkedProfile = findLinkedProfile(d);
      if (linkedProfile) {
        const isSubmittedProfile =
          Boolean(linkedProfile.submittedToCompliance) ||
          linkedProfile.status === 'Compliance Review' ||
          linkedProfile.status === 'Approved' ||
          linkedProfile.status === 'Corrections Requested' ||
          linkedProfile.status === 'Denied';
        return isSubmittedProfile || d.submittedToCompliance === true;
      }
      return d.submittedToCompliance === true || d.submittedToCompliance === undefined;
    });
  }, [documents, clientProfiles]);

  const pendingReviewDocs = useMemo(() => submittedDocuments.filter(d => d.status === 'Pending Review').sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime()), [submittedDocuments]);
  const awaitingCorrectionDocs = useMemo(() => submittedDocuments.filter(d => d.status === 'Awaiting Corrections').sort((a, b) => new Date(b.complianceReviewedAt || b.uploadDate).getTime() - new Date(a.complianceReviewedAt || a.uploadDate).getTime()), [submittedDocuments]);
  const approvedDocs = useMemo(() => submittedDocuments.filter(d => d.status === 'Approved').sort((a, b) => new Date(b.complianceReviewedAt || b.uploadDate).getTime() - new Date(a.complianceReviewedAt || a.uploadDate).getTime()), [submittedDocuments]);
  const deniedDocs = useMemo(() => submittedDocuments.filter(d => d.status === 'Denied').sort((a, b) => new Date(b.complianceReviewedAt || b.uploadDate).getTime() - new Date(a.complianceReviewedAt || a.uploadDate).getTime()), [submittedDocuments]);
  const reviewedDocs = useMemo(
    () =>
      [...awaitingCorrectionDocs, ...deniedDocs, ...approvedDocs].sort(
        (a, b) => new Date(b.complianceReviewedAt || b.uploadDate).getTime() - new Date(a.complianceReviewedAt || a.uploadDate).getTime()
      ),
    [awaitingCorrectionDocs, deniedDocs, approvedDocs]
  );

  const renderTable = (docs: LihtcDocument[], category: 'pending' | 'correction' | 'approved' | 'denied') => {
    if (docs.length === 0) {
      return <p className="text-gray-500 italic px-3 py-4 bg-white rounded-lg shadow-sm">No items in this category.</p>;
    }

    return (
      <div className="overflow-x-auto bg-white shadow-md rounded-lg">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-3 font-semibold text-black">Ticket #</th>
              <th className="p-3 font-semibold text-black">Submitted</th>
              <th className="p-3 font-semibold text-black">Agent ID</th>
              <th className="p-3 font-semibold text-black">Property</th>
              <th className="p-3 font-semibold text-black">Unit</th>
              <th className="p-3 font-semibold text-black">Client Last Name</th>
              <th className="p-3 font-semibold text-black">Submission &amp; Stats</th>
              <th className="p-3 font-semibold text-black">Status</th>
              <th className="p-3 font-semibold text-black text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {docs.map(doc => {
              const user = doc.submittedByUserId ? userMap[doc.submittedByUserId] : null;
              const property = propertyMap[doc.propertyId];
              const ticketId = `CT-${doc.id.slice(-6).toUpperCase()}`;
              const submittedTimestamp = doc.submittedToComplianceAt || doc.uploadDate;
              const isOverIncome = Boolean(doc.formData?.isOverIncome);
              const linkedProfile = findLinkedProfile(doc);
              const attCount = linkedProfile?.generatedAttachments?.length || (doc.fileId ? 1 : 0);
              return (
                <tr key={doc.id} className={`hover:bg-gray-100 text-black ${rowHighlightStyles[category]}`}>
                  <td className="p-3 font-mono text-xs">{ticketId}</td>
                  <td className="p-3 text-xs whitespace-nowrap">{new Date(submittedTimestamp).toLocaleString()}</td>
                  <td className="p-3">{user?.empId || 'N/A'}</td>
                  <td className="p-3">{property?.name || doc.formData?.propertyName || 'N/A'}</td>
                  <td className="p-3">{doc.unitId || 'N/A'}</td>
                  <td className="p-3">{doc.lastName || 'N/A'}</td>
                  <td className="p-3 font-medium space-y-1">
                    <div>{doc.documentType}</div>
                    <div className="flex flex-wrap gap-1">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                        isOverIncome
                          ? 'bg-rose-100 text-rose-800 border-rose-300'
                          : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      }`}>
                        {isOverIncome ? 'Over Income' : 'Income OK'}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                        attCount > 0
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : 'bg-rose-100 text-rose-800 border-rose-300'
                      }`}>
                        {attCount} Att.
                      </span>
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex flex-col items-start gap-1">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${statusStyles[doc.status]}`}>
                        {formatComplianceStatusLabel(doc.status)}
                      </span>
                      {doc.status === 'Pending Review' && doc.submittedToCompliance && (
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-500 text-white rounded">
                          Compliance Review
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center justify-center gap-2">
                        {category === 'pending' && (
                            <button onClick={() => onViewTic(doc)} className="py-1 px-3 bg-blue-600 text-white text-xs font-semibold rounded hover:bg-blue-700">Review Packet</button>
                        )}
                        {category === 'correction' && (
                            <>
                              <button onClick={() => onViewTic(doc)} className="py-1 px-3 bg-blue-100 text-blue-700 text-xs font-semibold rounded hover:bg-blue-200">View Packet</button>
                              <button onClick={() => onEditTic(doc)} disabled={!doc.formData} className="py-1 px-3 bg-amber-100 text-amber-800 text-xs font-semibold rounded hover:bg-amber-200 disabled:opacity-50">Make Corrections</button>
                            </>
                        )}
                        {category === 'approved' && (
                             <button onClick={() => onViewTic(doc)} disabled={!doc.formData && !doc.fileId} className="py-1 px-3 bg-blue-100 text-blue-700 text-xs font-semibold rounded hover:bg-blue-200 disabled:opacity-50">View Approved Packet</button>
                        )}
                         {category === 'denied' && (
                             <button onClick={() => onViewTic(doc)} className="py-1 px-3 bg-gray-200 text-gray-700 text-xs font-semibold rounded hover:bg-gray-300">View Packet</button>
                        )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  const renderComplianceReviewedCards = () => {
    if (reviewedDocs.length === 0) {
      return (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-sm text-gray-500">
          No files have been reviewed yet. Files Approved, Denied, or sent for Corrections appear here with itemized review notes and necessary corrections.
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {reviewedDocs.map((doc) => {
          const linkedProfile = findLinkedProfile(doc);
          const property = propertyMap[doc.propertyId];
          const ticketId = `CT-${doc.id.slice(-6).toUpperCase()}`;
          const marginList =
            doc.complianceReviewMarginChecklist ||
            linkedProfile?.complianceReviewMarginChecklist ||
            [];
          const uncheckedItems = marginList.filter((m) => !m.checked);
          const docNotesMap =
            doc.complianceReviewDocumentNotes ||
            linkedProfile?.complianceReviewDocumentNotes ||
            {};
          const correctionItems =
            doc.correctionItems || linkedProfile?.complianceCorrectionItems || [];
          const correctionSummary =
            doc.correctionNotes ||
            linkedProfile?.complianceCorrectionNotes ||
            doc.complianceReviewNotes ||
            linkedProfile?.complianceReviewNotes ||
            '';

          const cardTone =
            doc.status === 'Approved'
              ? 'border-emerald-200 bg-emerald-50/30'
              : doc.status === 'Denied'
              ? 'border-rose-200 bg-rose-50/30'
              : 'border-amber-300 bg-amber-50/40';

          return (
            <div key={doc.id} className={`rounded-xl border p-4 bg-white shadow-2xs space-y-3 ${cardTone}`}>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-2.5 border-b border-gray-200">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-gray-700">{ticketId}</span>
                    <span className="text-base font-bold text-gray-900">
                      {linkedProfile?.clientName || doc.lastName || 'Client File'}
                    </span>
                    <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${statusStyles[doc.status]}`}>
                      {formatComplianceStatusLabel(doc.status)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mt-1">
                    Property: <strong>{property?.name || doc.formData?.propertyName || 'N/A'}</strong> · Unit {doc.unitId || 'N/A'}
                    {doc.complianceReviewedBy ? ` · Reviewed by ${doc.complianceReviewedBy}` : ''}
                    {doc.complianceReviewedAt ? ` · ${new Date(doc.complianceReviewedAt).toLocaleString()}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onViewTic(doc)}
                    className="py-1.5 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
                  >
                    View Packet &amp; Checklist
                  </button>
                  {doc.status === 'Awaiting Corrections' && doc.formData && (
                    <button
                      type="button"
                      onClick={() => onEditTic(doc)}
                      className="py-1.5 px-3 bg-amber-500 hover:bg-amber-600 text-black text-xs font-bold rounded-lg"
                    >
                      Make Corrections
                    </button>
                  )}
                </div>
              </div>

              {(correctionSummary || correctionItems.length > 0 || uncheckedItems.length > 0) ? (
                <div className="space-y-2 text-xs">
                  {correctionSummary && (
                    <div className="bg-white border border-gray-200 rounded-lg p-3">
                      <strong className="block text-gray-900 mb-1">
                        {doc.status === 'Approved' ? 'Reviewer Notes:' : 'Necessary Corrections & Supervisor Notes:'}
                      </strong>
                      <p className="text-gray-700 whitespace-pre-wrap">{correctionSummary}</p>
                    </div>
                  )}
                  {correctionItems.length > 0 && (
                    <div className="bg-white border border-amber-200 rounded-lg p-3">
                      <strong className="block text-amber-900 mb-1">Action Items Required:</strong>
                      <ul className="space-y-1">
                        {correctionItems.map((ci) => (
                          <li key={ci.id} className="flex items-start gap-2 text-gray-800">
                            <span className="font-bold text-amber-700">•</span>
                            <span>{ci.text}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {uncheckedItems.length > 0 && (
                    <div className="bg-rose-50 border border-rose-200 rounded-lg p-3">
                      <strong className="block text-rose-900 mb-1">Deselected Checklist Items:</strong>
                      <div className="space-y-1">
                        {uncheckedItems.map((m) => (
                          <div key={m.id} className="text-rose-950">
                            <span className="font-semibold">{m.label}</span>
                            {(m.comment || docNotesMap[m.id]?.note) && (
                              <span className="text-rose-800 ml-1.5">
                                — {m.comment || docNotesMap[m.id]?.note}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic">No supervisor notes or checklist corrections recorded.</p>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 w-full max-w-7xl h-full max-h-[94vh] flex flex-col bg-gray-50 rounded-xl shadow-2xl overflow-hidden">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-3xl font-bold text-black flex items-center gap-3">
            Compliance Dashboard
            {pendingReviewDocs.length > 0 && (
                <span className="text-xs bg-red-600 text-white px-2.5 py-1 rounded font-bold tracking-wide uppercase tabular-nums">
                    {pendingReviewDocs.length} Pending Review
                </span>
            )}
        </h1>
        {showTransactionalSummary && (
            <div className="fixed inset-0 bg-black bg-opacity-50 z-[2000] flex items-center justify-center p-4">
                <TransactionalSpreadsheetSummary documents={submittedDocuments} users={users} onClose={() => setShowTransactionalSummary(false)} />
            </div>
        )}
        <div className="flex gap-3">
            <button
                onClick={() => setShowTransactionalSummary(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded shadow flex items-center gap-2"
            >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                Subsidy Sync Review
            </button>
            <button
                onClick={() => onAction('toggleLihtcUpload')}
                className="py-2 px-4 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 transition-colors shadow-sm flex items-center gap-2"
            >
                <span>⬆️</span> Upload Approved TIC
            </button>
            <button
              type="button"
              onClick={() => setActiveDashboardTab('checklistBuilder')}
              className="py-2 px-4 bg-indigo-700 text-white font-bold rounded-lg hover:bg-indigo-800 transition-colors shadow-sm whitespace-nowrap shrink-0"
            >
              + Add Checklist Item
            </button>
            <button
            onClick={() => onAction('toggleLihtcUpload')}
            className="py-2 px-4 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
            >
            + New Compliance Submission
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close window"
                title="Close window"
                className="ml-2 h-10 w-10 flex items-center justify-center rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-700 hover:text-black text-xl font-bold transition-colors"
              >
                &times;
              </button>
            )}
        </div>
      </div>

      {/* Dashboard View Tabs */}
      <div className="flex flex-wrap items-center gap-2 mb-4 border-b border-gray-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveDashboardTab('all')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
            activeDashboardTab === 'all' ? 'bg-gray-900 text-white' : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-100'
          }`}
        >
          All Sections ({submittedDocuments.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveDashboardTab('pending')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
            activeDashboardTab === 'pending' ? 'bg-red-600 text-white' : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-100'
          }`}
        >
          Pending Review ({pendingReviewDocs.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveDashboardTab('reviewed')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
            activeDashboardTab === 'reviewed' ? 'bg-amber-600 text-white' : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-100'
          }`}
        >
          Compliance Reviewed ({reviewedDocs.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveDashboardTab('worksheet')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
            activeDashboardTab === 'worksheet' ? 'bg-emerald-700 text-white' : 'bg-white text-emerald-800 border border-emerald-300 hover:bg-emerald-50'
          }`}
        >
          Compliance Review Worksheet (gid=0)
        </button>
        <button
          type="button"
          onClick={() => setActiveDashboardTab('checklistBuilder')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
            activeDashboardTab === 'checklistBuilder' ? 'bg-indigo-700 text-white' : 'bg-white text-indigo-800 border border-indigo-300 hover:bg-indigo-50'
          }`}
        >
          Manage Checklist Items ({customChecklistItems.length} Custom)
        </button>
      </div>

      <div className="mb-4 px-3.5 py-2.5 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900">
        Only client files and applications submitted by an agent to Compliance Review appear here. Open <strong>Review Packet</strong> to inspect documents (including <strong>Acceptance of Program Rules</strong> &amp; admin checklist items), deselect checklist items, enter comments/notes, and Approve, Deny, or Request Corrections.
      </div>
      <div className="flex-1 overflow-y-auto space-y-8">
        {activeDashboardTab === 'worksheet' ? (
          <div className="bg-white border border-emerald-200 rounded-xl overflow-hidden shadow-sm">
            <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-white">
                  AMP SCCMS — Compliance Review Worksheet (gid=0)
                </h2>
                <p className="text-[11px] text-slate-300">
                  Live Google Sheet view integrated directly into the Compliance Admin Dashboard.
                </p>
              </div>
              <a
                href={COMPLIANCE_REVIEW_SPREADSHEET_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap"
              >
                Open in Google Sheets ↗
              </a>
            </div>
            <iframe
              src={COMPLIANCE_REVIEW_SPREADSHEET_EMBED_URL}
              title="AMP SCCMS Compliance Review Worksheet"
              className="w-full h-[560px] border-0 bg-white"
            />
          </div>
        ) : activeDashboardTab === 'checklistBuilder' ? (
          <div className="space-y-6">
            <div className="bg-white border border-indigo-200 rounded-xl p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-gray-200">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Compliance Admin — Custom Checklist Items</h2>
                  <p className="text-xs text-gray-600 mt-0.5">
                    Add additional certification checklist items for all client dossiers, external applications, and packet reviews. Choose whether each item is <strong>Required</strong> or <strong>Optional</strong>.
                  </p>
                </div>
                {checklistAdminFeedback && (
                  <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-lg border border-emerald-300">
                    {checklistAdminFeedback}
                  </span>
                )}
              </div>

              <form onSubmit={handleAddCustomChecklistItem} className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-5">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Checklist Document / Item Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={newItemTitle}
                    onChange={(e) => setNewItemTitle(e.target.value)}
                    placeholder="e.g., Proof of Residency / Utility Bill"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Category
                  </label>
                  <select
                    value={newItemCategory}
                    onChange={(e) => setNewItemCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="Admin Requirement">Admin Requirement</option>
                    <option value="Identity & Household">Identity &amp; Household</option>
                    <option value="Income & Assets">Income &amp; Assets</option>
                    <option value="Residency & Lease">Residency &amp; Lease</option>
                    <option value="Program Rules">Program Rules</option>
                    <option value="Other Supplemental">Other Supplemental</option>
                  </select>
                </div>

                <div className="md:col-span-4">
                  <span className="block text-xs font-bold text-gray-700 mb-1.5">
                    Requirement Status (Select Radio) *
                  </span>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-900 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-lg">
                      <input
                        type="radio"
                        name="newChecklistItemRequirement"
                        value="required"
                        checked={newItemRequired === true}
                        onChange={() => setNewItemRequired(true)}
                        className="w-4 h-4 text-rose-600 accent-rose-600 cursor-pointer"
                      />
                      <span>Required Document</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-800 bg-gray-100 border border-gray-300 px-3 py-1.5 rounded-lg">
                      <input
                        type="radio"
                        name="newChecklistItemRequirement"
                        value="optional"
                        checked={newItemRequired === false}
                        onChange={() => setNewItemRequired(false)}
                        className="w-4 h-4 text-indigo-600 accent-indigo-600 cursor-pointer"
                      />
                      <span>Optional</span>
                    </label>
                  </div>
                </div>

                <div className="md:col-span-9">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Description / Verification Instructions (Appears on Generated PDF Form)
                  </label>
                  <input
                    type="text"
                    value={newItemDescription}
                    onChange={(e) => setNewItemDescription(e.target.value)}
                    placeholder="Optional notes for client/staff (e.g., Must show current service address within 30 days)..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>

                <div className="md:col-span-3 flex items-end">
                  <button
                    type="submit"
                    disabled={!newItemTitle.trim()}
                    className="w-full py-2 px-4 bg-indigo-700 hover:bg-indigo-800 disabled:bg-gray-300 text-white font-bold text-sm rounded-lg shadow-sm transition-colors whitespace-nowrap"
                  >
                    + Add to Checklist
                  </button>
                </div>
              </form>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-gray-900">
                Active Compliance Admin Additional Checklist Items ({customChecklistItems.length})
              </h3>
              {customChecklistItems.length === 0 ? (
                <p className="text-xs text-gray-500 italic py-4 bg-gray-50 rounded-lg px-4 border border-dashed border-gray-300">
                  No additional checklist items added yet. Standard core items (#1–#7, including Acceptance of Program Rules, plus conditional employment/income verifications) are always active. Use the form above to add custom items.
                </p>
              ) : (
                <div className="divide-y divide-gray-200 border border-gray-200 rounded-lg overflow-hidden">
                  {customChecklistItems.map((item, idx) => (
                    <div key={item.id} className="p-3.5 bg-white hover:bg-gray-50 flex flex-wrap items-center justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-gray-500">Custom #{idx + 1}</span>
                          <span className="text-sm font-bold text-gray-900">{item.title}</span>
                          <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-semibold">
                            {item.category}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase ${
                              item.required
                                ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                : 'bg-gray-100 text-gray-700 border border-gray-300'
                            }`}
                          >
                            {item.required ? 'Required' : 'Optional'}
                          </span>
                        </div>
                        {item.description && (
                          <p className="text-xs text-gray-600 mt-1">{item.description}</p>
                        )}
                        <p className="text-[11px] text-gray-400 mt-1">
                          Added by {item.createdBy} · {new Date(item.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-2.5 py-1.5 rounded-lg">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-gray-800">
                            <input
                              type="radio"
                              name={`admin-req-${item.id}`}
                              checked={item.required === true}
                              onChange={() => handleToggleCustomItemRequired(item.id, true)}
                              className="w-3.5 h-3.5 text-rose-600 accent-rose-600 cursor-pointer"
                            />
                            <span>Required</span>
                          </label>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-gray-700">
                            <input
                              type="radio"
                              name={`admin-req-${item.id}`}
                              checked={item.required === false}
                              onChange={() => handleToggleCustomItemRequired(item.id, false)}
                              className="w-3.5 h-3.5 text-indigo-600 accent-indigo-600 cursor-pointer"
                            />
                            <span>Optional</span>
                          </label>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomChecklistItem(item.id)}
                          className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-gray-200 text-xs text-gray-600">
                <strong className="text-gray-800">Core Standard Required Checklist:</strong>{' '}
                #1 Client Certification Checklist · #2 Tenant Income Certification (0059 TIC) · #3 Housing Application (L-30) · #4 Student Status Certification · #5 Consent to Release · #6 Program Guidelines &amp; TOS · <strong>#7 Acceptance of Program Rules (Required)</strong> · Conditional Employment / Self-Employment / Zero Income · <strong>#11 Credit Check &amp; Financial Screening Verification (Stripe)</strong> · Final Client Signature Certification.
              </div>
            </div>
          </div>
        ) : activeDashboardTab === 'reviewed' ? (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              Compliance Reviewed ({reviewedDocs.length})
            </h2>
            {renderComplianceReviewedCards()}
          </div>
        ) : activeDashboardTab === 'pending' ? (
          <div>
            <h2 className="text-2xl font-bold text-black mb-3">Pending Review ({pendingReviewDocs.length})</h2>
            {renderTable(pendingReviewDocs, 'pending')}
          </div>
        ) : (
          <>
            <div>
              <h2 className="text-2xl font-bold text-black mb-3">Pending Review ({pendingReviewDocs.length})</h2>
              {renderTable(pendingReviewDocs, 'pending')}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-yellow-700 mb-3">Awaiting Corrections ({awaitingCorrectionDocs.length})</h2>
              {renderTable(awaitingCorrectionDocs, 'correction')}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-green-700 mb-3">Approved ({approvedDocs.length})</h2>
              {renderTable(approvedDocs, 'approved')}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-red-700 mb-3">Denied ({deniedDocs.length})</h2>
              {renderTable(deniedDocs, 'denied')}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ComplianceDashboard;
