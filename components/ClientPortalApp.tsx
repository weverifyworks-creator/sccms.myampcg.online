import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  HelpCircle,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  PenTool,
  RefreshCw,
  Send,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import SignaturePad, { Point } from './SignaturePad';
import PdfCanvasViewer from './PdfCanvasViewer';
import {
  CertificationChecklistItem,
  ClientHelpdeskInquiry,
  ClientProgramProfile,
  GeneratedAttachmentDoc,
  HelpdeskCategory,
  LihtcTicFormData,
} from '../types';
import { compileApplicationPacket } from '../services/applicationPacketPdfService';

const HELPDESK_SHIELD_LOGO = '/assets/aistudio/Screenshot_2026-12-15_20.36.36_66a7b598.png';
const AMPCG_LOGO_FALLBACK = '/ampcgfoundationlogo.png';
const EHO_LOGO_URL = '/eho-logo.svg';

export type ExternalPortalMode = 'client' | 'helpdesk';

export function detectExternalPortalMode(): ExternalPortalMode | null {
  if (typeof window === 'undefined') return null;
  const hostname = window.location.hostname.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  const search = new URLSearchParams(window.location.search);

  if (
    hostname === 'helpdesk.myampcg.online' ||
    search.get('portal') === 'helpdesk' ||
    search.get('page') === 'helpdesk' ||
    path.startsWith('/helpdesk') ||
    hash.includes('portal=helpdesk')
  ) {
    return 'helpdesk';
  }

  if (
    hostname === 'myampcg.online' ||
    hostname === 'www.myampcg.online' ||
    search.get('portal') === 'client' ||
    search.get('page') === 'client-portal' ||
    path.startsWith('/client-portal') ||
    path.startsWith('/myampcg') ||
    hash.includes('portal=client')
  ) {
    return 'client';
  }

  return null;
}

type SigPadHandle = { clear: () => void; isEmpty: () => boolean; toDataURL: () => string | null; getPaths: () => Point[][] } | null;

type ClientWorkspaceTab = 'overview' | 'documents' | 'sign' | 'inquiries';
type AuthViewMode = 'password' | 'claim' | 'reset';

const STATUS_STEPS = [
  'Submitted New Application',
  'Application Review',
  'Compliance Review',
  'Approved',
];

function getStatusStepIndex(status: string): number {
  const norm = (status || '').toLowerCase();
  if (norm.includes('approved') || norm === 'eligible') return 3;
  if (norm.includes('compliance')) return 2;
  if (norm.includes('review') || norm.includes('correction')) return 1;
  return 0;
}

interface ClientPortalAppProps {
  initialMode?: ExternalPortalMode;
}

const ClientPortalApp: React.FC<ClientPortalAppProps> = ({ initialMode = 'client' }) => {
  const initialParams = useMemo(() => {
    if (typeof window === 'undefined') return new URLSearchParams();
    return new URLSearchParams(window.location.search);
  }, []);

  const [portalMode, setPortalMode] = useState<ExternalPortalMode>(initialMode);

  // Security: Auth token is kept strictly in React memory (never persisted in Web Storage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [clientIdentity, setClientIdentity] = useState<{ email: string; name: string } | null>(null);
  const [applications, setApplications] = useState<ClientProgramProfile[]>([]);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [inquiries, setInquiries] = useState<ClientHelpdeskInquiry[]>([]);
  const [activeTab, setActiveTab] = useState<ClientWorkspaceTab>('overview');

  // Auth form states
  const prefillEmail = initialParams.get('email') || '';
  const prefillFile = initialParams.get('fileNumber') || '';
  const [authView, setAuthView] = useState<AuthViewMode>(prefillEmail && prefillFile ? 'claim' : 'password');
  const [loginEmail, setLoginEmail] = useState(prefillEmail);
  const [loginPassword, setLoginPassword] = useState('');
  const [claimFileNumber, setClaimFileNumber] = useState(prefillFile);
  const [claimLastName, setClaimLastName] = useState('');
  const [claimNewPassword, setClaimNewPassword] = useState('');
  const [resetFileNumber, setResetFileNumber] = useState(prefillFile);
  const [resetCode, setResetCode] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetCodeRequested, setResetCodeRequested] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Document preview modal
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    filename: string;
    url: string;
    mimeType: string;
  } | null>(null);
  const [loadingAttachmentId, setLoadingAttachmentId] = useState<string | null>(null);

  // Document upload states
  const [uploadChecklistKey, setUploadChecklistKey] = useState('');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadFile, setUploadFile] = useState<{ name: string; mimeType: string; size: number; content: string } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  // E-Signature states
  const sigPadRef = useRef<SigPadHandle>(null);
  const [selectedSignDocKey, setSelectedSignDocKey] = useState<string>('ALL_UNSIGNED');
  const [isSigning, setIsSigning] = useState(false);
  const [signFeedback, setSignFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Helpdesk inquiry submission & lookup states
  const [inqName, setInqName] = useState('');
  const [inqEmail, setInqEmail] = useState(prefillEmail);
  const [inqFileNumber, setInqFileNumber] = useState(prefillFile);
  const [inqCategory, setInqCategory] = useState<HelpdeskCategory>('Client Support');
  const [inqPriority, setInqPriority] = useState<'Low' | 'Medium' | 'High' | 'Urgent'>('Medium');
  const [inqSubject, setInqSubject] = useState('');
  const [inqMessage, setInqMessage] = useState('');
  const [inqAttachment, setInqAttachment] = useState<{ name: string; mimeType: string; size: number; content: string } | null>(null);
  const [isSendingInquiry, setIsSendingInquiry] = useState(false);
  const [inquiryFeedback, setInquiryFeedback] = useState<{ type: 'success' | 'error'; text: string; refNo?: string } | null>(null);
  const inqFileInputRef = useRef<HTMLInputElement>(null);

  // Public inquiry lookup (helpdesk.myampcg.online without full account login)
  const [lookupEmail, setLookupEmail] = useState(prefillEmail);
  const [lookupRef, setLookupRef] = useState(initialParams.get('inquiry') || '');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [publicInquiries, setPublicInquiries] = useState<ClientHelpdeskInquiry[]>([]);

  const selectedApplication = useMemo(() => {
    if (!applications.length) return null;
    return applications.find((a) => a.id === selectedAppId) || applications[0];
  }, [applications, selectedAppId]);

  // Keep inquiry defaults synced when signed in
  useEffect(() => {
    if (clientIdentity) {
      setInqName((prev) => prev || clientIdentity.name);
      setInqEmail(clientIdentity.email);
    }
    if (selectedApplication?.clientFileNumber) {
      setInqFileNumber((prev) => prev || selectedApplication.clientFileNumber);
    }
  }, [clientIdentity, selectedApplication]);

  // Cleanup Blob URL on preview modal close
  const closePreviewDoc = () => {
    if (previewDoc?.url?.startsWith('blob:')) {
      URL.revokeObjectURL(previewDoc.url);
    }
    setPreviewDoc(null);
  };

  const refreshPortalData = async (tokenOverride?: string) => {
    const token = tokenOverride || authToken;
    if (!token) return;
    const res = await fetch('/api/public/client-portal/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (res.ok && data.success) {
      setClientIdentity(data.client);
      setApplications(data.applications || []);
      setInquiries(data.inquiries || []);
      if (data.applications?.length && !selectedAppId) {
        setSelectedAppId(data.applications[0].id);
      }
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/public/client-portal/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'password',
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        if (data.needsActivation) {
          setAuthView('claim');
        }
        setAuthError(data.error || 'Sign in failed.');
        return;
      }
      setAuthToken(data.token);
      setClientIdentity(data.client);
      setApplications(data.applications || []);
      setSelectedAppId(data.applications?.[0]?.id || null);
      await refreshPortalData(data.token);
    } catch (err: any) {
      setAuthError(err?.message || 'Unable to connect to client portal.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleClaimAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/public/client-portal/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'claim',
          email: loginEmail.trim(),
          fileNumber: claimFileNumber.trim(),
          lastName: claimLastName.trim(),
          newPassword: claimNewPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setAuthError(data.error || 'Could not activate portal access.');
        return;
      }
      setAuthToken(data.token);
      setClientIdentity(data.client);
      setApplications(data.applications || []);
      setSelectedAppId(data.applications?.[0]?.id || null);
      await refreshPortalData(data.token);
    } catch (err: any) {
      setAuthError(err?.message || 'Network error activating account.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRequestResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/public/client-portal/request-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail.trim(),
          fileNumber: resetFileNumber.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setAuthError(data.error || 'Could not send reset code.');
        return;
      }
      setResetCodeRequested(true);
      setAuthNotice(data.message || 'Verification code emailed.');
    } catch (err: any) {
      setAuthError(err?.message || 'Failed to request reset code.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCompleteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/public/client-portal/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail.trim(),
          fileNumber: resetFileNumber.trim(),
          code: resetCode.trim(),
          newPassword: resetNewPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setAuthError(data.error || 'Reset failed.');
        return;
      }
      setAuthToken(data.token);
      setClientIdentity(data.client);
      setApplications(data.applications || []);
      setSelectedAppId(data.applications?.[0]?.id || null);
      await refreshPortalData(data.token);
    } catch (err: any) {
      setAuthError(err?.message || 'Unable to reset password.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = () => {
    closePreviewDoc();
    setAuthToken(null);
    setClientIdentity(null);
    setApplications([]);
    setSelectedAppId(null);
    setInquiries([]);
    setLoginPassword('');
  };

  const fetchSecureAttachmentBlobUrl = async (appId: string, doc: GeneratedAttachmentDoc): Promise<string | null> => {
    if (!authToken) return null;
    setLoadingAttachmentId(doc.id);
    try {
      const res = await fetch(
        `/api/public/client-portal/applications/${encodeURIComponent(appId)}/attachments/${encodeURIComponent(doc.id)}`,
        { headers: { Authorization: `Bearer ${authToken}` } }
      );
      if (!res.ok) return null;
      const blob = await res.blob();
      return URL.createObjectURL(blob);
    } finally {
      setLoadingAttachmentId(null);
    }
  };

  const handleViewAttachment = async (doc: GeneratedAttachmentDoc) => {
    if (!selectedApplication) return;
    const url = await fetchSecureAttachmentBlobUrl(selectedApplication.id, doc);
    if (!url) return;
    setPreviewDoc({
      title: doc.title || doc.filename,
      filename: doc.filename,
      url,
      mimeType: doc.mimeType || 'application/pdf',
    });
  };

  const handleDownloadAttachment = async (doc: GeneratedAttachmentDoc) => {
    if (!selectedApplication) return;
    const url = await fetchSecureAttachmentBlobUrl(selectedApplication.id, doc);
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.download = doc.filename || 'document.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const readFileToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read selected file.'));
      reader.readAsDataURL(file);
    });

  const handleSelectUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setUploadFeedback(null);
    if (!file) {
      setUploadFile(null);
      return;
    }
    const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setUploadFeedback({
        type: 'error',
        text: 'Only PDF, PNG, JPEG, or WEBP files are supported.',
      });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadFeedback({
        type: 'error',
        text: 'Maximum file size is 10 MB.',
      });
      return;
    }
    const content = await readFileToDataUrl(file);
    setUploadFile({
      name: file.name,
      mimeType: file.type,
      size: file.size,
      content,
    });
    if (!uploadTitle.trim()) {
      setUploadTitle(file.name.replace(/\.[^.]+$/, ''));
    }
  };

  const handleSubmitDocumentUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApplication || !authToken || !uploadFile) return;
    setUploadFeedback(null);
    setIsUploading(true);
    try {
      const matchedChecklist = selectedApplication.certificationChecklist?.find(
        (c) => c.key === uploadChecklistKey
      );
      const res = await fetch(
        `/api/public/client-portal/applications/${encodeURIComponent(selectedApplication.id)}/upload`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            checklistKey: uploadChecklistKey || undefined,
            title: uploadTitle.trim() || matchedChecklist?.title || uploadFile.name,
            filename: uploadFile.name,
            content: uploadFile.content,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setUploadFeedback({ type: 'error', text: data.error || 'Document upload failed.' });
        return;
      }
      setApplications((prev) => prev.map((a) => (a.id === selectedApplication.id ? data.application : a)));
      setUploadFile(null);
      setUploadTitle('');
      setUploadChecklistKey('');
      if (uploadInputRef.current) uploadInputRef.current.value = '';
      setUploadFeedback({
        type: 'success',
        text: 'Document uploaded and attached to your compliance file.',
      });
    } catch (err: any) {
      setUploadFeedback({ type: 'error', text: err?.message || 'Upload error.' });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSignDocuments = async () => {
    if (!selectedApplication || !authToken) return;
    setSignFeedback(null);

    if (!sigPadRef.current || sigPadRef.current.isEmpty()) {
      setSignFeedback({ type: 'error', text: 'Please draw your signature in the signature box first.' });
      return;
    }
    const sigDataUrl = sigPadRef.current.toDataURL();
    if (!sigDataUrl) {
      setSignFeedback({ type: 'error', text: 'Could not capture signature image. Please draw again.' });
      return;
    }

    setIsSigning(true);
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const nextDocSigs: Record<string, string> = { ...(selectedApplication.documentSignatures || {}) };
      const nextDocDates: Record<string, string> = { ...(selectedApplication.documentSignatureDates || {}) };
      const checklist: CertificationChecklistItem[] = Array.isArray(selectedApplication.certificationChecklist)
        ? selectedApplication.certificationChecklist
        : [];

      const signAllPending = selectedSignDocKey === 'ALL_UNSIGNED';
      if (!signAllPending) {
        nextDocSigs[selectedSignDocKey] = sigDataUrl;
        nextDocDates[selectedSignDocKey] = todayStr;
      } else {
        for (const item of checklist) {
          if (item.included && !nextDocSigs[item.key]) {
            nextDocSigs[item.key] = sigDataUrl;
            nextDocDates[item.key] = todayStr;
          }
        }
      }

      // Recompile packet PDFs when ticData is available so staff Waitlist and downloads contain the updated signature
      let recompiledAttachments: GeneratedAttachmentDoc[] | undefined;
      if (selectedApplication.ticData) {
        try {
          const tic: LihtcTicFormData = {
            ...selectedApplication.ticData,
            tenantSignatureUrl: sigDataUrl,
            tenantSignatureDates: [todayStr],
            documentSignatures: nextDocSigs,
            documentSignatureDates: nextDocDates,
          };
          const compiled = await compileApplicationPacket({
            fileNumber: selectedApplication.clientFileNumber,
            applicantName: selectedApplication.clientName,
            applicantEmail: selectedApplication.email || clientIdentity?.email || '',
            applicantPhone: selectedApplication.phone,
            programId: selectedApplication.programId,
            programName: selectedApplication.programName,
            applicationType: tic.applicationType || selectedApplication.certificationType,
            submittedAt: selectedApplication.submittedAt || selectedApplication.certificationDate,
            ticData: tic,
            submitterInfo: selectedApplication.submitterInfo || tic.submitterInfo,
            employmentInfo: selectedApplication.employmentInfo || tic.employmentInfo,
            tosAgreement: selectedApplication.tosAgreement || tic.tosAgreement,
            isZeroIncomeRequired: Boolean(tic.zeroIncomeAffidavit?.required),
            documentSignatures: nextDocSigs,
            documentSignatureDates: nextDocDates,
            customChecklistItems: selectedApplication.customChecklistItems,
            creditCheck: selectedApplication.creditCheck || tic.creditCheck,
          });
          recompiledAttachments = [compiled.combinedDoc, ...compiled.individualDocs];
        } catch (compileErr) {
          console.warn('Packet recompile skipped during client portal signature:', compileErr);
        }
      }

      const res = await fetch(
        `/api/public/client-portal/applications/${encodeURIComponent(selectedApplication.id)}/sign`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            signatureDataUrl: sigDataUrl,
            docKey: signAllPending ? undefined : selectedSignDocKey,
            signAllPending,
            signerName: selectedApplication.clientName,
            recompiledAttachments,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setSignFeedback({ type: 'error', text: data.error || 'Failed to record e-signature.' });
        return;
      }

      setApplications((prev) => prev.map((a) => (a.id === selectedApplication.id ? data.application : a)));
      sigPadRef.current.clear();
      setSignFeedback({
        type: 'success',
        text: 'E-signature recorded and applied to your compliance packet.',
      });
    } catch (err: any) {
      setSignFeedback({ type: 'error', text: err?.message || 'Error applying signature.' });
    } finally {
      setIsSigning(false);
    }
  };

  const handleSelectInqAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setInqAttachment(null);
      return;
    }
    const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.type) || file.size > 10 * 1024 * 1024) {
      setInquiryFeedback({
        type: 'error',
        text: 'Attachment must be a PDF, PNG, JPEG, or WEBP file under 10 MB.',
      });
      return;
    }
    const content = await readFileToDataUrl(file);
    setInqAttachment({
      name: file.name,
      mimeType: file.type,
      size: file.size,
      content,
    });
  };

  const handleSubmitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setInquiryFeedback(null);
    setIsSendingInquiry(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/public/helpdesk/inquiries', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: inqName.trim(),
          email: (clientIdentity?.email || inqEmail).trim(),
          fileNumber: inqFileNumber.trim() || undefined,
          category: inqCategory,
          priority: inqPriority,
          subject: inqSubject.trim(),
          message: inqMessage.trim(),
          source: portalMode === 'helpdesk' ? 'helpdesk.myampcg.online' : 'myampcg.online',
          attachment: inqAttachment || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setInquiryFeedback({ type: 'error', text: data.error || 'Could not submit inquiry.' });
        return;
      }

      setInqSubject('');
      setInqMessage('');
      setInqAttachment(null);
      if (inqFileInputRef.current) inqFileInputRef.current.value = '';
      setInquiryFeedback({
        type: 'success',
        text: `Inquiry ${data.inquiry.inquiryNumber} submitted. A confirmation copy has been sent to ${data.inquiry.email}.`,
        refNo: data.inquiry.inquiryNumber,
      });

      if (authToken) {
        setInquiries((prev) => [data.inquiry, ...prev]);
      } else {
        setPublicInquiries((prev) => [data.inquiry, ...prev]);
        setLookupEmail(data.inquiry.email);
        setLookupRef(data.inquiry.inquiryNumber);
      }
    } catch (err: any) {
      setInquiryFeedback({ type: 'error', text: err?.message || 'Network error sending inquiry.' });
    } finally {
      setIsSendingInquiry(false);
    }
  };

  const handleLookupPublicInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupLoading(true);
    try {
      const res = await fetch(
        `/api/public/helpdesk/inquiries?email=${encodeURIComponent(lookupEmail.trim())}&inquiryNumber=${encodeURIComponent(lookupRef.trim())}`
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setLookupError(data.error || 'Inquiry not found.');
        return;
      }
      setPublicInquiries(data.inquiries || []);
    } catch (err: any) {
      setLookupError(err?.message || 'Unable to check inquiry status.');
    } finally {
      setLookupLoading(false);
    }
  };

  const activeInquiryList = authToken ? inquiries : publicInquiries;

  return (
    <div
      className="min-h-screen bg-slate-50 text-slate-900 flex flex-col"
      style={{ fontFamily: "'DM Sans', 'Plus Jakarta Sans', system-ui, sans-serif" }}
    >
      {/* Fixed 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Logo & Title */}
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={HELPDESK_SHIELD_LOGO}
            alt="myAMPCG.online Client Support & Subsidy Compliance"
            referrerPolicy="no-referrer"
            onError={(e) => {
              const img = e.currentTarget as HTMLImageElement;
              if (!img.dataset.fallbackApplied) {
                img.dataset.fallbackApplied = 'true';
                img.src = AMPCG_LOGO_FALLBACK;
              }
            }}
            className="h-10 w-auto object-contain shrink-0"
          />
          <div className="min-w-0">
            <p
              className="text-sm sm:text-base font-bold tracking-tight text-slate-900 truncate"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              {portalMode === 'helpdesk' ? 'helpdesk.myampcg.online' : 'myampcg.online'}
            </p>
            <p className="text-[11px] text-slate-500 truncate hidden sm:block">
              Client Portal &amp; Subsidy Compliance Support
            </p>
          </div>
        </div>

        {/* Zone 2: Primary Portal Mode / Workspace Switcher */}
        <nav className="hidden md:flex items-center gap-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setPortalMode('client')}
            className={`px-3 py-2 rounded-lg transition-colors ${
              portalMode === 'client'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            Client Portal (myampcg.online)
          </button>
          <button
            type="button"
            onClick={() => setPortalMode('helpdesk')}
            className={`px-3 py-2 rounded-lg transition-colors ${
              portalMode === 'helpdesk'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            Support Helpdesk (helpdesk.myampcg.online)
          </button>
        </nav>

        {/* Zone 3: Session & Quick Navigation */}
        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href="/?apply=0059"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 border border-slate-200 rounded-lg bg-white hover:bg-slate-50"
          >
            <FileText className="w-3.5 h-3.5 text-sky-700" />
            <span>0059 Application</span>
          </a>
          {authToken && clientIdentity && (
            <div className="flex items-center gap-2">
              <span className="hidden lg:inline text-xs font-mono text-slate-600">
                {clientIdentity.email}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-red-700 border border-slate-200 rounded-lg bg-white hover:bg-slate-50 inline-flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Mobile Domain Switcher */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2 flex gap-2 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setPortalMode('client')}
          className={`flex-1 py-1.5 rounded-lg text-center ${
            portalMode === 'client' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          myampcg.online
        </button>
        <button
          type="button"
          onClick={() => setPortalMode('helpdesk')}
          className={`flex-1 py-1.5 rounded-lg text-center ${
            portalMode === 'helpdesk' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          helpdesk.myampcg.online
        </button>
      </div>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* STANDALONE HELPDESK MODE OR AUTHENTICATED INQUIRY TAB */}
        {portalMode === 'helpdesk' ? (
          <div className="space-y-6">
            {/* Hero Header Card with Attached Shield Emblem */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
              <div className="flex items-center gap-5">
                <img
                  src={HELPDESK_SHIELD_LOGO}
                  alt="myAMPCG.online Client Support & Subsidy Compliance Helpdesk"
                  referrerPolicy="no-referrer"
                  className="h-20 sm:h-24 w-auto object-contain shrink-0"
                />
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-sky-700 font-semibold">
                    helpdesk.myampcg.online
                  </p>
                  <h1
                    className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5"
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  >
                    Client Support &amp; Subsidy Compliance Helpdesk
                  </h1>
                  <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                    Submit questions about your housing application, document uploads, electronic signatures, or compliance status. Replies arrive from{' '}
                    <span className="font-mono text-slate-800">helpdesk@myampcg.online</span>.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPortalMode('client')}
                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-2 shrink-0"
              >
                <ShieldCheck className="w-4 h-4 text-sky-300" />
                <span>Open myampcg.online Login</span>
              </button>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Submit Inquiry Card */}
              <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div className="border-b border-slate-200 pb-3">
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-sky-700" />
                    Submit Client Inquiry
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Your inquiry is logged directly with the AMPCG Compliance Support Desk.
                  </p>
                </div>

                {inquiryFeedback && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                      inquiryFeedback.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-red-50 border-red-200 text-red-800'
                    }`}
                  >
                    {inquiryFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-semibold">{inquiryFeedback.text}</p>
                      {inquiryFeedback.refNo && (
                        <p className="font-mono mt-1 text-slate-700">
                          Reference #: <strong>{inquiryFeedback.refNo}</strong>
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmitInquiry} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name*</label>
                      <input
                        required
                        value={inqName}
                        onChange={(e) => setInqName(e.target.value)}
                        placeholder="Applicant Full Name"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-600 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address*</label>
                      <input
                        required
                        type="email"
                        value={clientIdentity?.email || inqEmail}
                        disabled={Boolean(clientIdentity?.email)}
                        onChange={(e) => setInqEmail(e.target.value)}
                        placeholder="applicant@example.com"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white disabled:bg-slate-100 focus:ring-2 focus:ring-sky-600 outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        File # (Optional)
                      </label>
                      <input
                        value={inqFileNumber}
                        onChange={(e) => setInqFileNumber(e.target.value)}
                        placeholder="CF-123456"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-sky-600 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                      <select
                        value={inqCategory}
                        onChange={(e) => setInqCategory(e.target.value as HelpdeskCategory)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-sky-600 outline-none"
                      >
                        <option value="Client Support">Client Support</option>
                        <option value="General">General Question</option>
                        <option value="Billing">Billing / Screening</option>
                        <option value="Agent Support">Caseworker / Specialist</option>
                        <option value="IT">Portal Technical Help</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
                      <select
                        value={inqPriority}
                        onChange={(e) => setInqPriority(e.target.value as any)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-sky-600 outline-none"
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Urgent">Urgent</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Subject*</label>
                    <input
                      required
                      value={inqSubject}
                      onChange={(e) => setInqSubject(e.target.value)}
                      placeholder="Brief summary of your question or update"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-600 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Inquiry Details*</label>
                    <textarea
                      required
                      rows={5}
                      value={inqMessage}
                      onChange={(e) => setInqMessage(e.target.value)}
                      placeholder="Describe how we can assist with your application, documents, or compliance checklist..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-sky-600 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Optional Supporting Attachment (PDF, PNG, JPG — max 10 MB)
                    </label>
                    <input
                      ref={inqFileInputRef}
                      type="file"
                      accept=".pdf,image/png,image/jpeg,image/webp"
                      onChange={handleSelectInqAttachment}
                      className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-slate-50 file:text-slate-700 hover:file:bg-slate-100"
                    />
                    {inqAttachment && (
                      <p className="text-xs text-slate-600 font-mono mt-1">
                        Attached: {inqAttachment.name} ({Math.round(inqAttachment.size / 1024)} KB)
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSendingInquiry}
                    className="w-full py-2.5 px-4 bg-sky-700 hover:bg-sky-800 disabled:bg-slate-400 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    <span>{isSendingInquiry ? 'Submitting Inquiry...' : 'Submit Inquiry to Support Desk'}</span>
                  </button>
                </form>
              </section>

              {/* Track Existing Inquiry Status */}
              <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div className="border-b border-slate-200 pb-3">
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-sky-700" />
                    Track Inquiry Status &amp; Replies
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {authToken
                      ? `Showing inquiries submitted under ${clientIdentity?.email}.`
                      : 'Enter your email address and Inquiry Reference # (e.g. INQ-123456).'}
                  </p>
                </div>

                {!authToken && (
                  <form onSubmit={handleLookupPublicInquiry} className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        value={lookupEmail}
                        onChange={(e) => setLookupEmail(e.target.value)}
                        placeholder="applicant@example.com"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Inquiry Reference #</label>
                      <input
                        required
                        value={lookupRef}
                        onChange={(e) => setLookupRef(e.target.value)}
                        placeholder="INQ-123456"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                      />
                    </div>
                    {lookupError && <p className="text-xs text-red-600 font-medium">{lookupError}</p>}
                    <button
                      type="submit"
                      disabled={lookupLoading}
                      className="w-full py-2 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg"
                    >
                      {lookupLoading ? 'Checking...' : 'Check Inquiry Status'}
                    </button>
                  </form>
                )}

                <div className="space-y-3 pt-1">
                  {activeInquiryList.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-xl">
                      No inquiries loaded yet. Submit an inquiry or look up an existing reference #.
                    </p>
                  ) : (
                    activeInquiryList.map((inq) => (
                      <div key={inq.id} className="border border-slate-200 rounded-xl p-4 space-y-2.5 bg-slate-50/70">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">{inq.subject}</p>
                            <p className="text-[11px] font-mono text-slate-500 tabular-nums mt-0.5">
                              {inq.inquiryNumber} · {inq.category} · {inq.priority}
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-sky-800 shrink-0">{inq.status}</span>
                        </div>
                        <div className="space-y-2 border-t border-slate-200 pt-2">
                          {(inq.updates || []).map((u, idx) => (
                            <div key={idx} className="text-xs bg-white border border-slate-200 rounded-lg p-2.5">
                              <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                                <span className="font-semibold text-slate-800">{u.author}</span>
                                <span className="font-mono tabular-nums">
                                  {new Date(u.timestamp).toLocaleString()}
                                </span>
                              </div>
                              <p className="text-slate-700 whitespace-pre-wrap">{u.message}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          </div>
        ) : !authToken ? (
          /* CLIENT PORTAL (myampcg.online) UNAUTHENTICATED LOGIN / CLAIM VIEW */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Institutional Summary */}
            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex items-center gap-4">
                <img
                  src={HELPDESK_SHIELD_LOGO}
                  alt="myAMPCG.online"
                  referrerPolicy="no-referrer"
                  className="h-16 w-auto object-contain shrink-0"
                />
                <div>
                  <p className="text-xs font-mono font-semibold text-sky-700">myampcg.online</p>
                  <h1
                    className="text-xl font-bold text-slate-900"
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                  >
                    Client Self-Service Portal
                  </h1>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                Access your submitted housing and Form 0059 Tenant Income Certification file securely after submitting your application.
              </p>

              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-slate-50 text-xs">
                <div className="p-3.5 flex items-start gap-3">
                  <ClipboardList className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-slate-900">Check Live Application Status</p>
                    <p className="text-slate-600 mt-0.5">
                      Track waitlist placement, assigned agent review progress, and checklist completion.
                    </p>
                  </div>
                </div>
                <div className="p-3.5 flex items-start gap-3">
                  <Upload className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-slate-900">Upload Requested Documents</p>
                    <p className="text-slate-600 mt-0.5">
                      Submit paystubs, identification, or requested compliance corrections directly to your file.
                    </p>
                  </div>
                </div>
                <div className="p-3.5 flex items-start gap-3">
                  <PenTool className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-slate-900">Electronically Sign Forms</p>
                    <p className="text-slate-600 mt-0.5">
                      Complete any pending certification or release signatures directly in your packet.
                    </p>
                  </div>
                </div>
                <div className="p-3.5 flex items-start gap-3">
                  <MessageSquare className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-slate-900">Submit Inquiries (helpdesk.myampcg.online)</p>
                    <p className="text-slate-600 mt-0.5">
                      Message our compliance desk directly or track responses anytime.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setPortalMode('helpdesk')}
                  className="text-emerald-700 hover:underline font-semibold inline-flex items-center gap-1"
                >
                  <span>Go to helpdesk.myampcg.online</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <img src={EHO_LOGO_URL} alt="Equal Housing Opportunity" className="h-8 w-auto" />
              </div>
            </section>

            {/* Right Sign-In / First-Time Claim Card */}
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
                <button
                  type="button"
                  onClick={() => {
                    setAuthView('password');
                    setAuthError(null);
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    authView === 'password'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Sign In with Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthView('claim');
                    setAuthError(null);
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    authView === 'claim'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Activate Account with File #
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthView('reset');
                    setAuthError(null);
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    authView === 'reset'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Reset Password
                </button>
              </div>

              {authError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              {authNotice && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{authNotice}</span>
                </div>
              )}

              {authView === 'password' && (
                <form onSubmit={handlePasswordLogin} className="space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Sign In to myampcg.online</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Use the applicant email address and password created when submitting your application.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Applicant Email Address</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="applicant@example.com"
                        className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-600 outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Portal Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        required
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-600 outline-none"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-2.5 px-4 bg-sky-700 hover:bg-sky-800 disabled:bg-slate-400 text-white text-sm font-semibold rounded-xl transition-colors"
                  >
                    {authLoading ? 'Signing In...' : 'Sign In to Client Portal'}
                  </button>
                </form>
              )}

              {authView === 'claim' && (
                <form onSubmit={handleClaimAccount} className="space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Activate Portal Account Using File #</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Submitted Form 0059 without setting a password? Verify your Email, Confirmation File #, and Head of Household Legal Last Name to activate access.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Applicant Email*</label>
                      <input
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="applicant@example.com"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-600 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Confirmation File #*</label>
                      <input
                        required
                        value={claimFileNumber}
                        onChange={(e) => setClaimFileNumber(e.target.value)}
                        placeholder="CF-123456"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-sky-600 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Head of Household Last Name*
                      </label>
                      <input
                        required
                        value={claimLastName}
                        onChange={(e) => setClaimLastName(e.target.value)}
                        placeholder="Last Name"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-600 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Create Password (6+ chars)*
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={claimNewPassword}
                        onChange={(e) => setClaimNewPassword(e.target.value)}
                        placeholder="Choose a password"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-600 outline-none"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-2.5 px-4 bg-sky-700 hover:bg-sky-800 disabled:bg-slate-400 text-white text-sm font-semibold rounded-xl transition-colors"
                  >
                    {authLoading ? 'Activating Account...' : 'Activate & Sign In'}
                  </button>
                </form>
              )}

              {authView === 'reset' && (
                <form
                  onSubmit={resetCodeRequested ? handleCompleteReset : handleRequestResetCode}
                  className="space-y-4"
                >
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Reset Portal Password</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Request a 6-digit verification code sent to your applicant email on file.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Applicant Email*</label>
                      <input
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="applicant@example.com"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Confirmation File #*</label>
                      <input
                        required
                        value={resetFileNumber}
                        onChange={(e) => setResetFileNumber(e.target.value)}
                        placeholder="CF-123456"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono"
                      />
                    </div>
                  </div>
                  {resetCodeRequested && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">6-Digit Code*</label>
                        <input
                          required
                          value={resetCode}
                          onChange={(e) => setResetCode(e.target.value)}
                          placeholder="123456"
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">New Password (6+ chars)*</label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          autoComplete="new-password"
                          value={resetNewPassword}
                          onChange={(e) => setResetNewPassword(e.target.value)}
                          placeholder="New password"
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                        />
                      </div>
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>
                      {authLoading
                        ? 'Processing...'
                        : resetCodeRequested
                        ? 'Verify Code & Reset Password'
                        : 'Email Verification Code'}
                    </span>
                  </button>
                </form>
              )}
            </section>
          </div>
        ) : (
          /* AUTHENTICATED CLIENT PORTAL WORKSPACE (myampcg.online) */
          <div className="space-y-6">
            {/* Top Application Selector & Key Identifiers */}
            <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-sky-700 font-semibold">
                  Applicant Self-Service File
                </p>
                <h1
                  className="text-xl font-bold text-slate-900 mt-0.5"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                >
                  {selectedApplication?.clientName || clientIdentity?.name}
                </h1>
                <p className="text-xs text-slate-600 mt-1 font-mono tabular-nums">
                  File #: {selectedApplication?.clientFileNumber || 'N/A'} · Status:{' '}
                  <strong className="text-slate-900">{selectedApplication?.status || 'Submitted'}</strong> ·{' '}
                  {selectedApplication?.programName || 'Housing Program'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {applications.length > 1 && (
                  <select
                    value={selectedApplication?.id || ''}
                    onChange={(e) => setSelectedAppId(e.target.value)}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold bg-white"
                  >
                    {applications.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.clientFileNumber} — {a.programName || 'Application'}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => refreshPortalData()}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
              </div>
            </section>

            {/* Primary Workspace Sub-Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
              {(
                [
                  { id: 'overview', label: 'Application Status & Checklist', icon: ClipboardList },
                  { id: 'documents', label: 'Upload & View Documents', icon: Upload },
                  { id: 'sign', label: 'E-Sign Documents', icon: PenTool },
                  { id: 'inquiries', label: 'Helpdesk Inquiries (helpdesk.myampcg.online)', icon: MessageSquare },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {selectedApplication && activeTab === 'overview' && (
              <div className="space-y-6">
                {/* Application Progress Stepper */}
                <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-slate-900">Live Application Review Status</h2>
                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                      Submitted:{' '}
                      {selectedApplication.submittedAt
                        ? new Date(selectedApplication.submittedAt).toLocaleString()
                        : selectedApplication.certificationDate || 'On File'}
                    </span>
                  </div>

                  {String(selectedApplication.status).toLowerCase().includes('cancel') ||
                  String(selectedApplication.status).toLowerCase().includes('denied') ? (
                    <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-900">
                      <p className="font-bold">Status: {selectedApplication.status}</p>
                      {selectedApplication.cancellationReason && (
                        <p className="text-xs mt-1">{selectedApplication.cancellationReason}</p>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      {STATUS_STEPS.map((step, idx) => {
                        const currentIdx = getStatusStepIndex(selectedApplication.status);
                        const done = idx <= currentIdx;
                        return (
                          <div
                            key={step}
                            className={`p-3.5 rounded-xl border ${
                              done
                                ? 'bg-sky-50 border-sky-200 text-slate-900'
                                : 'bg-slate-50 border-slate-200 text-slate-500'
                            }`}
                          >
                            <p className="text-[11px] font-mono uppercase">Step {idx + 1}</p>
                            <p className="text-xs font-bold mt-1">{step}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {selectedApplication.complianceCorrectionNotes && (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
                      <p className="font-bold uppercase tracking-wide">Compliance Corrections Requested</p>
                      <p>{selectedApplication.complianceCorrectionNotes}</p>
                      {Array.isArray(selectedApplication.complianceCorrectionItems) &&
                        selectedApplication.complianceCorrectionItems.length > 0 && (
                          <ul className="list-disc pl-5 pt-1 space-y-0.5">
                            {selectedApplication.complianceCorrectionItems.map((ci) => (
                              <li key={ci.id}>
                                {ci.text} {ci.isComplete ? '(Completed)' : '(Action Needed)'}
                              </li>
                            ))}
                          </ul>
                        )}
                    </div>
                  )}
                </section>

                {/* Key Metadata Grid */}
                <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
                    <p className="text-xs font-semibold text-slate-500">Development &amp; Unit</p>
                    <p className="text-sm font-bold text-slate-900">
                      {selectedApplication.ticData?.propertyName || 'Pending Property Assignment'}
                    </p>
                    <p className="text-xs text-slate-600 font-mono">
                      Unit #{selectedApplication.ticData?.unitNumber || 'TBD'} ·{' '}
                      {selectedApplication.ticData?.bedrooms || '1'} BR
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
                    <p className="text-xs font-semibold text-slate-500">Assigned Reviewing Agent</p>
                    <p className="text-sm font-bold text-slate-900">
                      {selectedApplication.reviewedByAgentName || 'Awaiting Agent Assignment'}
                    </p>
                    <p className="text-xs text-slate-600 font-mono">
                      {selectedApplication.reviewedByAgentEmail || 'helpdesk@myampcg.online'}
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
                    <p className="text-xs font-semibold text-slate-500">Screening &amp; Signatures</p>
                    <p className="text-sm font-bold text-slate-900">
                      {selectedApplication.allFormsSigned ? 'All Forms Signed' : 'Signature Action Available'}
                    </p>
                    <p className="text-xs text-slate-600">
                      Stripe Screening:{' '}
                      {selectedApplication.creditCheck
                        ? `${selectedApplication.creditCheck.status.toUpperCase()} (${selectedApplication.creditCheck.riskLevel})`
                        : 'Pending'}
                    </p>
                  </div>
                </section>

                {/* Checklist Status Table */}
                <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900">Certification Checklist Status</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('documents')}
                      className="text-xs font-semibold text-sky-700 hover:underline"
                    >
                      Upload Supporting Document &rarr;
                    </button>
                  </div>
                  <div className="divide-y divide-slate-200 text-xs">
                    {(selectedApplication.certificationChecklist || []).length === 0 ? (
                      <div className="p-5 text-slate-500">No checklist items listed on file yet.</div>
                    ) : (
                      (selectedApplication.certificationChecklist || []).map((item) => {
                        const signed = Boolean(selectedApplication.documentSignatures?.[item.key]);
                        return (
                          <div key={item.key} className="px-5 py-3 flex flex-wrap items-center justify-between gap-3">
                            <div className="min-w-0">
                              <span className="font-mono text-slate-500 mr-2">#{item.order}</span>
                              <span className="font-semibold text-slate-900">{item.title}</span>
                              <span className="text-slate-500 ml-2">· {item.category}</span>
                            </div>
                            <div className="font-mono text-xs shrink-0">
                              <span className={item.included ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                                {item.status}
                              </span>
                              {item.included && (
                                <span className="text-slate-500 ml-2">
                                  · {signed ? 'Signed' : 'Unsigned'}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </section>
              </div>
            )}

            {selectedApplication && activeTab === 'documents' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Upload Form */}
                <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <div className="border-b border-slate-200 pb-3">
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Upload className="w-4 h-4 text-sky-700" />
                      Upload Supporting Document
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Accepted formats: PDF, PNG, JPEG, WEBP (up to 10 MB). Uploaded files sync straight to staff review.
                    </p>
                  </div>

                  {uploadFeedback && (
                    <div
                      className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                        uploadFeedback.type === 'success'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-red-50 border-red-200 text-red-800'
                      }`}
                    >
                      {uploadFeedback.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      )}
                      <span>{uploadFeedback.text}</span>
                    </div>
                  )}

                  <form onSubmit={handleSubmitDocumentUpload} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Checklist Item (Optional)
                      </label>
                      <select
                        value={uploadChecklistKey}
                        onChange={(e) => {
                          setUploadChecklistKey(e.target.value);
                          const matched = selectedApplication.certificationChecklist?.find(
                            (c) => c.key === e.target.value
                          );
                          if (matched) setUploadTitle(matched.title);
                        }}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      >
                        <option value="">General Supporting Document (ID, Paystub, Utility Bill...)</option>
                        {(selectedApplication.certificationChecklist || []).map((item) => (
                          <option key={item.key} value={item.key}>
                            #{item.order} {item.title} ({item.status})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Document Title*</label>
                      <input
                        required
                        value={uploadTitle}
                        onChange={(e) => setUploadTitle(e.target.value)}
                        placeholder="e.g. Photo ID, Recent Paystub, Lease Agreement"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Select File*</label>
                      <input
                        ref={uploadInputRef}
                        type="file"
                        required
                        accept=".pdf,image/png,image/jpeg,image/webp"
                        onChange={handleSelectUploadFile}
                        className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-slate-50 file:text-slate-700 hover:file:bg-slate-100"
                      />
                      {uploadFile && (
                        <p className="text-xs font-mono text-slate-600 mt-1.5">
                          Ready: {uploadFile.name} ({Math.round(uploadFile.size / 1024)} KB)
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={isUploading || !uploadFile}
                      className="w-full py-2.5 px-4 bg-sky-700 hover:bg-sky-800 disabled:bg-slate-400 text-white text-sm font-semibold rounded-xl"
                    >
                      {isUploading ? 'Uploading...' : 'Upload Document to File'}
                    </button>
                  </form>
                </section>

                {/* Packet & Uploaded Documents List */}
                <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900">
                      Documents on File ({selectedApplication.generatedAttachments?.length || 0})
                    </h2>
                    <span className="text-xs font-mono text-slate-500">
                      {selectedApplication.clientFileNumber}
                    </span>
                  </div>
                  <div className="divide-y divide-slate-200 text-xs">
                    {(selectedApplication.generatedAttachments || []).length === 0 ? (
                      <div className="p-6 text-center text-slate-500">
                        No documents attached yet. Use the upload form on the left to submit files.
                      </div>
                    ) : (
                      (selectedApplication.generatedAttachments || []).map((doc) => (
                        <div key={doc.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">{doc.title || doc.filename}</p>
                            <p className="text-[11px] font-mono text-slate-500 truncate mt-0.5 tabular-nums">
                              {doc.filename} · {Math.max(1, Math.round((doc.size || 0) / 1024))} KB
                              {doc.uploadDate ? ` · Uploaded ${doc.uploadDate}` : ''}
                              {doc.uploadedByClient ? ' · Client Upload' : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleViewAttachment(doc)}
                              disabled={loadingAttachmentId === doc.id}
                              className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 font-semibold inline-flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{loadingAttachmentId === doc.id ? 'Loading' : 'View'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadAttachment(doc)}
                              disabled={loadingAttachmentId === doc.id}
                              className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold inline-flex items-center gap-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download</span>
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            )}

            {selectedApplication && activeTab === 'sign' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Signature Capture Card */}
                <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <div className="border-b border-slate-200 pb-3">
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <PenTool className="w-4 h-4 text-sky-700" />
                      Electronic Signature Capture
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Sign below to complete pending certification forms or update your signature on file.
                    </p>
                  </div>

                  {signFeedback && (
                    <div
                      className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                        signFeedback.type === 'success'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-red-50 border-red-200 text-red-800'
                      }`}
                    >
                      {signFeedback.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      )}
                      <span>{signFeedback.text}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Apply Signature To</label>
                    <select
                      value={selectedSignDocKey}
                      onChange={(e) => setSelectedSignDocKey(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="ALL_UNSIGNED">All Unsigned / Pending Required Documents</option>
                      {(selectedApplication.certificationChecklist || [])
                        .filter((c) => c.included)
                        .map((item) => (
                          <option key={item.key} value={item.key}>
                            #{item.order} {item.title}{' '}
                            {selectedApplication.documentSignatures?.[item.key] ? '(Signed)' : '(Needs Signature)'}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Draw Applicant E-Signature*
                    </label>
                    <div className="border border-slate-300 rounded-xl overflow-hidden bg-slate-50">
                      <SignaturePad ref={sigPadRef} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => sigPadRef.current?.clear()}
                      className="px-3.5 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Clear Pad
                    </button>
                    <button
                      type="button"
                      disabled={isSigning}
                      onClick={handleSignDocuments}
                      className="px-5 py-2.5 bg-sky-700 hover:bg-sky-800 disabled:bg-slate-400 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-2"
                    >
                      <FileCheck2 className="w-4 h-4" />
                      <span>{isSigning ? 'Recording & Updating Packet...' : 'Apply E-Signature to Packet'}</span>
                    </button>
                  </div>
                </section>

                {/* Document Signature Status List */}
                <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-200">
                    <h2 className="text-sm font-bold text-slate-900">Document Signature Status</h2>
                  </div>
                  <div className="divide-y divide-slate-200 text-xs">
                    {(selectedApplication.certificationChecklist || [])
                      .filter((c) => c.included)
                      .map((item) => {
                        const sigUrl = selectedApplication.documentSignatures?.[item.key];
                        const sigDate = selectedApplication.documentSignatureDates?.[item.key];
                        const matchingAttachment = selectedApplication.generatedAttachments?.find(
                          (a) => a.key === item.key
                        );
                        return (
                          <div key={item.key} className="px-5 py-3 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">
                                #{item.order} {item.title}
                              </p>
                              <p className="text-[11px] font-mono mt-0.5 tabular-nums">
                                {sigUrl ? (
                                  <span className="text-emerald-700 font-semibold">
                                    Signed {sigDate ? `on ${sigDate}` : ''}
                                  </span>
                                ) : (
                                  <span className="text-amber-700 font-semibold">Pending Signature</span>
                                )}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {matchingAttachment && (
                                <button
                                  type="button"
                                  onClick={() => handleViewAttachment(matchingAttachment)}
                                  className="px-2.5 py-1 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 font-semibold"
                                >
                                  Preview PDF
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setSelectedSignDocKey(item.key)}
                                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-semibold"
                              >
                                Select
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </section>
              </div>
            )}

            {activeTab === 'inquiries' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <div className="border-b border-slate-200 pb-3 flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Submit Support Inquiry (helpdesk.myampcg.online)
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Linked automatically to File # {selectedApplication?.clientFileNumber || 'N/A'}.
                      </p>
                    </div>
                    <img
                      src={HELPDESK_SHIELD_LOGO}
                      alt="myAMPCG Helpdesk"
                      referrerPolicy="no-referrer"
                      className="h-10 w-auto object-contain shrink-0"
                    />
                  </div>

                  {inquiryFeedback && (
                    <div
                      className={`p-3 rounded-xl border text-xs ${
                        inquiryFeedback.type === 'success'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-red-50 border-red-200 text-red-800'
                      }`}
                    >
                      {inquiryFeedback.text}
                    </div>
                  )}

                  <form onSubmit={handleSubmitInquiry} className="space-y-3.5">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                        <select
                          value={inqCategory}
                          onChange={(e) => setInqCategory(e.target.value as HelpdeskCategory)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                        >
                          <option value="Client Support">Client Support</option>
                          <option value="General">General</option>
                          <option value="Billing">Billing</option>
                          <option value="Agent Support">Agent Support</option>
                          <option value="IT">Technical Support</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
                        <select
                          value={inqPriority}
                          onChange={(e) => setInqPriority(e.target.value as any)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                        >
                          <option value="Low">Low</option>
                          <option value="Medium">Medium</option>
                          <option value="High">High</option>
                          <option value="Urgent">Urgent</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Subject*</label>
                      <input
                        required
                        value={inqSubject}
                        onChange={(e) => setInqSubject(e.target.value)}
                        placeholder="Question about status, documents, or appointment"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Message*</label>
                      <textarea
                        required
                        rows={4}
                        value={inqMessage}
                        onChange={(e) => setInqMessage(e.target.value)}
                        placeholder="Enter details for our support staff..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSendingInquiry}
                      className="w-full py-2.5 px-4 bg-sky-700 hover:bg-sky-800 disabled:bg-slate-400 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      <span>{isSendingInquiry ? 'Sending...' : 'Send Inquiry to helpdesk.myampcg.online'}</span>
                    </button>
                  </form>
                </section>

                <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <h2 className="text-base font-bold text-slate-900 border-b border-slate-200 pb-3">
                    My Helpdesk Inquiries ({inquiries.length})
                  </h2>
                  {inquiries.length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">
                      No inquiries submitted yet. Use the form to contact Support Staff.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {inquiries.map((inq) => (
                        <div key={inq.id} className="border border-slate-200 rounded-xl p-4 space-y-2 bg-slate-50/60">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 truncate">{inq.subject}</p>
                              <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                                {inq.inquiryNumber} · {inq.category} · {inq.priority}
                              </p>
                            </div>
                            <span className="text-xs font-semibold text-sky-800 shrink-0">{inq.status}</span>
                          </div>
                          {(inq.updates || []).map((u, idx) => (
                            <div key={idx} className="bg-white border border-slate-200 rounded-lg p-2.5 text-xs">
                              <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                                <span className="font-semibold text-slate-800">{u.author}</span>
                                <span className="font-mono tabular-nums">
                                  {new Date(u.timestamp).toLocaleString()}
                                </span>
                              </div>
                              <p className="text-slate-700 whitespace-pre-wrap">{u.message}</p>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 px-4 sm:px-6 text-xs text-slate-500">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <span>
            AMPCG Client Portal (myampcg.online) · Support Helpdesk (helpdesk.myampcg.online) ·{' '}
            <a href="mailto:helpdesk@myampcg.online" className="text-sky-700 font-semibold hover:underline">
              helpdesk@myampcg.online
            </a>
          </span>
          <a
            href="/?apply=0059"
            className="text-slate-700 hover:text-slate-900 font-semibold inline-flex items-center gap-1"
          >
            <span>Submit New Form 0059 Application</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </footer>

      {/* Secure Attachment Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 bg-slate-900/75 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{previewDoc.title}</p>
                <p className="text-xs text-slate-300 font-mono truncate">{previewDoc.filename}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewDoc.url}
                  download={previewDoc.filename}
                  className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg"
                >
                  Download
                </a>
                <button
                  type="button"
                  onClick={closePreviewDoc}
                  className="p-1.5 text-slate-300 hover:text-white rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            {previewDoc.mimeType === 'application/pdf' ? (
              <PdfCanvasViewer src={previewDoc.url} title={previewDoc.title} className="w-full flex-1" />
            ) : (
              <div className="flex-1 overflow-auto p-6 bg-slate-100 flex items-center justify-center">
                <img
                  src={previewDoc.url}
                  alt={previewDoc.title}
                  className="max-w-full max-h-full object-contain rounded-lg border border-slate-200 bg-white"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientPortalApp;
