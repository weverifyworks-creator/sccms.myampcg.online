import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  CheckSquare,
  Square,
  Eye,
  Trash2,
  RefreshCw,
  FileCheck2,
  Printer,
  Download,
  ExternalLink,
  MessageSquare,
  Save,
  CheckCircle2,
  AlertCircle,
  FilePlus2,
  Layers,
  Edit3,
  Plus,
  X,
  User,
  History,
  FileText,
  Clock,
  ShieldCheck,
  XCircle,
  PenTool,
} from 'lucide-react';
import {
  LihtcTicFormData,
  LihtcProperty,
  ManagedFile,
  LihtcDocument,
  IncomeWorksheetData,
  IncomeWorksheetSource,
  ClientProgramProfile,
  CertificationChecklistItem,
  GeneratedAttachmentDoc,
  ComplianceMarginChecklistItem,
  ComplianceMarginDocNote,
  CustomComplianceChecklistTemplate,
} from '../types';
import DocumentESignaturePadModal from './DocumentESignaturePadModal';
import PdfCanvasViewer from './PdfCanvasViewer';
import { exportElementToPdf, getJsPDFClass, getHtml2Canvas } from '../services/pdfService';
import {
  buildCertificationChecklistItems,
  buildPacketInputFromProfile,
  compileApplicationPacket,
  generateChecklistDocumentPreviewBytes,
  PacketBuildInput,
} from '../services/applicationPacketPdfService';

export interface ComplianceReviewSavePayload {
  profileId?: string;
  docId?: string;
  marginChecklist: ComplianceMarginChecklistItem[];
  documentNotes: Record<string, ComplianceMarginDocNote>;
  generalNotes: string;
  checklistItems?: CertificationChecklistItem[];
}

export interface CompiledAttachmentsSavePayload {
  profileId?: string;
  combinedDoc: GeneratedAttachmentDoc;
  individualDocs: GeneratedAttachmentDoc[];
  checklistItems: CertificationChecklistItem[];
}

export interface ComplianceSubmissionPayload {
  profileId?: string;
  docId?: string;
  ticData: LihtcTicFormData;
  combinedDoc?: GeneratedAttachmentDoc | null;
  individualDocs?: GeneratedAttachmentDoc[];
  checklistItems: CertificationChecklistItem[];
  marginChecklist: ComplianceMarginChecklistItem[];
  documentNotes: Record<string, ComplianceMarginDocNote>;
  generalNotes: string;
}

interface PrintableTicProps {
  ticData: LihtcTicFormData;
  doc?: LihtcDocument;
  properties: LihtcProperty[];
  onClose: () => void;
  onFileCreated?: (file: ManagedFile, ticData: LihtcTicFormData, docIdToUpdate?: string | null, profileId?: string) => void;
  onEdit?: (docOrData: LihtcDocument | LihtcTicFormData) => void;
  docId?: string | null;
  isSupervisorReview?: boolean;
  onSupervisorReview?: (doc: LihtcDocument, newStatus: 'Approved' | 'Awaiting Corrections' | 'Denied', notes: string) => void;
  onStartSubsidySync?: (ticData: LihtcTicFormData, profileId?: string) => void;
  profileId?: string;
  managedFiles?: ManagedFile[];
  clientProfiles?: ClientProgramProfile[];
  onOpenFileInViewer?: (file: ManagedFile) => void;
  onSaveComplianceReview?: (payload: ComplianceReviewSavePayload) => void;
  onSaveCompiledAttachments?: (payload: CompiledAttachmentsSavePayload) => void;
  onDeleteGeneratedAttachment?: (payload: { profileId?: string; fileId: string }) => void;
  onSaveTicData?: (updatedTicData: LihtcTicFormData, profileId?: string, docId?: string | null) => void;
  onSubmitToComplianceReview?: (payload: ComplianceSubmissionPayload) => void;
  onAddClientFileNote?: (payload: { profileId?: string; docId?: string; noteText: string }) => void;
  reviewerName?: string;
  customChecklistItems?: CustomComplianceChecklistTemplate[];
  onUpdateCustomChecklistItems?: (items: CustomComplianceChecklistTemplate[]) => void;
  onUpdateProfileCustomChecklistItems?: (profileId: string, items: CustomComplianceChecklistTemplate[]) => void;
}

const HUD_LOGO_URL = '/ampcgfoundationlogo.png';

const buildSyncedMarginChecklist = (
  items: CertificationChecklistItem[],
  saved?: ComplianceMarginChecklistItem[],
  docNotes?: Record<string, ComplianceMarginDocNote>,
  needsClientSignatures?: boolean
): ComplianceMarginChecklistItem[] => {
  const savedById = new Map<string, ComplianceMarginChecklistItem>();
  (saved || []).forEach((s) => {
    savedById.set(s.id, s);
    if (s.id.startsWith('margin-')) {
      savedById.set(s.id.replace(/^margin-/, ''), s);
    }
  });
  return items.map((item) => {
    const prev = savedById.get(item.key);
    const noteEntry = docNotes?.[item.key];
    const isSigLocked = item.key === 'all_docs_signed_by_client' && Boolean(needsClientSignatures);
    const rawChecked = typeof prev?.checked === 'boolean' ? prev.checked : Boolean(noteEntry?.checked);
    return {
      id: item.key,
      label: `#${item.order}. ${item.title}`,
      checked: isSigLocked ? false : rawChecked,
      comment: prev?.comment ?? noteEntry?.note ?? '',
      updatedAt: prev?.updatedAt ?? noteEntry?.updatedAt,
      updatedBy: prev?.updatedBy ?? noteEntry?.updatedBy,
    };
  });
};

const money = (val: number | undefined | null) =>
  val != null ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '';

const Checkbox: React.FC<{ checked: boolean; className?: string; children?: React.ReactNode }> = ({
  checked,
  className,
  children,
}) => (
  <div className={`flex items-center gap-1 text-xs ${className || ''}`} style={{ color: 'black' }}>
    <div className="w-3 h-3 border border-black flex items-center justify-center bg-white">
      {checked && (
        <span className="font-bold text-xs" style={{ color: '#00008B' }}>
          X
        </span>
      )}
    </div>
    {children}
  </div>
);

const Th: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <th
    className={`border border-black p-0.5 text-center font-bold bg-gray-200 align-middle text-black ${className || ''}`}
    style={{ fontSize: '7px', lineHeight: '1.1', color: 'black' }}
  >
    {children}
  </th>
);

const Td: React.FC<{ children?: React.ReactNode; className?: string; isAmount?: boolean; colSpan?: number }> = ({
  children,
  className,
  isAmount,
  colSpan,
}) => (
  <td
    colSpan={colSpan}
    className={`border border-black px-1 h-4 align-middle ${isAmount ? 'text-right' : ''} font-semibold text-blue-900 ${className || ''}`}
    style={{ fontSize: '9px', color: '#00008B' }}
  >
    {children === 0 && isAmount ? money(0) : children || <>&nbsp;</>}
  </td>
);

const InputBox: React.FC<{ label: string; value?: string | number; className?: string }> = ({ label, value, className }) => (
  <div className={`border border-black p-0.5 ${className || ''}`}>
    <div style={{ fontSize: '6px', color: '#000000' }} className="text-black font-bold">
      {label}
    </div>
    <div className="font-bold text-xs h-4 text-blue-900" style={{ color: '#00008B' }}>
      {value}
    </div>
  </div>
);

const Page: React.FC<{ pageNumber: number | string; children: React.ReactNode; isFinal: boolean; status?: string }> = ({
  pageNumber,
  children,
  isFinal,
  status,
}) => (
  <div
    className="tic-page relative bg-white p-4 text-black"
    style={{ width: '8.5in', minHeight: '11in', display: 'flex', flexDirection: 'column', pageBreakAfter: 'always', color: 'black', backgroundColor: '#ffffff' }}
  >
    {!isFinal && (
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
        <span className="text-9xl font-bold text-red-500 opacity-10 transform -rotate-45 select-none">DRAFT</span>
      </div>
    )}
    {status === 'Approved' && (
      <div className="absolute top-20 right-10 pointer-events-none z-20 transform rotate-12 border-4 border-green-600 rounded-lg p-2 opacity-80">
        <div className="text-green-600 text-4xl font-black uppercase tracking-widest border-2 border-green-600 p-2">APPROVED</div>
        <div className="text-green-600 text-xs font-bold text-center mt-1">COMPLIANCE DEPT</div>
      </div>
    )}
    <div className="relative z-0 flex-grow flex flex-col">{children}</div>
    <div className="flex justify-between items-center text-xs mt-auto pt-2" style={{ color: 'black' }}>
      <span>Revised October 9, 2025</span>
      <span>Page {pageNumber}</span>
    </div>
  </div>
);

const SupervisorReviewModal: React.FC<{
  onClose: () => void;
  onSubmit?: (notes: string, action: 'Approved' | 'Awaiting Corrections' | 'Denied') => void;
  action: 'Approved' | 'Correction' | 'Denied';
}> = ({ onClose, onSubmit, action }) => {
  const [notes, setNotes] = useState('');
  const title = action === 'Approved' ? 'Approve TIC' : action === 'Correction' ? 'Request Correction' : 'Deny TIC';
  const buttonClass = action === 'Approved' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700';
  const finalAction = action === 'Approved' ? 'Approved' : action === 'Correction' ? 'Awaiting Corrections' : 'Denied';
  const notePrefix = action === 'Correction' ? '[CORRECTION REQUESTED]: ' : '';

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md">
        <h2 className="text-lg font-bold text-black mb-4">{title}</h2>
        <p className="text-sm text-black mb-2">Please provide comments for this action. They will be logged in the document&apos;s history.</p>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={4}
          className="w-full p-2 border rounded-md text-black"
          placeholder={action === 'Correction' ? 'e.g., Missing signature on page 2...' : 'e.g., All documents verified and approved.'}
          required
        />
        <div className="flex justify-end gap-4 mt-4">
          <button type="button" onClick={onClose} className="py-2 px-4 bg-gray-200 rounded-md text-black">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (typeof onSubmit === 'function') {
                onSubmit(notePrefix + notes, finalAction);
              }
            }}
            disabled={!notes.trim()}
            className={`py-2 px-4 text-white rounded-md ${buttonClass} disabled:bg-gray-400`}
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};

const WorksheetPage: React.FC<{ worksheet: IncomeWorksheetData; isFinal: boolean; status?: string }> = ({
  worksheet,
  isFinal,
  status,
}) => {
  const getCalculationDetails = (src: IncomeWorksheetSource) => {
    const amount = src.amount;
    const frequency = src.frequency;

    if (frequency === 'Hourly') {
      const hours = src.hoursPerWeek || 0;
      const annual = amount * hours * 52;
      return { calculation: `${money(amount)}/hr × ${hours} hrs/wk × 52 wks`, annual };
    }

    const multiplier =
      frequency === 'Weekly' ? 52 : frequency === 'Bi-Weekly' ? 26 : frequency === 'Semi-Monthly' ? 24 : frequency === 'Monthly' ? 12 : 1;

    return { calculation: `${money(amount)} × ${multiplier}`, annual: amount * multiplier };
  };

  return (
    <Page pageNumber={`WS-${worksheet.memberId.slice(-4)}`} isFinal={isFinal} status={status}>
      <div className="flex justify-between items-start text-xs mb-4 border-b pb-2" style={{ color: 'black' }}>
        <div>
          <img
            src={HUD_LOGO_URL}
            alt="HUD Logo"
            className="h-8 w-auto"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>
        <div className="text-right font-bold text-lg">INCOME CALCULATION WORKSHEET</div>
      </div>

      <div className="mb-6 p-4 border border-black bg-gray-100 rounded text-black">
        <div className="grid grid-cols-2 gap-4 text-sm text-black">
          <div>
            <strong>Household Member:</strong>{' '}
            <span className="text-lg block font-bold text-blue-900" style={{ color: '#00008B' }}>
              {worksheet.memberName}
            </span>
          </div>
          <div className="text-right">
            <strong>Date:</strong>{' '}
            <span className="block font-bold text-blue-900" style={{ color: '#00008B' }}>
              {new Date(worksheet.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>
      </div>

      <table className="w-full border-collapse border border-black text-xs mb-8 text-black">
        <thead>
          <tr className="bg-gray-200 text-black">
            <th className="border border-black p-2 text-left">Source of Income</th>
            <th className="border border-black p-2 text-right">Base Amount</th>
            <th className="border border-black p-2 text-center">Frequency / Details</th>
            <th className="border border-black p-2 text-center">Calculation</th>
            <th className="border border-black p-2 text-right">Annual Income</th>
          </tr>
        </thead>
        <tbody>
          {worksheet.incomeSources.map((src) => {
            const { calculation, annual } = getCalculationDetails(src);
            return (
              <tr key={src.id}>
                <td className="border border-black p-2 font-medium text-blue-900" style={{ color: '#00008B' }}>
                  {src.source}
                </td>
                <td className="border border-black p-2 text-right text-blue-900" style={{ color: '#00008B' }}>
                  {money(src.amount)}
                </td>
                <td className="border border-black p-2 text-center text-blue-900" style={{ color: '#00008B' }}>
                  {src.frequency === 'Hourly' ? `${src.frequency} (${src.hoursPerWeek} hrs/wk)` : src.frequency}
                </td>
                <td className="border border-black p-2 text-center font-mono text-blue-900" style={{ color: '#00008B' }}>
                  {calculation}
                </td>
                <td className="border border-black p-2 text-right font-bold text-blue-900" style={{ color: '#00008B' }}>
                  {money(annual)}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="bg-gray-200 text-black">
            <td colSpan={4} className="border border-black p-2 text-right font-bold">
              TOTAL ANNUAL INCOME
            </td>
            <td className="border border-black p-2 text-right font-extrabold text-sm text-blue-900" style={{ color: '#00008B' }}>
              {money(worksheet.totalAnnualIncome)}
            </td>
          </tr>
        </tfoot>
      </table>

      <div className="mt-auto text-xs text-gray-500">
        * This worksheet calculates annual income based on current pay rate and frequency. Used for TIC Part III.
      </div>
    </Page>
  );
};



function uint8ToDataUrl(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return `data:application/pdf;base64,${btoa(binary)}`;
}

const PrintableTic: React.FC<PrintableTicProps> = ({
  ticData: initialTicData,
  doc,
  properties,
  onClose,
  onFileCreated,
  onEdit,
  docId,
  isSupervisorReview,
  onSupervisorReview,
  onStartSubsidySync,
  profileId,
  managedFiles = [],
  clientProfiles = [],
  onOpenFileInViewer,
  onSaveComplianceReview,
  onSaveCompiledAttachments,
  onDeleteGeneratedAttachment,
  onSaveTicData,
  onSubmitToComplianceReview,
  onAddClientFileNote,
  reviewerName,
  customChecklistItems = [],
  onUpdateCustomChecklistItems,
  onUpdateProfileCustomChecklistItems,
}) => {
  const [ticData, setTicData] = useState<LihtcTicFormData>(initialTicData);
  const [showInlineTicEditor, setShowInlineTicEditor] = useState<boolean>(false);
  const [draftTic, setDraftTic] = useState<LihtcTicFormData>(initialTicData);
  useEffect(() => {
    setTicData(initialTicData);
    setDraftTic(initialTicData);
  }, [initialTicData]);

  const [dossierTab, setDossierTab] = useState<
    'dossier' | 'clientProfile' | 'fileNotes' | 'submissionHistory' | 'ticSheets'
  >('dossier');
  const [newClientFileNote, setNewClientFileNote] = useState('');
  const [clientFileNoteSavedMsg, setClientFileNoteSavedMsg] = useState<string | null>(null);
  const [showSupervisorModal, setShowSupervisorModal] = useState<'Approved' | 'Correction' | 'Denied' | null>(null);
  const [eSigModalOpen, setESigModalOpen] = useState(false);
  const [eSigTargetRole, setESigTargetRole] = useState<'Tenant / Applicant' | 'Co-Tenant' | 'Property Manager / Owner Agent' | 'Notary Public'>('Tenant / Applicant');
  const [eSigTargetName, setESigTargetName] = useState('');

  // Compliance inline custom checklist builder state (defaults to application-specific when a profile is attached)
  const [showAddCustomChecklistForm, setShowAddCustomChecklistForm] = useState(false);
  const [inlineCustomTitle, setInlineCustomTitle] = useState('');
  const [inlineCustomCategory, setInlineCustomCategory] = useState('Application-Specific Compliance Requirement');
  const [inlineCustomDesc, setInlineCustomDesc] = useState('');
  const [inlineCustomRequired, setInlineCustomRequired] = useState<boolean>(true);
  const [inlineCustomScope, setInlineCustomScope] = useState<'application' | 'global'>('application');

  // Find matching client profile cleanly (prioritize explicit profileId and exact file numbers; never match generic 'TBD' units)
  const profile = useMemo(() => {
    if (profileId) {
      const exact = clientProfiles?.find((p) => p.id === profileId);
      if (exact) return exact;
    }
    const explicitCf = (doc?.data?.clientFileNumber || (doc as any)?.clientFileNumber || ticData.clientFileNumber || '').trim();
    if (explicitCf) {
      const byCf = clientProfiles?.find((p) => p.clientFileNumber === explicitCf);
      if (byCf) return byCf;
    }
    if (doc?.fileId) {
      const byFile = clientProfiles?.find(
        (p) => p.documents?.ticId === doc.fileId || p.combinedPacketFileId === doc.fileId
      );
      if (byFile) return byFile;
    }
    if (explicitCf || doc?.fileId) {
      return undefined;
    }
    const unit = (ticData.unitNumber || doc?.unitNumber || doc?.unitId || '').trim();
    const isRealUnit = Boolean(unit && !['tbd', 'n/a', 'na', 'pending', 'none', '-'].includes(unit.toLowerCase()));
    const hm = ticData.householdMembers?.[0];
    const hName = hm ? `${hm.firstName} ${hm.lastName}`.trim().toLowerCase() : '';
    const last = (doc?.lastName || '').trim().toLowerCase();
    return clientProfiles?.find((p) => {
      const pName = (p.clientName || '').trim().toLowerCase();
      if (isRealUnit && p.ticData?.unitNumber?.trim() === unit) {
        if (hName) return pName === hName || pName.includes(hName);
        if (last) return pName.includes(last);
        return true;
      }
      return Boolean(hName && pName === hName);
    });
  }, [clientProfiles, profileId, doc, ticData]);

  const clientFileNumber =
    doc?.data?.clientFileNumber || (doc as any)?.clientFileNumber || ticData.clientFileNumber || profile?.clientFileNumber || 'CF-2026-8804';
  const unitNum = ticData.unitNumber || doc?.unitNumber || doc?.unitId || '';
  const headMember = ticData.householdMembers?.[0];
  const clientName = headMember ? `${headMember.firstName} ${headMember.lastName}`.trim() : profile?.clientName || 'Household Applicant';

  // Authoritative status resolution:
  // 1) When a Compliance document (`doc`) is open (e.g. from Pending Review), `doc.status` governs.
  //    A document in 'Pending Review' MUST NEVER display as 'Compliance Approved'.
  // 2) All new applications must be submitted to AND reviewed by Compliance before showing Approved.
  const hasDocRecord = Boolean(doc?.status);
  const hasProfileComplianceApproval = Boolean(
    profile?.status === 'Approved' &&
    (profile?.complianceReviewedAt || profile?.submittedToCompliance)
  );
  const isApproved = hasDocRecord
    ? doc?.status === 'Approved'
    : hasProfileComplianceApproval;
  const isDenied = hasDocRecord
    ? doc?.status === 'Denied'
    : profile?.status === 'Denied';
  const isNeedsCorrections = hasDocRecord
    ? doc?.status === 'Awaiting Corrections'
    : profile?.status === 'Corrections Requested';
  const applicationStatus = hasDocRecord
    ? (doc?.status === 'Pending Review'
        ? (doc?.submittedToCompliance ? 'Compliance Review' : 'Pending Review')
        : doc!.status)
    : (isApproved
        ? 'Compliance Approved'
        : profile?.status === 'Approved'
        ? 'Pending Review'
        : (profile?.status || 'Pending Review'));
  const needsClientSignatures = Boolean(profile?.needsClientSignature || doc?.needsClientSignature || ticData.needsClientSignature);
  const certificationTypeLabel =
    ticData.applicationType || ticData.certificationOption || profile?.certificationType || doc?.certificationType || 'Initial Certification';
  const submittedToComplianceAt =
    profile?.submittedToComplianceAt || doc?.submittedToComplianceAt || (doc?.submittedToCompliance ? doc?.uploadDate : undefined);
  const reviewedAtTimestamp = isApproved || isDenied || isNeedsCorrections
    ? (doc?.complianceReviewedAt || profile?.complianceReviewedAt)
    : undefined;
  const isInComplianceReview = Boolean(
    !isApproved &&
    !isDenied &&
    !isNeedsCorrections &&
    (doc?.status === 'Pending Review' || doc?.submittedToCompliance || profile?.submittedToCompliance || profile?.status === 'Compliance Review')
  );
  const formattedComplianceStatus = isApproved
    ? 'Compliance Approved'
    : isNeedsCorrections
    ? 'Reviewed Needs Corrections'
    : isDenied
    ? 'Compliance Reviewed Denied'
    : doc?.status === 'Pending Review'
    ? 'Pending Review'
    : isInComplianceReview
    ? 'Compliance Review'
    : applicationStatus;
  const isSubmittedLocked = false;
  const hasPriorComplianceSubmission = Boolean(isInComplianceReview || isApproved || isDenied);
  const agentOwnerRepLabel = reviewerName
    ? (reviewerName.includes('AMPCG Community Development Partners')
        ? reviewerName
        : `${reviewerName} — AMPCG Community Development Partners`)
    : (ticData.authorizedRepName || 'Authorized Agent — AMPCG Community Development Partners');

  // Address & contact helpers
  const fullAddress = useMemo(() => {
    const lep = ticData.lepInfo;
    const parts = [lep?.currentAddress || ticData.address, lep?.aptNo ? `Apt ${lep.aptNo}` : '', lep?.city, lep?.state, lep?.zip]
      .map((s) => (s || '').trim())
      .filter(Boolean);
    return parts.join(', ') || properties?.find((p) => p.id === ticData.propertyId)?.address || 'On File / Pending';
  }, [ticData, properties]);

  const submitterInfo = useMemo(() => {
    return (
      profile?.submitterInfo ||
      ticData.submitterInfo || {
        submittedByType: profile?.submittedViaExternalLink ? ('Applicant (Self)' as const) : ('Authorized Preparer / Caseworker' as const),
        submitterName: doc?.submittedByUserName || clientName || 'Client Web Portal',
        submitterRole: profile?.submittedViaExternalLink ? 'Applicant' : 'Compliance Staff',
        submitterEmail: profile?.email || ticData.email || '',
        submitterPhone: profile?.phone || ticData.lepInfo?.homePhone || '',
      }
    );
  }, [profile, ticData, doc, clientName]);

  const tosAgreement = useMemo(() => {
    return (
      profile?.tosAgreement ||
      ticData.tosAgreement || {
        accepted: Boolean(profile?.allFormsSigned || profile?.signatureDataUrl || ticData.tenantSignatureUrl),
        url: 'https://TOS.ampcg.online',
        acceptedAt: profile?.submittedAt || profile?.certificationDate || doc?.effectiveDate,
        signedName: clientName,
      }
    );
  }, [profile, ticData, doc, clientName]);

  // Build normalized PacketBuildInput merging profile & live ticData
  const buildPacketInputForTic = useCallback(
    (sourceTic: LihtcTicFormData): PacketBuildInput => {
      const hm = sourceTic.householdMembers?.[0];
      const resolvedClientName = hm ? `${hm.firstName} ${hm.lastName}`.trim() : profile?.clientName || 'Household Applicant';
      const resolvedCertType =
        sourceTic.applicationType || sourceTic.certificationOption || profile?.certificationType || doc?.certificationType || 'Initial Certification';
      const resolvedFileNo =
        doc?.data?.clientFileNumber || (doc as any)?.clientFileNumber || sourceTic.clientFileNumber || profile?.clientFileNumber || 'CF-2026-8804';
      const resolvedSubmitter =
        profile?.submitterInfo ||
        sourceTic.submitterInfo || {
          submittedByType: profile?.submittedViaExternalLink ? ('Applicant (Self)' as const) : ('Authorized Preparer / Caseworker' as const),
          submitterName: doc?.submittedByUserName || resolvedClientName || 'Client Web Portal',
          submitterRole: profile?.submittedViaExternalLink ? 'Applicant' : 'Compliance Staff',
          submitterEmail: profile?.email || sourceTic.email || '',
          submitterPhone: profile?.phone || sourceTic.lepInfo?.homePhone || '',
        };
      const resolvedTos =
        profile?.tosAgreement ||
        sourceTic.tosAgreement || {
          accepted: Boolean(profile?.allFormsSigned || profile?.signatureDataUrl || sourceTic.tenantSignatureUrl),
          url: 'https://TOS.ampcg.online',
          acceptedAt: profile?.submittedAt || profile?.certificationDate || doc?.effectiveDate,
          signedName: resolvedClientName,
        };

      const baseProfile: ClientProgramProfile = profile || {
        id: profileId || doc?.id || 'dossier-preview',
        clientFileNumber: resolvedFileNo,
        clientId: '',
        clientName: resolvedClientName,
        email: sourceTic.email || '',
        phone: sourceTic.lepInfo?.homePhone || sourceTic.lepInfo?.cellPhone || '',
        programId: sourceTic.propertyId || '',
        programName: sourceTic.propertyName || 'LIHTC / HUD Housing Program',
        status: (applicationStatus as any) || 'Pending/Applied',
        certificationType: resolvedCertType,
        certificationDate: sourceTic.effectiveDate || doc?.effectiveDate,
        submittedAt: doc?.uploadDate,
        signatureDataUrl: sourceTic.tenantSignatureUrl || doc?.signatureDataUrl,
        allFormsSigned: Boolean(sourceTic.tenantSignatureUrl || doc?.signatureDataUrl),
        documents: {
          app: true,
          tic: true,
          qualificationDocs: true,
          consentToRelease: true,
          programGuidelines: true,
          acceptanceOfProgramRules: true,
        },
        ticData: sourceTic,
        submitterInfo: resolvedSubmitter,
        tosAgreement: resolvedTos,
      };

      const built = buildPacketInputFromProfile(
        {
          ...baseProfile,
          status: (applicationStatus as any) || baseProfile.status,
          ticData: { ...baseProfile.ticData, ...sourceTic },
          submitterInfo: resolvedSubmitter,
          tosAgreement: resolvedTos,
        },
        sourceTic.propertyName || profile?.programName || 'LIHTC / HUD Housing Program',
        reviewerName,
        customChecklistItems
      );
      return {
        ...built,
        fileNumber: resolvedFileNo,
        applicantName: resolvedClientName,
        applicationType: resolvedCertType,
        applicationStatus: formattedComplianceStatus,
        approvedAt: profile?.complianceReviewedAt || doc?.complianceReviewedAt,
        approvedBy:
          profile?.complianceReviewedBy ||
          doc?.complianceReviewedBy ||
          (isApproved ? reviewerName || 'Compliance Supervisor' : undefined),
        needsClientSignature: needsClientSignatures,
        authorizedRepName: agentOwnerRepLabel,
      };
    },
    [
      profile,
      profileId,
      doc,
      applicationStatus,
      formattedComplianceStatus,
      isApproved,
      reviewerName,
      needsClientSignatures,
      agentOwnerRepLabel,
      customChecklistItems,
    ]
  );

  const packetInput: PacketBuildInput = useMemo(() => buildPacketInputForTic(ticData), [buildPacketInputForTic, ticData]);

  const checklistItems = useMemo(() => buildCertificationChecklistItems(packetInput), [packetInput]);

  // Packet PDF state: combined + keyed individual docs (default preview to HUD Form 0059 TIC)
  const [combinedDoc, setCombinedDoc] = useState<GeneratedAttachmentDoc | null>(null);
  const [individualDocsByKey, setIndividualDocsByKey] = useState<Record<string, GeneratedAttachmentDoc>>({});
  const [activePreviewKey, setActivePreviewKey] = useState<string>('tic_0059');
  const [isCompiling, setIsCompiling] = useState<boolean>(false);
  const [busyDocKey, setBusyDocKey] = useState<string | null>(null);
  const [packetFeedback, setPacketFeedback] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const [documentNotes, setDocumentNotes] = useState<Record<string, ComplianceMarginDocNote>>(() => {
    const initialNotes = profile?.complianceReviewDocumentNotes || doc?.complianceReviewDocumentNotes || {};
    if (needsClientSignatures && initialNotes['all_docs_signed_by_client']) {
      return {
        ...initialNotes,
        all_docs_signed_by_client: { ...initialNotes['all_docs_signed_by_client'], checked: false },
      };
    }
    return initialNotes;
  });

  // Margin Checklist (synchronized 1-to-1 with Compliance Review Checklist items #1–#10)
  const [marginChecklist, setMarginChecklist] = useState<ComplianceMarginChecklistItem[]>(() => {
    const saved = profile?.complianceReviewMarginChecklist || doc?.complianceReviewMarginChecklist;
    const savedDocNotes = profile?.complianceReviewDocumentNotes || doc?.complianceReviewDocumentNotes;
    return buildSyncedMarginChecklist(checklistItems, saved, savedDocNotes, needsClientSignatures);
  });

  const [generalNotes, setGeneralNotes] = useState<string>(() => {
    return profile?.complianceReviewNotes ?? doc?.complianceReviewNotes ?? doc?.notes ?? '';
  });

  const [expandedNoteKey, setExpandedNoteKey] = useState<string | null>(null);
  const [reviewSavedNotice, setReviewSavedNotice] = useState<string | null>(null);

  // Hydrate margin checklist/notes if profile or doc changes externally, keeping items #1-#10 aligned
  useEffect(() => {
    const savedMargin = profile?.complianceReviewMarginChecklist || doc?.complianceReviewMarginChecklist;
    const savedDocNotes = profile?.complianceReviewDocumentNotes || doc?.complianceReviewDocumentNotes;
    if (savedDocNotes) {
      setDocumentNotes(
        needsClientSignatures && savedDocNotes['all_docs_signed_by_client']
          ? {
              ...savedDocNotes,
              all_docs_signed_by_client: { ...savedDocNotes['all_docs_signed_by_client'], checked: false },
            }
          : savedDocNotes
      );
    }
    setMarginChecklist(buildSyncedMarginChecklist(checklistItems, savedMargin, savedDocNotes, needsClientSignatures));
    const savedGeneral = profile?.complianceReviewNotes ?? doc?.complianceReviewNotes;
    if (typeof savedGeneral === 'string') {
      setGeneralNotes(savedGeneral);
    }
  }, [profile?.id, doc?.id, checklistItems, needsClientSignatures]);

  // Compile or load packet PDFs
  const compileAndLoadPacket = useCallback(
    async (forceRecompile = false, overrideInput?: PacketBuildInput) => {
      const targetInput = overrideInput || packetInput;
      const existingAtts = profile?.generatedAttachments || [];
      const existingCombined = existingAtts.find((a) => a.isCombinedPacket || a.key === 'combined_packet');
      const existingIndividuals = existingAtts.filter((a) => !a.isCombinedPacket && a.key !== 'combined_packet');
      const existingTicDoc = existingIndividuals.find((a) => a.key === 'tic_0059') as (GeneratedAttachmentDoc & { formFormat?: string }) | undefined;

      const existingCoverDoc = existingIndividuals.find((a) => a.key === 'cover_checklist') as (GeneratedAttachmentDoc & { approvedStamped?: boolean }) | undefined;
      const targetIsApproved =
        targetInput.applicationStatus === 'Compliance Approved' || targetInput.applicationStatus === 'Approved';
      const needsApprovalStampRecompile = targetIsApproved && !existingCoverDoc?.approvedStamped;

      if (!forceRecompile && !overrideInput && !needsApprovalStampRecompile && existingCombined?.content && existingIndividuals.length > 0 && existingTicDoc?.formFormat === 'HUD-0059-2026') {
        const map: Record<string, GeneratedAttachmentDoc> = {};
        existingIndividuals.forEach((d) => {
          map[d.key] = d;
        });
        setCombinedDoc(existingCombined);
        setIndividualDocsByKey(map);
        setActivePreviewKey((prev) => (prev && (prev === 'combined_packet' || map[prev]) ? prev : map['tic_0059'] ? 'tic_0059' : 'combined_packet'));
        return;
      }

      setIsCompiling(true);
      setPacketFeedback({ type: 'info', message: 'Compiling HUD Form 0059 TIC, Client Certification Checklist, and ordered packet PDFs...' });
      try {
        const compiled = await compileApplicationPacket(targetInput);
        const map: Record<string, GeneratedAttachmentDoc> = {};
        const taggedIndividuals = compiled.individualDocs.map((d) => {
          if (d.key === 'tic_0059') {
            return { ...d, formFormat: 'HUD-0059-2026' } as GeneratedAttachmentDoc;
          }
          if (d.key === 'cover_checklist' && targetIsApproved) {
            return { ...d, approvedStamped: true } as GeneratedAttachmentDoc;
          }
          return d;
        });
        taggedIndividuals.forEach((d) => {
          map[d.key] = d;
        });
        setCombinedDoc(compiled.combinedDoc);
        setIndividualDocsByKey(map);
        setActivePreviewKey((prev) => {
          if (overrideInput) return map['tic_0059'] ? 'tic_0059' : 'combined_packet';
          if (prev && (prev === 'combined_packet' || map[prev])) return prev;
          return map['tic_0059'] ? 'tic_0059' : 'combined_packet';
        });

        if (profile?.id && onSaveCompiledAttachments) {
          onSaveCompiledAttachments({
            profileId: profile.id,
            combinedDoc: compiled.combinedDoc,
            individualDocs: taggedIndividuals,
            checklistItems: compiled.checklistItems,
          });
        }
        setPacketFeedback({
          type: 'success',
          message: `Compiled HUD Form 0059 TIC & ${taggedIndividuals.length} checklist PDFs in order (${compiled.combinedDoc.filename}).`,
        });
      } catch (err: any) {
        console.error('Packet compilation failed:', err);
        setPacketFeedback({ type: 'error', message: err?.message || 'Failed to compile packet PDF.' });
      } finally {
        setIsCompiling(false);
      }
    },
    [profile, packetInput, onSaveCompiledAttachments]
  );

  // Auto-compile on initial open, or re-stamp cover PDF once compliance approved
  const didAutoCompileRef = useRef(false);
  const lastApprovalStampRef = useRef(false);
  useEffect(() => {
    if (!didAutoCompileRef.current) {
      didAutoCompileRef.current = true;
      lastApprovalStampRef.current = isApproved;
      compileAndLoadPacket(false);
      return;
    }
    if (isApproved && !lastApprovalStampRef.current) {
      lastApprovalStampRef.current = true;
      compileAndLoadPacket(true);
    }
  }, [compileAndLoadPacket, isApproved]);

  // Active preview doc resolution (prefer HUD 0059 TIC when selected or available)
  const activePreviewDoc = useMemo(() => {
    if (activePreviewKey === 'combined_packet') {
      return combinedDoc || individualDocsByKey['tic_0059'] || individualDocsByKey['cover_checklist'] || null;
    }
    return individualDocsByKey[activePreviewKey] || individualDocsByKey['tic_0059'] || combinedDoc || null;
  }, [activePreviewKey, combinedDoc, individualDocsByKey]);

  const handleGenerateSingleChecklistDoc = async (item: CertificationChecklistItem) => {
    setBusyDocKey(item.key);
    try {
      const bytes = await generateChecklistDocumentPreviewBytes(item.key, packetInput, checklistItems);
      const dataUrl = uint8ToDataUrl(bytes);
      const newDoc: GeneratedAttachmentDoc = {
        id: `pkt-${item.key}-${Date.now()}`,
        order: item.order,
        key: item.key,
        title: item.title,
        filename: item.filename || `${item.order}_${item.key}.pdf`,
        mimeType: 'application/pdf',
        size: bytes.length,
        content: dataUrl,
        isCombinedPacket: false,
        uploadDate: new Date().toLocaleDateString('en-US'),
        signatureDate: ticData.effectiveDate || new Date().toLocaleDateString('en-US'),
        ...(item.key === 'tic_0059' ? { formFormat: 'HUD-0059-2026' } : {}),
      } as GeneratedAttachmentDoc;
      setIndividualDocsByKey((prev) => ({ ...prev, [item.key]: newDoc }));
      setActivePreviewKey(item.key);
      setPacketFeedback({ type: 'success', message: `Generated ${item.title}.` });
    } catch (err: any) {
      setPacketFeedback({ type: 'error', message: err?.message || `Unable to generate ${item.title}.` });
    } finally {
      setBusyDocKey(null);
    }
  };

  const handleDeleteChecklistDoc = (item: CertificationChecklistItem) => {
    const existing = individualDocsByKey[item.key];
    if (!existing) return;
    setIndividualDocsByKey((prev) => {
      const copy = { ...prev };
      delete copy[item.key];
      return copy;
    });
    if (activePreviewKey === item.key) {
      setActivePreviewKey('combined_packet');
    }
    if (profile?.id && onDeleteGeneratedAttachment) {
      onDeleteGeneratedAttachment({ profileId: profile.id, fileId: existing.id });
    }
    setPacketFeedback({ type: 'info', message: `Removed generated PDF for "${item.title}" and unchecked checklist item.` });
  };

  const handleToggleMarginItem = (id: string) => {
    if (id === 'all_docs_signed_by_client' && needsClientSignatures) {
      setPacketFeedback({
        type: 'error',
        message: `Cannot check Item #${sigCertOrder} while "Needs Client Signatures" is active.`,
      });
      return;
    }
    const now = new Date().toLocaleString();
    const reviewer = reviewerName || 'Compliance Reviewer';
    let nextChecked = true;
    setMarginChecklist((prev) =>
      prev.map((m) => {
        if (m.id === id) {
          nextChecked = !m.checked;
          return { ...m, checked: nextChecked, updatedAt: now, updatedBy: reviewer };
        }
        return m;
      })
    );
    setDocumentNotes((prev) => {
      const curr = prev[id] || { checked: false, note: '' };
      return {
        ...prev,
        [id]: { ...curr, checked: nextChecked, updatedAt: now, updatedBy: reviewer },
      };
    });
  };

  const handleMarginItemCommentChange = (id: string, comment: string) => {
    const now = new Date().toLocaleString();
    const reviewer = reviewerName || 'Compliance Reviewer';
    setMarginChecklist((prev) => prev.map((m) => (m.id === id ? { ...m, comment, updatedAt: now, updatedBy: reviewer } : m)));
    setDocumentNotes((prev) => {
      const curr = prev[id] || { checked: false, note: '' };
      return {
        ...prev,
        [id]: { ...curr, note: comment, updatedAt: now, updatedBy: reviewer },
      };
    });
  };

  const handleToggleDocMarginAudit = (docKey: string) => {
    if (docKey === 'all_docs_signed_by_client' && needsClientSignatures) {
      setPacketFeedback({
        type: 'error',
        message: `Cannot check Item #${sigCertOrder} while "Needs Client Signatures" is active.`,
      });
      return;
    }
    const now = new Date().toLocaleString();
    const reviewer = reviewerName || 'Compliance Reviewer';
    const currentChecked = Boolean(marginChecklist.find((m) => m.id === docKey)?.checked ?? documentNotes[docKey]?.checked);
    const nextChecked = !currentChecked;
    setDocumentNotes((prev) => {
      const curr = prev[docKey] || { checked: false, note: '' };
      return {
        ...prev,
        [docKey]: { ...curr, checked: nextChecked, updatedAt: now, updatedBy: reviewer },
      };
    });
    setMarginChecklist((prev) =>
      prev.map((m) => (m.id === docKey ? { ...m, checked: nextChecked, updatedAt: now, updatedBy: reviewer } : m))
    );
  };

  const handleBulkSelectRequiredChecks = (selectAll: boolean) => {
    const now = new Date().toLocaleString();
    const reviewer = reviewerName || 'Compliance Reviewer';
    setMarginChecklist((prev) =>
      prev.map((m) => {
        const ci = checklistItems.find((c) => c.key === m.id);
        const isRequired = Boolean((ci?.included && ci?.required) || m.id === 'all_docs_signed_by_client');
        const nextChecked =
          selectAll && isRequired && !(m.id === 'all_docs_signed_by_client' && needsClientSignatures);
        return { ...m, checked: nextChecked, updatedAt: now, updatedBy: reviewer };
      })
    );
    setDocumentNotes((prev) => {
      const next = { ...prev };
      checklistItems.forEach((ci) => {
        const isRequired = Boolean((ci.included && ci.required) || ci.key === 'all_docs_signed_by_client');
        const nextChecked =
          selectAll && isRequired && !(ci.key === 'all_docs_signed_by_client' && needsClientSignatures);
        const curr = next[ci.key] || { checked: false, note: '' };
        next[ci.key] = { ...curr, checked: nextChecked, updatedAt: now, updatedBy: reviewer };
      });
      return next;
    });
  };

  const handleDocNoteChange = (docKey: string, note: string) => {
    const now = new Date().toLocaleString();
    const reviewer = reviewerName || 'Compliance Reviewer';
    setDocumentNotes((prev) => {
      const curr = prev[docKey] || { checked: false, note: '' };
      return {
        ...prev,
        [docKey]: { ...curr, note, updatedAt: now, updatedBy: reviewer },
      };
    });
    setMarginChecklist((prev) =>
      prev.map((m) => (m.id === docKey ? { ...m, comment: note, updatedAt: now, updatedBy: reviewer } : m))
    );
  };

  const handleSaveMarginReview = () => {
    if (onSaveComplianceReview) {
      onSaveComplianceReview({
        profileId: profile?.id,
        docId: doc?.id || docId || undefined,
        marginChecklist,
        documentNotes,
        generalNotes,
        checklistItems,
      });
    }
    setReviewSavedNotice(`Margin checklist (#1–#${checklistItems.length}) & review notes saved (${new Date().toLocaleTimeString()})`);
    setTimeout(() => setReviewSavedNotice(null), 3500);
  };

  const canAddAppSpecificItem = Boolean(profile?.id && onUpdateProfileCustomChecklistItems);
  const canAddAnyChecklistItem = canAddAppSpecificItem || Boolean(onUpdateCustomChecklistItems);

  const handleAddInlineCustomItem = () => {
    const cleanTitle = inlineCustomTitle.trim();
    if (!cleanTitle) return;
    const useAppScope =
      canAddAppSpecificItem && (inlineCustomScope === 'application' || !onUpdateCustomChecklistItems);
    const slug = cleanTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 36);
    const key = `${useAppScope ? 'custom_app' : 'custom'}_${slug || 'doc'}_${Date.now().toString(36).slice(-4)}`;
    const nextItem: CustomComplianceChecklistTemplate = {
      id: `${useAppScope ? 'app-chk' : 'chk'}-${Date.now()}`,
      key,
      title: cleanTitle,
      category:
        inlineCustomCategory.trim() ||
        (useAppScope ? 'Application-Specific Compliance Requirement' : 'Custom Compliance Requirement'),
      description: inlineCustomDesc.trim() || undefined,
      required: inlineCustomRequired,
      createdAt: new Date().toISOString(),
      createdBy: reviewerName || 'Compliance Admin',
    };

    if (useAppScope && profile?.id && onUpdateProfileCustomChecklistItems) {
      const nextProfileList = [...(profile.customChecklistItems || []), nextItem];
      onUpdateProfileCustomChecklistItems(profile.id, nextProfileList);
    } else if (onUpdateCustomChecklistItems) {
      const nextList = [...(customChecklistItems || []), nextItem];
      onUpdateCustomChecklistItems(nextList);
    } else {
      return;
    }

    setInlineCustomTitle('');
    setInlineCustomDesc('');
    setInlineCustomRequired(true);
    setShowAddCustomChecklistForm(false);
    setPacketFeedback({
      type: 'success',
      message: useAppScope
        ? `Added application-specific checklist item "${cleanTitle}" (${nextItem.required ? 'Required' : 'Optional'}) to this application only.`
        : `Added global checklist item "${cleanTitle}" (${nextItem.required ? 'Required' : 'Optional'}).`,
    });
  };

  const handleToggleInlineCustomRequired = (itemKey: string, requiredVal: boolean, isAppSpecific = false) => {
    if (isAppSpecific && profile?.id && onUpdateProfileCustomChecklistItems) {
      const nextProfileList = (profile.customChecklistItems || []).map((c) =>
        c.key === itemKey ? { ...c, required: requiredVal } : c
      );
      onUpdateProfileCustomChecklistItems(profile.id, nextProfileList);
      return;
    }
    if (!onUpdateCustomChecklistItems) return;
    const nextList = (customChecklistItems || []).map((c) => (c.key === itemKey ? { ...c, required: requiredVal } : c));
    onUpdateCustomChecklistItems(nextList);
  };

  const handleRemoveInlineCustomItem = (itemKey: string, isAppSpecific = false) => {
    if (isAppSpecific && profile?.id && onUpdateProfileCustomChecklistItems) {
      const nextProfileList = (profile.customChecklistItems || []).filter((c) => c.key !== itemKey);
      onUpdateProfileCustomChecklistItems(profile.id, nextProfileList);
      return;
    }
    if (!onUpdateCustomChecklistItems) return;
    const nextList = (customChecklistItems || []).filter((c) => c.key !== itemKey);
    onUpdateCustomChecklistItems(nextList);
  };

  // Inline TIC Editor helpers
  const syncDraftIncomesWithMembers = (members: LihtcTicFormData['householdMembers'], incomes: LihtcTicFormData['incomes']) => {
    return members.map((m, idx) => {
      const existing = incomes.find((i) => i.memberId === m.id) || incomes[idx];
      return existing
        ? { ...existing, memberId: m.id }
        : { memberId: m.id, employmentWages: 0, socSecurityPensions: 0, publicAssistance: 0, otherIncome: 0 };
    });
  };

  const handleOpenInlineEditor = () => {
    const syncedIncomes = syncDraftIncomesWithMembers(ticData.householdMembers || [], ticData.incomes || []);
    setDraftTic({ ...ticData, incomes: syncedIncomes });
    setShowInlineTicEditor((prev) => !prev);
  };

  const handleSaveInlineTicEdits = async () => {
    const syncedIncomes = syncDraftIncomesWithMembers(draftTic.householdMembers || [], draftTic.incomes || []);
    const calcE = syncedIncomes.reduce(
      (sum, inc) => sum + (inc.employmentWages || 0) + (inc.socSecurityPensions || 0) + (inc.publicAssistance || 0) + (inc.otherIncome || 0),
      0
    );
    const calcM = (draftTic.assets || []).reduce((sum, a) => sum + (a.cashValue || 0) * (a.ai || 0), 0);
    const calcNet =
      (draftTic.totalNonNecessaryPersonalProperty || 0) +
      (draftTic.assets || []).reduce((sum, a) => sum + (a.cd !== 'C' ? a.cashValue || 0 : 0), 0);
    const calcImputed = calcNet > 5000 ? calcNet * 0.02 : 0;
    const calcTotalAnnual = calcE + calcM + calcImputed;

    const updatedTic: LihtcTicFormData = {
      ...draftTic,
      incomes: syncedIncomes,
      householdSize: draftTic.householdMembers.length,
      annualIncome: calcTotalAnnual,
      totalAssets: (draftTic.assets || []).reduce((sum, a) => sum + (a.cashValue || 0), 0),
      isOverIncome: draftTic.currentIncomeLimit > 0 ? calcTotalAnnual > draftTic.currentIncomeLimit : Boolean(draftTic.isOverIncome),
    };

    setTicData(updatedTic);
    setDraftTic(updatedTic);
    if (onSaveTicData) {
      onSaveTicData(updatedTic, profile?.id || profileId, doc?.id || docId || null);
    }
    const freshInput = buildPacketInputForTic(updatedTic);
    await compileAndLoadPacket(true, freshInput);
    setActivePreviewKey('tic_0059');
    setShowInlineTicEditor(false);
    setPacketFeedback({
      type: 'success',
      message: 'HUD Form 0059 TIC fields saved and PDF packet regenerated.',
    });
  };

  // Collect related files from managedFiles for HUD Audit Sheets view
  const clientFiles = useMemo(() => {
    if (!managedFiles || managedFiles.length === 0) return [];
    return managedFiles.filter((f) => {
      const fn = f.name.toLowerCase();
      const cfn = clientFileNumber.toLowerCase();
      const un = unitNum.toLowerCase();
      return (
        (cfn && fn.includes(cfn)) ||
        (un && (fn.includes(`unit_${un}`) || fn.includes(`unit-${un}`) || fn.includes(`unit ${un}`))) ||
        (profile?.documents && Object.values(profile.documents).includes(f.id)) ||
        fn.includes('paystub') ||
        fn.includes('bank') ||
        fn.includes('verification') ||
        fn.includes('application') ||
        fn.includes('tic')
      );
    });
  }, [managedFiles, clientFileNumber, unitNum, profile]);

  const { totalE, totalM, netFamilyAssetsN, imputedIncomeO, totalP, isOverIncome } = useMemo(() => {
    const calcTotalE = ticData.incomes.reduce((total, income) => {
      return total + income.employmentWages + income.socSecurityPensions + income.publicAssistance + income.otherIncome;
    }, 0);

    const calcTotalM = ticData.assets.reduce((sum, asset) => sum + asset.cashValue * (asset.ai || 0), 0);
    const calcNetFamilyAssetsN =
      (ticData.totalNonNecessaryPersonalProperty || 0) + ticData.assets.reduce((sum, a) => sum + (a.cd !== 'C' ? a.cashValue : 0), 0);
    const calcImputedIncomeO = calcNetFamilyAssetsN > 5000 ? calcNetFamilyAssetsN * 0.02 : 0;
    const calcTotalP = calcTotalM + calcImputedIncomeO;
    const calcTotalAnnualIncome = calcTotalE + calcTotalP;

    return {
      totalE: calcTotalE,
      totalM: calcTotalM,
      netFamilyAssetsN: calcNetFamilyAssetsN,
      imputedIncomeO: calcImputedIncomeO,
      totalP: calcTotalP,
      isOverIncome: ticData.currentIncomeLimit > 0 && calcTotalAnnualIncome > ticData.currentIncomeLimit,
    };
  }, [ticData]);

  const handlePrintFullPacket = async () => {
    if (dossierTab === 'dossier' && (combinedDoc || activePreviewDoc)) {
      const docToDownload = combinedDoc || activePreviewDoc;
      if (docToDownload?.content) {
        if (onOpenFileInViewer) {
          onOpenFileInViewer({
            id: docToDownload.id,
            name: docToDownload.filename,
            type: 'application/pdf',
            size: docToDownload.size,
            content: docToDownload.content,
            parentId: null,
          });
          return;
        }
        const a = document.createElement('a');
        a.href = docToDownload.content;
        a.download = docToDownload.filename;
        a.click();
        return;
      }
    }
    const filename = `TIC-${(ticData.propertyName || 'Property').replace(/\s/g, '_')}-${ticData.unitNumber || '101'}.pdf`;
    try {
      const exported = await exportElementToPdf('printable-tic-area', filename);
      if (!exported) window.print();
    } catch {
      try {
        window.print();
      } catch (pErr) {
        console.error('window.print failed:', pErr);
      }
    }
  };

  const handleDownloadPdf = async () => {
    if (dossierTab === 'dossier' && activePreviewDoc?.content) {
      const a = document.createElement('a');
      a.href = activePreviewDoc.content;
      a.download = activePreviewDoc.filename;
      a.click();
      return;
    }
    const filename = `TIC-${(ticData.propertyName || 'Property').replace(/\s/g, '_')}-${ticData.unitNumber || '101'}.pdf`;
    await exportElementToPdf('printable-tic-area', filename);
  };

  const handleFileCreation = async () => {
    if (combinedDoc?.content && onFileCreated) {
      const newFile: ManagedFile = {
        id: combinedDoc.id || `file-${Date.now()}`,
        name: combinedDoc.filename,
        type: 'application/pdf',
        size: combinedDoc.size,
        content: combinedDoc.content,
        parentId: null,
        uploadDate: new Date().toLocaleDateString('en-US'),
      };
      onFileCreated(newFile, ticData, doc?.id || docId || undefined, profileId);
      setPacketFeedback({ type: 'success', message: `Saved ${newFile.name} to File Manager.` });
      return;
    }

    const JsPDF = getJsPDFClass();
    const html2canvas = getHtml2Canvas();
    const input = document.getElementById('printable-tic-area');
    if (!input) return;

    if (!JsPDF || !html2canvas) {
      handleDownloadPdf();
      return;
    }

    const pages = input.querySelectorAll('.tic-page');
    const pdf = new JsPDF({ orientation: 'p', unit: 'in', format: 'letter' });

    for (let i = 0; i < pages.length; i++) {
      if (i > 0) pdf.addPage();
      const canvas = await html2canvas(pages[i] as HTMLElement, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', 0, 0, 8.5, 11);
    }

    const pdfBlob = pdf.output('blob');
    if (onFileCreated) {
      const reader = new FileReader();
      reader.readAsDataURL(pdfBlob);
      reader.onloadend = () => {
        const base64data = reader.result as string;
        const safePropName = (ticData.propertyName || 'Property').replace(/\s/g, '_');
        const safeUnitNum = ticData.unitNumber || 'Unit';
        const dummyFile: ManagedFile = {
          id: `file-${Date.now()}`,
          name: `TIC-${safePropName}-${safeUnitNum}.pdf`,
          type: 'application/pdf',
          size: pdfBlob.size,
          content: base64data,
          parentId: null,
        };
        onFileCreated(dummyFile, ticData, doc?.id || docId || undefined, profileId);
      };
    } else {
      pdf.save(`TIC-${(ticData.propertyName || 'Property').replace(/\s/g, '_')}-${ticData.unitNumber || 'Unit'}.pdf`);
    }
  };

  const handleSupervisorSubmit = (notes: string, action: 'Approved' | 'Awaiting Corrections' | 'Denied') => {
    if (onSaveComplianceReview) {
      onSaveComplianceReview({
        profileId: profile?.id || profileId,
        docId: doc?.id || docId || undefined,
        marginChecklist,
        documentNotes,
        generalNotes,
      });
    }

    let finalNotes = notes;
    if (action === 'Awaiting Corrections' || action === 'Denied') {
      const uncheckedItems = checklistItems.filter((item) => {
        if (!item.included && item.key !== 'all_docs_signed_by_client') return false;
        const checked = Boolean(marginChecklist.find((m) => m.id === item.key)?.checked ?? documentNotes[item.key]?.checked);
        return !checked;
      });
      const extraLines: string[] = [];
      uncheckedItems.forEach((item) => {
        const comment = (marginChecklist.find((m) => m.id === item.key)?.comment || documentNotes[item.key]?.note || '').trim();
        extraLines.push(`Unchecked #${item.order}: ${item.title}${comment ? ` — ${comment}` : ''}`);
      });
      if (generalNotes.trim() && !notes.includes(generalNotes.trim())) {
        extraLines.push(`Reviewer Notes: ${generalNotes.trim()}`);
      }
      if (extraLines.length > 0) {
        finalNotes = `${notes}\n${extraLines.join('\n')}`;
      }
    }

    if (onSupervisorReview && doc) {
      onSupervisorReview(doc, action, finalNotes);
    }
    setShowSupervisorModal(null);
  };

  const pdfChecklistItems = checklistItems.filter((item) => item.key !== 'all_docs_signed_by_client');
  const generatedCount = pdfChecklistItems.filter((item) => item.included && Boolean(individualDocsByKey[item.key]?.content)).length;
  const applicableCount = pdfChecklistItems.filter((item) => item.included).length;
  const marginCompletedCount = marginChecklist.filter((m) => m.checked).length;
  const sigCertOrder = checklistItems.find((c) => c.key === 'all_docs_signed_by_client')?.order || checklistItems.length;

  const requiredChecklistItems = checklistItems.filter((item) => (item.included && item.required) || item.key === 'all_docs_signed_by_client');
  const requiredSelectedCount = requiredChecklistItems.filter((item) => {
    if (item.key === 'all_docs_signed_by_client' && needsClientSignatures) return false;
    return Boolean(marginChecklist.find((m) => m.id === item.key)?.checked ?? documentNotes[item.key]?.checked);
  }).length;
  const allRequiredChecksSelected =
    !needsClientSignatures &&
    requiredChecklistItems.length > 0 &&
    requiredChecklistItems.every((item) => {
      if (item.key === 'all_docs_signed_by_client' && needsClientSignatures) return false;
      return Boolean(marginChecklist.find((m) => m.id === item.key)?.checked ?? documentNotes[item.key]?.checked);
    });

  const canSubmitToCompliance =
    !isSupervisorReview &&
    !needsClientSignatures &&
    allRequiredChecksSelected &&
    Boolean(onSubmitToComplianceReview);

  const handleSubmitToComplianceClick = () => {
    if (!canSubmitToCompliance || !onSubmitToComplianceReview) return;
    onSubmitToComplianceReview({
      profileId: profile?.id || profileId,
      docId: doc?.id || docId || undefined,
      ticData,
      combinedDoc,
      individualDocs: Object.values(individualDocsByKey),
      checklistItems,
      marginChecklist,
      documentNotes,
      generalNotes,
    });
    setPacketFeedback({
      type: 'success',
      message: hasPriorComplianceSubmission || isNeedsCorrections
        ? 'Updated packet overwrote previous submission and is listed under Pending Review.'
        : 'Application submitted to Compliance Review and listed under Pending Review.',
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-[96vw] xl:max-w-[1440px] border-t-8 border-blue-900 max-h-[94vh] flex flex-col overflow-hidden">
      {/* TOP HEADER */}
      <header className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap justify-between items-center gap-3 bg-slate-50 flex-shrink-0">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-blue-700 shrink-0" />
              <span>Compliance File Review Dossier &amp; Certification Documents</span>
            </h1>
            {isApproved ? (
              <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-600 text-white inline-flex items-center gap-1.5 shadow-2xs">
                <span>Compliance Approved</span>
                {reviewedAtTimestamp && (
                  <span className="font-mono text-[11px] font-normal opacity-95">
                    · {new Date(reviewedAtTimestamp).toLocaleString()}
                  </span>
                )}
              </span>
            ) : isNeedsCorrections ? (
              <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-yellow-400 text-slate-950 border border-yellow-500 inline-flex items-center gap-1.5 shadow-2xs">
                <span>Reviewed Needs Corrections</span>
                {reviewedAtTimestamp && (
                  <span className="font-mono text-[11px] font-normal opacity-90">
                    · {new Date(reviewedAtTimestamp).toLocaleString()}
                  </span>
                )}
              </span>
            ) : isDenied ? (
              <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-red-600 text-white inline-flex items-center gap-1.5 shadow-2xs">
                <span>Compliance Reviewed Denied</span>
                {reviewedAtTimestamp && (
                  <span className="font-mono text-[11px] font-normal opacity-95">
                    · {new Date(reviewedAtTimestamp).toLocaleString()}
                  </span>
                )}
              </span>
            ) : isInComplianceReview ? (
              <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-red-600 text-white inline-flex items-center gap-1.5 shadow-2xs">
                <span>Compliance Review</span>
                {submittedToComplianceAt && (
                  <span className="font-mono text-[11px] font-normal opacity-95">
                    · Submitted {new Date(submittedToComplianceAt).toLocaleString()}
                  </span>
                )}
              </span>
            ) : null}
          </div>
          <p className="text-xs text-slate-600 mt-0.5">
            All generated and signed client packet PDFs are automatically compiled and indexed in checklist order. Only generated &amp; viewable PDFs are checked.{' '}
            <span className="font-mono text-slate-500">· File #{clientFileNumber}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleOpenInlineEditor}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-colors ${
              showInlineTicEditor
                ? 'bg-amber-600 text-white border-amber-700 hover:bg-amber-700'
                : 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{showInlineTicEditor ? 'Close TIC Editor' : 'Edit TIC Fields'}</span>
          </button>
          {isApproved && (
            <button
              type="button"
              onClick={handlePrintFullPacket}
              className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600" />
              <span>Print Full Packet</span>
            </button>
          )}
          <button
            type="button"
            disabled={isCompiling}
            onClick={() => compileAndLoadPacket(true)}
            className="px-3.5 py-1.5 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-400 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{isCompiling ? 'Compiling Packet...' : 'Compile Full Packet PDF'}</span>
          </button>
          <button
            type="button"
            disabled={isCompiling}
            onClick={() => compileAndLoadPacket(true)}
            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-400 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isCompiling ? 'animate-spin' : ''}`} />
            <span>Refresh Packet</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 text-xl font-bold leading-none rounded-lg hover:bg-slate-200/70"
            aria-label="Close Compliance File Review Dossier"
          >
            &times;
          </button>
        </div>
      </header>

      {/* VIEW MODE BAR */}
      <div className="px-5 py-2 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setDossierTab('dossier');
              setActivePreviewKey('tic_0059');
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              dossierTab === 'dossier' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5 text-blue-700" />
            <span>HUD 0059 TIC &amp; Packet Checklist ({generatedCount}/{applicableCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setDossierTab('clientProfile')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              dossierTab === 'clientProfile' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-3.5 h-3.5 text-indigo-700" />
            <span>Client Profile</span>
          </button>
          <button
            type="button"
            onClick={() => setDossierTab('fileNotes')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              dossierTab === 'fileNotes' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-amber-700" />
            <span>Client File Notes</span>
          </button>
          <button
            type="button"
            onClick={() => setDossierTab('submissionHistory')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              dossierTab === 'submissionHistory' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-3.5 h-3.5 text-emerald-700" />
            <span>Submission &amp; Compliance History</span>
          </button>
          <button
            type="button"
            onClick={() => setDossierTab('ticSheets')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              dossierTab === 'ticSheets' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-slate-700" />
            <span>Official Form 0059 &amp; Audit Sheets</span>
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-600">
          {packetFeedback && (
            <span
              className={`font-medium ${
                packetFeedback.type === 'error'
                  ? 'text-rose-700'
                  : packetFeedback.type === 'success'
                  ? 'text-emerald-700'
                  : 'text-blue-700'
              }`}
            >
              {packetFeedback.message}
            </span>
          )}
          <span className="font-mono tabular-nums text-slate-500">
            Margin Audit (#1–#{checklistItems.length}): {marginCompletedCount}/{marginChecklist.length}
          </span>
        </div>
      </div>

      {/* INLINE FORM 0059 TIC FIELD EDITOR (EDITABLE DIRECTLY WITHIN PACKET) */}
      {showInlineTicEditor && (
        <div className="bg-amber-50/70 border-b-2 border-amber-300 px-5 py-4 max-h-[52vh] overflow-y-auto flex-shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3 pb-2 border-b border-amber-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-amber-700" />
                <span>Edit HUD Form 0059 Tenant Income Certification (TIC) Fields</span>
              </h2>
              <p className="text-xs text-slate-600">
                Modify any Part I–VIII field below and click Save &amp; Regenerate to immediately update the HUD Form 0059 TIC PDF and Certification Packet.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowInlineTicEditor(false)}
                className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
              <button
                type="button"
                disabled={isCompiling}
                onClick={handleSaveInlineTicEdits}
                className="px-4 py-1.5 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-400 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isCompiling ? 'Regenerating...' : 'Save & Regenerate HUD 0059 TIC PDF'}</span>
              </button>
            </div>
          </div>

          <datalist id="printable-tic-properties">
            {(properties || []).map((p) => (
              <option key={p.id} value={p.name} />
            ))}
          </datalist>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
            {/* Certification & Part I Development Data */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-3 space-y-2.5">
              <h3 className="font-bold text-slate-900 uppercase tracking-wide text-[11px] border-b border-slate-100 pb-1">
                Certification Details &amp; Part I. Development Data
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Certification Type</label>
                  <select
                    value={draftTic.certificationOption}
                    onChange={(e) => setDraftTic((p) => ({ ...p, certificationOption: e.target.value as any }))}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  >
                    <option value="Initial Certification">Initial Certification</option>
                    <option value="Recertification">Recertification</option>
                    <option value="Other">Other / Unit Transfer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Effective Date</label>
                  <input
                    type="date"
                    value={draftTic.effectiveDate || ''}
                    onChange={(e) => setDraftTic((p) => ({ ...p, effectiveDate: e.target.value }))}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Move-In Date</label>
                  <input
                    type="date"
                    value={draftTic.moveInDate || ''}
                    onChange={(e) => setDraftTic((p) => ({ ...p, moveInDate: e.target.value }))}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">A. Property / Development Name</label>
                  <input
                    type="text"
                    list="printable-tic-properties"
                    value={draftTic.propertyName || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      const match = (properties || []).find((pr) => pr.name.toLowerCase() === val.toLowerCase());
                      setDraftTic((p) => ({
                        ...p,
                        propertyName: val,
                        propertyId: match ? match.id : p.propertyId,
                        address: match?.address && !p.address ? match.address : p.address,
                      }));
                    }}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">B. County</label>
                  <input
                    type="text"
                    value={draftTic.county || ''}
                    onChange={(e) => setDraftTic((p) => ({ ...p, county: e.target.value }))}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">C. BIN #</label>
                  <input
                    type="text"
                    value={draftTic.bin || ''}
                    onChange={(e) => setDraftTic((p) => ({ ...p, bin: e.target.value }))}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">D. CMTS #</label>
                  <input
                    type="text"
                    value={draftTic.cmts || ''}
                    onChange={(e) => setDraftTic((p) => ({ ...p, cmts: e.target.value }))}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">E. Unit #</label>
                  <input
                    type="text"
                    value={draftTic.unitNumber || ''}
                    onChange={(e) => setDraftTic((p) => ({ ...p, unitNumber: e.target.value }))}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">F. # Bedrooms</label>
                  <input
                    type="text"
                    value={draftTic.bedrooms || ''}
                    onChange={(e) => setDraftTic((p) => ({ ...p, bedrooms: e.target.value }))}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">G. Street Address</label>
                  <input
                    type="text"
                    value={draftTic.address || ''}
                    onChange={(e) => setDraftTic((p) => ({ ...p, address: e.target.value }))}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Part VI–VIII Eligibility, Rent Calculation & Student Status */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-3 space-y-2.5">
              <h3 className="font-bold text-slate-900 uppercase tracking-wide text-[11px] border-b border-slate-100 pb-1">
                Parts VI–VIII. Eligibility, Rent Calculation &amp; Student Status
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Current Income Limit ($)</label>
                  <input
                    type="number"
                    value={draftTic.currentIncomeLimit || 0}
                    onChange={(e) => setDraftTic((p) => ({ ...p, currentIncomeLimit: Number(e.target.value) || 0 }))}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Tenant Paid Rent ($)</label>
                  <input
                    type="number"
                    value={draftTic.tenantPaidRent || 0}
                    onChange={(e) => setDraftTic((p) => ({ ...p, tenantPaidRent: Number(e.target.value) || 0 }))}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Utility Allowance ($)</label>
                  <input
                    type="number"
                    value={draftTic.utilityAllowance || 0}
                    onChange={(e) => setDraftTic((p) => ({ ...p, utilityAllowance: Number(e.target.value) || 0 }))}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Rental Assistance ($)</label>
                  <input
                    type="number"
                    value={draftTic.rentalAssistance || 0}
                    onChange={(e) => setDraftTic((p) => ({ ...p, rentalAssistance: Number(e.target.value) || 0 }))}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Other Monthly Fees ($)</label>
                  <input
                    type="number"
                    value={draftTic.otherFees || 0}
                    onChange={(e) => setDraftTic((p) => ({ ...p, otherFees: Number(e.target.value) || 0 }))}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Applicable Rent Limit ($)</label>
                  <input
                    type="number"
                    value={draftTic.applicableRentLimit || 0}
                    onChange={(e) => setDraftTic((p) => ({ ...p, applicableRentLimit: Number(e.target.value) || 0 }))}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Federal Assistance?</label>
                  <select
                    value={draftTic.isFederalAssistance || 'No'}
                    onChange={(e) => setDraftTic((p) => ({ ...p, isFederalAssistance: e.target.value as any }))}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">All Full-Time Students?</label>
                  <select
                    value={draftTic.areAllFullTimeStudents || 'No'}
                    onChange={(e) => setDraftTic((p) => ({ ...p, areAllFullTimeStudents: e.target.value as any }))}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Student Exemption Code</label>
                  <input
                    type="text"
                    placeholder="e.g. 1–5 or N/A"
                    value={draftTic.studentExplanationCode || ''}
                    onChange={(e) => setDraftTic((p) => ({ ...p, studentExplanationCode: e.target.value }))}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-slate-900 bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Part II Household Members & Part III Annual Income */}
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                <h3 className="font-bold text-slate-900 uppercase tracking-wide text-[11px]">
                  Parts II &amp; III. Household Composition &amp; Gross Annual Income
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const newId = `m-${Date.now()}`;
                    setDraftTic((p) => ({
                      ...p,
                      householdMembers: [
                        ...p.householdMembers,
                        { id: newId, firstName: '', lastName: '', relationship: 'CO-HEAD', dob: '', studentStatus: 'NA', ssnLastFour: '', sex: '', ethnicity: '', race: [], disabled: '' },
                      ],
                      incomes: [...p.incomes, { memberId: newId, employmentWages: 0, socSecurityPensions: 0, publicAssistance: 0, otherIncome: 0 }],
                    }));
                  }}
                  className="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded text-[11px] font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Member</span>
                </button>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {draftTic.householdMembers.map((m, idx) => {
                  const inc = draftTic.incomes.find((i) => i.memberId === m.id) || draftTic.incomes[idx] || {
                    memberId: m.id,
                    employmentWages: 0,
                    socSecurityPensions: 0,
                    publicAssistance: 0,
                    otherIncome: 0,
                  };
                  const updateIncomeField = (field: 'employmentWages' | 'socSecurityPensions' | 'publicAssistance' | 'otherIncome', val: number) => {
                    setDraftTic((p) => {
                      const nextIncomes = [...p.incomes];
                      const existingIdx = nextIncomes.findIndex((i) => i.memberId === m.id);
                      if (existingIdx >= 0) {
                        nextIncomes[existingIdx] = { ...nextIncomes[existingIdx], [field]: val };
                      } else {
                        nextIncomes.push({ memberId: m.id, employmentWages: 0, socSecurityPensions: 0, publicAssistance: 0, otherIncome: 0, [field]: val });
                      }
                      return { ...p, incomes: nextIncomes };
                    });
                  };
                  return (
                    <div key={m.id || idx} className="p-2 bg-slate-50 border border-slate-200 rounded space-y-1.5">
                      <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5 items-end">
                        <div>
                          <label className="block text-[10px] text-slate-500">First Name</label>
                          <input
                            type="text"
                            value={m.firstName}
                            onChange={(e) =>
                              setDraftTic((p) => ({
                                ...p,
                                householdMembers: p.householdMembers.map((hm, i) => (i === idx ? { ...hm, firstName: e.target.value } : hm)),
                              }))
                            }
                            className="w-full px-1.5 py-1 border border-slate-300 rounded bg-white text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500">Last Name</label>
                          <input
                            type="text"
                            value={m.lastName}
                            onChange={(e) =>
                              setDraftTic((p) => ({
                                ...p,
                                householdMembers: p.householdMembers.map((hm, i) => (i === idx ? { ...hm, lastName: e.target.value } : hm)),
                              }))
                            }
                            className="w-full px-1.5 py-1 border border-slate-300 rounded bg-white text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500">Relationship</label>
                          <input
                            type="text"
                            value={m.relationship}
                            onChange={(e) =>
                              setDraftTic((p) => ({
                                ...p,
                                householdMembers: p.householdMembers.map((hm, i) => (i === idx ? { ...hm, relationship: e.target.value } : hm)),
                              }))
                            }
                            className="w-full px-1.5 py-1 border border-slate-300 rounded bg-white text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500">DOB</label>
                          <input
                            type="date"
                            value={m.dob}
                            onChange={(e) =>
                              setDraftTic((p) => ({
                                ...p,
                                householdMembers: p.householdMembers.map((hm, i) => (i === idx ? { ...hm, dob: e.target.value } : hm)),
                              }))
                            }
                            className="w-full px-1.5 py-1 border border-slate-300 rounded bg-white text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500">Student / SSN4</label>
                          <div className="flex gap-1">
                            <select
                              value={m.studentStatus}
                              onChange={(e) =>
                                setDraftTic((p) => ({
                                  ...p,
                                  householdMembers: p.householdMembers.map((hm, i) => (i === idx ? { ...hm, studentStatus: e.target.value as any } : hm)),
                                }))
                              }
                              className="w-1/2 px-1 py-1 border border-slate-300 rounded bg-white text-slate-900"
                            >
                              <option value="NA">NA</option>
                              <option value="FT">FT</option>
                              <option value="PT">PT</option>
                            </select>
                            <input
                              type="text"
                              maxLength={4}
                              placeholder="SSN4"
                              value={m.ssnLastFour || ''}
                              onChange={(e) =>
                                setDraftTic((p) => ({
                                  ...p,
                                  householdMembers: p.householdMembers.map((hm, i) => (i === idx ? { ...hm, ssnLastFour: e.target.value } : hm)),
                                }))
                              }
                              className="w-1/2 px-1.5 py-1 border border-slate-300 rounded bg-white text-slate-900"
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-end">
                          {draftTic.householdMembers.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setDraftTic((p) => ({
                                  ...p,
                                  householdMembers: p.householdMembers.filter((_, i) => i !== idx),
                                  incomes: p.incomes.filter((i) => i.memberId !== m.id),
                                }))
                              }
                              className="px-2 py-1 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded text-[11px]"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        <div>
                          <label className="block text-[10px] text-slate-500">(A) Wages ($/yr)</label>
                          <input
                            type="number"
                            value={inc.employmentWages || 0}
                            onChange={(e) => updateIncomeField('employmentWages', Number(e.target.value) || 0)}
                            className="w-full px-1.5 py-1 border border-slate-300 rounded bg-white text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500">(B) Soc Sec/Pension</label>
                          <input
                            type="number"
                            value={inc.socSecurityPensions || 0}
                            onChange={(e) => updateIncomeField('socSecurityPensions', Number(e.target.value) || 0)}
                            className="w-full px-1.5 py-1 border border-slate-300 rounded bg-white text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500">(C) Public Assist</label>
                          <input
                            type="number"
                            value={inc.publicAssistance || 0}
                            onChange={(e) => updateIncomeField('publicAssistance', Number(e.target.value) || 0)}
                            className="w-full px-1.5 py-1 border border-slate-300 rounded bg-white text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500">(D) Other Income</label>
                          <input
                            type="number"
                            value={inc.otherIncome || 0}
                            onChange={(e) => updateIncomeField('otherIncome', Number(e.target.value) || 0)}
                            className="w-full px-1.5 py-1 border border-slate-300 rounded bg-white text-slate-900"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Part IV Assets */}
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                <h3 className="font-bold text-slate-900 uppercase tracking-wide text-[11px]">
                  Part IV. Income From Assets
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setDraftTic((p) => ({
                      ...p,
                      assets: [
                        ...(p.assets || []),
                        { id: `a-${Date.now()}`, memberId: p.householdMembers[0]?.id || '', type: 'Checking', cd: 'C', nr: 'N', cashValue: 0, ai: 0.01 },
                      ],
                    }))
                  }
                  className="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded text-[11px] font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Asset</span>
                </button>
              </div>
              <div>
                <label className="block text-[10px] text-slate-500">(L) Total Non-Necessary Personal Property ($)</label>
                <input
                  type="number"
                  value={draftTic.totalNonNecessaryPersonalProperty || 0}
                  onChange={(e) => setDraftTic((p) => ({ ...p, totalNonNecessaryPersonalProperty: Number(e.target.value) || 0 }))}
                  className="w-full px-2 py-1 border border-slate-300 rounded bg-white text-slate-900"
                />
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {(draftTic.assets || []).map((a, idx) => (
                  <div key={a.id || idx} className="p-2 bg-slate-50 border border-slate-200 rounded grid grid-cols-4 gap-1 items-end">
                    <div className="col-span-2">
                      <label className="block text-[10px] text-slate-500">Type</label>
                      <input
                        type="text"
                        value={a.type}
                        onChange={(e) =>
                          setDraftTic((p) => ({
                            ...p,
                            assets: p.assets.map((as, i) => (i === idx ? { ...as, type: e.target.value } : as)),
                          }))
                        }
                        className="w-full px-1.5 py-1 border border-slate-300 rounded bg-white text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500">Cash Val ($)</label>
                      <input
                        type="number"
                        value={a.cashValue || 0}
                        onChange={(e) =>
                          setDraftTic((p) => ({
                            ...p,
                            assets: p.assets.map((as, i) => (i === idx ? { ...as, cashValue: Number(e.target.value) || 0 } : as)),
                          }))
                        }
                        className="w-full px-1.5 py-1 border border-slate-300 rounded bg-white text-slate-900"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        step="0.001"
                        title="Interest Rate (decimal e.g. 0.02 = 2%)"
                        value={a.ai || 0}
                        onChange={(e) =>
                          setDraftTic((p) => ({
                            ...p,
                            assets: p.assets.map((as, i) => (i === idx ? { ...as, ai: Number(e.target.value) || 0 } : as)),
                          }))
                        }
                        className="w-full px-1 py-1 border border-slate-300 rounded bg-white text-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraftTic((p) => ({
                            ...p,
                            assets: p.assets.filter((_, i) => i !== idx),
                          }))
                        }
                        className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                        title="Remove asset"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MAIN CONTENT BODY */}
      {dossierTab === 'dossier' ? (
        <div className="flex-1 overflow-hidden bg-slate-100 p-4 grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* LEFT COLUMN: COVER PAGE + CHECKLIST + MARGIN AUDIT & NOTES */}
          <div className="xl:col-span-7 flex flex-col gap-4 overflow-y-auto pr-1">
            {/* 1. CLIENT CERTIFICATION CHECKLIST & COVER PAGE SUMMARY */}
            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden relative">
              <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                    CLIENT CERTIFICATION CHECKLIST &amp; COVER PAGE (AMPCG)
                  </h2>
                  <span className="text-[11px] font-mono font-semibold text-emerald-300">
                    · {combinedDoc ? 'COMPILED' : isCompiling ? 'COMPILING' : 'PENDING'}
                  </span>
                </div>
                <div className="text-xs text-slate-200 flex items-center gap-3 font-medium">
                  <span>
                    Applicant: <strong className="text-white">{clientName}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Status:{' '}
                    <strong
                      className={
                        isApproved
                          ? 'text-emerald-300'
                          : isNeedsCorrections
                          ? 'text-yellow-300'
                          : isDenied
                          ? 'text-red-300'
                          : 'text-amber-300'
                      }
                    >
                      {formattedComplianceStatus}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Official Compliance Approved Stamp on Certification Checklist Page */}
              {isApproved && (
                <div className="px-4 py-3 bg-emerald-50 border-b-2 border-emerald-500 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="border-4 border-emerald-700 rounded-md px-3 py-1 bg-white shadow-sm -rotate-2 shrink-0">
                      <div className="border border-emerald-700 px-2.5 py-0.5 text-center">
                        <div className="text-xs font-black tracking-widest uppercase text-emerald-800 leading-tight">
                          APPROVED
                        </div>
                        <div className="text-[9px] font-bold uppercase tracking-wider text-emerald-700">
                          AMPCG COMPLIANCE
                        </div>
                      </div>
                    </div>
                    <div className="text-xs text-emerald-950">
                      <div className="font-bold flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                        <span>Compliance Approved Certification Stamp</span>
                      </div>
                      <p className="text-[11px] text-emerald-900 mt-0.5">
                        Stamped on Certification Checklist Cover Page
                        {profile?.complianceReviewedBy || doc?.complianceReviewedBy
                          ? ` · Verified by ${profile?.complianceReviewedBy || doc?.complianceReviewedBy}`
                          : ''}
                        {reviewedAtTimestamp ? ` · ${new Date(reviewedAtTimestamp).toLocaleString()}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 bg-emerald-700 text-white text-[11px] font-bold uppercase tracking-wider rounded shrink-0">
                    Certified &amp; Stamped
                  </span>
                </div>
              )}

              {/* Cover Page Summary Strip */}
              <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 bg-slate-50/70 border-b border-slate-200 text-xs">
                <div>
                  <span className="block text-[11px] text-slate-500 font-medium">Certification Type</span>
                  <span className="font-semibold text-slate-900 block mt-0.5">{certificationTypeLabel}</span>
                  <span className="text-[11px] text-slate-500 font-mono tabular-nums block">
                    Eff: {ticData.effectiveDate || '—'}
                  </span>
                </div>

                <div>
                  <span className="block text-[11px] text-slate-500 font-medium">Applicant Details</span>
                  <span className="font-semibold text-slate-900 block mt-0.5 truncate">{clientName}</span>
                  <span className="text-[11px] text-slate-600 block truncate">
                    {profile?.email || ticData.email || 'No email'} · {ticData.householdMembers?.length || 1} member(s)
                  </span>
                </div>

                <div>
                  <span className="block text-[11px] text-slate-500 font-medium">Unit / Address</span>
                  <span className="font-semibold text-slate-900 block mt-0.5 truncate">
                    {unitNum ? `Unit #${unitNum}` : 'Unit TBD'} · {ticData.propertyName || 'Program'}
                  </span>
                  <span className="text-[11px] text-slate-600 block truncate" title={fullAddress}>
                    {fullAddress}
                  </span>
                </div>

                <div>
                  <span className="block text-[11px] text-slate-500 font-medium">Submitter Information</span>
                  <span className="font-semibold text-slate-900 block mt-0.5 truncate">
                    {submitterInfo.submitterName}
                  </span>
                  <span className="text-[11px] text-slate-600 block truncate">
                    {submitterInfo.submittedByType}
                    {submitterInfo.submitterEmail ? ` · ${submitterInfo.submitterEmail}` : ''}
                  </span>
                </div>

                <div>
                  <span className="block text-[11px] text-slate-500 font-medium">Terms of Service</span>
                  <span className={`font-semibold block mt-0.5 ${tosAgreement.accepted ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {tosAgreement.accepted ? 'Agreed' : 'Pending'} (
                    <a
                      href={tosAgreement.url || 'https://TOS.ampcg.online'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-blue-700"
                    >
                      TOS.ampcg.online
                    </a>
                    )
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono tabular-nums block">
                    {tosAgreement.acceptedAt ? new Date(tosAgreement.acceptedAt).toLocaleDateString() : 'E-Sign Active'}
                  </span>
                </div>
              </div>

              {/* 2. COMPLIANCE REVIEW CHECKLIST — REQUIRED & CUSTOM DOCUMENTS */}
              <div className="p-4">
                {isSupervisorReview && (
                  <div className="mb-3 p-3 rounded-lg bg-indigo-50 border border-indigo-200 space-y-3 text-xs text-indigo-950">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <strong className="block">Compliance Admin Packet &amp; Checklist Review</strong>
                        <span>
                          Review the compiled packet on the right, deselect any checklist item (#1–#{checklistItems.length}) that requires correction, add reviewer notes, or add custom checklist items.
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {canAddAnyChecklistItem && (
                          <button
                            type="button"
                            onClick={() => setShowAddCustomChecklistForm((v) => !v)}
                            className="px-2.5 py-1 bg-indigo-700 hover:bg-indigo-800 text-white rounded text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                          >
                            <Plus className="w-3 h-3" />
                            <span>
                              {showAddCustomChecklistForm
                                ? 'Close Add Item'
                                : canAddAppSpecificItem
                                ? 'Add App-Specific Item'
                                : 'Add Checklist Item'}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleBulkSelectRequiredChecks(false)}
                          className="px-2.5 py-1 bg-white hover:bg-indigo-100 text-indigo-900 border border-indigo-300 rounded text-[11px] font-semibold whitespace-nowrap shrink-0"
                        >
                          Deselect All Items
                        </button>
                      </div>
                    </div>

                    {showAddCustomChecklistForm && canAddAnyChecklistItem && (
                      <div className="p-3 bg-white border border-indigo-200 rounded-lg space-y-2.5">
                        {canAddAppSpecificItem && (
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                            <span className="text-[11px] font-bold text-slate-800">Checklist Scope:</span>
                            <div className="flex flex-wrap items-center gap-4">
                              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-900 cursor-pointer">
                                <input
                                  type="radio"
                                  name="inlineCustomScopeRadio"
                                  checked={inlineCustomScope === 'application'}
                                  onChange={() => setInlineCustomScope('application')}
                                  className="w-3.5 h-3.5 accent-purple-700"
                                />
                                <span>This Application Only ({clientName})</span>
                              </label>
                              {onUpdateCustomChecklistItems && isSupervisorReview && (
                                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                                  <input
                                    type="radio"
                                    name="inlineCustomScopeRadio"
                                    checked={inlineCustomScope === 'global'}
                                    onChange={() => setInlineCustomScope('global')}
                                    className="w-3.5 h-3.5 accent-indigo-700"
                                  />
                                  <span>All Applications (Global Admin)</span>
                                </label>
                              )}
                            </div>
                          </div>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              Document / Requirement Title *
                            </label>
                            <input
                              type="text"
                              value={inlineCustomTitle}
                              onChange={(e) => setInlineCustomTitle(e.target.value)}
                              placeholder="e.g. Zero Asset Verification Addendum"
                              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded text-slate-900 bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              Category
                            </label>
                            <input
                              type="text"
                              value={inlineCustomCategory}
                              onChange={(e) => setInlineCustomCategory(e.target.value)}
                              placeholder="Application-Specific Compliance Requirement"
                              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded text-slate-900 bg-white"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Instructions / Description (Optional)
                          </label>
                          <input
                            type="text"
                            value={inlineCustomDesc}
                            onChange={(e) => setInlineCustomDesc(e.target.value)}
                            placeholder="Printed on checklist cover and generated document PDF..."
                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded text-slate-900 bg-white"
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <div className="flex flex-wrap items-center gap-4">
                            <span className="text-[11px] font-bold text-slate-800">Requirement Status:</span>
                            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-800 cursor-pointer">
                              <input
                                type="radio"
                                name="inlineCustomReqRadio"
                                checked={inlineCustomRequired === true}
                                onChange={() => setInlineCustomRequired(true)}
                                className="w-3.5 h-3.5 accent-rose-600"
                              />
                              <span>Required Document</span>
                            </label>
                            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                              <input
                                type="radio"
                                name="inlineCustomReqRadio"
                                checked={inlineCustomRequired === false}
                                onChange={() => setInlineCustomRequired(false)}
                                className="w-3.5 h-3.5 accent-slate-600"
                              />
                              <span>Optional</span>
                            </label>
                          </div>
                          <button
                            type="button"
                            onClick={handleAddInlineCustomItem}
                            disabled={!inlineCustomTitle.trim()}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-bold rounded whitespace-nowrap shrink-0"
                          >
                            {canAddAppSpecificItem && (inlineCustomScope === 'application' || !onUpdateCustomChecklistItems)
                              ? 'Save to This Application'
                              : 'Save to Global Checklist'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {needsClientSignatures && (
                  <div className="mb-3 p-3 rounded-lg bg-amber-50 border border-amber-300 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong className="font-bold">Needs Client Signatures:</strong> Item #{sigCertOrder} (&ldquo;All required documents signed by client&rdquo;) is locked and cannot be checked, and <strong>Submit to Compliance Review</strong> is hidden until client signatures are completed.
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      Compliance Review Checklist — Required &amp; Custom Documents (#1–#{checklistItems.length})
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Items #1–#{checklistItems.length} mirror the Margin Checklist below ({requiredSelectedCount}/{requiredChecklistItems.length} required checked). Check all required items including #{sigCertOrder} to submit to Compliance Review.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono tabular-nums text-slate-600">
                      {generatedCount}/{applicableCount} Viewable PDFs
                    </span>
                    <button
                      type="button"
                      onClick={() => handleBulkSelectRequiredChecks(true)}
                      className="px-2.5 py-1 text-xs font-semibold rounded border bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 whitespace-nowrap shrink-0"
                    >
                      Select All Required
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBulkSelectRequiredChecks(false)}
                      className="px-2.5 py-1 text-xs font-semibold rounded border bg-white text-slate-700 border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      Deselect All
                    </button>
                    {combinedDoc && (
                      <button
                        type="button"
                        onClick={() => setActivePreviewKey('combined_packet')}
                        className={`px-2.5 py-1 text-xs font-semibold rounded border transition-colors whitespace-nowrap shrink-0 ${
                          activePreviewKey === 'combined_packet'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        View Combined Packet
                      </button>
                    )}
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-xs">
                    <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                      <tr>
                        <th className="px-2.5 py-2 text-center w-10" title={`Check or uncheck checklist items (#1–#${checklistItems.length})`}>
                          CHK
                        </th>
                        <th className="px-2 py-2 text-center w-8">#</th>
                        <th className="px-3 py-2 text-left">Document / Certification</th>
                        <th className="px-2.5 py-2 text-left w-36">Status</th>
                        <th className="px-2.5 py-2 text-left w-44">Margin Check &amp; Note</th>
                        <th className="px-3 py-2 text-right w-36">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {checklistItems.map((item) => {
                        const isSigCertItem = item.key === 'all_docs_signed_by_client';
                        const isSigLocked = isSigCertItem && needsClientSignatures;
                        const generatedDoc = individualDocsByKey[item.key];
                        const hasViewablePdf = Boolean(generatedDoc?.content?.trim());
                        const isActivePreview = activePreviewKey === item.key;
                        const hasDocSig = Boolean(packetInput.documentSignatures?.[item.key] || ticData.documentSignatures?.[item.key]);
                        const docNoteState = documentNotes[item.key] || { checked: false, note: '' };
                        const marginState = marginChecklist.find((m) => m.id === item.key);
                        const isItemChecked = isSigLocked ? false : Boolean(marginState?.checked ?? docNoteState.checked);
                        const isNoteOpen = expandedNoteKey === item.key;

                        return (
                          <React.Fragment key={item.key}>
                            <tr
                              className={`transition-colors ${
                                isSigLocked
                                  ? 'bg-amber-50/70'
                                  : isActivePreview
                                  ? 'bg-blue-50/70'
                                  : !item.included
                                  ? 'bg-slate-50/60 text-slate-400'
                                  : 'hover:bg-slate-50/70'
                              }`}
                            >
                              {/* CHK: Interactive checklist selection synced 1-to-1 with Margin Checklist */}
                              <td className="px-2.5 py-2.5 text-center align-top">
                                <input
                                  type="checkbox"
                                  checked={isItemChecked}
                                  disabled={isSigLocked || (!item.included && !isSigCertItem)}
                                  onChange={() => handleToggleDocMarginAudit(item.key)}
                                  aria-label={`${item.title} checklist selection`}
                                  title={
                                    isSigLocked
                                      ? 'Locked while Needs Client Signatures is displayed'
                                      : 'Select or deselect checklist item'
                                  }
                                  className={`w-4 h-4 rounded border-slate-300 text-emerald-600 accent-emerald-600 ${
                                    isSigLocked || (!item.included && !isSigCertItem) ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
                                  }`}
                                />
                              </td>

                              <td className="px-2 py-2.5 text-center font-mono font-semibold text-slate-500 tabular-nums align-top">
                                {item.order}
                              </td>

                              <td className="px-3 py-2.5 align-top">
                                {(() => {
                                  const isAppSpecificCustom = Boolean(
                                    item.isCustom && (profile?.customChecklistItems || []).some((c) => c.key === item.key)
                                  );
                                  const canEditCustomRow = Boolean(
                                    item.isCustom &&
                                      ((isAppSpecificCustom && profile?.id && onUpdateProfileCustomChecklistItems) ||
                                        (!isAppSpecificCustom && isSupervisorReview && onUpdateCustomChecklistItems))
                                  );
                                  return (
                                    <>
                                      <div className="font-semibold text-slate-900 leading-snug flex flex-wrap items-center gap-1.5">
                                        <span>{item.title}</span>
                                        {item.isCustom && (
                                          <span
                                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${
                                              isAppSpecificCustom
                                                ? 'bg-purple-100 text-purple-900 border border-purple-200'
                                                : 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                                            }`}
                                          >
                                            {isAppSpecificCustom ? 'This App Only' : 'Global Admin'}
                                          </span>
                                        )}
                                        {item.isCustom && (
                                          <span
                                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${
                                              item.required
                                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                                            }`}
                                          >
                                            {item.required ? 'Required' : 'Optional'}
                                          </span>
                                        )}
                                        {isSigLocked && (
                                          <span className="px-2 py-0.5 rounded bg-amber-200 text-amber-950 text-[10px] font-bold uppercase tracking-wide">
                                            Needs Client Signatures
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-[11px] text-slate-500 mt-0.5">
                                        {item.category}
                                        {isSigCertItem
                                          ? isSigLocked
                                            ? ' · Locked until all client signatures are captured'
                                            : ' · Client signatures complete (ready to certify)'
                                          : hasViewablePdf
                                          ? hasDocSig
                                            ? ' · Generated & Signed PDF'
                                            : ' · Generated PDF Ready'
                                          : item.included
                                          ? ' · Pending Generation'
                                          : ' · Not Applicable'}
                                      </div>
                                      {canEditCustomRow && (
                                        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px]">
                                          <label className="inline-flex items-center gap-1 font-semibold text-rose-800 cursor-pointer">
                                            <input
                                              type="radio"
                                              name={`dossier-req-${item.key}`}
                                              checked={item.required === true}
                                              onChange={() =>
                                                handleToggleInlineCustomRequired(item.key, true, isAppSpecificCustom)
                                              }
                                              className="w-3 h-3 accent-rose-600"
                                            />
                                            <span>Required</span>
                                          </label>
                                          <label className="inline-flex items-center gap-1 font-semibold text-slate-700 cursor-pointer">
                                            <input
                                              type="radio"
                                              name={`dossier-req-${item.key}`}
                                              checked={item.required === false}
                                              onChange={() =>
                                                handleToggleInlineCustomRequired(item.key, false, isAppSpecificCustom)
                                              }
                                              className="w-3 h-3 accent-slate-600"
                                            />
                                            <span>Optional</span>
                                          </label>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleRemoveInlineCustomItem(item.key, isAppSpecificCustom)
                                            }
                                            className="text-rose-600 hover:underline font-semibold"
                                          >
                                            Remove Custom Item
                                          </button>
                                        </div>
                                      )}
                                    </>
                                  );
                                })()}
                                {docNoteState.note?.trim() && !isNoteOpen && (
                                  <div className="mt-1 text-[11px] text-blue-800 bg-blue-50 border border-blue-200 rounded px-2 py-1">
                                    <strong>Reviewer Note:</strong> {docNoteState.note}
                                  </div>
                                )}
                              </td>

                              <td className="px-2.5 py-2.5 align-top whitespace-nowrap">
                                {isSigCertItem ? (
                                  isSigLocked ? (
                                    <span className="inline-flex items-center gap-1 text-amber-800 font-bold">
                                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                      <span>Needs Client Signatures</span>
                                    </span>
                                  ) : isItemChecked ? (
                                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                      <span>Certified Signed</span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-blue-700 font-semibold">
                                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                      <span>Ready to Certify</span>
                                    </span>
                                  )
                                ) : item.key !== 'cover_checklist' && needsClientSignatures && !hasDocSig ? (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-amber-300 bg-amber-50 text-amber-900 font-semibold text-[11px]">
                                    <PenTool className="w-3 h-3 text-amber-700 shrink-0" />
                                    <span>Signature Required</span>
                                  </span>
                                ) : hasViewablePdf ? (
                                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                    <span>{hasDocSig ? 'Signed' : 'Generated'}</span>
                                  </span>
                                ) : item.included ? (
                                  <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                    <span>{item.required ? 'Pending' : 'Optional'}</span>
                                  </span>
                                ) : (
                                  <span className="text-slate-400 font-medium">N/A</span>
                                )}
                              </td>

                              {/* MARGIN CHECK & NOTE COLUMN */}
                              <td className="px-2.5 py-2.5 align-top">
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={isSigLocked || (!item.included && !isSigCertItem)}
                                    onClick={() => handleToggleDocMarginAudit(item.key)}
                                    className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed ${
                                      isItemChecked
                                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                        : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                                    }`}
                                    title={isSigLocked ? 'Disabled until client signatures are completed' : 'Toggle margin audit verification'}
                                  >
                                    {isItemChecked ? (
                                      <CheckSquare className="w-3.5 h-3.5 text-emerald-600" />
                                    ) : (
                                      <Square className="w-3.5 h-3.5 text-slate-400" />
                                    )}
                                    <span>Margin OK</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setExpandedNoteKey(isNoteOpen ? null : item.key)}
                                    className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                      docNoteState.note?.trim()
                                        ? 'bg-blue-50 border-blue-300 text-blue-800'
                                        : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                                    }`}
                                  >
                                    <MessageSquare className="w-3 h-3" />
                                    <span>{isNoteOpen ? 'Hide' : docNoteState.note?.trim() ? 'Edit Note' : 'Note'}</span>
                                  </button>
                                </div>
                              </td>

                              {/* ACTION COLUMN */}
                              <td className="px-3 py-2.5 text-right align-top whitespace-nowrap">
                                {isSigCertItem ? (
                                  <span className={`text-[11px] font-semibold ${isSigLocked ? 'text-amber-700' : 'text-emerald-700'}`}>
                                    {isSigLocked ? 'Awaiting Signatures' : 'Signature Attestation'}
                                  </span>
                                ) : hasViewablePdf && generatedDoc ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setActivePreviewKey(item.key)}
                                      className={`px-2.5 py-1 rounded text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                                        isActivePreview
                                          ? 'bg-slate-900 text-white'
                                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                                      }`}
                                    >
                                      <Eye className="w-3 h-3" />
                                      <span>View PDF</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteChecklistDoc(item)}
                                      className="p-1 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded"
                                      title={`Delete generated ${item.title}`}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ) : item.included ? (
                                  <button
                                    type="button"
                                    disabled={busyDocKey === item.key}
                                    onClick={() => handleGenerateSingleChecklistDoc(item)}
                                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-800 border border-slate-300 rounded text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                                  >
                                    <FilePlus2 className="w-3 h-3" />
                                    <span>{busyDocKey === item.key ? 'Generating...' : 'Generate'}</span>
                                  </button>
                                ) : (
                                  <span className="text-[11px] text-slate-400">Skipped</span>
                                )}
                              </td>
                            </tr>

                            {isNoteOpen && (
                              <tr className="bg-slate-50/90">
                                <td colSpan={6} className="px-4 py-2.5 border-t border-slate-200">
                                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                    <label htmlFor={`doc-note-${item.key}`} className="text-[11px] font-semibold text-slate-700 shrink-0">
                                      Comment / Note for #{item.order}:
                                    </label>
                                    <input
                                      id={`doc-note-${item.key}`}
                                      type="text"
                                      value={docNoteState.note}
                                      onChange={(e) => handleDocNoteChange(item.key, e.target.value)}
                                      placeholder={`Enter compliance margin note for ${item.title}...`}
                                      className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleSaveMarginReview();
                                        setExpandedNoteKey(null);
                                      }}
                                      className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded whitespace-nowrap shrink-0"
                                    >
                                      Save Note
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Submit to Compliance Review Gate */}
                {!isSupervisorReview && (
                  <div
                    className={`mt-3 p-3.5 rounded-lg border flex flex-wrap items-center justify-between gap-3 ${
                      isApproved
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                        : isDenied
                        ? 'bg-red-50 border-red-300 text-red-950'
                        : isNeedsCorrections
                        ? 'bg-yellow-50 border-yellow-300 text-yellow-950'
                        : isInComplianceReview
                        ? 'bg-red-50 border-red-300 text-red-950'
                        : canSubmitToCompliance
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                        : needsClientSignatures
                        ? 'bg-amber-50 border-amber-300 text-amber-950'
                        : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="text-xs">
                      {isApproved ? (
                        <>
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="px-2 py-0.5 rounded bg-emerald-600 text-white font-bold text-[11px]">
                              Compliance Approved
                            </span>
                            {reviewedAtTimestamp && (
                              <span className="font-mono text-emerald-800 font-semibold">
                                Approved {new Date(reviewedAtTimestamp).toLocaleString()}
                              </span>
                            )}
                          </div>
                          <span>
                            Compliance review complete — this file is approved and ready for download or subsidy sync.
                          </span>
                        </>
                      ) : isDenied ? (
                        <>
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="px-2 py-0.5 rounded bg-red-600 text-white font-bold text-[11px]">
                              Compliance Reviewed Denied
                            </span>
                            {reviewedAtTimestamp && (
                              <span className="font-mono text-red-800 font-semibold">
                                Denied {new Date(reviewedAtTimestamp).toLocaleString()}
                              </span>
                            )}
                          </div>
                          <span>
                            Compliance review complete — this file was denied. Review supervisor notes below.
                          </span>
                        </>
                      ) : isNeedsCorrections ? (
                        <>
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="px-2 py-0.5 rounded bg-yellow-400 text-slate-950 border border-yellow-500 font-bold text-[11px]">
                              Reviewed Needs Corrections
                            </span>
                            {reviewedAtTimestamp && (
                              <span className="font-mono text-yellow-900 font-semibold">
                                Reviewed {new Date(reviewedAtTimestamp).toLocaleString()}
                              </span>
                            )}
                          </div>
                          <span>
                            {canSubmitToCompliance
                              ? 'Corrections addressed — ready to resubmit to Compliance Review.'
                              : 'Review supervisor correction items below and ensure all required checklist items are checked to resubmit.'}
                          </span>
                        </>
                      ) : isInComplianceReview ? (
                        <>
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="px-2 py-0.5 rounded bg-red-600 text-white font-bold text-[11px]">
                              Compliance Review
                            </span>
                            {submittedToComplianceAt && (
                              <span className="font-mono text-red-800 font-semibold">
                                Submitted {new Date(submittedToComplianceAt).toLocaleString()}
                              </span>
                            )}
                          </div>
                          <span>
                            {canSubmitToCompliance
                              ? 'Currently under Compliance Review. Submitting changes or newly generated documents will overwrite the previous application packet.'
                              : 'Currently under Compliance Review. Complete all required checklist items above to overwrite and resubmit changes.'}
                          </span>
                        </>
                      ) : needsClientSignatures ? (
                        <>
                          <strong className="block">Needs Client Signatures</strong>
                          <span>
                            Item #{sigCertOrder} (&ldquo;All required documents signed by client&rdquo;) cannot be checked and Submit to Compliance Review cannot proceed until client signatures are completed.
                          </span>
                        </>
                      ) : canSubmitToCompliance ? (
                        <>
                          <strong className="block">
                            All {requiredChecklistItems.length} Required Checklist Items Selected (Including #{sigCertOrder} Signature Certification)
                          </strong>
                          <span>
                            Ready to submit to Compliance Review so it appears under Pending Review in the Compliance Dashboard.
                          </span>
                        </>
                      ) : (
                        <>
                          <strong className="block">
                            Checklist Progress: {requiredSelectedCount}/{requiredChecklistItems.length} Required Items Checked
                          </strong>
                          <span>
                            Select every required checklist item above (including #{sigCertOrder} &ldquo;All required documents signed by client&rdquo;) to unlock Submit to Compliance Review.
                          </span>
                        </>
                      )}
                    </div>
                    {canSubmitToCompliance ? (
                      <button
                        type="button"
                        onClick={handleSubmitToComplianceClick}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm whitespace-nowrap shrink-0"
                      >
                        {hasPriorComplianceSubmission
                          ? 'Overwrite & Resubmit to Compliance'
                          : isNeedsCorrections
                          ? 'Resubmit to Compliance Review'
                          : 'Submit to Compliance Review'}
                      </button>
                    ) : isApproved ? (
                      <span className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold whitespace-nowrap shrink-0">
                        Compliance Approved
                      </span>
                    ) : isDenied ? (
                      <span className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-bold whitespace-nowrap shrink-0">
                        Compliance Reviewed Denied
                      </span>
                    ) : isInComplianceReview ? (
                      <span className="px-4 py-2 bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-xs font-bold whitespace-nowrap shrink-0">
                        Submitted (Complete Checklist to Overwrite)
                      </span>
                    ) : isNeedsCorrections ? (
                      <span className="px-4 py-2 bg-yellow-400 text-slate-950 border border-yellow-500 rounded-lg text-xs font-bold whitespace-nowrap shrink-0">
                        Reviewed Needs Corrections
                      </span>
                    ) : null}
                  </div>
                )}
              </div>
            </section>

            {/* 3. MARGIN CHECKLIST & COMPLIANCE REVIEWER COMMENTS / NOTES PANEL */}
            <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Margin Checklist (#1–#{checklistItems.length}) &amp; Compliance Reviewer Comments / Notes
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Synchronized 1-to-1 with Compliance Review Checklist items #1–#{checklistItems.length} alongside inline audit comments and reviewer notes.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {reviewSavedNotice && (
                    <span className="text-xs font-semibold text-emerald-700">{reviewSavedNotice}</span>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveMarginReview}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Margin Checklist &amp; Notes</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Margin Audit Checklist Column */}
                <div className="lg:col-span-7 space-y-2">
                  {marginChecklist.map((mItem) => {
                    const matchedChecklistItem = checklistItems.find((ci) => ci.key === mItem.id);
                    const isSigLocked = mItem.id === 'all_docs_signed_by_client' && needsClientSignatures;
                    return (
                      <div
                        key={mItem.id}
                        className={`p-2.5 rounded-lg border transition-colors ${
                          isSigLocked
                            ? 'bg-amber-50/70 border-amber-300'
                            : mItem.checked
                            ? 'bg-emerald-50/50 border-emerald-200'
                            : 'bg-slate-50/70 border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <label className={`flex items-start gap-2.5 flex-1 ${isSigLocked ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                            <input
                              type="checkbox"
                              checked={isSigLocked ? false : mItem.checked}
                              disabled={isSigLocked}
                              onChange={() => handleToggleMarginItem(mItem.id)}
                              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-emerald-600 accent-emerald-600 cursor-pointer shrink-0 disabled:cursor-not-allowed disabled:opacity-50"
                            />
                            <span className={`text-xs font-medium ${mItem.checked && !isSigLocked ? 'text-slate-900' : 'text-slate-700'}`}>
                              {mItem.label}
                            </span>
                          </label>
                          {isSigLocked ? (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-200 text-amber-950 shrink-0 uppercase">
                              Needs Client Signatures
                            </span>
                          ) : matchedChecklistItem ? (
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                                !matchedChecklistItem.included
                                  ? 'bg-slate-100 text-slate-400'
                                  : matchedChecklistItem.required
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-slate-200/80 text-slate-700'
                              }`}
                            >
                              {!matchedChecklistItem.included ? 'N/A' : matchedChecklistItem.required ? 'Required' : 'Optional'}
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-1.5 pl-6">
                          <input
                            type="text"
                            value={mItem.comment || ''}
                            onChange={(e) => handleMarginItemCommentChange(mItem.id, e.target.value)}
                            placeholder={`Margin note for ${mItem.label}...`}
                            className="w-full px-2 py-1 text-[11px] bg-white border border-slate-200 rounded text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* General Reviewer Comment / Note Box */}
                <div className="lg:col-span-5 flex flex-col">
                  <label htmlFor="compliance-general-notes" className="text-xs font-semibold text-slate-800 mb-1.5">
                    Compliance File Review Comments / Notes
                  </label>
                  <textarea
                    id="compliance-general-notes"
                    value={generalNotes}
                    onChange={(e) => setGeneralNotes(e.target.value)}
                    rows={8}
                    placeholder="Add compliance review comments, audit findings, missing item follow-ups, or approval notes..."
                    className="w-full flex-1 p-3 text-xs bg-slate-50 focus:bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
                  />
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Saved notes and margin checkmarks attach directly to this client&apos;s compliance profile and review record.
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: LIVE PDF PACKET & DOCUMENT VIEWER */}
          <div className="xl:col-span-5 flex flex-col bg-slate-900 rounded-lg overflow-hidden border border-slate-700 min-h-[520px]">
            <div className="px-3 py-2.5 bg-slate-800 text-white flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 flex-shrink-0">
              <div className="min-w-0 flex-1">
                <label htmlFor="dossier-pdf-selector" className="sr-only">
                  Select Document to Preview
                </label>
                <select
                  id="dossier-pdf-selector"
                  value={activePreviewKey}
                  onChange={(e) => setActivePreviewKey(e.target.value)}
                  className="w-full bg-slate-900 text-white text-xs font-semibold px-2.5 py-1.5 rounded border border-slate-600 focus:outline-none focus:ring-1 focus:ring-blue-400"
                >
                  {combinedDoc && (
                    <option value="combined_packet">
                      Combined Full Packet PDF ({generatedCount} Docs Compiled in Order)
                    </option>
                  )}
                  {checklistItems
                    .filter((item) => Boolean(individualDocsByKey[item.key]?.content))
                    .map((item) => (
                      <option key={item.key} value={item.key}>
                        #{item.order} — {item.title}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleOpenInlineEditor}
                  className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Edit TIC</span>
                </button>
                {activePreviewDoc && onOpenFileInViewer && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenFileInViewer({
                        id: activePreviewDoc.id,
                        name: activePreviewDoc.filename,
                        type: 'application/pdf',
                        size: activePreviewDoc.size,
                        content: activePreviewDoc.content,
                        parentId: null,
                      })
                    }
                    className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Open Viewer</span>
                  </button>
                )}
                {isApproved && activePreviewDoc && (
                  <a
                    href={activePreviewDoc.content}
                    download={activePreviewDoc.filename}
                    className="px-2.5 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download</span>
                  </a>
                )}
              </div>
            </div>

            <div className="flex-1 bg-slate-700 flex items-center justify-center relative">
              {isCompiling ? (
                <div className="text-center p-6 text-slate-200 space-y-2">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto text-blue-400" />
                  <p className="text-xs font-semibold">Generating Client Certification Checklist &amp; Compiling PDFs...</p>
                </div>
              ) : activePreviewDoc?.content ? (
                <PdfCanvasViewer
                  key={activePreviewDoc.id || activePreviewKey}
                  src={activePreviewDoc.content}
                  title={activePreviewDoc?.title || 'Compiled Certification Packet Preview'}
                  className="w-full h-full min-h-[500px]"
                />
              ) : (
                <div className="text-center p-6 text-slate-200 space-y-3 max-w-sm">
                  <p className="text-xs">No compiled PDF is currently loaded in the viewer.</p>
                  <button
                    type="button"
                    onClick={() => compileAndLoadPacket(true)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
                  >
                    Compile Full Packet PDF
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : dossierTab === 'clientProfile' ? (
        /* CLIENT PROFILE TAB */
        <div className="flex-1 overflow-y-auto bg-slate-100 p-5">
          <div className="max-w-6xl mx-auto space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-lg font-bold text-slate-900">{clientName}</h2>
                  <span className="font-mono text-xs px-2 py-0.5 bg-slate-100 text-slate-700 rounded border border-slate-200">
                    {clientFileNumber}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      isApproved
                        ? 'bg-emerald-600 text-white'
                        : isNeedsCorrections
                        ? 'bg-yellow-400 text-slate-950 border border-yellow-500'
                        : isDenied
                        ? 'bg-red-600 text-white'
                        : isInComplianceReview
                        ? 'bg-red-600 text-white'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {formattedComplianceStatus}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Program: <strong>{profile?.programName || ticData.propertyName || 'LIHTC / HUD Housing Program'}</strong> ·
                  Overall Profile: <strong>{profile?.profileStatus || 'Active'}</strong>
                </p>
              </div>
              {isApproved && (
                <div className="border-4 border-emerald-700 rounded-md px-3 py-1 bg-emerald-50 -rotate-2">
                  <div className="border border-emerald-700 px-2 py-0.5 text-center">
                    <div className="text-[11px] font-black tracking-widest uppercase text-emerald-800">COMPLIANCE APPROVED</div>
                    <div className="text-[9px] font-bold text-emerald-700">
                      {reviewedAtTimestamp ? new Date(reviewedAtTimestamp).toLocaleDateString() : 'Certified'}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-2 uppercase tracking-wide text-[11px]">
                  Applicant Contact &amp; Residence
                </h3>
                <div className="space-y-1.5">
                  <div>
                    <span className="text-slate-500 block">Email Address</span>
                    <span className="font-semibold text-slate-900">{profile?.email || ticData.email || 'Not provided'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Phone Number</span>
                    <span className="font-semibold text-slate-900">
                      {profile?.phone || ticData.lepInfo?.cellPhone || ticData.lepInfo?.homePhone || 'Not provided'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Current Physical Address</span>
                    <span className="font-semibold text-slate-900">{fullAddress}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Property / Unit / Bedrooms</span>
                    <span className="font-semibold text-slate-900">
                      {ticData.propertyName || 'Pending'} · {unitNum ? `Unit #${unitNum}` : 'Unit TBD'} · {ticData.bedrooms || '1'} BR
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-2 uppercase tracking-wide text-[11px]">
                  Certification &amp; Eligibility Metrics
                </h3>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Certification Type:</span>
                    <span className="font-semibold text-slate-900">{certificationTypeLabel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Effective Date:</span>
                    <span className="font-mono font-semibold text-slate-900">{ticData.effectiveDate || profile?.certificationDate || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Move-In Date:</span>
                    <span className="font-mono font-semibold text-slate-900">{ticData.moveInDate || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Total Annual Income (Q):</span>
                    <span className="font-mono font-bold text-slate-900">{money(totalE + totalP)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Applicable Income Limit:</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {ticData.currentIncomeLimit ? money(ticData.currentIncomeLimit) : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Tenant Paid Rent / UA:</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {money(ticData.tenantPaidRent || 0)} / {money(ticData.utilityAllowance || 0)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-2 uppercase tracking-wide text-[11px]">
                  Employment, Submitter &amp; TOS
                </h3>
                <div className="space-y-1.5">
                  <div>
                    <span className="text-slate-500 block">Employment Disclosure</span>
                    <span className="font-semibold text-slate-900">
                      {packetInput.employmentInfo?.employmentSelection === 'both'
                        ? 'Currently Employed & Self-Employed'
                        : packetInput.employmentInfo?.isCurrentlyEmployed
                        ? 'Currently Employed'
                        : packetInput.employmentInfo?.isSelfEmployed
                        ? 'Self-Employed'
                        : 'Not Currently Employed'}
                    </span>
                    {packetInput.employmentInfo?.employerName && (
                      <span className="block text-[11px] text-slate-600">Employer: {packetInput.employmentInfo.employerName}</span>
                    )}
                  </div>
                  <div>
                    <span className="text-slate-500 block">Submitter</span>
                    <span className="font-semibold text-slate-900">
                      {submitterInfo.submitterName} ({submitterInfo.submittedByType})
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Terms of Service (TOS.ampcg.online)</span>
                    <span className={`font-semibold ${tosAgreement.accepted ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {tosAgreement.accepted ? 'Accepted & Signed' : 'Pending Acceptance'}
                      {tosAgreement.acceptedAt ? ` · ${new Date(tosAgreement.acceptedAt).toLocaleDateString()}` : ''}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Client Signatures</span>
                    <span className={`font-semibold ${needsClientSignatures ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {needsClientSignatures ? 'Needs Client Signatures' : 'Signatures Verified'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Household Composition ({(ticData.householdMembers || []).length} Member{(ticData.householdMembers || []).length === 1 ? '' : 's'})
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2 font-semibold">#</th>
                      <th className="px-3 py-2 font-semibold">Full Name</th>
                      <th className="px-3 py-2 font-semibold">Relationship</th>
                      <th className="px-3 py-2 font-semibold">DOB</th>
                      <th className="px-3 py-2 font-semibold">Student Status</th>
                      <th className="px-3 py-2 font-semibold">SSN Last 4</th>
                      <th className="px-3 py-2 font-semibold">Annual Wages / Income</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(ticData.householdMembers || []).map((m, idx) => {
                      const inc = (ticData.incomes || []).find((i) => i.memberId === m.id) || ticData.incomes?.[idx];
                      const mIncome =
                        Number(inc?.employmentWages || 0) +
                        Number(inc?.socSecurityPensions || 0) +
                        Number(inc?.publicAssistance || 0) +
                        Number(inc?.otherIncome || 0);
                      return (
                        <tr key={m.id || idx} className="hover:bg-slate-50">
                          <td className="px-3 py-2 font-mono text-slate-500">{idx + 1}</td>
                          <td className="px-3 py-2 font-semibold text-slate-900">
                            {m.firstName} {m.middleInitial ? `${m.middleInitial}. ` : ''}
                            {m.lastName}
                          </td>
                          <td className="px-3 py-2 text-slate-700">{m.relationship || 'HEAD'}</td>
                          <td className="px-3 py-2 font-mono text-slate-600">{m.dob || '—'}</td>
                          <td className="px-3 py-2 text-slate-700">{m.studentStatus || 'NA'}</td>
                          <td className="px-3 py-2 font-mono text-slate-600">{m.ssnLastFour ? `***-**-${m.ssnLastFour}` : '—'}</td>
                          <td className="px-3 py-2 font-mono font-semibold text-slate-900">{money(mIncome)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : dossierTab === 'fileNotes' ? (
        /* CLIENT FILE NOTES TAB */
        <div className="flex-1 overflow-y-auto bg-slate-100 p-5">
          <div className="max-w-5xl mx-auto space-y-4">
            {/* Add New Client File Note */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-blue-600" />
                  <span>Add Client File Note</span>
                </h3>
                {clientFileNoteSavedMsg && (
                  <span className="text-xs font-semibold text-emerald-700">{clientFileNoteSavedMsg}</span>
                )}
              </div>
              <textarea
                value={newClientFileNote}
                onChange={(e) => setNewClientFileNote(e.target.value)}
                rows={3}
                placeholder="Enter case notes, applicant communications, verification follow-ups, or compliance file notes..."
                className="w-full p-2.5 text-xs bg-slate-50 focus:bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!newClientFileNote.trim()}
                  onClick={() => {
                    const txt = newClientFileNote.trim();
                    if (!txt) return;
                    if (onAddClientFileNote) {
                      onAddClientFileNote({
                        profileId: profile?.id || profileId,
                        docId: doc?.id || docId || undefined,
                        noteText: txt,
                      });
                    } else {
                      const stamp = `[${new Date().toLocaleString()}] ${reviewerName || 'Staff'}: ${txt}`;
                      const merged = generalNotes ? `${stamp}\n${generalNotes}` : stamp;
                      setGeneralNotes(merged);
                      if (onSaveComplianceReview) {
                        onSaveComplianceReview({
                          profileId: profile?.id || profileId,
                          docId: doc?.id || docId || undefined,
                          marginChecklist,
                          documentNotes,
                          generalNotes: merged,
                        });
                      }
                    }
                    setNewClientFileNote('');
                    setClientFileNoteSavedMsg(`Note saved (${new Date().toLocaleTimeString()})`);
                    setTimeout(() => setClientFileNoteSavedMsg(null), 3500);
                  }}
                  className="px-4 py-1.5 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Client File Note</span>
                </button>
              </div>
            </div>

            {/* Supervisor Review & Necessary Corrections Notes */}
            {(profile?.complianceCorrectionNotes || doc?.correctionNotes || profile?.complianceReviewNotes || doc?.complianceReviewNotes || generalNotes) && (
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
                <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-2">
                  Compliance Reviewer Notes &amp; Correction Requests
                </h3>
                {(profile?.complianceCorrectionNotes || doc?.correctionNotes) && (
                  <div className="p-3 rounded-lg bg-yellow-50 border border-yellow-300 text-yellow-950 whitespace-pre-wrap">
                    <strong className="block mb-1">Necessary Corrections:</strong>
                    {profile?.complianceCorrectionNotes || doc?.correctionNotes}
                  </div>
                )}
                {(generalNotes || profile?.complianceReviewNotes || doc?.complianceReviewNotes) && (
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 whitespace-pre-wrap">
                    <strong className="block mb-1">Compliance Review Notes:</strong>
                    {generalNotes || profile?.complianceReviewNotes || doc?.complianceReviewNotes}
                  </div>
                )}
              </div>
            )}

            {/* Itemized Margin Checklist Notes */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
              <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-2">
                Itemized Checklist Comments (#1–#{checklistItems.length})
              </h3>
              {marginChecklist.some((m) => Boolean((m.comment || documentNotes[m.id]?.note || '').trim())) ? (
                <div className="divide-y divide-slate-100">
                  {marginChecklist
                    .filter((m) => Boolean((m.comment || documentNotes[m.id]?.note || '').trim()))
                    .map((m) => (
                      <div key={m.id} className="py-2 flex items-start justify-between gap-3">
                        <div>
                          <span className="font-semibold text-slate-900">{m.label}</span>
                          <p className="text-slate-700 mt-0.5">{m.comment || documentNotes[m.id]?.note}</p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                            m.checked ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {m.checked ? 'Checked' : 'Unchecked'}
                        </span>
                      </div>
                    ))}
                </div>
              ) : (
                <p className="text-slate-500 italic">No itemized document comments recorded yet.</p>
              )}
            </div>

            {/* Client Profile File Notes History & Document Log */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-2">
                  Client File Notes History ({clientFileNumber})
                </h3>
                {profile?.notes?.trim() ? (
                  <div className="max-h-80 overflow-y-auto space-y-1.5 font-mono text-[11px] text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200 whitespace-pre-wrap">
                    {profile.notes.trim()}
                  </div>
                ) : (
                  <p className="text-slate-500 italic">No client profile notes recorded yet.</p>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-2">
                  TIC &amp; Compliance Submission Log Notes
                </h3>
                {doc?.notes?.trim() ? (
                  <div className="max-h-80 overflow-y-auto space-y-1.5 font-mono text-[11px] text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200 whitespace-pre-wrap">
                    {doc.notes.trim()}
                  </div>
                ) : (
                  <p className="text-slate-500 italic">No TIC submission log notes recorded yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : dossierTab === 'submissionHistory' ? (
        /* SUBMISSION & COMPLIANCE HISTORY TAB */
        <div className="flex-1 overflow-y-auto bg-slate-100 p-5">
          {(() => {
            const rawLines = [
              ...(profile?.notes ? profile.notes.split('\n') : []),
              ...(doc?.notes ? doc.notes.split('\n') : []),
            ]
              .map((l) => l.trim())
              .filter((l) => l && l !== '---');

            const classifyLogEvent = (line: string) => {
              const lower = line.toLowerCase();
              if (lower.includes('approved')) return { label: 'Compliance Approved', cls: 'bg-emerald-600 text-white' };
              if (lower.includes('correction')) return { label: 'Needs Corrections', cls: 'bg-yellow-400 text-slate-950 border border-yellow-500' };
              if (lower.includes('denied')) return { label: 'Compliance Denied', cls: 'bg-red-600 text-white' };
              if (lower.includes('cancel')) return { label: 'Cancelled', cls: 'bg-slate-600 text-white' };
              if (lower.includes('submitted') && lower.includes('compliance')) return { label: 'Submitted to Compliance', cls: 'bg-indigo-600 text-white' };
              if (lower.includes('application review') || lower.includes('begin') || lower.includes('started review')) {
                return { label: 'Application Reviewed', cls: 'bg-blue-600 text-white' };
              }
              return { label: 'File Activity', cls: 'bg-slate-200 text-slate-800' };
            };

            const correctionItemsList = profile?.complianceCorrectionItems || doc?.correctionItems || [];

            return (
              <div className="max-w-5xl mx-auto space-y-4 text-xs">
                {/* Lifecycle Milestone Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  {/* Stage 1: Application Submitted */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">1. Application Submitted</span>
                      <Clock className="w-4 h-4 text-blue-600 shrink-0" />
                    </div>
                    <p className="text-slate-700 font-semibold">
                      {profile?.submittedViaExternalLink ? 'External Applicant Portal' : 'Agent / Staff Intake'}
                    </p>
                    <p className="text-slate-500 font-mono text-[11px]">
                      {profile?.submittedAt || doc?.uploadDate
                        ? new Date(profile?.submittedAt || doc?.uploadDate || '').toLocaleString()
                        : profile?.certificationDate || 'On File'}
                    </p>
                    <p className="text-slate-600 truncate">
                      By: {submitterInfo.submitterName}
                    </p>
                  </div>

                  {/* Stage 2: Application Reviewed (Caseworker / Agent) */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">2. Application Reviewed</span>
                      <User className="w-4 h-4 text-indigo-600 shrink-0" />
                    </div>
                    <p className="text-slate-700 font-semibold">
                      {profile?.reviewedByAgentName || (isInComplianceReview || isApproved || isNeedsCorrections || isDenied ? agentOwnerRepLabel : 'Pending Agent Review')}
                    </p>
                    <p className="text-slate-500 font-mono text-[11px]">
                      {profile?.reviewStartedAt
                        ? new Date(profile.reviewStartedAt).toLocaleString()
                        : profile?.reviewedByAgentEmpId
                        ? `Emp ID: ${profile.reviewedByAgentEmpId}`
                        : 'Caseworker Verification'}
                    </p>
                    <p className={`font-semibold ${needsClientSignatures ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {needsClientSignatures ? 'Awaiting Client Signatures' : 'Client Signatures Verified'}
                    </p>
                  </div>

                  {/* Stage 3: Submitted to Compliance */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">3. Submitted to Compliance</span>
                      <FileCheck2 className="w-4 h-4 text-purple-600 shrink-0" />
                    </div>
                    <p className="text-slate-700 font-semibold">
                      {submittedToComplianceAt || isInComplianceReview || isApproved || isNeedsCorrections || isDenied
                        ? 'Submitted to Compliance Queue'
                        : 'Not Yet Submitted'}
                    </p>
                    <p className="text-slate-500 font-mono text-[11px]">
                      {submittedToComplianceAt ? new Date(submittedToComplianceAt).toLocaleString() : `Pending Checklist #1–#${checklistItems.length}`}
                    </p>
                    <p className="text-slate-600 truncate">
                      By: {profile?.submittedToComplianceBy || doc?.submittedToComplianceBy || doc?.submittedByUserName || 'Authorized Agent'}
                    </p>
                  </div>

                  {/* Stage 4: Compliance Reviewed Outcome */}
                  <div
                    className={`rounded-xl p-4 border space-y-1.5 ${
                      isApproved
                        ? 'bg-emerald-50 border-emerald-300'
                        : isNeedsCorrections
                        ? 'bg-yellow-50 border-yellow-400'
                        : isDenied
                        ? 'bg-red-50 border-red-300'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">4. Compliance Reviewed</span>
                      {isApproved ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                      ) : isDenied ? (
                        <XCircle className="w-4 h-4 text-red-700 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                      )}
                    </div>
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
                        isApproved
                          ? 'bg-emerald-600 text-white'
                          : isNeedsCorrections
                          ? 'bg-yellow-400 text-slate-950 border border-yellow-500'
                          : isDenied
                          ? 'bg-red-600 text-white'
                          : isInComplianceReview
                          ? 'bg-red-600 text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {formattedComplianceStatus}
                    </span>
                    <p className="text-slate-600 font-mono text-[11px]">
                      {reviewedAtTimestamp ? new Date(reviewedAtTimestamp).toLocaleString() : 'Awaiting Supervisor Decision'}
                    </p>
                    <p className="text-slate-700 truncate">
                      Supervisor: {profile?.complianceReviewedBy || doc?.complianceReviewedBy || 'Pending Assignment'}
                    </p>
                  </div>
                </div>

                {/* Compliance Outcome Breakdown (Requesting Corrections / Approved / Denied / Cancelled) */}
                {(isApproved || isNeedsCorrections || isDenied || profile?.status === 'Cancelled' || correctionItemsList.length > 0) && (
                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                    <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] border-b border-slate-100 pb-2">
                      Compliance Determination &amp; Requested Actions Details
                    </h3>
                    {isApproved && (
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-950 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <strong className="block">Compliance Approved</strong>
                          <span>
                            Approved by {profile?.complianceReviewedBy || doc?.complianceReviewedBy || reviewerName || 'Compliance Supervisor'}
                            {reviewedAtTimestamp ? ` on ${new Date(reviewedAtTimestamp).toLocaleString()}` : ''}. Official Approval Stamp applied to Certification Checklist.
                          </span>
                        </div>
                        <span className="px-2.5 py-1 bg-emerald-700 text-white font-bold rounded text-[11px]">APPROVED STAMPED</span>
                      </div>
                    )}
                    {isNeedsCorrections && (
                      <div className="p-3 rounded-lg bg-yellow-50 border border-yellow-300 text-yellow-950 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <strong>Reviewed Needs Corrections {doc?.correctionVersion ? `(Revision #${doc.correctionVersion})` : ''}</strong>
                          <span className="px-2 py-0.5 bg-yellow-400 text-slate-950 border border-yellow-500 rounded font-bold text-[11px]">
                            Corrections Requested
                          </span>
                        </div>
                        {(profile?.complianceCorrectionNotes || doc?.correctionNotes) && (
                          <p className="whitespace-pre-wrap text-xs">{profile?.complianceCorrectionNotes || doc?.correctionNotes}</p>
                        )}
                      </div>
                    )}
                    {isDenied && (
                      <div className="p-3 rounded-lg bg-red-50 border border-red-300 text-red-950 space-y-1">
                        <strong className="block">Compliance Reviewed Denied</strong>
                        <p className="whitespace-pre-wrap">
                          {profile?.complianceCorrectionNotes || doc?.correctionNotes || profile?.complianceReviewNotes || doc?.complianceReviewNotes || 'Denied during compliance review.'}
                        </p>
                      </div>
                    )}
                    {profile?.status === 'Cancelled' && (
                      <div className="p-3 rounded-lg bg-slate-100 border border-slate-300 text-slate-900">
                        <strong className="block">Application Cancelled</strong>
                        <span>
                          Cancelled {profile.cancelledAt ? `on ${new Date(profile.cancelledAt).toLocaleString()}` : ''}
                          {profile.cancelledByAgentName ? ` by ${profile.cancelledByAgentName}` : ''}
                          {profile.cancellationReason ? ` — Reason: ${profile.cancellationReason}` : ''}
                        </span>
                      </div>
                    )}
                    {correctionItemsList.length > 0 && (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                        <strong className="block text-slate-900">Requested Correction / Review Items:</strong>
                        <ul className="space-y-1">
                          {correctionItemsList.map((ci) => (
                            <li key={ci.id} className="flex items-start gap-2 text-slate-800">
                              <span className="font-bold text-amber-700">•</span>
                              <span>{ci.text}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Chronological Audit & Submission Event Log */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">
                      Chronological Submission &amp; Review Activity Log ({rawLines.length})
                    </h3>
                    <span className="text-[11px] text-slate-500 font-mono">{clientFileNumber}</span>
                  </div>
                  {rawLines.length > 0 ? (
                    <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                      {rawLines.map((line, idx) => {
                        const evt = classifyLogEvent(line);
                        return (
                          <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2.5">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap shrink-0 mt-0.5 ${evt.cls}`}>
                              {evt.label}
                            </span>
                            <span className="text-slate-800 font-mono text-[11px] leading-relaxed break-words">{line}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-slate-500 italic">No submission or compliance review events logged yet.</p>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      ) : (
        /* OFFICIAL FORM 0059 & AUDIT SHEETS TAB (CLASSIC PRINTABLE PAGES) */
        <div className="flex-1 overflow-y-auto bg-gray-300 p-4 space-y-8" id="printable-tic-area">
          {/* PAGE 1: OFFICIAL REQUIRED TENANT INCOME CERTIFICATION (TIC FORM HUD OMB 2502-0204 / LIHTC STANDARD) */}
          <Page pageNumber={1} isFinal={!!doc?.fileId} status={doc?.status}>
            <div className="flex justify-between items-start text-xs mb-1" style={{ color: 'black' }}>
              <div>
                <img
                  src={HUD_LOGO_URL}
                  alt="HUD Logo"
                  className="h-9 w-auto"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <div className="text-center font-bold text-xs uppercase tracking-tight">
                TENANT INCOME CERTIFICATION
                <br />
                <span className="text-[9px] font-semibold text-gray-700">U.S. Department of Housing and Urban Development — Office of Housing</span>
              </div>
              <div className="text-right text-[8px] font-mono">
                OMB Approval No. 2502-0204
                <br />
                (exp. 11/30/2026)
              </div>
            </div>

            <div className="border border-black p-1 text-center font-bold text-xs bg-gray-100 flex justify-between items-center px-3" style={{ color: 'black' }}>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="font-extrabold uppercase text-blue-900">Certification Type:</span>
                <Checkbox checked={ticData.certificationOption === 'Initial Certification'}>Initial Certification</Checkbox>
                <Checkbox checked={ticData.certificationOption === 'Recertification'}>Recertification (Annual)</Checkbox>
                <Checkbox checked={ticData.certificationOption === 'Other'}>
                  Other: <span className="text-blue-900 font-bold">{ticData.otherTransferUnit || 'Unit Transfer'}</span>
                </Checkbox>
              </div>
              <div className="flex gap-4 text-[11px]">
                <div>
                  Effective Date: <span className="font-bold text-blue-900">{ticData.effectiveDate}</span>
                </div>
                <div>
                  Move-in Date: <span className="font-bold text-blue-900">{ticData.moveInDate}</span>
                </div>
              </div>
            </div>

            <div className="font-bold text-center text-[10px] bg-gray-200 border-x border-t border-black mt-1 py-0.5" style={{ color: 'black' }}>
              PART I: DEVELOPMENT DATA
            </div>
            <div className="grid grid-cols-4 border-t border-l border-r border-black">
              <InputBox label="A. Property Name" value={ticData.propertyName} />
              <InputBox label="B. County" value={ticData.county} />
              <InputBox label="C. BIN #" value={ticData.bin} />
              <InputBox label="D. CMTS #" value={ticData.cmts} />
            </div>
            <div className="grid grid-cols-4 border-t border-l border-r border-b border-black">
              <InputBox label="E. Unit #" value={ticData.unitNumber} />
              <InputBox label="F. # Bedrooms" value={ticData.bedrooms} />
              <InputBox label="G. Address" value={ticData.address} className="col-span-2" />
            </div>

            <div className="font-bold text-center text-[10px] bg-gray-200 border-x border-t border-black mt-1 py-0.5" style={{ color: 'black' }}>
              PART II: HOUSEHOLD COMPOSITION
            </div>
            <table className="w-full border-collapse border border-black text-xs">
              <thead>
                <tr>
                  <Th>#</Th>
                  <Th>LAST NAME, FIRST NAME, M.I.</Th>
                  <Th>RELATIONSHIP</Th>
                  <Th>DATE OF BIRTH</Th>
                  <Th>AGE</Th>
                  <Th>STUDENT (FT/PT/NA)</Th>
                  <Th>SSN / ALIEN REGISTRATION NO.</Th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 7 }).map((_, i) => {
                  const member = ticData.householdMembers[i];
                  const dob = member?.dob ? new Date(member.dob) : null;
                  const age = dob ? new Date().getFullYear() - dob.getFullYear() : '';
                  return (
                    <tr key={i}>
                      <Td>{i < ticData.householdMembers.length ? i + 1 : ''}</Td>
                      <Td>{member ? `${member.lastName}, ${member.firstName}` : ''}</Td>
                      <Td>{member?.relationship}</Td>
                      <Td>{member?.dob}</Td>
                      <Td>{age}</Td>
                      <Td>{member?.studentStatus}</Td>
                      <Td>{member?.ssnLastFour ? `***-**-${member.ssnLastFour}` : ''}</Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="font-bold text-center text-[10px] bg-gray-200 border-x border-t border-black mt-1 py-0.5" style={{ color: 'black' }}>
              PART III: GROSS ANNUAL INCOME (USE ANNUAL AMOUNTS)
            </div>
            <table className="w-full border-collapse border border-black text-xs">
              <thead>
                <tr>
                  <Th>#</Th>
                  <Th>(A) Employment / Wages</Th>
                  <Th>(B) Soc. Security / Pensions</Th>
                  <Th>(C) Public Assistance</Th>
                  <Th>(D) Other Income</Th>
                  <Th>(E) Total Gross Income</Th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 6 }).map((_, i) => {
                  const income = ticData.incomes[i];
                  const total = income
                    ? (income.employmentWages || 0) + (income.socSecurityPensions || 0) + (income.publicAssistance || 0) + (income.otherIncome || 0)
                    : null;
                  return (
                    <tr key={i}>
                      <Td>{income ? i + 1 : ''}</Td>
                      <Td isAmount>{money(income?.employmentWages)}</Td>
                      <Td isAmount>{money(income?.socSecurityPensions)}</Td>
                      <Td isAmount>{money(income?.publicAssistance)}</Td>
                      <Td isAmount>{money(income?.otherIncome)}</Td>
                      <Td isAmount className="font-bold">
                        {money(total)}
                      </Td>
                    </tr>
                  );
                })}
                <tr className="font-bold bg-gray-200">
                  <Td colSpan={5} className="text-right">
                    TOTAL GROSS ANNUAL INCOME (E)
                  </Td>
                  <Td isAmount>{money(totalE)}</Td>
                </tr>
              </tbody>
            </table>

            <div className="font-bold text-center text-[10px] bg-gray-200 border-x border-t border-black mt-1 py-0.5" style={{ color: 'black' }}>
              PART IV: INCOME FROM ASSETS
            </div>
            <table className="w-full border-collapse border border-black text-xs">
              <thead>
                <tr>
                  <Th>#</Th>
                  <Th>(F) Type of Asset</Th>
                  <Th>(G) C/D</Th>
                  <Th>(H) N/R</Th>
                  <Th>(I) Cash Value of Asset</Th>
                  <Th>(J) A/I %</Th>
                  <Th>(K) Annual Income From Asset</Th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 5 }).map((_, i) => {
                  const asset = ticData.assets[i];
                  const annualIncome = asset ? (asset.cashValue || 0) * (asset.ai || 0) : null;
                  return (
                    <tr key={i}>
                      <Td>{asset ? ticData.householdMembers.findIndex((m) => m.id === asset.memberId) + 1 : ''}</Td>
                      <Td>{asset?.type}</Td>
                      <Td>{asset?.cd}</Td>
                      <Td>{asset?.nr}</Td>
                      <Td isAmount>{money(asset?.cashValue)}</Td>
                      <Td>{asset?.ai ? `${(asset.ai * 100).toFixed(2)}%` : ''}</Td>
                      <Td isAmount>{money(annualIncome)}</Td>
                    </tr>
                  );
                })}
                <tr className="font-bold bg-gray-200">
                  <Td colSpan={6} className="text-right">
                    TOTAL ANNUAL ASSET INCOME (M)
                  </Td>
                  <Td isAmount>{money(totalM)}</Td>
                </tr>
              </tbody>
            </table>
            <div className="grid grid-cols-4 border-b border-l border-r border-black text-xs">
              <InputBox label="(L) Total Personal Property" value={money(ticData.totalNonNecessaryPersonalProperty)} />
              <InputBox label="(N) Net Family Assets" value={money(netFamilyAssetsN)} />
              <InputBox label="(O) Imputed Income from Assets" value={money(imputedIncomeO)} />
              <InputBox label="(P) Total Income from Assets" value={money(totalP)} />
            </div>

            <div className="font-bold text-center text-[10px] bg-gray-200 border-x border-t border-black mt-1 py-0.5" style={{ color: 'black' }}>
              PART V: SUMMARY OF INCOME AND ASSETS
            </div>
            <div className="grid grid-cols-2 border border-black text-xs">
              <InputBox label="(E) Total Gross Annual Income" value={money(totalE)} />
              <InputBox label="(P) Total Income from Assets" value={money(totalP)} />
            </div>
            <div className="grid grid-cols-1 border-b border-l border-r border-black text-xs">
              <InputBox label="(Q) TOTAL ANNUAL HOUSEHOLD INCOME (E + P)" value={money(totalE + totalP)} className="text-center font-black bg-blue-50/50" />
            </div>

            <div className="font-bold text-center text-[10px] bg-gray-200 border-x border-t border-black mt-1 py-0.5" style={{ color: 'black' }}>
              PART VI: DETERMINATION OF PROGRAM ELIGIBILITY
            </div>
            <div className="grid grid-cols-3 border border-black text-xs">
              <InputBox label="Total Annual Household Income (Q)" value={money(totalE + totalP)} />
              <InputBox label="Current Income Limit" value={money(ticData.currentIncomeLimit)} />
              <div className="border border-black p-0.5">
                <div style={{ fontSize: '6px', color: '#000000' }} className="text-black font-bold">
                  Household Eligibility Status
                </div>
                <div className="font-bold text-[10px] h-4 flex items-center gap-2 text-blue-900">
                  <Checkbox checked={!isOverIncome}>Meets Limit</Checkbox>
                  <Checkbox checked={isOverIncome}>Exceeds Limit</Checkbox>
                </div>
              </div>
            </div>

            <div className="font-bold text-center text-[10px] bg-gray-200 border-x border-t border-black mt-1 py-0.5" style={{ color: 'black' }}>
              PART VII: RENT CALCULATION
            </div>
            <div className="grid grid-cols-4 border border-black text-xs">
              <InputBox label="Tenant Paid Rent" value={money(ticData.tenantPaidRent)} />
              <InputBox label="Utility Allowance" value={money(ticData.utilityAllowance)} />
              <InputBox label="Rental Assistance / Subsidy" value={money(ticData.rentalAssistance)} />
              <InputBox label="Other Monthly Fees" value={money(ticData.otherFees)} />
            </div>
            <div className="grid grid-cols-2 border-b border-l border-r border-black text-xs">
              <InputBox
                label="GROSS RENT FOR UNIT (Tenant Rent + Utility + Other Fees)"
                value={money((ticData.tenantPaidRent || 0) + (ticData.utilityAllowance || 0) + (ticData.otherFees || 0))}
                className="font-bold"
              />
              <InputBox label="Applicable Rent Limit" value={money(ticData.applicableRentLimit)} className="font-bold" />
            </div>

            <div className="font-bold text-center text-[10px] bg-gray-200 border-x border-t border-black mt-1 py-0.5" style={{ color: 'black' }}>
              PART VIII: STUDENT STATUS VERIFICATION
            </div>
            <div className="border border-black p-1 text-xs text-black">
              <div className="flex items-center gap-4 text-[10px]">
                <span className="font-bold">Are all occupants full-time students?</span>
                <Checkbox checked={ticData.areAllFullTimeStudents === 'Yes'}>Yes</Checkbox>
                <Checkbox checked={ticData.areAllFullTimeStudents === 'No'}>No</Checkbox>
                {ticData.areAllFullTimeStudents === 'Yes' && (
                  <span className="ml-2 font-bold text-blue-900">Exemption Code: {ticData.studentExplanationCode || 'N/A'}</span>
                )}
              </div>
            </div>

            <div className="font-bold text-center text-[10px] bg-gray-200 border-x border-t border-black mt-1 py-0.5" style={{ color: 'black' }}>
              PART IX: HOUSEHOLD CERTIFICATION &amp; SIGNATURES
            </div>
            <div className="border border-black p-1.5 text-xs text-black mt-0.5">
              <p className="mb-2 text-justify" style={{ fontSize: '7.5px', lineHeight: '1.1' }}>
                The information on this form will be used to determine maximum income eligibility. I/we have provided for each person(s) set forth in Part II acceptable verification of current anticipated annual income. I/we agree to notify the landlord immediately upon any changes in household composition or income. Under penalties of perjury, I/we certify that the information presented in this certification is true and accurate to the best of my/our knowledge and belief.
              </p>

              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <div className="border-b border-black h-7 flex items-end justify-between px-2">
                      {ticData.ownerSignatureUrl ? (
                        <img src={ticData.ownerSignatureUrl} alt="Owner Representative Signature" className="h-7 max-h-7 object-contain mix-blend-multiply" />
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setESigTargetRole('Property Manager / Owner Agent');
                            setESigTargetName(agentOwnerRepLabel);
                            setESigModalOpen(true);
                          }}
                          className="text-[9px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-300 px-2 py-0.5 rounded shadow-sm transition-colors mb-0.5 print:hidden"
                        >
                          Sign via Signature Pad
                        </button>
                      )}
                    </div>
                    <div className="text-[10px] font-semibold">Signature of Owner / Authorized Representative</div>
                    <div className="text-[10px] font-bold text-blue-900">Printed Name: {agentOwnerRepLabel}</div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="border-b border-black h-7 text-blue-900 font-bold relative top-1 text-right px-2" style={{ color: '#00008B' }}>
                        {ticData.ownerSignatureDate || new Date().toLocaleDateString('en-US')}
                      </div>
                      <div className="text-[10px] font-semibold">Date</div>
                    </div>
                  </div>
                </div>

                {ticData.householdMembers.map((member, idx) => {
                  const dob = member.dob ? new Date(member.dob) : new Date();
                  const age = (new Date().getTime() - dob.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
                  if (age < 18) return null;
                  const memberSigUrl =
                    idx === 0
                      ? ticData.tenantSignatureUrl
                      : idx === 1
                      ? ticData.spouseSignatureUrl
                      : ticData.otherAdultSignatureUrl;

                  return (
                    <div key={idx} className="grid grid-cols-2 gap-6">
                      <div>
                        <div className="border-b border-black h-7 flex items-end justify-between px-2">
                          {memberSigUrl ? (
                            <img src={memberSigUrl} alt="Tenant Signature" className="h-7 max-h-7 object-contain mix-blend-multiply" />
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setESigTargetRole(idx === 1 ? 'Co-Tenant' : 'Tenant / Applicant');
                                setESigTargetName(`${member.firstName} ${member.lastName}`);
                                setESigModalOpen(true);
                              }}
                              className="text-[9px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-300 px-2 py-0.5 rounded shadow-sm transition-colors mb-0.5 print:hidden"
                            >
                              Sign via Signature Pad
                            </button>
                          )}
                        </div>
                        <div className="text-[10px] font-semibold">
                          Signature of Household Member
                        </div>
                        <div className="text-[10px] text-slate-700">
                          Printed Name: {member.firstName} {member.lastName}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <div className="border-b border-black h-7 text-blue-900 font-bold relative top-1 text-right px-2">
                            {ticData.tenantSignatureDates?.[idx] || ticData.effectiveDate || new Date().toLocaleDateString('en-US')}
                          </div>
                          <div className="text-[10px] font-semibold">Date</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Page>

          {/* PAGE 2: FORM HUD-9887/A CONSENT TO RELEASE INFORMATION */}
          <Page pageNumber="CONSENT" isFinal={!!doc?.fileId} status={doc?.status}>
            <div className="flex justify-between items-start text-xs mb-3 border-b-2 border-black pb-2" style={{ color: 'black' }}>
              <div>
                <img
                  src={HUD_LOGO_URL}
                  alt="HUD Logo"
                  className="h-10 w-auto"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <div className="text-right">
                <div className="font-black text-sm uppercase">FORM HUD-9887 / 9887-A</div>
                <div className="text-[9px] font-bold">CONSENT FOR RELEASE OF INFORMATION &amp; PRIVACY ACT NOTICE</div>
              </div>
            </div>

            <div className="border border-black p-2 bg-gray-50 mb-3 text-xs">
              <div className="font-bold text-blue-900 mb-1">AUTHORIZATION PURPOSE &amp; SCOPE</div>
              <p className="text-[9.5px] text-justify text-gray-800 leading-relaxed">
                The U.S. Department of Housing and Urban Development (HUD) and the State Housing Finance Agency are authorized to collect this information under the United States Housing Act of 1937 (42 U.S.C. 1437 et seq.), Title VI of the Civil Rights Act of 1968, and Section 42 of the Internal Revenue Code. This consent form authorizes the release of verification documentation including income statements, bank accounts, employment records, and benefit statements to confirm applicant eligibility for subsidized/LIHTC housing.
              </p>
            </div>

            <div className="mt-auto border-2 border-black p-3 space-y-4">
              <div className="font-bold text-xs text-blue-900">ADULT HOUSEHOLD MEMBERS SIGNATURE &amp; AUTHORIZATION</div>
              {ticData.householdMembers.map((member, idx) => {
                const consentSigUrl =
                  idx === 0
                    ? ticData.tenantSignatureUrl
                    : idx === 1
                    ? ticData.spouseSignatureUrl
                    : ticData.otherAdultSignatureUrl;
                return (
                  <div key={idx} className="grid grid-cols-2 gap-8 text-xs pt-2 border-t border-gray-300">
                    <div>
                      <div className="border-b border-black h-8 flex items-end px-2">
                        {consentSigUrl ? (
                          <img src={consentSigUrl} alt="Authorized Signature" className="h-7 max-h-7 object-contain mix-blend-multiply" />
                        ) : null}
                      </div>
                      <div className="text-[10px] text-gray-600">
                        Signature ({member.relationship})
                      </div>
                      <div className="text-[10px] font-bold text-blue-900">
                        Printed Name: {member.firstName} {member.lastName}
                      </div>
                    </div>
                    <div>
                      <div className="border-b border-black h-8 flex items-end font-bold text-blue-900 px-2">
                        {ticData.tenantSignatureDates?.[idx] || ticData.effectiveDate || new Date().toLocaleDateString('en-US')}
                      </div>
                      <div className="text-[10px] text-gray-600">Authorization Date</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Page>

          {/* PAGE 3+: INCOME & ASSET CALCULATION WORKSHEETS */}
          {ticData.incomeWorksheets?.map((ws, index) => (
            <div key={index} className="mt-4">
              <WorksheetPage worksheet={ws} isFinal={!!doc?.fileId} status={doc?.status} />
            </div>
          ))}

          {/* PAGE 4+: SUPPORTING VERIFICATION PDFS */}
          <Page pageNumber="VERIFICATION-DOCS" isFinal={!!doc?.fileId} status={doc?.status}>
            <div className="flex justify-between items-start text-xs mb-3 border-b-2 border-blue-900 pb-2" style={{ color: 'black' }}>
              <div>
                <h2 className="font-black text-sm uppercase text-blue-900">CLIENT VERIFICATION PDFS &amp; SUPPORTING ATTACHMENTS</h2>
                <p className="text-[10px] font-bold text-gray-700">Third-Party Verification Documentation &amp; Image Audit Gallery</p>
              </div>
              <div className="text-right">
                <span className="bg-green-100 text-green-800 font-bold text-[10px] px-2 py-0.5 rounded border border-green-700">
                  VERIFIED SUPPORTING FILES
                </span>
              </div>
            </div>

            {clientFiles.length > 0 ? (
              <div className="space-y-4">
                {clientFiles.map((file, idx) => (
                  <div key={file.id || idx} className="border border-blue-200 rounded-lg p-3 bg-white">
                    <div className="flex justify-between items-center mb-2 pb-2 border-b border-gray-200">
                      <div>
                        <h4 className="font-bold text-xs text-blue-900">{file.name}</h4>
                        <p className="text-[9px] text-gray-500">
                          File Size: {(file.size / 1024).toFixed(1)} KB | Type: {file.type}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {onOpenFileInViewer && (
                          <button
                            type="button"
                            onClick={() => onOpenFileInViewer(file)}
                            className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold rounded transition-colors"
                          >
                            Open Viewer
                          </button>
                        )}
                        {isApproved && (
                          <a
                            href={file.content}
                            download={file.name}
                            className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-[10px] font-bold rounded border border-gray-300 transition-colors"
                          >
                            Download
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 border border-slate-200 rounded-lg bg-slate-50 text-center text-xs text-slate-600">
                Use the <strong>Checklist Cover &amp; Compiled Packet</strong> tab to preview all generated verification &amp; certification PDFs compiled in checklist order.
              </div>
            )}
          </Page>
        </div>
      )}

      {/* FOOTER BAR */}
      <footer className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap justify-between items-center gap-2 flex-shrink-0">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleOpenInlineEditor}
            className="py-1.5 px-3.5 bg-amber-100 text-amber-900 border border-amber-300 text-xs font-semibold rounded-lg hover:bg-amber-200 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{showInlineTicEditor ? 'Hide TIC Editor' : 'Edit TIC Fields'}</span>
          </button>
          {doc?.status !== 'Approved' && onEdit && (
            <button
              type="button"
              onClick={() => onEdit(doc || ticData)}
              className="py-1.5 px-3.5 bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-300 whitespace-nowrap shrink-0"
            >
              Open Full TIC Form
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setESigTargetRole('Tenant / Applicant');
              setESigTargetName(clientName);
              setESigModalOpen(true);
            }}
            className="py-1.5 px-3.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            E-Sign Document via Signature Pad
          </button>
        </div>

        <div className="flex gap-2 flex-wrap items-center">
          {isApproved && (
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="py-1.5 px-3.5 bg-blue-700 text-white text-xs font-semibold rounded-lg hover:bg-blue-800 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF File</span>
            </button>
          )}

          {isApproved ? (
            <>
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(doc || { ...ticData, clientFileNumber })}
                  className="py-1.5 px-3.5 bg-amber-500 text-white text-xs font-semibold rounded-lg hover:bg-amber-600 whitespace-nowrap shrink-0"
                >
                  Open Full TIC Form
                </button>
              )}
              {onFileCreated && (
                <button
                  type="button"
                  onClick={handleFileCreation}
                  className="py-1.5 px-3.5 bg-slate-700 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Save to File Manager
                </button>
              )}
              {onStartSubsidySync && (
                <button
                  type="button"
                  onClick={() => onStartSubsidySync({ ...ticData, clientFileNumber }, profile?.id || profileId)}
                  className="py-1.5 px-3.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 whitespace-nowrap shrink-0"
                >
                  Proceed to Subsidy Sync
                </button>
              )}
            </>
          ) : isSupervisorReview && doc ? (
            <>
              <button
                type="button"
                onClick={() => setShowSupervisorModal('Correction')}
                className="py-1.5 px-3 bg-amber-500 text-black font-semibold rounded-lg hover:bg-amber-600 text-xs whitespace-nowrap shrink-0"
              >
                Request Correction
              </button>
              <button
                type="button"
                onClick={() => setShowSupervisorModal('Denied')}
                className="py-1.5 px-3 bg-rose-600 text-white font-semibold rounded-lg hover:bg-rose-700 text-xs whitespace-nowrap shrink-0"
              >
                Deny
              </button>
              <button
                type="button"
                onClick={() => setShowSupervisorModal('Approved')}
                className="py-1.5 px-3 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 text-xs whitespace-nowrap shrink-0"
              >
                Approve
              </button>
            </>
          ) : (
            <>
              {onFileCreated && (
                <button
                  type="button"
                  onClick={handleFileCreation}
                  className="py-1.5 px-3.5 bg-slate-700 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Save to File Manager
                </button>
              )}
              {canSubmitToCompliance ? (
                <button
                  type="button"
                  onClick={handleSubmitToComplianceClick}
                  className="py-1.5 px-4 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 whitespace-nowrap shrink-0 shadow-sm"
                >
                  {hasPriorComplianceSubmission
                    ? 'Overwrite & Resubmit Packet'
                    : isNeedsCorrections
                    ? 'Resubmit to Compliance Review'
                    : 'Submit to Compliance Review'}
                </button>
              ) : isApproved ? (
                <span className="py-1.5 px-4 bg-emerald-600 text-white text-xs font-bold rounded-lg whitespace-nowrap shrink-0">
                  Compliance Approved
                </span>
              ) : isDenied ? (
                <span className="py-1.5 px-4 bg-red-600 text-white text-xs font-bold rounded-lg whitespace-nowrap shrink-0">
                  Compliance Reviewed Denied
                </span>
              ) : isInComplianceReview ? (
                <span className="py-1.5 px-4 bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold rounded-lg whitespace-nowrap shrink-0">
                  Submitted (Pending Checklist)
                </span>
              ) : isNeedsCorrections ? (
                <span className="py-1.5 px-4 bg-yellow-400 text-slate-950 border border-yellow-500 text-xs font-bold rounded-lg whitespace-nowrap shrink-0">
                  Reviewed Needs Corrections
                </span>
              ) : null}
            </>
          )}
        </div>
      </footer>

      {showSupervisorModal && (
        <SupervisorReviewModal action={showSupervisorModal} onClose={() => setShowSupervisorModal(null)} onSubmit={handleSupervisorSubmit} />
      )}
      {eSigModalOpen && (
        <DocumentESignaturePadModal
          documentTitle={`Tenant Income Certification - Unit ${ticData.unitNumber || 'N/A'}`}
          signerName={eSigTargetName}
          signerRole={eSigTargetRole}
          onClose={() => setESigModalOpen(false)}
          onSaveSignature={(signatureDataUrl) => {
            const todayStr = new Date().toLocaleDateString('en-US');
            const nextTic: LihtcTicFormData =
              eSigTargetRole === 'Property Manager / Owner Agent'
                ? {
                    ...ticData,
                    ownerSignatureUrl: signatureDataUrl,
                    authorizedRepName: agentOwnerRepLabel,
                    ownerSignatureDate: todayStr,
                  }
                : eSigTargetRole === 'Co-Tenant'
                ? {
                    ...ticData,
                    spouseSignatureUrl: signatureDataUrl,
                  }
                : {
                    ...ticData,
                    tenantSignatureUrl: signatureDataUrl,
                    needsClientSignature: false,
                    documentSignatures: {
                      ...(ticData.documentSignatures || {}),
                      tic_0059: signatureDataUrl,
                      consent_to_release: signatureDataUrl,
                    },
                    documentSignatureDates: {
                      ...(ticData.documentSignatureDates || {}),
                      tic_0059: todayStr,
                      consent_to_release: todayStr,
                    },
                  };
            setTicData(nextTic);
            setDraftTic(nextTic);
            if (onSaveTicData) {
              onSaveTicData(nextTic, profile?.id || profileId, doc?.id || docId || null);
            }
            setESigModalOpen(false);
            compileAndLoadPacket(true, buildPacketInputForTic(nextTic));
          }}
        />
      )}
    </div>
  );
};

export default PrintableTic;
