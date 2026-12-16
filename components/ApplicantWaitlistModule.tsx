import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  FileSignature,
  FileText,
  PenTool,
  Play,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { ClientProgramProfile, GeneratedAttachmentDoc, User } from '../types';
import PdfCanvasViewer from './PdfCanvasViewer';
import DocumentsReviewSignaturePanel from './DocumentsReviewSignaturePanel';
import {
  buildPacketInputFromProfile,
  compileApplicationPacket,
} from '../services/applicationPacketPdfService';
import { Point } from './SignaturePad';

interface ApplicantWaitlistModuleProps {
  currentUser?: User | null;
  clientProfiles?: ClientProgramProfile[];
  onUpdateClientProfiles?: (profiles: ClientProgramProfile[]) => void;
  onGenerateTic?: (profile: ClientProgramProfile) => void;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

type WaitlistStatusFilter =
  | 'ALL'
  | 'Submitted New Application'
  | 'Application Review'
  | 'Pending/Applied'
  | 'Cancelled';

function normalizeWaitlistStatus(status: unknown): string {
  const s = String(status || '').trim();
  if (s === 'Submitted *New Application*' || s === 'Submitted New Application') {
    return 'Submitted New Application';
  }
  if (s === '*Application Review*' || s === 'Application Review') {
    return 'Application Review';
  }
  return s || 'Submitted New Application';
}

const ApplicantWaitlistModule: React.FC<ApplicantWaitlistModuleProps> = ({
  currentUser,
  clientProfiles = [],
  onUpdateClientProfiles,
  onGenerateTic,
  title = 'Applicant & Waitlist Queue',
  subtitle = 'Search incoming 0059 TIC applications, start agent review, or generate a 0059 TIC directly from an application.',
  compact = false,
}) => {
  const [serverApps, setServerApps] = useState<ClientProgramProfile[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<WaitlistStatusFilter>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [cancelTarget, setCancelTarget] = useState<{ app: ClientProgramProfile; reason: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ app: ClientProgramProfile; fileId: string; fileName: string } | null>(null);
  const [previewPdf, setPreviewPdf] = useState<{
    name: string;
    content: string;
    appId?: string;
    fileId?: string;
  } | null>(null);
  const [signingApp, setSigningApp] = useState<ClientProgramProfile | null>(null);
  const [isSavingSignature, setIsSavingSignature] = useState(false);

  const toPdfBlobUrl = (content: string): string => {
    try {
      const b64 = content.includes('base64,') ? content.split('base64,')[1] : content;
      const cleanB64 = b64.replace(/\s/g, '');
      const binStr = atob(cleanB64);
      const len = binStr.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i += 1) {
        bytes[i] = binStr.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'application/pdf' });
      return URL.createObjectURL(blob);
    } catch {
      return content.startsWith('data:') ? content : `data:application/pdf;base64,${content}`;
    }
  };

  const openAttachmentPreview = (
    fileName: string,
    content: string,
    meta?: { appId?: string; fileId?: string }
  ) => {
    if (!content) return;
    setPreviewPdf({ name: fileName, content, appId: meta?.appId, fileId: meta?.fileId });
  };

  const handleCompleteClientSignatures = async (
    app: ClientProgramProfile,
    signatureDataUrl: string,
    _signaturePaths: Point[][]
  ) => {
    setIsSavingSignature(true);
    setFeedback(null);
    try {
      const todayStr = new Date().toLocaleDateString('en-US');
      const progName = app.programName || 'HUD / LIHTC Housing Assistance';
      const signerLabel = currentUser?.name
        ? `${currentUser.name} - AMPCG Community Development Partners`
        : 'AMPCG Community Development Partners';

      const allDocKeys = [
        'application_pdf',
        'tic_0059',
        'student_status_pdf',
        'consent_to_release',
        'program_guidelines',
        'acceptance_of_program_rules',
        'employment_verification',
        'self_employment_affidavit',
        'zero_income_affidavit',
        'app',
        'tic',
        'consentToRelease',
        'programGuidelines',
        'acceptanceOfProgramRules',
        'qualificationDocs',
      ];
      const nextDocumentSignatures: Record<string, string> = {
        ...(app.documentSignatures || {}),
        ...(app.ticData?.documentSignatures || {}),
      };
      const nextDocumentSignatureDates: Record<string, string> = {
        ...(app.documentSignatureDates || {}),
        ...(app.ticData?.documentSignatureDates || {}),
      };
      allDocKeys.forEach((k) => {
        nextDocumentSignatures[k] = signatureDataUrl;
        nextDocumentSignatureDates[k] = todayStr;
      });

      const signedApp: ClientProgramProfile = {
        ...app,
        signatureDataUrl,
        allFormsSigned: true,
        needsClientSignature: false,
        profileStatus: app.profileStatus === 'Pending' ? 'Active' : app.profileStatus,
        certificationDate: app.certificationDate || todayStr,
        documentSignatures: nextDocumentSignatures,
        documentSignatureDates: nextDocumentSignatureDates,
        ticData: {
          ...(app.ticData || {}),
          tenantSignatureUrl: signatureDataUrl,
          needsClientSignature: false,
          documentSignatures: nextDocumentSignatures,
          documentSignatureDates: nextDocumentSignatureDates,
          tenantSignatureDates: [todayStr],
        },
      };

      const compiledPacket = await compileApplicationPacket(
        buildPacketInputFromProfile(signedApp, progName, signerLabel)
      );

      const newAttachments: GeneratedAttachmentDoc[] = [
        compiledPacket.combinedDoc,
        ...compiledPacket.individualDocs,
      ].map((docItem) => ({
        ...docItem,
        uploadDate: todayStr,
        signatureDate: todayStr,
        status: 'Signed',
      }));

      const findDocId = (key: string) =>
        compiledPacket.individualDocs.find((d) => d.key === key)?.id;

      const nextMarginChecklist = Array.isArray(signedApp.complianceReviewMarginChecklist)
        ? signedApp.complianceReviewMarginChecklist.map((m) =>
            m.id === 'all_docs_signed_by_client'
              ? { ...m, checked: true, comment: m.comment || `Signed by client (${todayStr})` }
              : m
          )
        : signedApp.complianceReviewMarginChecklist;

      const nextDocNotes = {
        ...(signedApp.complianceReviewDocumentNotes || {}),
        all_docs_signed_by_client: {
          checked: true,
          note:
            signedApp.complianceReviewDocumentNotes?.all_docs_signed_by_client?.note ||
            `Signed by client on ${todayStr}`,
        },
      };

      const completedProfile: ClientProgramProfile = {
        ...signedApp,
        generatedAttachments: newAttachments,
        combinedPacketFileId: compiledPacket.combinedDoc.id,
        certificationChecklist: compiledPacket.checklistItems,
        complianceReviewMarginChecklist: nextMarginChecklist,
        complianceReviewDocumentNotes: nextDocNotes,
        documents: {
          ...(signedApp.documents || {
            app: false,
            tic: false,
            qualificationDocs: false,
            consentToRelease: false,
            programGuidelines: false,
          }),
          app: true,
          tic: true,
          qualificationDocs: true,
          consentToRelease: true,
          programGuidelines: true,
          acceptanceOfProgramRules: true,
          allDocsSignedByClient: true,
          applicationId: findDocId('application_pdf') || signedApp.documents?.applicationId,
          ticId: findDocId('tic_0059') || signedApp.documents?.ticId,
          consentId: findDocId('consent_to_release') || signedApp.documents?.consentId,
          programGuidelinesId:
            findDocId('program_guidelines') || signedApp.documents?.programGuidelinesId,
          acceptanceOfProgramRulesId:
            findDocId('acceptance_of_program_rules') || signedApp.documents?.acceptanceOfProgramRulesId,
        },
        notes:
          (signedApp.notes || '') +
          `[${new Date().toLocaleString()}] ${currentUser?.name || 'Staff'}: Client signature collected via "Documents for Review & Signature"; signature applied across application, HUD 0059 TIC, consent, and guidelines packet and "Needs Client Signatures" notification cleared.\n`,
      };

      if (app.submittedViaExternalLink || app.id.startsWith('cp-ext-')) {
        try {
          await fetch(`/api/public/tic-applications/${encodeURIComponent(app.id)}/link-tic`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ticId: completedProfile.documents?.ticId,
              agentName: currentUser?.name || 'Compliance Staff',
              ticData: completedProfile.ticData,
              signatureDataUrl,
              allFormsSigned: true,
              needsClientSignature: false,
              documentSignatures: nextDocumentSignatures,
              documentSignatureDates: nextDocumentSignatureDates,
              documents: completedProfile.documents,
              certificationChecklist: completedProfile.certificationChecklist,
              combinedPacketFileId: completedProfile.combinedPacketFileId,
              generatedAttachments: completedProfile.generatedAttachments,
            }),
          });
        } catch (syncErr) {
          console.warn('External application signature sync warning:', syncErr);
        }
      }

      setServerApps((prev) => {
        const exists = prev.some((a) => a.id === app.id);
        return exists ? prev.map((a) => (a.id === app.id ? completedProfile : a)) : [completedProfile, ...prev];
      });
      if (onUpdateClientProfiles) {
        const exists = (clientProfiles || []).some((cp) => cp.id === app.id);
        const nextProfiles = exists
          ? (clientProfiles || []).map((cp) => (cp.id === app.id ? completedProfile : cp))
          : [completedProfile, ...(clientProfiles || [])];
        onUpdateClientProfiles(nextProfiles);
      }

      setSigningApp(null);
      setFeedback({
        type: 'success',
        message: `Completed client signatures for ${completedProfile.clientName} (${completedProfile.clientFileNumber}) and updated signed packet.`,
      });
    } catch (err: any) {
      console.error('Signature completion failed:', err);
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to complete client signatures.',
      });
    } finally {
      setIsSavingSignature(false);
    }
  };

  const downloadAttachment = (fileName: string, content: string) => {
    if (!content) return;
    const url = toPdfBlobUrl(content);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (url.startsWith('blob:')) {
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }
  };

  const loadApplications = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/public/tic-applications');
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.applications)) {
        setServerApps(data.applications);
      } else {
        throw new Error(data?.error || 'Unable to load waitlist applications.');
      }
    } catch (err: any) {
      setLoadError(err?.message || 'Unable to load waitlist applications from server.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const mergedApplications = useMemo(() => {
    const byId = new Map<string, ClientProgramProfile>();
    (clientProfiles || []).forEach((cp) => {
      const norm = normalizeWaitlistStatus(cp.status);
      if (
        cp.submittedViaExternalLink ||
        norm === 'Submitted New Application' ||
        norm === 'Application Review' ||
        norm === 'Pending/Applied' ||
        norm === 'Cancelled'
      ) {
        byId.set(cp.id, { ...cp, status: norm as ClientProgramProfile['status'] });
      }
    });
    (serverApps || []).forEach((app) => {
      const existing = byId.get(app.id);
      const mergedDocs = {
        ...(app.documents || {
          app: false,
          tic: false,
          qualificationDocs: false,
          consentToRelease: false,
          programGuidelines: false,
        }),
        ...(existing?.documents || {}),
        tic: Boolean(existing?.documents?.tic || existing?.documents?.ticId || app.documents?.tic || app.documents?.ticId),
        ticId: existing?.documents?.ticId || app.documents?.ticId,
      };
      byId.set(app.id, {
        ...app,
        status: normalizeWaitlistStatus(app.status) as ClientProgramProfile['status'],
        documents: mergedDocs,
      });
    });
    return Array.from(byId.values()).sort((a, b) => {
      const da = new Date(a.submittedAt || a.certificationDate || 0).getTime();
      const db = new Date(b.submittedAt || b.certificationDate || 0).getTime();
      return db - da;
    });
  }, [clientProfiles, serverApps]);

  const statusCounts = useMemo(() => {
    let submitted = 0;
    let review = 0;
    let pendingApplied = 0;
    let cancelled = 0;
    mergedApplications.forEach((app) => {
      const s = normalizeWaitlistStatus(app.status);
      if (s === 'Submitted New Application') submitted += 1;
      else if (s === 'Application Review') review += 1;
      else if (s === 'Pending/Applied') pendingApplied += 1;
      else if (s === 'Cancelled') cancelled += 1;
    });
    return {
      total: mergedApplications.length,
      submitted,
      review,
      pendingApplied,
      cancelled,
    };
  }, [mergedApplications]);

  const filteredApplications = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return mergedApplications.filter((app) => {
      const s = normalizeWaitlistStatus(app.status);
      if (statusFilter !== 'ALL' && s !== statusFilter) return false;
      if (!q) return true;
      return (
        (app.clientName || '').toLowerCase().includes(q) ||
        (app.clientFileNumber || '').toLowerCase().includes(q) ||
        (app.email || '').toLowerCase().includes(q) ||
        (app.phone || '').toLowerCase().includes(q) ||
        (app.programName || '').toLowerCase().includes(q) ||
        (app.ticData?.propertyName || '').toLowerCase().includes(q) ||
        (app.ticData?.unitNumber || '').toLowerCase().includes(q) ||
        (app.reviewedByAgentName || '').toLowerCase().includes(q) ||
        s.toLowerCase().includes(q)
      );
    });
  }, [mergedApplications, searchTerm, statusFilter]);

  const selectedApp = useMemo(() => {
    if (filteredApplications.length === 0) return null;
    return filteredApplications.find((a) => a.id === selectedId) || filteredApplications[0];
  }, [filteredApplications, selectedId]);

  const syncToParentProfiles = (updated: ClientProgramProfile) => {
    if (!onUpdateClientProfiles) return;
    const exists = (clientProfiles || []).some((p) => p.id === updated.id);
    const next = exists
      ? (clientProfiles || []).map((p) => (p.id === updated.id ? { ...p, ...updated } : p))
      : [updated, ...(clientProfiles || [])];
    onUpdateClientProfiles(next);
  };

  const handleBeginReview = async (app: ClientProgramProfile) => {
    setBusyId(app.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/public/tic-applications/${encodeURIComponent(app.id)}/begin-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentName: currentUser?.name || 'Compliance Staff',
          agentEmpId: currentUser?.empId || 'STAFF',
          agentEmail: currentUser?.email || 'helpdesk@myampcg.online',
          profile: app,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data?.error || 'Failed to begin application review.');
      }
      const updatedApp: ClientProgramProfile = data.application;
      setServerApps((prev) => {
        const exists = prev.some((item) => item.id === updatedApp.id);
        return exists ? prev.map((item) => (item.id === updatedApp.id ? updatedApp : item)) : [updatedApp, ...prev];
      });
      syncToParentProfiles(updatedApp);
      setSelectedId(updatedApp.id);
      setFeedback({
        type: 'success',
        message: `${updatedApp.clientName} (${updatedApp.clientFileNumber}) moved to Application Review by ${updatedApp.reviewedByAgentName}.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to begin application review.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    const { app, reason } = cancelTarget;
    setBusyId(app.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/public/tic-applications/${encodeURIComponent(app.id)}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentName: currentUser?.name || 'Compliance Staff',
          agentEmpId: currentUser?.empId || 'STAFF',
          agentEmail: currentUser?.email || 'helpdesk@myampcg.online',
          reason: reason.trim(),
          profile: app,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data?.error || 'Failed to cancel application.');
      }
      const updatedApp: ClientProgramProfile = data.application;
      setServerApps((prev) => {
        const exists = prev.some((item) => item.id === updatedApp.id);
        return exists ? prev.map((item) => (item.id === updatedApp.id ? updatedApp : item)) : [updatedApp, ...prev];
      });
      syncToParentProfiles(updatedApp);
      setCancelTarget(null);
      setSelectedId(updatedApp.id);
      setFeedback({
        type: 'success',
        message: `Application ${updatedApp.clientFileNumber} (${updatedApp.clientName}) cancelled.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to cancel application.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleGenerateFromApp = (app: ClientProgramProfile) => {
    if (!onGenerateTic) return;
    syncToParentProfiles(app);
    onGenerateTic(app);
  };

  const handleConfirmDeleteAttachment = async () => {
    if (!deleteTarget) return;
    const { app, fileId, fileName } = deleteTarget;
    setBusyId(app.id);
    setFeedback(null);
    try {
      let updatedApp: ClientProgramProfile | null = null;
      if (app.submittedViaExternalLink || app.id.startsWith('cp-ext-')) {
        const res = await fetch(
          `/api/public/tic-applications/${encodeURIComponent(app.id)}/attachments/${encodeURIComponent(fileId)}`,
          { method: 'DELETE' }
        );
        const data = await res.json();
        if (res.ok && data.success && data.application) {
          updatedApp = data.application;
        }
      }

      if (!updatedApp) {
        const nextAttachments = (app.generatedAttachments || []).filter((a) => a.id !== fileId);
        const nextOtherIds = (app.documents?.otherDocumentIds || []).filter((id) => id !== fileId);
        updatedApp = {
          ...app,
          generatedAttachments: nextAttachments,
          combinedPacketFileId: app.combinedPacketFileId === fileId ? '' : app.combinedPacketFileId,
          documents: {
            ...(app.documents || {
              app: false,
              tic: false,
              qualificationDocs: false,
              consentToRelease: false,
              programGuidelines: false,
            }),
            otherDocumentIds: nextOtherIds,
            ...(app.documents?.applicationId === fileId ? { applicationId: undefined, app: false } : {}),
            ...(app.documents?.ticId === fileId ? { ticId: undefined, tic: false } : {}),
            ...(app.documents?.consentId === fileId ? { consentId: undefined, consentToRelease: false } : {}),
            ...(app.documents?.qualificationDocsId === fileId
              ? { qualificationDocsId: undefined, qualificationDocs: false }
              : {}),
            ...(app.documents?.programGuidelinesId === fileId
              ? { programGuidelinesId: undefined, programGuidelines: false }
              : {}),
            ...(app.documents?.acceptanceOfProgramRulesId === fileId
              ? { acceptanceOfProgramRulesId: undefined, acceptanceOfProgramRules: false }
              : {}),
          },
        };
      }

      setServerApps((prev) => prev.map((item) => (item.id === app.id ? updatedApp! : item)));
      syncToParentProfiles(updatedApp);
      if (previewPdf?.fileId === fileId) {
        setPreviewPdf(null);
      }
      setDeleteTarget(null);
      setFeedback({
        type: 'success',
        message: `Deleted generated PDF "${fileName}" from ${app.clientName} (${app.clientFileNumber}).`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to delete generated PDF.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const filterButtons: { id: WaitlistStatusFilter; label: string; count: number }[] = [
    { id: 'ALL', label: 'All Applicants', count: statusCounts.total },
    { id: 'Submitted New Application', label: 'Submitted New Application', count: statusCounts.submitted },
    { id: 'Application Review', label: 'Application Review', count: statusCounts.review },
    { id: 'Pending/Applied', label: 'Pending / Applied', count: statusCounts.pendingApplied },
    { id: 'Cancelled', label: 'Cancelled', count: statusCounts.cancelled },
  ];

  return (
    <section
      aria-label="Applicant and Waitlist Queue"
      className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 space-y-4 text-slate-900"
    >
      {/* Header & Search Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search applicant, file #, unit, agent..."
              aria-label="Search applicant or waitlist applications"
              className="w-full pl-8 pr-8 py-1.5 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear waitlist search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={loadApplications}
            disabled={isLoading}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Interactive Filter Segmented Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {filterButtons.map((btn) => {
            const active = statusFilter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setStatusFilter(btn.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{btn.label}</span>
                <span className="font-mono tabular-nums text-[11px] text-slate-500">
                  {btn.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="text-xs text-slate-500 font-mono tabular-nums">
          Showing {filteredApplications.length} of {mergedApplications.length}
        </div>
      </div>

      {/* Inline Feedback Banner */}
      {feedback && (
        <div
          className={`px-3.5 py-2.5 rounded-lg border text-xs flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {loadError && (
        <div className="px-3.5 py-2.5 rounded-lg border border-amber-200 bg-amber-50 text-xs text-amber-900 flex items-center justify-between gap-2">
          <span>{loadError}</span>
          <button type="button" onClick={loadApplications} className="font-semibold underline">
            Retry
          </button>
        </div>
      )}

      {/* Main Split View: Scrollable Queue + Application Inspector */}
      {isLoading && mergedApplications.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500">
          Loading applicant and waitlist records...
        </div>
      ) : filteredApplications.length === 0 ? (
        <div className="py-10 px-4 text-center border border-dashed border-slate-200 rounded-lg space-y-1.5">
          <p className="text-sm font-semibold text-slate-700">
            No matching applicants in {statusFilter === 'ALL' ? 'the waitlist' : `"${statusFilter}"`}.
          </p>
          <p className="text-xs text-slate-500">
            {searchTerm
              ? 'Try clearing your search term or switching status tabs.'
              : 'Applications submitted via the external 0059 TIC client link will appear here automatically.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Scrollable Queue List */}
          <div
            className={`lg:col-span-7 border border-slate-200 rounded-lg overflow-hidden ${
              compact ? 'max-h-[340px]' : 'max-h-[420px]'
            } overflow-y-auto divide-y divide-slate-200 bg-white`}
          >
            {filteredApplications.map((app) => {
              const normStatus = normalizeWaitlistStatus(app.status);
              const isSelected = selectedApp?.id === app.id;
              const isBusy = busyId === app.id;
              const tic = app.ticData || {};
              const hasTic = Boolean(app.documents?.tic || app.documents?.ticId);
              const statusTextColor =
                normStatus === 'Submitted New Application'
                  ? 'text-blue-700'
                  : normStatus === 'Application Review'
                  ? 'text-amber-700'
                  : 'text-slate-500';

              return (
                <div
                  key={app.id}
                  onClick={() => setSelectedId(app.id)}
                  className={`p-3.5 cursor-pointer transition-colors ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {app.clientName}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="text-xs font-mono text-slate-600 tabular-nums">
                          {app.clientFileNumber}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className={`text-xs font-semibold ${statusTextColor}`}>
                          {normStatus === 'Approved'
                            ? 'Compliance Approved'
                            : normStatus === 'Corrections Requested'
                            ? 'Reviewed Needs Corrections'
                            : normStatus === 'Denied'
                            ? 'Compliance Reviewed Denied'
                            : normStatus}
                        </span>
                        {app.status === 'Approved' ? (
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-600 text-white rounded-full">
                            Compliance Approved
                          </span>
                        ) : app.status === 'Corrections Requested' ? (
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-yellow-400 text-slate-950 border border-yellow-500 rounded-full">
                            Reviewed Needs Corrections
                          </span>
                        ) : app.status === 'Denied' ? (
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-red-600 text-white rounded-full">
                            Compliance Reviewed Denied
                          </span>
                        ) : (app.submittedToCompliance || app.status === 'Compliance Review') ? (
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-red-600 text-white rounded-full">
                            Compliance Review
                          </span>
                        ) : null}
                        {app.needsClientSignature && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSigningApp(app);
                            }}
                            className="px-2 py-0.5 text-[11px] font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 rounded-full inline-flex items-center gap-1 transition-colors"
                          >
                            <FileSignature className="w-3 h-3 text-amber-700" />
                            <span>Needs Client Signatures</span>
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="truncate">
                          {tic.propertyName || app.programName || '0059 TIC Application'}
                          {tic.unitNumber ? ` / Unit ${tic.unitNumber}` : ''}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          ${Number(tic.annualIncome || 0).toLocaleString()}/yr
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {app.submittedAt
                            ? new Date(app.submittedAt).toLocaleDateString()
                            : app.certificationDate || '—'}
                        </span>
                        {hasTic && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-emerald-700">TIC Generated</span>
                          </>
                        )}
                      </div>

                      {normStatus === 'Application Review' && app.reviewedByAgentName && (
                        <p className="text-xs text-slate-600">
                          Reviewing Agent: <span className="font-medium text-slate-900">{app.reviewedByAgentName}</span>{' '}
                          <span className="font-mono text-slate-500">({app.reviewedByAgentEmpId || 'STAFF'})</span>
                        </p>
                      )}
                    </div>

                    {/* Row Actions */}
                    <div
                      className="flex flex-wrap items-center gap-1.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {onGenerateTic && normStatus !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => handleGenerateFromApp(app)}
                          className="px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>{hasTic ? 'View / Edit TIC' : 'Generate TIC'}</span>
                        </button>
                      )}

                      {normStatus !== 'Application Review' && normStatus !== 'Cancelled' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleBeginReview(app)}
                          className="px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors disabled:opacity-50"
                        >
                          <Play className="w-3 h-3" />
                          <span>{isBusy ? 'Starting...' : 'Begin/Start'}</span>
                        </button>
                      )}

                      {normStatus !== 'Cancelled' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setCancelTarget({ app, reason: '' })}
                          className="px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 rounded-md whitespace-nowrap shrink-0 transition-colors disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Application Quick Detail & TIC Summary */}
          <div className="lg:col-span-5 border border-slate-200 rounded-lg p-4 bg-slate-50/70 space-y-3">
            {!selectedApp ? (
              <p className="text-xs text-slate-500 text-center py-8">
                Select an applicant from the list to view 0059 details and generate a TIC.
              </p>
            ) : (() => {
              const app = selectedApp;
              const normStatus = normalizeWaitlistStatus(app.status);
              const tic = app.ticData || {};
              const members: any[] = Array.isArray(tic.householdMembers) ? tic.householdMembers : [];
              const hasTic = Boolean(app.documents?.tic || app.documents?.ticId);
              const isBusy = busyId === app.id;

              return (
                <>
                  <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 truncate">{app.clientName}</h3>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5">
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          {app.clientFileNumber} ·{' '}
                          {normStatus === 'Approved'
                            ? 'Compliance Approved'
                            : normStatus === 'Corrections Requested'
                            ? 'Reviewed Needs Corrections'
                            : normStatus === 'Denied'
                            ? 'Compliance Reviewed Denied'
                            : normStatus}
                        </p>
                        {app.status === 'Approved' ? (
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-600 text-white rounded-full">
                            Compliance Approved
                          </span>
                        ) : app.status === 'Corrections Requested' ? (
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-yellow-400 text-slate-950 border border-yellow-500 rounded-full">
                            Reviewed Needs Corrections
                          </span>
                        ) : app.status === 'Denied' ? (
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-red-600 text-white rounded-full">
                            Compliance Reviewed Denied
                          </span>
                        ) : (app.submittedToCompliance || app.status === 'Compliance Review') ? (
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-red-600 text-white rounded-full">
                            Compliance Review
                          </span>
                        ) : null}
                        {app.needsClientSignature && (
                          <button
                            type="button"
                            onClick={() => setSigningApp(app)}
                            className="px-2 py-0.5 text-[11px] font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 rounded-full inline-flex items-center gap-1 transition-colors"
                          >
                            <FileSignature className="w-3 h-3 text-amber-700" />
                            <span>Needs Client Signatures</span>
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 truncate mt-0.5">
                        {app.email || 'No email'} {app.phone ? `· ${app.phone}` : ''}
                      </p>
                    </div>
                  </div>

                  {normStatus === 'Application Review' && (
                    <div className="text-xs bg-white border border-slate-200 rounded-md p-2.5 space-y-0.5">
                      <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                        <span>Reviewing Agent Details</span>
                      </div>
                      <p className="text-slate-600">
                        {app.reviewedByAgentName || currentUser?.name || 'Compliance Staff'} ·{' '}
                        <span className="font-mono">{app.reviewedByAgentEmpId || currentUser?.empId || 'STAFF'}</span>
                      </p>
                      <p className="text-slate-500 truncate">
                        {app.reviewedByAgentEmail || 'helpdesk@myampcg.online'}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-white border border-slate-200 rounded-md p-2.5">
                      <span className="block text-slate-500">Property / Unit</span>
                      <span className="font-semibold text-slate-900 truncate block mt-0.5">
                        {tic.propertyName || app.programName || '—'} {tic.unitNumber ? `#${tic.unitNumber}` : ''}
                      </span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-md p-2.5">
                      <span className="block text-slate-500">Certification Option</span>
                      <span className="font-semibold text-slate-900 truncate block mt-0.5">
                        {tic.certificationOption || 'Initial Certification'}
                      </span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-md p-2.5">
                      <span className="block text-slate-500">Household / Income</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums block mt-0.5">
                        {members.length || tic.householdSize || 1} member{(members.length || 1) === 1 ? '' : 's'} · $
                        {Number(tic.annualIncome || 0).toLocaleString()}
                      </span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-md p-2.5">
                      <span className="block text-slate-500">Rent / Assets</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums block mt-0.5">
                        ${Number(tic.tenantPaidRent || 0).toLocaleString()}/mo · ${Number(tic.totalAssets || 0).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {members.length > 0 && (
                    <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
                      <div className="px-2.5 py-1.5 bg-slate-100 border-b border-slate-200 text-[11px] font-semibold text-slate-700">
                        Household Roster ({members.length})
                      </div>
                      <div className="max-h-28 overflow-y-auto divide-y divide-slate-100 text-xs">
                        {members.map((m, idx) => (
                          <div key={m.id || idx} className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                            <span className="font-medium text-slate-800 truncate">
                              {m.firstName} {m.lastName}
                            </span>
                            <span className="text-slate-500 font-mono text-[11px] shrink-0">
                              {m.relationship || 'HEAD'} {m.dob ? `· ${m.dob}` : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(() => {
                    const submitter = app.submitterInfo || tic.submitterInfo;
                    const employment = app.employmentInfo || tic.employmentInfo;
                    const tos = app.tosAgreement || tic.tosAgreement;
                    const checklist = app.certificationChecklist || tic.certificationChecklist || [];
                    const attachments: GeneratedAttachmentDoc[] = Array.isArray(app.generatedAttachments)
                      ? app.generatedAttachments
                      : [];
                    const combinedDoc =
                      attachments.find((d) => d.isCombinedPacket || d.key === 'combined_packet') ||
                      attachments[0];
                    const orderedDocs = attachments.filter(
                      (d) => !d.isCombinedPacket && d.key !== 'combined_packet'
                    );
                    const employmentLabel =
                      employment?.employmentSelection === 'employed'
                        ? 'Currently Employed (Verification Included)'
                        : employment?.employmentSelection === 'self_employed'
                        ? 'Self-Employed (Affidavit Included)'
                        : employment?.employmentSelection === 'both'
                        ? 'Employed & Self-Employed (Both Forms)'
                        : employment?.employmentSelection === 'not_employed'
                        ? 'Not Currently Employed'
                        : 'Not Disclosed';

                    const hasPacketInfo = Boolean(
                      submitter || employment || tos || checklist.length > 0 || attachments.length > 0
                    );
                    if (!hasPacketInfo) return null;

                    return (
                      <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
                        <div className="px-2.5 py-2 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-800">
                            <ClipboardList className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span>Certification Checklist &amp; Packet Attachments</span>
                          </div>
                          {combinedDoc?.content ? (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  openAttachmentPreview(combinedDoc.filename, combinedDoc.content, {
                                    appId: app.id,
                                    fileId: combinedDoc.id,
                                  })
                                }
                                className="px-2 py-1 text-[11px] font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded flex items-center gap-1 whitespace-nowrap"
                              >
                                <Eye className="w-3 h-3" />
                                <span>View Combined PDF</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => downloadAttachment(combinedDoc.filename, combinedDoc.content)}
                                className="px-2 py-1 text-[11px] font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded flex items-center gap-1 whitespace-nowrap"
                              >
                                <Download className="w-3 h-3" />
                                <span>Download</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    app,
                                    fileId: combinedDoc.id,
                                    fileName: combinedDoc.filename,
                                  })
                                }
                                className="px-2 py-1 text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded flex items-center gap-1 whitespace-nowrap"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Delete</span>
                              </button>
                            </div>
                          ) : app.combinedPacketFileId ? (
                            <a
                              href={`/api/public/tic-applications/${encodeURIComponent(app.id)}/packet.pdf`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2 py-1 text-[11px] font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded flex items-center gap-1 whitespace-nowrap shrink-0"
                            >
                              <Download className="w-3 h-3" />
                              <span>Download Combined PDF</span>
                            </a>
                          ) : null}
                        </div>

                        <div className="p-2.5 space-y-2 text-xs">
                          <div className="grid grid-cols-1 gap-1.5 text-[11px] bg-slate-50 border border-slate-200 rounded p-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-500">Submitter</span>
                              <span className="font-medium text-slate-900 truncate">
                                {submitter?.submitterName || app.clientName}{' '}
                                <span className="text-slate-500">
                                  ({submitter?.submitterRole || submitter?.submittedByType || 'Applicant'})
                                </span>
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-500">Employment</span>
                              <span className="font-medium text-slate-900 truncate">{employmentLabel}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-500">Terms (TOS.ampcg.online)</span>
                              <span className={tos?.accepted ? 'font-semibold text-emerald-700' : 'text-slate-600'}>
                                {tos?.accepted
                                  ? `Accepted ${tos.acceptedAt ? `· ${new Date(tos.acceptedAt).toLocaleDateString()}` : ''}`
                                  : 'Pending'}
                              </span>
                            </div>
                          </div>

                          {(orderedDocs.length > 0 || checklist.length > 0) && (
                            <div className="divide-y divide-slate-100 border border-slate-200 rounded">
                              {(orderedDocs.length > 0
                                ? orderedDocs.map((docItem, idx) => ({
                                    key: docItem.id || `${idx}`,
                                    docKey: docItem.key || '',
                                    fileId: docItem.id,
                                    order: docItem.order || idx + 1,
                                    title: docItem.title,
                                    filename: docItem.filename,
                                    content: docItem.content,
                                    included: true,
                                    statusLabel: 'In Packet',
                                  }))
                                : checklist.map((item) => ({
                                    key: item.key,
                                    docKey: item.key,
                                    fileId: '',
                                    order: item.order,
                                    title: item.title,
                                    filename: item.filename || `${item.title.replace(/\s+/g, '_')}.pdf`,
                                    content: '',
                                    included: item.included,
                                    statusLabel: item.status,
                                  }))
                              ).map((row) => {
                                const canonicalKey = row.docKey || row.key;
                                const isSigTrackable =
                                  canonicalKey !== 'cover_checklist' &&
                                  canonicalKey !== 'combined_packet' &&
                                  canonicalKey !== 'all_docs_signed_by_client';
                                const docSigMap = {
                                  ...(app.documentSignatures || {}),
                                  ...(tic.documentSignatures || {}),
                                };
                                const hasRowSig =
                                  Boolean(docSigMap[canonicalKey] || docSigMap[row.key]) ||
                                  (!app.needsClientSignature &&
                                    Boolean(app.allFormsSigned || app.signatureDataUrl || tic.tenantSignatureUrl));
                                return (
                                <div
                                  key={row.key}
                                  className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px]"
                                >
                                  <div className="min-w-0 flex flex-wrap items-center gap-1.5">
                                    <span className="font-mono text-slate-400 tabular-nums">
                                      #{row.order}
                                    </span>
                                    <span className={row.included ? 'font-medium text-slate-800' : 'text-slate-400 line-through'}>
                                      {row.title}
                                    </span>
                                    {row.included && isSigTrackable && (
                                      hasRowSig ? (
                                        <span className="px-1.5 py-0.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 text-[10px] font-semibold inline-flex items-center gap-1 whitespace-nowrap">
                                          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                                          <span>Signed</span>
                                        </span>
                                      ) : (
                                        <span className="px-1.5 py-0.5 rounded border border-amber-300 bg-amber-50 text-amber-900 text-[10px] font-semibold inline-flex items-center gap-1 whitespace-nowrap">
                                          <PenTool className="w-2.5 h-2.5 text-amber-700" />
                                          <span>Signature Required</span>
                                        </span>
                                      )
                                    )}
                                  </div>
                                  {row.content ? (
                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          openAttachmentPreview(row.filename, row.content, {
                                            appId: app.id,
                                            fileId: row.fileId,
                                          })
                                        }
                                        className="px-1.5 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 border border-blue-200 rounded"
                                      >
                                        View
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => downloadAttachment(row.filename, row.content)}
                                        className="px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 rounded"
                                      >
                                        PDF
                                      </button>
                                      {row.fileId && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setDeleteTarget({
                                              app,
                                              fileId: row.fileId,
                                              fileName: row.filename,
                                            })
                                          }
                                          className="px-1.5 py-0.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 border border-rose-200 rounded"
                                        >
                                          Delete
                                        </button>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-[11px] text-slate-400 shrink-0">
                                      {row.statusLabel}
                                    </span>
                                  )}
                                </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Primary Action Bar in Inspector */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {onGenerateTic && normStatus !== 'Cancelled' && (
                      <button
                        type="button"
                        onClick={() => handleGenerateFromApp(app)}
                        className="flex-1 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>{hasTic ? 'Open / Regenerate 0059 TIC' : 'Generate 0059 TIC from Application'}</span>
                      </button>
                    )}

                    {normStatus !== 'Application Review' && normStatus !== 'Cancelled' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleBeginReview(app)}
                        className="px-3 py-2 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors disabled:opacity-50"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Begin/Start Application</span>
                      </button>
                    )}

                    {normStatus !== 'Cancelled' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setCancelTarget({ app, reason: '' })}
                        className="px-3 py-2 text-xs font-semibold text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancel Application</span>
                      </button>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-[3500]">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">Cancel Application</h3>
                <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                  {cancelTarget.app.clientName} · {cancelTarget.app.clientFileNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                aria-label="Close cancel modal"
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Cancellation Reason (included in applicant notice)
              </label>
              <textarea
                rows={3}
                value={cancelTarget.reason}
                onChange={(e) => setCancelTarget({ ...cancelTarget, reason: e.target.value })}
                placeholder="Optional reason for cancelling this application..."
                className="w-full px-3 py-2 text-xs text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Keep Application
              </button>
              <button
                type="button"
                disabled={busyId === cancelTarget.app.id}
                onClick={handleConfirmCancel}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:bg-slate-400 rounded-lg"
              >
                {busyId === cancelTarget.app.id ? 'Cancelling...' : 'Confirm Cancel Application'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Delete Generated PDF Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-[3700]">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 text-rose-700">
                <Trash2 className="w-5 h-5 shrink-0" />
                <h3 className="text-base font-bold text-slate-900">Delete Generated PDF?</h3>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                aria-label="Close delete confirmation"
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Remove <strong>{deleteTarget.fileName}</strong> from {deleteTarget.app.clientName}&apos;s generated packet attachments?
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.app.id}
                onClick={handleConfirmDeleteAttachment}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:bg-slate-400 rounded-lg"
              >
                {busyId === deleteTarget.app.id ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inline PDF Preview Modal */}
      {previewPdf && (
        <div className="fixed inset-0 bg-slate-900/70 flex items-center justify-center p-4 z-[3600]">
          <div className="bg-white border border-slate-200 rounded-xl shadow-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 truncate">{previewPdf.name}</h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => downloadAttachment(previewPdf.name, previewPdf.content)}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                {previewPdf.appId && previewPdf.fileId && (() => {
                  const targetApp = mergedApplications.find((a) => a.id === previewPdf.appId);
                  if (!targetApp) return null;
                  return (
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          app: targetApp,
                          fileId: previewPdf.fileId!,
                          fileName: previewPdf.name,
                        })
                      }
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete PDF</span>
                    </button>
                  );
                })()}
                <button
                  type="button"
                  onClick={() => setPreviewPdf(null)}
                  aria-label="Close PDF preview"
                  className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100 overflow-hidden flex flex-col">
              <PdfCanvasViewer
                src={previewPdf.content}
                title={previewPdf.name}
                className="w-full h-full flex-1"
              />
            </div>
          </div>
        </div>
      )}

      {/* Re-openable Documents for Review & Signature Modal */}
      {signingApp && (
        <div className="fixed inset-0 bg-slate-900/70 flex items-center justify-center p-4 z-[3700]">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <FileSignature className="w-5 h-5 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold truncate">Documents for Review &amp; Signature</h3>
                  <p className="text-xs text-slate-300 font-mono truncate">
                    {signingApp.clientName} · {signingApp.clientFileNumber}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSigningApp(null)}
                aria-label="Close signing modal"
                className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              <DocumentsReviewSignaturePanel
                clientName={signingApp.clientName}
                clientEmail={signingApp.email}
                clientAddress={signingApp.ticData?.address || ''}
                clientFileNumber={signingApp.clientFileNumber}
                programLabel={signingApp.programName || 'Selected Housing Program'}
                householdSize={signingApp.ticData?.householdSize || 1}
                annualIncome={signingApp.ticData?.annualIncome || 0}
                totalAssets={signingApp.ticData?.totalAssets || 0}
                profile={signingApp}
                ticData={signingApp.ticData}
                generatedAttachments={signingApp.generatedAttachments}
                allowClientNotPresent={false}
                isSubmitting={isSavingSignature}
                signButtonLabel="Sign & Complete Client Documents"
                onBack={() => setSigningApp(null)}
                backLabel="Cancel"
                onSignSubmit={(sigUrl, sigPaths) =>
                  handleCompleteClientSignatures(signingApp, sigUrl, sigPaths)
                }
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default ApplicantWaitlistModule;
