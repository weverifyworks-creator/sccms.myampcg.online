import React, { useMemo, useRef, useState } from 'react';
import SignaturePad, { Point } from './SignaturePad';
import PdfCanvasViewer from './PdfCanvasViewer';
import {
  ClientProgramProfile,
  CustomComplianceChecklistTemplate,
  GeneratedAttachmentDoc,
  LihtcTicFormData,
  ManagedFile,
} from '../types';
import {
  buildCertificationChecklistItems,
  buildPacketInputFromProfile,
  buildSignatureRequiredPdfDocuments,
  generateChecklistDocumentPreviewBytes,
  SignatureRequiredPdfDocument,
} from '../services/applicationPacketPdfService';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileSignature,
  FileText,
  Loader2,
  PenTool,
  X,
} from 'lucide-react';

interface DocumentsReviewSignaturePanelProps {
  clientName: string;
  clientEmail?: string;
  clientAddress?: string;
  clientFileNumber?: string;
  programLabel?: string;
  householdSize?: string | number;
  annualIncome?: string | number;
  totalAssets?: string | number;
  profile?: Partial<ClientProgramProfile> | null;
  ticData?: Partial<LihtcTicFormData> | null;
  generatedAttachments?: GeneratedAttachmentDoc[];
  managedFiles?: ManagedFile[];
  customChecklistItems?: CustomComplianceChecklistTemplate[];
  allowClientNotPresent?: boolean;
  isSubmitting?: boolean;
  signButtonLabel?: string;
  pendingButtonLabel?: string;
  onBack?: () => void;
  backLabel?: string;
  onPreviewPdf?: (
    filename: string,
    content: string | Uint8Array,
    meta?: { docKey?: string; fileId?: string }
  ) => void;
  onSignSubmit: (signatureDataUrl: string, signaturePaths: Point[][]) => Promise<void> | void;
  onSavePendingClientSignature?: () => Promise<void> | void;
}

const uint8ArrayToDataUrl = (bytes: Uint8Array): string => {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return `data:application/pdf;base64,${btoa(binary)}`;
};

const DocumentsReviewSignaturePanel: React.FC<DocumentsReviewSignaturePanelProps> = ({
  clientName,
  clientEmail = '',
  clientAddress = '',
  clientFileNumber,
  programLabel = '',
  householdSize = '1',
  annualIncome = '0',
  totalAssets = '0',
  profile = null,
  ticData = null,
  generatedAttachments,
  managedFiles,
  customChecklistItems,
  allowClientNotPresent = false,
  isSubmitting = false,
  signButtonLabel = 'Sign & Finalize Documents',
  pendingButtonLabel = 'Save & Submit (Needs Client Signatures)',
  onBack,
  backLabel = 'Back',
  onPreviewPdf,
  onSignSubmit,
  onSavePendingClientSignature,
}) => {
  const sigPad = useRef<{
    clear: () => void;
    isEmpty: () => boolean;
    toDataURL: () => string | null;
    getPaths: () => Point[][];
  }>(null);

  const [clientNotPresent, setClientNotPresent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [draftSignatureUrl, setDraftSignatureUrl] = useState<string | null>(null);
  const [showLegalTerms, setShowLegalTerms] = useState(false);
  const [loadingDocKey, setLoadingDocKey] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    filename: string;
    src: string | Uint8Array;
    signatureRole: string;
    isSigned: boolean;
  } | null>(null);

  const signaturePdfDocs = useMemo(
    () =>
      buildSignatureRequiredPdfDocuments({
        profile,
        clientName,
        clientEmail,
        clientAddress,
        clientFileNumber,
        programName: programLabel,
        householdSize,
        annualIncome,
        totalAssets,
        ticData,
        generatedAttachments,
        managedFiles,
        customChecklistItems,
      }),
    [
      profile,
      clientName,
      clientEmail,
      clientAddress,
      clientFileNumber,
      programLabel,
      householdSize,
      annualIncome,
      totalAssets,
      ticData,
      generatedAttachments,
      managedFiles,
      customChecklistItems,
    ]
  );

  const unsignedCount = useMemo(
    () => signaturePdfDocs.filter((d) => !d.isSigned).length,
    [signaturePdfDocs]
  );

  const handleClear = () => {
    sigPad.current?.clear();
    setDraftSignatureUrl(null);
    setErrorMsg(null);
  };

  const handleOpenPdfDoc = async (doc: SignatureRequiredPdfDocument) => {
    setErrorMsg(null);
    const hasDraftSig = Boolean(draftSignatureUrl && !clientNotPresent);

    if (doc.content?.trim() && !hasDraftSig) {
      if (onPreviewPdf) {
        onPreviewPdf(doc.filename, doc.content, { docKey: doc.key, fileId: doc.fileId });
        return;
      }
      setPreviewDoc({
        title: doc.title,
        filename: doc.filename,
        src: doc.content,
        signatureRole: doc.signatureRole,
        isSigned: doc.isSigned,
      });
      return;
    }

    setLoadingDocKey(doc.key);
    try {
      const baseProfile = profile || {};
      const resolvedTic = {
        ...((baseProfile.ticData || {}) as Partial<LihtcTicFormData>),
        ...(ticData || {}),
      };
      if (!resolvedTic.address && clientAddress) {
        resolvedTic.address = clientAddress;
      }
      const nextSigMap: Record<string, string> = {
        ...(baseProfile.documentSignatures || {}),
        ...(resolvedTic.documentSignatures || {}),
      };
      if (hasDraftSig && draftSignatureUrl) {
        doc.aliasKeys.forEach((k) => {
          nextSigMap[k] = draftSignatureUrl;
        });
        nextSigMap[doc.key] = draftSignatureUrl;
      }

      const syntheticProfile: ClientProgramProfile = {
        id: baseProfile.id || 'preview-sig-profile',
        clientFileNumber: baseProfile.clientFileNumber || clientFileNumber || 'PENDING',
        clientId: baseProfile.clientId || 'preview-client',
        clientName: baseProfile.clientName || clientName || 'Applicant',
        email: baseProfile.email || clientEmail || '',
        phone: baseProfile.phone || '',
        programId: baseProfile.programId || '',
        programName: baseProfile.programName || programLabel || 'HUD / LIHTC Housing Assistance',
        status: baseProfile.status || 'Pending/Applied',
        profileStatus: baseProfile.profileStatus || 'Pending',
        certificationDate: baseProfile.certificationDate,
        signatureDataUrl: hasDraftSig ? draftSignatureUrl || undefined : baseProfile.signatureDataUrl,
        allFormsSigned: hasDraftSig ? true : baseProfile.allFormsSigned,
        needsClientSignature: hasDraftSig ? false : baseProfile.needsClientSignature,
        documents: baseProfile.documents || {
          app: false,
          tic: false,
          qualificationDocs: false,
          consentToRelease: false,
          programGuidelines: false,
          acceptanceOfProgramRules: false,
        },
        ticData: {
          ...resolvedTic,
          householdSize: resolvedTic.householdSize ?? (Number(householdSize) || 1),
          annualIncome: resolvedTic.annualIncome ?? (Number(annualIncome) || 0),
          totalAssets: resolvedTic.totalAssets ?? (Number(totalAssets) || 0),
          tenantSignatureUrl: hasDraftSig
            ? draftSignatureUrl || undefined
            : resolvedTic.tenantSignatureUrl,
          documentSignatures: nextSigMap,
        },
        submitterInfo: baseProfile.submitterInfo,
        employmentInfo: baseProfile.employmentInfo,
        tosAgreement: baseProfile.tosAgreement,
        customChecklistItems: baseProfile.customChecklistItems,
        documentSignatures: nextSigMap,
        documentSignatureDates: baseProfile.documentSignatureDates,
      };

      const packetInput = buildPacketInputFromProfile(
        syntheticProfile,
        syntheticProfile.programName || 'HUD / LIHTC Housing Assistance',
        undefined,
        customChecklistItems
      );
      const checklist = buildCertificationChecklistItems(packetInput);
      const bytes = await generateChecklistDocumentPreviewBytes(doc.key, packetInput, checklist);

      if (onPreviewPdf) {
        onPreviewPdf(doc.filename, uint8ArrayToDataUrl(bytes), { docKey: doc.key, fileId: doc.fileId });
      } else {
        setPreviewDoc({
          title: doc.title,
          filename: doc.filename,
          src: bytes,
          signatureRole: doc.signatureRole,
          isSigned: doc.isSigned || hasDraftSig,
        });
      }
    } catch (err: any) {
      setErrorMsg(err?.message || `Unable to preview PDF for ${doc.title}.`);
    } finally {
      setLoadingDocKey(null);
    }
  };

  const handleDownloadPreview = () => {
    if (!previewDoc) return;
    const dataUrl =
      previewDoc.src instanceof Uint8Array
        ? uint8ArrayToDataUrl(previewDoc.src)
        : previewDoc.src.startsWith('data:')
        ? previewDoc.src
        : `data:application/pdf;base64,${previewDoc.src}`;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = previewDoc.filename || 'document.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleAction = async () => {
    setErrorMsg(null);
    if (allowClientNotPresent && clientNotPresent && onSavePendingClientSignature) {
      await onSavePendingClientSignature();
      return;
    }

    if (sigPad.current?.isEmpty()) {
      setErrorMsg(
        allowClientNotPresent
          ? 'Please provide a client signature below, or check "Client Not Present, to Sign" to save pending signature.'
          : 'Please provide a client signature below before finalizing.'
      );
      return;
    }

    const signatureDataUrl = sigPad.current?.toDataURL();
    const signaturePaths = sigPad.current?.getPaths() || [];
    if (!signatureDataUrl) {
      setErrorMsg('Unable to capture signature image. Please draw your signature again.');
      return;
    }

    await onSignSubmit(signatureDataUrl, signaturePaths);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Top Instruction Banner */}
      <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-lg text-sm text-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="flex items-center gap-2 text-slate-900">
            <FileSignature className="w-4 h-4 text-amber-600 shrink-0" />
            <span>PDF Documents Requiring Client Signature</span>
          </strong>
          <span
            className={`px-2 py-0.5 rounded border text-[11px] font-semibold font-mono tabular-nums inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              unsignedCount === 0
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-amber-50 text-amber-900 border-amber-300'
            }`}
          >
            {unsignedCount === 0 ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>All {signaturePdfDocs.length} PDFs Signed</span>
              </>
            ) : (
              <>
                <PenTool className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>
                  {unsignedCount} of {signaturePdfDocs.length} PDFs Require Signature
                </span>
              </>
            )}
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
          Review every PDF document below requiring a client signature. Preview any PDF prior to signing, then capture the client signature below to stamp and execute all required forms. Reference:{' '}
          <a
            href="https://www.hud.gov/hudclips/handbooks/housing"
            target="_blank"
            rel="noreferrer"
            className="underline text-blue-700 font-semibold"
          >
            HUD Housing Handbooks
          </a>{' '}
          and{' '}
          <a
            href="https://www.hud.gov/hudclips"
            target="_blank"
            rel="noreferrer"
            className="underline text-blue-700 font-semibold"
          >
            HUD Clips
          </a>
          .
        </p>
      </div>

      {/* All PDF Documents Requiring a Signature with Signature Indicator */}
      <div className="border border-slate-200 rounded-lg bg-white overflow-hidden">
        <div className="px-3.5 py-2 bg-slate-100/80 border-b border-slate-200 flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
            Required Packet PDFs ({signaturePdfDocs.length})
          </span>
          <span className="text-[11px] text-slate-500">
            Signature indicator updates live once client signature is applied
          </span>
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-slate-200">
          {signaturePdfDocs.map((doc) => {
            const isLoadingThis = loadingDocKey === doc.key;
            const willApplyDraft = !doc.isSigned && Boolean(draftSignatureUrl) && !clientNotPresent;

            return (
              <div
                key={doc.key}
                className={`px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors ${
                  doc.isSigned
                    ? 'bg-emerald-50/20 hover:bg-emerald-50/40'
                    : willApplyDraft
                    ? 'bg-blue-50/30 hover:bg-blue-50/50'
                    : 'bg-white hover:bg-slate-50/80'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <span className="font-mono text-[11px] font-semibold text-slate-400 tabular-nums pt-0.5 w-5 shrink-0">
                    #{doc.order}
                  </span>
                  <div className="p-1.5 rounded border border-slate-200 bg-slate-50 text-rose-600 shrink-0 mt-0.5">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-900 leading-snug">
                        {doc.title}
                      </span>
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-600 shrink-0">
                        PDF
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-mono truncate max-w-[260px]" title={doc.filename}>
                        {doc.filename}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-600">{doc.signatureRole}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 shrink-0 pl-7 sm:pl-0">
                  {/* Explicit Signature Indicator */}
                  {doc.isSigned ? (
                    <span
                      className="px-2 py-1 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      title={doc.signatureDate ? `Client signed on ${doc.signatureDate}` : 'Client signed'}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Signed</span>
                      {doc.signatureDate && (
                        <span className="font-mono text-[10px] tabular-nums text-emerald-700">
                          · {doc.signatureDate}
                        </span>
                      )}
                    </span>
                  ) : willApplyDraft ? (
                    <span
                      className="px-2 py-1 rounded border border-blue-300 bg-blue-50 text-blue-900 text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      title="Client signature captured below and ready to apply to this PDF"
                    >
                      <FileSignature className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                      <span>Signature Ready</span>
                    </span>
                  ) : (
                    <span
                      className="px-2 py-1 rounded border border-amber-300 bg-amber-50 text-amber-900 text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      title="Client signature required on this PDF document"
                    >
                      <PenTool className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                      <span>Signature Required</span>
                    </span>
                  )}

                  <button
                    type="button"
                    disabled={Boolean(loadingDocKey)}
                    onClick={() => handleOpenPdfDoc(doc)}
                    className="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-50 transition-colors"
                    title={`Preview ${doc.filename}`}
                  >
                    {isLoadingThis ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                    ) : (
                      <Eye className="w-3.5 h-3.5 text-blue-600" />
                    )}
                    <span>{isLoadingThis ? 'Loading...' : 'View PDF'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Collapsible Full Statutory Clauses & Text Reference */}
      <div className="border border-slate-200 rounded-lg bg-slate-50/70 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowLegalTerms((prev) => !prev)}
          className="w-full px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 hover:bg-slate-100/80 transition-colors"
        >
          <span>
            Review Full Text Disclosures (L-30 Application, Medical Release, Program Guidelines &amp; Rules)
          </span>
          {showLegalTerms ? (
            <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          )}
        </button>

        {showLegalTerms && (
          <div className="border-t border-slate-200 h-56 overflow-y-auto bg-gray-50 p-3.5 text-xs font-mono space-y-3">
            <div className="bg-white p-3.5 border border-slate-200 rounded space-y-1">
              <h4 className="font-bold text-sm mb-2 uppercase border-b pb-1 text-slate-900">
                Assistance Program Application (Pre-filled L-30 equivalent)
              </h4>
              <p>
                <strong>Applicant Name:</strong> {clientName || 'Pending'}
              </p>
              <p>
                <strong>Email Address:</strong> {clientEmail || 'Pending'}
              </p>
              <p>
                <strong>Program ID / Assignment:</strong> {programLabel || 'Selected Housing Program'}
              </p>
              <p className="tabular-nums">
                <strong>Household Size:</strong> {householdSize}
              </p>
              <p className="tabular-nums">
                <strong>Annual Income:</strong> ${Number(annualIncome || 0).toLocaleString()}
              </p>
              <p className="tabular-nums">
                <strong>Total Assets:</strong> ${Number(totalAssets || 0).toLocaleString()}
              </p>
              <p className="mt-2 italic text-gray-500">
                I certify that the information provided above is true and complete to the best of my knowledge.
              </p>
              <a
                href="https://www.dshs.texas.gov/sites/default/files/rls/nursing/forms/L-30.pdf"
                target="_blank"
                rel="noreferrer"
                className="text-blue-600 underline mt-2 inline-block"
              >
                View L-30 Reference
              </a>
            </div>

            <div className="bg-white p-3.5 border border-slate-200 rounded space-y-1.5">
              <h4 className="font-bold text-sm mb-2 uppercase border-b pb-1 text-slate-900">
                Consent to Release Confidential Medical Information
              </h4>
              <p>
                <strong>Applicant Name:</strong> {clientName || 'Pending'}
              </p>
              <p>
                <strong>Address:</strong> {clientAddress || 'Address Not Provided'}
              </p>
              <p className="mt-2">
                I hereby authorize AMPCG Housing Assistance &amp; Administrative Compliance Department to release and verify relevant housing, medical, financial, legal, and educational information.
              </p>
              <p className="mt-2">
                I understand that: 1) I may revoke this authorization in writing by contacting the DSHS office or program that obtained the authorization; 2) this authorization will not affect treatment, payment, enrollment, or eligibility for benefits; and 3) information disclosed as a result of this authorization could be subject to re-disclosure as authorized by law.
              </p>
              <p className="mt-2 uppercase">
                EXPIRATION DATE: This authorization will expire one year from signature date unless stated otherwise.
              </p>
              <p className="mt-2">
                This form [x] was read by me [ ] was read to me and I understand its meaning. All the blanks were filled in before the form was signed.
              </p>
              <h5 className="font-bold text-xs mt-3 mb-1">PRIVACY NOTIFICATION</h5>
              <p className="text-xs text-gray-600">
                With few exceptions, you have the right to request and be informed about information that is collected about you (Reference: Government Code, Section 552.021, 552.023, 559.003 and 559.004).
              </p>
            </div>

            <div className="bg-white p-3.5 border border-slate-200 rounded space-y-1">
              <h4 className="font-bold text-sm mb-2 uppercase border-b pb-1 text-slate-900">
                Program Guidelines
              </h4>
              <p>
                By signing below, the applicant acknowledges receipt of the program guidelines, which outline the rules, regulations, and compliance requirements as stipulated by HUD guidelines.
              </p>
              <p className="mt-2">
                Failure to comply with program guidelines may result in termination of assistance.
              </p>
            </div>

            <div className="bg-white p-3.5 border border-emerald-200 rounded space-y-1.5">
              <h4 className="font-bold text-sm mb-2 uppercase border-b border-emerald-100 pb-1 text-emerald-950">
                Acceptance of Program Rules &amp; Occupancy Obligations
              </h4>
              <p>
                I formally accept and agree to abide by all AMPCG, HUD, and LIHTC Program Rules, including truthful reporting of all household income, assets, and student status changes within 14 calendar days, timely annual/interim recertification, NSPIRE/HQS inspection cooperation, and prohibited unauthorized occupancy.
              </p>
              <p className="mt-1 text-emerald-800 font-semibold">
                By signing below, I execute and accept the Acceptance of Program Rules agreement (18 U.S.C. &sect;1001 &amp; TOS.ampcg.online).
              </p>
            </div>
          </div>
        )}
      </div>

      {allowClientNotPresent && (
        <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg space-y-2">
          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={clientNotPresent}
              onChange={(e) => {
                setClientNotPresent(e.target.checked);
                setErrorMsg(null);
              }}
              className="w-4 h-4 rounded border-amber-500 text-amber-600 focus:ring-amber-500 cursor-pointer accent-amber-600"
            />
            <span className="text-sm font-bold text-amber-950">Client Not Present, to Sign</span>
          </label>
          {clientNotPresent && (
            <p className="text-xs text-amber-900 pl-6 leading-relaxed">
              Saving without a client signature will submit this intake with a{' '}
              <strong>Needs Client Signatures</strong> notification next to the client&apos;s status and on the Required Document Checklist. Selecting that notification later will reopen this screen with all {signaturePdfDocs.length} PDF documents for client signature.
            </p>
          )}
        </div>
      )}

      {!clientNotPresent && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <label className="font-semibold text-sm text-gray-800">
              Client Signature (Applies across all {signaturePdfDocs.length} required PDFs)
            </label>
            <button
              type="button"
              onClick={handleClear}
              className="text-xs text-red-600 font-semibold hover:underline"
            >
              Clear Signature
            </button>
          </div>
          <div className="border-2 border-dashed border-gray-400 rounded-lg bg-white relative">
            <div className="w-full h-36">
              <SignaturePad
                ref={sigPad}
                onEnd={(dataUrl) => {
                  setDraftSignatureUrl(dataUrl);
                  setErrorMsg(null);
                }}
                onClear={() => setDraftSignatureUrl(null)}
              />
            </div>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2 justify-end mt-1 pt-3 border-t border-slate-200">
        {onBack && (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onBack}
            className="px-4 py-2 bg-gray-200 text-gray-800 font-semibold text-sm rounded-lg transition-colors hover:bg-gray-300 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {backLabel}
          </button>
        )}
        <button
          type="button"
          disabled={isSubmitting}
          onClick={handleAction}
          className={`px-4 py-2 text-white font-bold text-sm rounded-lg transition-colors shadow inline-flex items-center gap-2 disabled:opacity-50 whitespace-nowrap shrink-0 ${
            clientNotPresent
              ? 'bg-amber-600 hover:bg-amber-700'
              : 'bg-emerald-600 hover:bg-emerald-700'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            {isSubmitting
              ? 'Saving...'
              : clientNotPresent
              ? pendingButtonLabel
              : signButtonLabel}
          </span>
        </button>
      </div>

      {/* Inline Self-Contained PDF Preview Modal for Inspecting Signature-Requiring PDFs */}
      {previewDoc && (
        <div className="fixed inset-0 bg-slate-950/75 flex items-center justify-center p-4 z-[4500]">
          <div className="bg-white border border-slate-300 rounded-xl shadow-2xl w-full max-w-4xl h-[86vh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="min-w-0 flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-rose-400 shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold truncate">{previewDoc.title}</h4>
                    <span
                      className={`px-2 py-0.5 rounded border text-[10px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                        previewDoc.isSigned
                          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                          : 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                      }`}
                    >
                      {previewDoc.isSigned ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Signed</span>
                        </>
                      ) : (
                        <>
                          <PenTool className="w-3 h-3" />
                          <span>Signature Required</span>
                        </>
                      )}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-300 truncate">
                    {previewDoc.filename} · {previewDoc.signatureRole}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadPreview}
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-md"
                  aria-label="Close PDF preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-hidden bg-slate-100">
              <PdfCanvasViewer src={previewDoc.src} title={previewDoc.filename} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentsReviewSignaturePanel;
