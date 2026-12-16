import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { ActiveProgram, ClientProgramProfile, User, Lead, ManagedFile, WorkflowItem, OutgoingVerificationData, VerificationTracker, GeneratedAttachmentDoc, LihtcDocument, CustomComplianceChecklistTemplate, CreditCheckRecord } from '../types';
import { Search, UserCircle, FileText, CalendarDays, CheckCircle, Clock, Lock, ClipboardList, Link2, Copy, Check, Send, RefreshCw, Play, XCircle, UserCheck, ExternalLink, Mail, Download, Eye, Briefcase, Trash2, FileSignature, AlertTriangle, PenTool, Plus } from 'lucide-react';
import { generateChecklistDocumentDataUrl, compileApplicationPacket, buildPacketInputFromProfile } from '../services/applicationPacketPdfService';
import { generateConsentPdf } from '../services/consentPdfService';
import DocumentESignaturePadModal from './DocumentESignaturePadModal';
import PdfCanvasViewer from './PdfCanvasViewer';
import DocumentsReviewSignaturePanel from './DocumentsReviewSignaturePanel';
import StripeCreditCheckWidget from './StripeCreditCheckWidget';
import { Point } from './SignaturePad';
import * as emailService from '../services/emailService';

interface Props {
    initialProfileId?: string;
    activePrograms: ActiveProgram[];
    clientProfiles: ClientProgramProfile[];
    onUpdateState: (key: string, value: any) => void;
    leads: Lead[];
    currentUser: User;
    emailServiceEndpoint?: string;
    managedFiles?: ManagedFile[];
    workflowItems?: WorkflowItem[];
    lihtcDocuments?: LihtcDocument[];
    customChecklistItems?: CustomComplianceChecklistTemplate[];
    onGenerateTic?: (profile: ClientProgramProfile) => void;
    onSubmitFile?: (profile: ClientProgramProfile) => void;
    onSubmitToComplianceReview?: (profile: ClientProgramProfile) => void;
    onOpenFile?: (file: ManagedFile) => void;
    onComposeWithAttachment?: (blob: Blob, filename: string, subject: string, body: string, to: string) => void;
}

const ActiveProgramsDashboard: React.FC<Props> = ({ initialProfileId, activePrograms = [], clientProfiles = [], onUpdateState, leads = [], currentUser, emailServiceEndpoint, managedFiles = [], workflowItems = [], lihtcDocuments = [], customChecklistItems = [], onGenerateTic, onSubmitFile, onSubmitToComplianceReview, onOpenFile, onComposeWithAttachment }) => {
    const [activeTab, setActiveTab] = useState<'waitlist' | 'programs' | 'intake' | 'profiles' | 'reviewed' | 'settings'>(initialProfileId ? 'profiles' : 'waitlist');
    const [isSettingsUnlocked, setIsSettingsUnlocked] = useState(false);
    const [pinInput, setPinInput] = useState('');
    const [pinError, setPinError] = useState('');

    // Applications / Waitlist State (External 0059 TIC Submissions)
    const [waitlistApps, setWaitlistApps] = useState<ClientProgramProfile[]>([]);
    const [isLoadingWaitlist, setIsLoadingWaitlist] = useState(false);
    const [waitlistFilter, setWaitlistFilter] = useState<'Submitted New Application' | 'Application Review' | 'Cancelled' | 'ALL'>('Submitted New Application');
    const [waitlistSearch, setWaitlistSearch] = useState('');
    const [selectedWaitlistId, setSelectedWaitlistId] = useState<string | null>(null);
    const [waitlistActionBusyId, setWaitlistActionBusyId] = useState<string | null>(null);
    const [waitlistFeedback, setWaitlistFeedback] = useState<{ type: 'success' | 'error'; message: string; profileId?: string } | null>(null);
    const [cancelWaitlistModal, setCancelWaitlistModal] = useState<{ app: ClientProgramProfile; reason: string } | null>(null);
    const [linkCopied, setLinkCopied] = useState(false);
    const [showEmailLinkBox, setShowEmailLinkBox] = useState(false);
    const [emailLinkRecipient, setEmailLinkRecipient] = useState('');
    const [emailLinkClientName, setEmailLinkClientName] = useState('');
    const [isSendingLinkEmail, setIsSendingLinkEmail] = useState(false);

    // New Program Form State
    const [newProgram, setNewProgram] = useState<Partial<ActiveProgram>>({
        isVendor: false,
        hasCustomApp: false,
    });

    // Intake Form State
    const [intakeLeadId, setIntakeLeadId] = useState('');
    const [intakeProgramId, setIntakeProgramId] = useState('');

    // Search and Profile View State
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedProfileId, setSelectedProfileId] = useState<string | null>(initialProfileId || null);
    const [generatingDocKey, setGeneratingDocKey] = useState<string | null>(null);

    const clientProfilesRef = useRef(clientProfiles);
    clientProfilesRef.current = clientProfiles;
    const managedFilesRef = useRef(managedFiles);
    managedFilesRef.current = managedFiles;
    const workflowItemsRef = useRef(workflowItems);
    workflowItemsRef.current = workflowItems;
    const waitlistAppsRef = useRef(waitlistApps);
    waitlistAppsRef.current = waitlistApps;
    const lastSanitizedOpenIdRef = useRef<string | null>(null);
    
    // E-Signature Pad Modal state
    const [eSigModalOpen, setESigModalOpen] = useState(false);
    const [eSigDocName, setESigDocName] = useState('Client Program Consent & Agreement');
    const [selectedDocToGenerate, setSelectedDocToGenerate] = useState<string>('income_verif');
    const [clientSignModalProfile, setClientSignModalProfile] = useState<ClientProgramProfile | null>(null);
    const [isSavingClientSignature, setIsSavingClientSignature] = useState(false);
    const [submitFeedback, setSubmitFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

    // Application-specific compliance checklist builder state (scoped strictly to selectedProfile)
    const [showAppSpecificAddForm, setShowAppSpecificAddForm] = useState(false);
    const [appItemTitle, setAppItemTitle] = useState('');
    const [appItemCategory, setAppItemCategory] = useState('Application-Specific Compliance Requirement');
    const [appItemDesc, setAppItemDesc] = useState('');
    const [appItemRequired, setAppItemRequired] = useState(true);
    
    // Recipient Details Modal & PDF Preview Viewer states
    const [editRecipientModal, setEditRecipientModal] = useState<{
        profileId: string;
        trackerId: string;
        recipientName: string;
        recipientEmail: string;
        docTitle: string;
    } | null>(null);

    const [pdfViewerModal, setPdfViewerModal] = useState<{
        name: string;
        blobUrl: string;
        content: string;
        profileId?: string;
        fileId?: string;
    } | null>(null);

    const [deleteConfirmModal, setDeleteConfirmModal] = useState<{
        profileId: string;
        trackerId: string;
        docTitle: string;
    } | null>(null);

    const [deleteDocModal, setDeleteDocModal] = useState<{
        profileId: string;
        fileId: string;
        fileName: string;
        docKey?: string;
        trackerId?: string;
    } | null>(null);

    const pdfBlobUrlRef = useRef<string | null>(null);

    const closePdfViewerModal = useCallback(() => {
        if (pdfBlobUrlRef.current) {
            try { URL.revokeObjectURL(pdfBlobUrlRef.current); } catch {}
            pdfBlobUrlRef.current = null;
        }
        setPdfViewerModal(null);
    }, []);

    useEffect(() => {
        return () => {
            if (pdfBlobUrlRef.current) {
                try { URL.revokeObjectURL(pdfBlobUrlRef.current); } catch {}
                pdfBlobUrlRef.current = null;
            }
        };
    }, []);

    const handleViewPdf = (
        fileName: string,
        content: string,
        meta?: { profileId?: string; fileId?: string }
    ) => {
        try {
            if (!content || !content.trim()) {
                alert("Document content is empty or unavailable.");
                return;
            }
            if (pdfBlobUrlRef.current) {
                try { URL.revokeObjectURL(pdfBlobUrlRef.current); } catch {}
                pdfBlobUrlRef.current = null;
            }
            let blobUrl = '';
            if (content.startsWith('blob:') || content.startsWith('http')) {
                blobUrl = content;
            } else {
                let b64Data = content;
                if (content.includes('base64,')) {
                    b64Data = content.split('base64,')[1];
                }
                const cleanB64 = b64Data.replace(/[^A-Za-z0-9+/=]/g, '');
                const bstr = atob(cleanB64);
                let n = bstr.length;
                const u8arr = new Uint8Array(n);
                while (n--) {
                    u8arr[n] = bstr.charCodeAt(n);
                }
                const blob = new Blob([u8arr], { type: 'application/pdf' });
                blobUrl = URL.createObjectURL(blob);
                pdfBlobUrlRef.current = blobUrl;
            }

            setPdfViewerModal({
                name: fileName,
                blobUrl,
                content,
                profileId: meta?.profileId,
                fileId: meta?.fileId,
            });
        } catch (err) {
            console.error("Failed to render PDF preview", err);
            const a = document.createElement('a');
            a.href = content.startsWith('http') || content.startsWith('blob:') || content.startsWith('data:')
                ? content
                : `data:application/pdf;base64,${content}`;
            a.download = fileName;
            a.click();
        }
    };

    const handleViewTrackerPdf = async (tracker: VerificationTracker, profile: ClientProgramProfile) => {
        const file = resolveTrackerFile(tracker, profile);
        if (!file) {
            await handleGenerateDocument(profile, tracker.docType || 'income_verif');
            return;
        }
        handleViewPdf(file.name, file.content, { profileId: profile.id, fileId: file.id });
    };

    const handleSaveRecipientAndSend = (profileId: string, trackerId: string, newName: string, newEmail: string) => {
        if (!newEmail || !newEmail.trim()) {
            alert("Please enter a valid Recipient Email Address for auto-sending.");
            return;
        }
        const timestamp = new Date().toLocaleString();
        const updatedProfiles = clientProfiles.map(p => {
            if (p.id === profileId) {
                const updatedTrackers = (p.verificationTrackers || []).map(t => {
                    if (t.id === trackerId) {
                        return {
                            ...t,
                            recipientName: newName.trim() || 'Verifying Entity / Employer',
                            recipientEmail: newEmail.trim(),
                            status: 'Sent / Out for Verification' as const,
                            dateSent: timestamp,
                            notes: `Updated recipient to ${newName} (${newEmail}) and dispatched on ${timestamp}`
                        };
                    }
                    return t;
                });
                const logNote = `[${timestamp}] System: Verification recipient updated to '${newName}' (${newEmail}). Form auto-dispatched for verification.\n`;
                return {
                    ...p,
                    verificationTrackers: updatedTrackers,
                    notes: (p.notes || '') + logNote
                };
            }
            return p;
        });
        onUpdateState('clientProgramProfiles', updatedProfiles);

        if (workflowItems && onUpdateState) {
            let itemFound = false;
            const updatedWorkflow = workflowItems.map(w => {
                if (w.type === 'Outgoing Verification' && (w.formData as OutgoingVerificationData)?.trackerId === trackerId) {
                    itemFound = true;
                    return {
                        ...w,
                        notes: [
                            ...(w.notes || []),
                            {
                                timestamp: new Date().toISOString(),
                                authorName: currentUser.name || 'System',
                                note: `Recipient details updated to ${newName} (${newEmail}) and verification request dispatched.`
                            }
                        ],
                        formData: {
                            ...w.formData,
                            recipientName: newName.trim(),
                            recipientEmail: newEmail.trim(),
                            sendingDate: timestamp,
                            lifecycleStage: '1. Sent / Dispatched' as const
                        }
                    };
                }
                return w;
            });
            if (itemFound) {
                onUpdateState('workflowItems', updatedWorkflow);
            }
        }

        // Dispatch email with attached verification PDF if file exists
        const prof = clientProfiles.find(p => p.id === profileId);
        const tracker = prof?.verificationTrackers?.find(t => t.id === trackerId);
        const fileObj = managedFiles?.find(f => f.id === tracker?.fileId);
        if (fileObj && fileObj.content && newEmail) {
            const rawContent = fileObj.content;
            const base64Content = rawContent.includes('base64,') ? rawContent.split('base64,')[1] : (rawContent.includes(',') ? rawContent.split(',')[1] : rawContent);
            emailService.sendEmail(emailServiceEndpoint || '/api/email/send', {
                to: newEmail.trim(),
                replyTo: 'helpdesk@myampcg.online',
                bcc: 'helpdesk@myampcg.online',
                subject: `Employment & Income Verification Request: ${prof?.clientName || 'Applicant'} (File #${prof?.clientFileNumber || 'N/A'})`,
                body: `Dear ${newName.trim() || 'Verifying Official'},\n\nPlease find attached the official verification document for ${prof?.clientName || 'Applicant'} (File #: ${prof?.clientFileNumber || 'N/A'}).\n\nPlease complete and return to helpdesk@myampcg.online.\n\nThank you,\n${currentUser.name || 'AMPCG Support Team'}`,
                htmlBody: `
                    <div style="font-family: Arial, sans-serif; font-size: 14px; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
                        <div style="background-color: #0f172a; color: white; padding: 20px; text-align: center;">
                            <h2 style="margin: 0; font-size: 18px; font-weight: bold; color: #38bdf8;">OFFICIAL COMPLIANCE VERIFICATION TRANSMISSION</h2>
                            <p style="margin: 4px 0 0 0; font-size: 12px; color: #94a3b8;">AMP Housing &amp; Compliance Portal — Verification Request</p>
                        </div>
                        <div style="padding: 24px;">
                            <p style="margin-top: 0;">Dear <strong>${newName.trim() || 'Verifying Officer / HR Department'}</strong>,</p>
                            <p>An official verification document has been dispatched for <strong>${prof?.clientName || 'Applicant'}</strong> (Client File #${prof?.clientFileNumber || 'N/A'}).</p>
                            <div style="margin: 16px 0; padding: 16px; background-color: #f0f9ff; border-left: 4px solid #0284c7; border-radius: 6px;">
                                <p style="margin: 0 0 8px 0; font-weight: bold; color: #0369a1; font-size: 13px;">📄 Attached Verification Document: ${fileObj.name}</p>
                                <p style="margin: 0; font-size: 12px; color: #334155; line-height: 1.5;">
                                    Please review the attached PDF verification form, complete all required sections, and return the executed copy to <a href="mailto:helpdesk@myampcg.online" style="color: #0284c7; font-weight: bold;">helpdesk@myampcg.online</a> or reply directly to this email.
                                </p>
                            </div>
                        </div>
                        ${emailService.generateSignature(currentUser)}
                    </div>
                `,
                attachment: {
                    filename: fileObj.name,
                    content: base64Content,
                    mimeType: 'application/pdf'
                },
                attachments: [{
                    filename: fileObj.name,
                    content: base64Content,
                    mimeType: 'application/pdf'
                }]
            }).catch(e => console.warn("Email dispatch with attachment error:", e));
        }

        setEditRecipientModal(null);
        alert(`Recipient details updated to ${newName} (${newEmail}). Verification request auto-dispatched with PDF attachment! Workflow item updated.`);
    };
    
    const normalizeWaitlistStatus = (status?: string) => {
        if (status === 'Submitted *New Application*' || status === 'Submitted New Application') return 'Submitted New Application';
        if (status === '*Application Review*' || status === 'Application Review') return 'Application Review';
        return status || 'Submitted New Application';
    };

    const isPendingComplianceProfile = useCallback((profile?: ClientProgramProfile | null): boolean => {
        if (!profile) return false;
        const norm = normalizeWaitlistStatus(profile.status);
        return (
            profile.profileStatus === 'Pending' ||
            norm === 'Pending/Applied' ||
            norm === 'Submitted New Application' ||
            norm === 'Application Review' ||
            norm === 'Compliance Review' ||
            norm === 'Corrections Requested'
        );
    }, []);

    const resolveCoreDocFile = useCallback((profile: ClientProgramProfile, docKey: string): ManagedFile | undefined => {
        const files = managedFilesRef.current || managedFiles || [];
        let linkedId: string | undefined;
        if (docKey === 'app') linkedId = profile.documents?.applicationId;
        else if (docKey === 'tic') linkedId = profile.documents?.ticId;
        else if (docKey === 'consentToRelease') linkedId = profile.documents?.consentId;
        else if (docKey === 'qualificationDocs') linkedId = profile.documents?.qualificationDocsId;
        else if (docKey === 'programGuidelines') linkedId = profile.documents?.programGuidelinesId;
        else if (docKey === 'acceptanceOfProgramRules' || docKey === 'acceptance_of_program_rules') linkedId = profile.documents?.acceptanceOfProgramRulesId;
        else if (docKey === 'creditCheckVerification' || docKey === 'credit_check_verification') linkedId = profile.documents?.creditCheckVerificationId;
        else if (docKey.startsWith('custom_')) linkedId = profile.documents?.customChecklistDocs?.[docKey]?.fileId;

        if (linkedId) {
            const foundManaged = files.find(f => f.id === linkedId);
            if (foundManaged && foundManaged.content?.trim()) return foundManaged;
            const foundGen = (profile.generatedAttachments || []).find(a => a.id === linkedId);
            if (foundGen && foundGen.content?.trim()) {
                return {
                    id: foundGen.id,
                    name: foundGen.filename || `${foundGen.title}.pdf`,
                    type: foundGen.mimeType || 'application/pdf',
                    size: foundGen.size || 0,
                    content: foundGen.content,
                    parentId: null,
                    uploadDate: foundGen.uploadDate || profile.certificationDate,
                    signatureDate: foundGen.signatureDate || profile.certificationDate,
                };
            }
        }

        const keyAliases: Record<string, string[]> = {
            app: ['application_pdf', 'app', 'l30'],
            tic: ['tic_0059', 'tic'],
            qualificationDocs: ['qualification_docs', 'qualification', 'referral'],
            consentToRelease: ['consent_to_release', 'consent'],
            programGuidelines: ['program_guidelines', 'guidelines'],
            acceptanceOfProgramRules: ['acceptance_of_program_rules', 'acceptanceofprogramrules', 'program_rules'],
            creditCheckVerification: ['credit_check_verification', 'creditcheckverification', 'credit_check'],
        };
        const aliases = keyAliases[docKey] || [docKey];
        const matchedGen = (profile.generatedAttachments || []).find(a => {
            if (!a.content?.trim() || a.isCombinedPacket) return false;
            const k = (a.key || '').toLowerCase();
            if (k === 'cover_checklist' || k === 'combined_packet') return false;
            return aliases.some(alias => k === alias || k.includes(alias));
        });
        if (matchedGen) {
            return {
                id: matchedGen.id,
                name: matchedGen.filename || `${matchedGen.title}.pdf`,
                type: matchedGen.mimeType || 'application/pdf',
                size: matchedGen.size || 0,
                content: matchedGen.content,
                parentId: null,
                uploadDate: matchedGen.uploadDate || profile.certificationDate,
                signatureDate: matchedGen.signatureDate || profile.certificationDate,
            };
        }
        return undefined;
    }, [managedFiles]);

    const resolveTrackerFile = useCallback((tracker: VerificationTracker, profile: ClientProgramProfile): ManagedFile | undefined => {
        const files = managedFilesRef.current || managedFiles || [];
        if (tracker.fileId) {
            const matchedManaged = files.find(mf => mf.id === tracker.fileId);
            if (matchedManaged && matchedManaged.content?.trim()) return matchedManaged;
            const matchedGen = (profile.generatedAttachments || []).find(a => a.id === tracker.fileId);
            if (matchedGen && matchedGen.content?.trim()) {
                return {
                    id: matchedGen.id,
                    name: matchedGen.filename || `${matchedGen.title}.pdf`,
                    type: matchedGen.mimeType || 'application/pdf',
                    size: matchedGen.size || 0,
                    content: matchedGen.content,
                    parentId: null,
                    uploadDate: matchedGen.uploadDate || profile.certificationDate,
                    signatureDate: matchedGen.signatureDate || profile.certificationDate,
                };
            }
        }
        return undefined;
    }, [managedFiles]);

    const sanitizePendingChecklistProfile = useCallback((profile: ClientProgramProfile): ClientProgramProfile => {
        if (!isPendingComplianceProfile(profile)) return profile;
        const prevDocs = profile.documents || {
            app: false,
            tic: false,
            qualificationDocs: false,
            consentToRelease: false,
            programGuidelines: false,
            acceptanceOfProgramRules: false,
        };
        const coreKeys = ['app', 'tic', 'qualificationDocs', 'consentToRelease', 'programGuidelines', 'acceptanceOfProgramRules', 'creditCheckVerification'] as const;
        const nextDocs: ClientProgramProfile['documents'] = { ...prevDocs };
        let changed = false;

        coreKeys.forEach((key) => {
            const hasViewablePdf = Boolean(resolveCoreDocFile(profile, key)?.content?.trim());
            const nextVal = Boolean(prevDocs[key] && hasViewablePdf);
            if (Boolean(prevDocs[key]) !== nextVal) {
                nextDocs[key] = nextVal;
                changed = true;
            }
        });

        if (prevDocs.customChecklistDocs) {
            const nextCustomDocs = { ...prevDocs.customChecklistDocs };
            Object.keys(nextCustomDocs).forEach((ck) => {
                const entry = nextCustomDocs[ck];
                if (entry?.checked && !resolveCoreDocFile(profile, ck)?.content?.trim()) {
                    nextCustomDocs[ck] = { ...entry, checked: false };
                    changed = true;
                }
            });
            if (changed) nextDocs.customChecklistDocs = nextCustomDocs;
        }

        const nextTrackers = (profile.verificationTrackers || []).map((t) => {
            const hasTrackerPdf = Boolean(resolveTrackerFile(t, profile)?.content?.trim());
            if (t.status === 'Received & Verified' && !hasTrackerPdf) {
                changed = true;
                return {
                    ...t,
                    status: 'Pending Review' as const,
                    dateReceived: undefined,
                };
            }
            return t;
        });

        if (!changed) return profile;
        return {
            ...profile,
            documents: nextDocs,
            verificationTrackers: nextTrackers,
        };
    }, [isPendingComplianceProfile, resolveCoreDocFile, resolveTrackerFile]);

    const openClientProfile = useCallback((profileId: string | null, tab: 'details' | 'documents' | 'verifications' | 'notes' = 'details') => {
        if (!profileId) {
            setSelectedProfileId(null);
            return;
        }
        const currentProfiles = clientProfilesRef.current || [];
        const currentWaitlist = waitlistAppsRef.current || [];
        const target = currentProfiles.find(p => p.id === profileId) || currentWaitlist.find(w => w.id === profileId);

        if (target && isPendingComplianceProfile(target)) {
            const sanitized = sanitizePendingChecklistProfile(target);
            if (sanitized !== target) {
                if (currentProfiles.some(p => p.id === profileId)) {
                    onUpdateState('clientProgramProfiles', currentProfiles.map(p => (p.id === profileId ? sanitized : p)));
                }
                if (currentWaitlist.some(w => w.id === profileId)) {
                    setWaitlistApps(prev => prev.map(w => (w.id === profileId ? sanitized : w)));
                }
            }
        }
        setProfileTab(tab);
        setSelectedProfileId(profileId);
    }, [isPendingComplianceProfile, onUpdateState, sanitizePendingChecklistProfile]);

    useEffect(() => {
        if (initialProfileId) {
            setActiveTab('profiles');
            if (lastSanitizedOpenIdRef.current !== initialProfileId) {
                lastSanitizedOpenIdRef.current = initialProfileId;
                openClientProfile(initialProfileId, 'details');
            } else {
                setSelectedProfileId(initialProfileId);
            }
        }
    }, [initialProfileId, openClientProfile]);
    const [profileTab, setProfileTab] = useState<'details' | 'documents' | 'verifications' | 'notes'>('details');
    const [newNote, setNewNote] = useState('');

    const external0059Url = typeof window !== 'undefined' ? `${window.location.origin}/?apply=0059` : '/?apply=0059';

    const loadWaitlistApplications = useCallback(async () => {
        setIsLoadingWaitlist(true);
        try {
            const res = await fetch('/api/public/tic-applications');
            if (res.ok) {
                const data = await res.json();
                if (data.success && Array.isArray(data.applications)) {
                    setWaitlistApps(data.applications);
                }
            }
        } catch (err) {
            console.warn('Unable to load waitlist applications:', err);
        } finally {
            setIsLoadingWaitlist(false);
        }
    }, []);

    useEffect(() => {
        loadWaitlistApplications();
    }, [loadWaitlistApplications]);

    const mergedWaitlist = useMemo(() => {
        const byId = new Map<string, ClientProgramProfile>();
        (clientProfiles || []).forEach((cp) => {
            const norm = normalizeWaitlistStatus(cp.status);
            if (cp.submittedViaExternalLink || norm === 'Submitted New Application' || norm === 'Application Review' || norm === 'Cancelled') {
                byId.set(cp.id, { ...cp, status: norm as ClientProgramProfile['status'] });
            }
        });
        (waitlistApps || []).forEach((app) => {
            const existing = byId.get(app.id);
            const mergedDocs = {
                ...(app.documents || { app: false, tic: false, qualificationDocs: false, consentToRelease: false, programGuidelines: false, acceptanceOfProgramRules: false }),
                ...(existing?.documents || {}),
                tic: Boolean(existing?.documents?.tic || existing?.documents?.ticId || app.documents?.tic || app.documents?.ticId),
                ticId: existing?.documents?.ticId || app.documents?.ticId,
                acceptanceOfProgramRules: Boolean(existing?.documents?.acceptanceOfProgramRules || existing?.documents?.acceptanceOfProgramRulesId || app.documents?.acceptanceOfProgramRules || app.documents?.acceptanceOfProgramRulesId),
                acceptanceOfProgramRulesId: existing?.documents?.acceptanceOfProgramRulesId || app.documents?.acceptanceOfProgramRulesId,
                customChecklistDocs: {
                    ...(app.documents?.customChecklistDocs || {}),
                    ...(existing?.documents?.customChecklistDocs || {}),
                },
            };
            byId.set(app.id, {
                ...app,
                status: normalizeWaitlistStatus(app.status) as ClientProgramProfile['status'],
                documents: mergedDocs,
                ticData: existing?.ticData || app.ticData,
                generatedAttachments: existing?.generatedAttachments || app.generatedAttachments,
                certificationChecklist: existing?.certificationChecklist || app.certificationChecklist,
                combinedPacketFileId: existing?.combinedPacketFileId || app.combinedPacketFileId,
                complianceReviewMarginChecklist: existing?.complianceReviewMarginChecklist || app.complianceReviewMarginChecklist,
                complianceReviewDocumentNotes: existing?.complianceReviewDocumentNotes || app.complianceReviewDocumentNotes,
                complianceReviewNotes: existing?.complianceReviewNotes ?? app.complianceReviewNotes,
            });
        });
        return Array.from(byId.values()).sort((a, b) => {
            const da = new Date(a.submittedAt || a.certificationDate || 0).getTime();
            const db = new Date(b.submittedAt || b.certificationDate || 0).getTime();
            return db - da;
        });
    }, [clientProfiles, waitlistApps]);

    const waitlistCounts = useMemo(() => {
        let submitted = 0;
        let review = 0;
        let cancelled = 0;
        mergedWaitlist.forEach((app) => {
            const s = normalizeWaitlistStatus(app.status);
            if (s === 'Submitted New Application') submitted++;
            else if (s === 'Application Review') review++;
            else if (s === 'Cancelled') cancelled++;
        });
        return { submitted, review, cancelled, total: mergedWaitlist.length };
    }, [mergedWaitlist]);

    const filteredWaitlist = useMemo(() => {
        const term = waitlistSearch.trim().toLowerCase();
        return mergedWaitlist.filter((app) => {
            const s = normalizeWaitlistStatus(app.status);
            if (waitlistFilter !== 'ALL' && s !== waitlistFilter) return false;
            if (!term) return true;
            return (
                (app.clientName || '').toLowerCase().includes(term) ||
                (app.clientFileNumber || '').toLowerCase().includes(term) ||
                (app.email || '').toLowerCase().includes(term) ||
                (app.ticData?.propertyName || '').toLowerCase().includes(term) ||
                (app.ticData?.unitNumber || '').toLowerCase().includes(term)
            );
        });
    }, [mergedWaitlist, waitlistFilter, waitlistSearch]);

    const selectedWaitlistApp = useMemo(() => {
        if (!filteredWaitlist.length) return null;
        return filteredWaitlist.find((a) => a.id === selectedWaitlistId) || filteredWaitlist[0];
    }, [filteredWaitlist, selectedWaitlistId]);

    const syncApplicationToProfiles = (updatedApp: ClientProgramProfile) => {
        const attachments: GeneratedAttachmentDoc[] = Array.isArray(updatedApp.generatedAttachments)
            ? updatedApp.generatedAttachments
            : [];

        if (attachments.length > 0) {
            const existingManaged = managedFiles || [];
            const existingIds = new Set(existingManaged.map((f) => f.id));
            const toAdd: ManagedFile[] = attachments
                .filter((att) => att?.id && att?.content && !existingIds.has(att.id))
                .map((att) => ({
                    id: att.id,
                    name: att.filename || `${att.title}.pdf`,
                    type: att.mimeType || 'application/pdf',
                    size: att.size || Math.round((att.content.length * 3) / 4),
                    content: att.content,
                    parentId: null,
                    uploadDate: att.uploadDate || new Date().toLocaleDateString('en-US'),
                    signatureDate: att.signatureDate || updatedApp.certificationDate || new Date().toLocaleDateString('en-US'),
                }));
            if (toAdd.length > 0) {
                onUpdateState('managedFiles', [...toAdd, ...existingManaged]);
            }
        }

        const exists = (clientProfilesRef.current || []).some((p) => p.id === updatedApp.id);
        const rawNextProfiles = exists
            ? (clientProfilesRef.current || []).map((p) => {
                  if (p.id !== updatedApp.id) return p;
                  const mergedOtherIds = Array.from(
                      new Set([
                          ...(updatedApp.documents?.otherDocumentIds || []),
                          ...(attachments.map((a) => a.id)),
                          ...(p.documents?.otherDocumentIds || []),
                      ])
                  );
                  return {
                      ...p,
                      ...updatedApp,
                      documents: {
                          ...(updatedApp.documents || {}),
                          ...(p.documents || {}),
                          app: Boolean(p.documents?.app || updatedApp.documents?.app),
                          tic: Boolean(p.documents?.tic || updatedApp.documents?.tic),
                          qualificationDocs: Boolean(p.documents?.qualificationDocs || updatedApp.documents?.qualificationDocs),
                          consentToRelease: Boolean(p.documents?.consentToRelease || updatedApp.documents?.consentToRelease),
                          programGuidelines: Boolean(p.documents?.programGuidelines || updatedApp.documents?.programGuidelines),
                          acceptanceOfProgramRules: Boolean(p.documents?.acceptanceOfProgramRules || updatedApp.documents?.acceptanceOfProgramRules),
                          applicationId: p.documents?.applicationId || updatedApp.documents?.applicationId,
                          ticId: p.documents?.ticId || updatedApp.documents?.ticId,
                          consentId: p.documents?.consentId || updatedApp.documents?.consentId,
                          qualificationDocsId: p.documents?.qualificationDocsId || updatedApp.documents?.qualificationDocsId,
                          programGuidelinesId: p.documents?.programGuidelinesId || updatedApp.documents?.programGuidelinesId,
                          acceptanceOfProgramRulesId: p.documents?.acceptanceOfProgramRulesId || updatedApp.documents?.acceptanceOfProgramRulesId,
                          incomeId: p.documents?.incomeId || updatedApp.documents?.incomeId,
                          customChecklistDocs: {
                              ...(updatedApp.documents?.customChecklistDocs || {}),
                              ...(p.documents?.customChecklistDocs || {}),
                          },
                          otherDocumentIds: mergedOtherIds,
                      },
                  };
              })
            : [updatedApp, ...(clientProfilesRef.current || [])];
        const nextProfiles = rawNextProfiles.map(p => (p.id === updatedApp.id ? sanitizePendingChecklistProfile(p) : p));
        onUpdateState('clientProgramProfiles', nextProfiles);
    };

    const handleBeginApplicationReview = async (app: ClientProgramProfile) => {
        setWaitlistActionBusyId(app.id);
        setWaitlistFeedback(null);
        try {
            const res = await fetch(`/api/public/tic-applications/${encodeURIComponent(app.id)}/begin-review`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    agentName: currentUser.name,
                    agentEmpId: currentUser.empId,
                    agentEmail: currentUser.email || 'helpdesk@myampcg.online',
                    profile: app,
                }),
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error(data.error || 'Failed to begin application review.');
            }
            const updatedApp = sanitizePendingChecklistProfile(data.application as ClientProgramProfile);
            setWaitlistApps((prev) => {
                const hasItem = prev.some((item) => item.id === updatedApp.id);
                return hasItem ? prev.map((item) => (item.id === updatedApp.id ? updatedApp : item)) : [updatedApp, ...prev];
            });
            syncApplicationToProfiles(updatedApp);
            setSelectedWaitlistId(updatedApp.id);
            setWaitlistFeedback({
                type: 'success',
                message: `${updatedApp.clientName} (${updatedApp.clientFileNumber}) is now in "Application Review" assigned to ${updatedApp.reviewedByAgentName} (${updatedApp.reviewedByAgentEmpId}).`,
                profileId: updatedApp.id,
            });
        } catch (err: any) {
            setWaitlistFeedback({
                type: 'error',
                message: err?.message || 'Unable to start application review.',
            });
        } finally {
            setWaitlistActionBusyId(null);
        }
    };

    const handleConfirmCancelApplication = async () => {
        if (!cancelWaitlistModal) return;
        const { app, reason } = cancelWaitlistModal;
        setWaitlistActionBusyId(app.id);
        setWaitlistFeedback(null);
        try {
            const res = await fetch(`/api/public/tic-applications/${encodeURIComponent(app.id)}/cancel`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    agentName: currentUser.name,
                    agentEmpId: currentUser.empId,
                    agentEmail: currentUser.email || 'helpdesk@myampcg.online',
                    reason: reason.trim(),
                    profile: app,
                }),
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error(data.error || 'Failed to cancel application.');
            }
            const updatedApp: ClientProgramProfile = data.application;
            setWaitlistApps((prev) => {
                const hasItem = prev.some((item) => item.id === updatedApp.id);
                return hasItem ? prev.map((item) => (item.id === updatedApp.id ? updatedApp : item)) : [updatedApp, ...prev];
            });
            syncApplicationToProfiles(updatedApp);
            setCancelWaitlistModal(null);
            setSelectedWaitlistId(updatedApp.id);
            setWaitlistFeedback({
                type: 'success',
                message: `Application ${updatedApp.clientFileNumber} (${updatedApp.clientName}) has been cancelled and archived.`,
                profileId: updatedApp.id,
            });
        } catch (err: any) {
            setWaitlistFeedback({
                type: 'error',
                message: err?.message || 'Unable to cancel application.',
            });
        } finally {
            setWaitlistActionBusyId(null);
        }
    };

    const handleCopy0059Link = () => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(external0059Url).catch(() => {});
        }
        setLinkCopied(true);
        setTimeout(() => setLinkCopied(false), 2500);
    };

    const handleDispatch0059LinkEmail = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!emailLinkRecipient.trim()) return;
        setIsSendingLinkEmail(true);
        setWaitlistFeedback(null);
        const clientLabel = emailLinkClientName.trim() || 'Applicant';
        try {
            const res = await emailService.sendEmail(emailServiceEndpoint || '/api/email/send', {
                to: emailLinkRecipient.trim(),
                replyTo: 'helpdesk@myampcg.online',
                bcc: 'helpdesk@myampcg.online',
                subject: 'Action Required: Complete Form 0059 Tenant Income Certification Application',
                body: `Dear ${clientLabel},\n\nPlease complete your Form 0059 Tenant Income Certification application using our secure online client portal link:\n\n${external0059Url}\n\nOnce submitted, you will receive an automatic confirmation email and your application will enter our Applications / Waitlist queue for agent review.\n\nIf you have any questions, contact helpdesk@myampcg.online.\n\nThank you,\n${currentUser.name || 'AMPCG Compliance Team'}`,
                htmlBody: `
                    <div style="font-family: Arial, sans-serif; font-size: 14px; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden; background-color: #ffffff;">
                        <div style="background-color: #0f172a; color: #ffffff; padding: 20px 24px;">
                            <h2 style="margin: 0; font-size: 18px;">0059 Tenant Income Certification Application</h2>
                            <p style="margin: 4px 0 0 0; font-size: 12px; color: #94a3b8;">AMPCG Housing Compliance Portal</p>
                        </div>
                        <div style="padding: 24px;">
                            <p style="margin-top: 0;">Dear <strong>${clientLabel}</strong>,</p>
                            <p>Please complete and sign your <strong>Form 0059 Tenant Income Certification</strong> online using the link below:</p>
                            <div style="margin: 18px 0; text-align: center;">
                                <a href="${external0059Url}" style="display: inline-block; background-color: #2563eb; color: #ffffff; font-weight: bold; text-decoration: none; padding: 12px 24px; border-radius: 8px;">Open 0059 TIC Application</a>
                            </div>
                            <p style="font-size: 12px; color: #475569; word-break: break-all;">Direct Link: <a href="${external0059Url}">${external0059Url}</a></p>
                            <p style="font-size: 12px; color: #475569;">Upon submission, you will receive an automatic confirmation email from <strong>helpdesk@myampcg.online</strong>.</p>
                        </div>
                        ${emailService.generateSignature(currentUser)}
                    </div>
                `,
            });
            if (res.success) {
                setWaitlistFeedback({
                    type: 'success',
                    message: `0059 TIC application link sent to ${emailLinkRecipient.trim()}.`,
                });
                setEmailLinkRecipient('');
                setEmailLinkClientName('');
                setShowEmailLinkBox(false);
            } else {
                throw new Error(res.message || 'Email dispatch failed.');
            }
        } catch (err: any) {
            setWaitlistFeedback({
                type: 'error',
                message: err?.message || 'Unable to send 0059 TIC link email.',
            });
        } finally {
            setIsSendingLinkEmail(false);
        }
    };

    const handleAddProgram = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newProgram.name) return;
        const program: ActiveProgram = {
            id: `prog-${Date.now()}`,
            name: newProgram.name,
            awardAmount: newProgram.awardAmount || '',
            contactPerson: newProgram.contactPerson || '',
            requirements: newProgram.requirements || '',
            samGovLink: newProgram.samGovLink || '',
            hudGovLink: newProgram.hudGovLink || '',
            exchangeLink: newProgram.exchangeLink || '',
            hasCustomApp: newProgram.hasCustomApp || false,
            customAppUrl: newProgram.customAppUrl || '',
            isVendor: newProgram.isVendor || false,
        };
        onUpdateState('activePrograms', [...(activePrograms || []), program]);
        setNewProgram({ isVendor: false, hasCustomApp: false });
    };

    const handleProcessIntake = (e: React.FormEvent) => {
        e.preventDefault();
        if (!intakeLeadId || !intakeProgramId) return;

        const lead = leads.find(l => l.id === intakeLeadId);
        const program = activePrograms.find(p => p.id === intakeProgramId);
        if (!lead || !program) return;

        const newProfile: ClientProgramProfile = {
            id: `cp-${Date.now()}`,
            clientFileNumber: `FILE-${Math.floor(1000 + Math.random() * 9000)}`,
            clientId: lead.id,
            clientName: lead.fullName,
            email: lead.email,
            programId: program.id,
            status: 'Pending/Applied',
            profileStatus: 'Pending',
            documents: {
                app: false,
                tic: false,
                qualificationDocs: false,
                consentToRelease: false,
                programGuidelines: false,
            }
        };

        onUpdateState('clientProgramProfiles', [...(clientProfiles || []), newProfile]);
        alert(`Intake process started for ${lead.fullName}. File #: ${newProfile.clientFileNumber}`);
        setIntakeLeadId('');
        setIntakeProgramId('');
        setActiveTab('profiles');
    };

    
    
    const handleGenerateDocument = async (profile: ClientProgramProfile, type: string) => {
        setGeneratingDocKey(type);
        try {
            const normalizedKey =
                type === 'consent'
                    ? 'consentToRelease'
                    : type === 'acceptance_of_program_rules'
                    ? 'acceptanceOfProgramRules'
                    : type === 'credit_check_verification'
                    ? 'creditCheckVerification'
                    : type;
            const coreKeys = ['app', 'tic', 'qualificationDocs', 'consentToRelease', 'programGuidelines', 'acceptanceOfProgramRules', 'creditCheckVerification'];
            if (coreKeys.includes(normalizedKey)) {
                await handleUpdateDocStatus(profile.id, normalizedKey as keyof ClientProgramProfile['documents'], true);
                return;
            }
            const matchedCustom = [...(customChecklistItems || []), ...(profile.customChecklistItems || [])].find(c => c.key === type);
            if (matchedCustom) {
                await handleToggleCustomChecklistDoc(profile.id, matchedCustom, true);
                return;
            }

            const assignedProgName = activePrograms.find(p => p.id === profile.programId)?.name || 'HUD / LIHTC Housing Assistance';
            const todayStr = new Date().toLocaleDateString('en-US');
            const timestamp = new Date().toLocaleString();
            const isAffidavit =
                type === 'zero_income_affidavit' ||
                type === 'student_status_affidavit' ||
                type === 'self_employment_affidavit' ||
                type === 'motion' ||
                type === 'legal_motion';

            const isThirdPartyVerif = type === 'income_verif' || type === 'asset_verif';
            const recName = isThirdPartyVerif
                ? (type === 'income_verif'
                    ? (profile.employmentInfo?.employerName || 'Employer / HR Department')
                    : 'Bank / Financial Institution')
                : profile.clientName;
            const recEmail = isThirdPartyVerif
                ? (type === 'income_verif' ? (profile.employmentInfo?.employerEmail || '') : '')
                : (profile.email || '');
            const hasRecipientEmail = !isAffidavit && !!recEmail.trim();

            const generated = await generateChecklistDocumentDataUrl(profile, type, assignedProgName, {
                recipientName: recName,
                recipientEmail: recEmail,
                reviewerName: currentUser.name,
                customChecklistItems,
            });

            const newFile: ManagedFile = {
                id: `auto-doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                name: generated.filename,
                type: 'application/pdf',
                size: generated.size,
                content: generated.content,
                parentId: null,
                uploadDate: todayStr,
                signatureDate: isAffidavit ? todayStr : profile.certificationDate,
            };

            const latestFiles = managedFilesRef.current || [];
            onUpdateState('managedFiles', [...latestFiles, newFile]);

            const newTracker: VerificationTracker = {
                id: `verif-${Date.now()}`,
                docType: type,
                docTitle: `${generated.docTitle} (${profile.clientName})`,
                recipientName: isAffidavit ? `${profile.clientName} (Self-Certified)` : recName,
                recipientEmail: recEmail || '',
                dateSent: isAffidavit ? todayStr : (hasRecipientEmail ? timestamp : 'Pending Recipient Email'),
                status: isAffidavit
                    ? 'Pending Review'
                    : hasRecipientEmail
                    ? 'Sent / Out for Verification'
                    : 'No Recipient Details Available',
                fileId: newFile.id,
                notes: isAffidavit
                    ? `Self-certified applicant affidavit generated for ${profile.clientName}. Added to Required Document Checklist.`
                    : hasRecipientEmail
                    ? `Generated & Dispatched to ${recName} (${recEmail}). Added to Required Document Checklist.`
                    : `Generated for ${profile.clientName} - Recipient email pending update. Added to Required Document Checklist.`,
            };

            const latestProfiles = clientProfilesRef.current || [];
            const baseList = latestProfiles.some(p => p.id === profile.id)
                ? latestProfiles
                : [profile, ...latestProfiles];
            const updatedProfiles = baseList.map(p => {
                if (p.id !== profile.id) return p;
                const updatedDocIds = Array.from(new Set([...(p.documents?.otherDocumentIds || []), newFile.id]));
                const existingTrackers = p.verificationTrackers || [];
                const logNote = `[${timestamp}] System: Generated ${isAffidavit ? 'affidavit' : 'verification'} PDF '${newFile.name}' and loaded in Certification Documents.\n`;
                return {
                    ...p,
                    documents: { ...(p.documents || {}), otherDocumentIds: updatedDocIds },
                    verificationTrackers: [...existingTrackers, newTracker],
                    notes: (p.notes || '') + logNote,
                };
            });
            onUpdateState('clientProgramProfiles', updatedProfiles);

            const latestWorkflows = workflowItemsRef.current || [];
            const newWorkflowItem: WorkflowItem = {
                id: `wf-verif-${Date.now()}`,
                type: 'Outgoing Verification',
                title: `${isAffidavit ? 'Executed Affidavit' : 'Outgoing Verification'}: ${generated.docTitle} for ${profile.clientName}`,
                submissionDate: new Date().toISOString(),
                status: isAffidavit ? 'Completed' : 'New',
                claimedBy: currentUser.id,
                claimedByName: currentUser.name,
                notes: [
                    {
                        timestamp: new Date().toISOString(),
                        authorName: currentUser.name || 'System',
                        note: isAffidavit
                            ? `Generated ${generated.docTitle} for ${profile.clientName}. Saved & loaded in client records.`
                            : hasRecipientEmail
                            ? `Dispatched verification to ${recName} (${recEmail}). Tracking lifecycle.`
                            : `Generated verification document for ${profile.clientName}. Recipient email pending update.`,
                    },
                ],
                formData: {
                    clientName: profile.clientName,
                    clientFileNumber: profile.clientFileNumber,
                    docType: type,
                    docTitle: `${generated.docTitle} (${profile.clientName})`,
                    recipientName: isAffidavit ? `${profile.clientName} (Self-Certified)` : recName,
                    recipientEmail: recEmail || '',
                    fileId: newFile.id,
                    trackerId: newTracker.id,
                    profileId: profile.id,
                    sendingDate: timestamp,
                    lifecycleStage: isAffidavit ? '4. Return Checked Off' : '1. Sent / Dispatched',
                    submitterName: currentUser.name || 'Agent Submitter',
                    notes: newTracker.notes,
                } as OutgoingVerificationData,
            };
            onUpdateState('workflowItems', [newWorkflowItem, ...latestWorkflows]);

            if (!isAffidavit && hasRecipientEmail) {
                const base64Content = generated.content.includes('base64,')
                    ? generated.content.split('base64,')[1]
                    : generated.content;
                emailService.sendEmail(emailServiceEndpoint || '/api/email/send', {
                    to: recEmail.trim(),
                    replyTo: 'helpdesk@myampcg.online',
                    bcc: 'helpdesk@myampcg.online',
                    subject: `${generated.docTitle} Request: ${profile.clientName} (File #${profile.clientFileNumber})`,
                    body: `Dear ${recName},\n\nPlease find attached the official ${generated.docTitle} for ${profile.clientName} (File #: ${profile.clientFileNumber}).\n\nPlease complete, sign, and return this form to helpdesk@myampcg.online or reply directly to this email.\n\nThank you,\n${currentUser.name || 'AMPCG Support Team'}`,
                    attachment: { filename: newFile.name, content: base64Content, mimeType: 'application/pdf' },
                    attachments: [{ filename: newFile.name, content: base64Content, mimeType: 'application/pdf' }],
                }).catch(err => console.warn('Auto-email send failed:', err));
            }

            handleViewPdf(newFile.name, newFile.content, { profileId: profile.id, fileId: newFile.id });
        } catch (err: any) {
            console.error(err);
            setWaitlistFeedback({
                type: 'error',
                message: 'Failed to generate PDF document: ' + (err?.message || 'Error occurred'),
            });
        } finally {
            setGeneratingDocKey(null);
        }
    };

    const handleDeleteVerificationTracker = (profileId: string, trackerId: string, docTitle: string) => {
        const timestamp = new Date().toLocaleString();
        let targetFileId: string | undefined = undefined;

        const updatedProfiles = clientProfiles.map(p => {
            if (p.id === profileId) {
                const targetTracker = (p.verificationTrackers || []).find(t => t.id === trackerId);
                targetFileId = targetTracker?.fileId;
                const updatedTrackers = (p.verificationTrackers || []).filter(t => t.id !== trackerId);
                const updatedOtherDocs = targetFileId 
                    ? (p.documents?.otherDocumentIds || []).filter(id => id !== targetFileId)
                    : (p.documents?.otherDocumentIds || []);
                const logNote = `[${timestamp}] System: Deleted verification/affidavit record '${docTitle}'.\n`;
                return {
                    ...p,
                    documents: {
                        ...(p.documents || {}),
                        otherDocumentIds: updatedOtherDocs
                    },
                    verificationTrackers: updatedTrackers,
                    notes: (p.notes || '') + logNote
                };
            }
            return p;
        });
        onUpdateState('clientProgramProfiles', updatedProfiles);

        if (targetFileId && managedFiles && onUpdateState) {
            onUpdateState('managedFiles', managedFiles.filter(f => f.id !== targetFileId));
        }

        if (workflowItems && onUpdateState) {
            const updatedWorkflow = workflowItems.filter(w => {
                if (w.type === 'Outgoing Verification' && (w.formData as OutgoingVerificationData)?.trackerId === trackerId) {
                    return false;
                }
                return true;
            });
            onUpdateState('workflowItems', updatedWorkflow);
        }
    };

    const handleMarkVerificationReceived = (profileId: string, trackerId: string, docType: string) => {
        const timestamp = new Date().toLocaleString();
        const updatedProfiles = clientProfiles.map(p => {
            if (p.id === profileId) {
                const updatedTrackers = (p.verificationTrackers || []).map(t => {
                    if (t.id === trackerId) {
                        return {
                            ...t,
                            status: 'Received & Verified' as const,
                            dateReceived: timestamp,
                            notes: (t.notes || '') + ` | Completed & Received back on ${timestamp}`
                        };
                    }
                    return t;
                });

                const targetTracker = (p.verificationTrackers || []).find(t => t.id === trackerId);
                const docLabel = targetTracker?.docTitle || docType || 'Verification Document';
                const logNote = `[${timestamp}] System: Verification '${docLabel}' checked off as RECEIVED.\n`;

                return {
                    ...p,
                    verificationTrackers: updatedTrackers,
                    notes: (p.notes || '') + logNote
                };
            }
            return p;
        });

        onUpdateState('clientProgramProfiles', updatedProfiles);

        if (workflowItems && onUpdateState) {
            const updatedWorkflow = workflowItems.map(w => {
                if (w.type === 'Outgoing Verification' && (w.formData as OutgoingVerificationData)?.trackerId === trackerId) {
                    return {
                        ...w,
                        status: 'Completed' as const,
                        notes: [
                            ...(w.notes || []),
                            {
                                timestamp: new Date().toISOString(),
                                authorName: currentUser.name || 'System',
                                note: `Verification returned & checked off as Received on ${timestamp}.`
                            }
                        ],
                        formData: {
                            ...w.formData,
                            lifecycleStage: '4. Returned & Verified' as const,
                            returnDate: timestamp
                        }
                    };
                }
                return w;
            });
            onUpdateState('workflowItems', updatedWorkflow);
        }

        alert(`Verification marked as Received on the Required Document Checklist.`);
    };

    const generateSignedPdfForDocKey = async (
        profile: ClientProgramProfile,
        docKey: string,
        programName: string,
        customItem?: CustomComplianceChecklistTemplate
    ): Promise<ManagedFile | null> => {
        try {
            const todayStr = new Date().toLocaleDateString('en-US');
            const generated = await generateChecklistDocumentDataUrl(profile, docKey, programName, {
                reviewerName: currentUser.name,
                customChecklistItems,
                customChecklistItem: customItem,
            });
            return {
                id: `auto-cert-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                name: generated.filename,
                type: 'application/pdf',
                size: generated.size || 25000,
                content: generated.content,
                parentId: null,
                uploadDate: todayStr,
                signatureDate: profile.certificationDate || todayStr,
            };
        } catch (e) {
            console.error("Error generating signed PDF for checklist doc:", e);
            return null;
        }
    };

    const handleViewOrGenerateHud0059Tic = async (profile: ClientProgramProfile) => {
        const existing = resolveCoreDocFile(profile, 'tic');
        if (existing?.content?.trim()) {
            handleViewPdf(existing.name, existing.content, { profileId: profile.id, fileId: existing.id });
            return;
        }
        setGeneratingDocKey('tic');
        try {
            const progName = activePrograms.find(ap => ap.id === profile.programId)?.name || profile.programName || 'HUD / LIHTC Program';
            const ticFile = await generateSignedPdfForDocKey(profile, 'tic', progName);
            if (!ticFile) return;

            const latestManaged = managedFilesRef.current || [];
            onUpdateState('managedFiles', [...latestManaged, ticFile]);

            const timestamp = new Date().toLocaleString();
            const applyTicUpdate = (p: ClientProgramProfile): ClientProgramProfile => {
                const prevDocs = p.documents || {
                    app: false,
                    tic: false,
                    qualificationDocs: false,
                    consentToRelease: false,
                    programGuidelines: false,
                };
                const existingOtherIds = prevDocs.otherDocumentIds || [];
                return {
                    ...p,
                    documents: {
                        ...prevDocs,
                        tic: true,
                        ticId: ticFile.id,
                        otherDocumentIds: Array.from(new Set([...existingOtherIds, ticFile.id])),
                    },
                    notes: (p.notes || '') + `[${timestamp}] System: Generated HUD 0059 TIC (${ticFile.name}) for checklist review.\n`,
                };
            };

            const latestProfiles = clientProfilesRef.current || [];
            const baseProfiles = latestProfiles.some(p => p.id === profile.id)
                ? latestProfiles
                : [profile, ...latestProfiles];
            onUpdateState('clientProgramProfiles', baseProfiles.map(p => (p.id === profile.id ? applyTicUpdate(p) : p)));
            if ((waitlistAppsRef.current || []).some(w => w.id === profile.id)) {
                setWaitlistApps(prev => prev.map(w => (w.id === profile.id ? applyTicUpdate(w) : w)));
            }

            handleViewPdf(ticFile.name, ticFile.content, { profileId: profile.id, fileId: ticFile.id });
        } finally {
            setGeneratingDocKey(null);
        }
    };

    const handleCompletePendingClientSignatures = async (
        profile: ClientProgramProfile,
        signatureDataUrl: string,
        signaturePaths: Point[][]
    ) => {
        setIsSavingClientSignature(true);
        try {
            const todayStr = new Date().toLocaleDateString('en-US');
            const cleanClientName = (profile.clientName || 'Client').replace(/\s+/g, '_');
            const progName = activePrograms.find(ap => ap.id === profile.programId)?.name || profile.programName || 'HUD / LIHTC Program';
            const agentSignerNoteAuthor = currentUser?.name || 'Agent';

            const allDocKeys = [
                'cover_checklist',
                'tic_0059',
                'application_pdf',
                'student_status_pdf',
                'consent_to_release',
                'program_guidelines',
                'acceptance_of_program_rules',
                'acceptanceOfProgramRules',
                'credit_check_verification',
                'creditCheckVerification',
                'zero_income_affidavit',
                'employment_verification',
                'self_employment_affidavit',
                'app',
                'tic',
                'consentToRelease',
                'programGuidelines',
                'qualificationDocs',
                ...(customChecklistItems || []).map((c) => c.key),
                ...(profile.customChecklistItems || []).map((c) => c.key),
            ];
            const nextDocumentSignatures: Record<string, string> = {
                ...(profile.documentSignatures || {}),
                ...(profile.ticData?.documentSignatures || {}),
            };
            const nextDocumentSignatureDates: Record<string, string> = {
                ...(profile.documentSignatureDates || {}),
                ...(profile.ticData?.documentSignatureDates || {}),
            };
            allDocKeys.forEach((k) => {
                nextDocumentSignatures[k] = signatureDataUrl;
                nextDocumentSignatureDates[k] = todayStr;
            });

            const signedProfile: ClientProgramProfile = {
                ...profile,
                signatureDataUrl,
                allFormsSigned: true,
                needsClientSignature: false,
                certificationDate: profile.certificationDate || todayStr,
                documentSignatures: nextDocumentSignatures,
                documentSignatureDates: nextDocumentSignatureDates,
                ticData: {
                    ...(profile.ticData || {}),
                    tenantSignatureUrl: signatureDataUrl,
                    needsClientSignature: false,
                    documentSignatures: nextDocumentSignatures,
                    documentSignatureDates: nextDocumentSignatureDates,
                    tenantSignatureDates: [todayStr],
                },
            };

            let consentFile: ManagedFile | null = null;
            try {
                const consentBlobUrl = await generateConsentPdf(
                    signedProfile.clientName,
                    signedProfile.ticData?.address || 'Address Not Provided',
                    signatureDataUrl,
                    signaturePaths
                );
                const blobRes = await fetch(consentBlobUrl);
                const pdfBlob = await blobRes.blob();
                const base64data = await new Promise<string>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onloadend = () => resolve(reader.result as string);
                    reader.onerror = reject;
                    reader.readAsDataURL(pdfBlob);
                });
                consentFile = {
                    id: `auto-cert-${Date.now()}-consent`,
                    name: `Consent_to_Release_${cleanClientName}.pdf`,
                    type: 'application/pdf',
                    size: pdfBlob.size,
                    content: base64data,
                    parentId: null,
                    uploadDate: todayStr,
                    signatureDate: todayStr,
                };
            } catch (err) {
                console.warn('Falling back to checklist consent generator:', err);
                consentFile = await generateSignedPdfForDocKey(signedProfile, 'consentToRelease', progName);
            }

            const [appFile, ticFile, guidelinesFile, rulesFile, qualFile, creditCheckFile] = await Promise.all([
                generateSignedPdfForDocKey(signedProfile, 'app', progName),
                generateSignedPdfForDocKey(signedProfile, 'tic', progName),
                generateSignedPdfForDocKey(signedProfile, 'programGuidelines', progName),
                generateSignedPdfForDocKey(signedProfile, 'acceptanceOfProgramRules', progName),
                generateSignedPdfForDocKey(signedProfile, 'qualificationDocs', progName),
                generateSignedPdfForDocKey(signedProfile, 'creditCheckVerification', progName),
            ]);

            let compiledPacketResult: Awaited<ReturnType<typeof compileApplicationPacket>> | null = null;
            try {
                compiledPacketResult = await compileApplicationPacket(
                    buildPacketInputFromProfile(signedProfile, progName, agentSignerNoteAuthor, customChecklistItems)
                );
            } catch (pktErr) {
                console.warn('Packet recompilation on client sign failed:', pktErr);
            }

            const packetManagedFiles: ManagedFile[] = [];
            if (compiledPacketResult?.combinedDoc?.content) {
                packetManagedFiles.push({
                    id: compiledPacketResult.combinedDoc.id,
                    name: compiledPacketResult.combinedDoc.filename,
                    type: 'application/pdf',
                    size: compiledPacketResult.combinedDoc.size,
                    content: compiledPacketResult.combinedDoc.content,
                    parentId: null,
                    uploadDate: todayStr,
                    signatureDate: todayStr,
                });
            }

            const newlyGeneratedFiles = [appFile, ticFile, consentFile, guidelinesFile, rulesFile, qualFile, creditCheckFile, ...packetManagedFiles].filter(
                (f): f is ManagedFile => Boolean(f)
            );

            if (newlyGeneratedFiles.length > 0) {
                onUpdateState('managedFiles', [...(managedFilesRef.current || []), ...newlyGeneratedFiles]);
            }

            const timestamp = new Date().toLocaleString();
            const signedAttachments: GeneratedAttachmentDoc[] = compiledPacketResult
                ? [compiledPacketResult.combinedDoc, ...compiledPacketResult.individualDocs]
                : (profile.generatedAttachments || []);

            const applySignatureCompletion = (p: ClientProgramProfile): ClientProgramProfile => {
                const prevDocs = p.documents || {
                    app: false,
                    tic: false,
                    qualificationDocs: false,
                    consentToRelease: false,
                    programGuidelines: false,
                    acceptanceOfProgramRules: false,
                };
                const existingOtherIds = prevDocs.otherDocumentIds || [];
                const addedIds = newlyGeneratedFiles.map(f => f.id);
                const nextCustomDocs = { ...(prevDocs.customChecklistDocs || {}) };
                [...(customChecklistItems || []), ...(profile.customChecklistItems || [])].forEach((ci) => {
                    const matchedAtt = compiledPacketResult?.individualDocs?.find(d => d.key === ci.key);
                    if (matchedAtt?.content) {
                        nextCustomDocs[ci.key] = {
                            checked: true,
                            fileId: matchedAtt.id,
                            required: ci.required,
                            title: ci.title,
                        };
                    }
                });
                const nextMarginChecklist = Array.isArray(p.complianceReviewMarginChecklist)
                    ? p.complianceReviewMarginChecklist.map(m =>
                          m.id === 'all_docs_signed_by_client'
                              ? { ...m, checked: true, comment: m.comment || `Signed by client (${todayStr})` }
                              : m
                      )
                    : p.complianceReviewMarginChecklist;
                const nextDocNotes = {
                    ...(p.complianceReviewDocumentNotes || {}),
                    all_docs_signed_by_client: {
                        checked: true,
                        note: p.complianceReviewDocumentNotes?.all_docs_signed_by_client?.note || `Signed by client on ${todayStr}`,
                    },
                };

                return {
                    ...p,
                    signatureDataUrl,
                    allFormsSigned: true,
                    needsClientSignature: false,
                    profileStatus: p.profileStatus === 'Pending' ? 'Active' : p.profileStatus,
                    certificationDate: p.certificationDate || todayStr,
                    documentSignatures: nextDocumentSignatures,
                    documentSignatureDates: nextDocumentSignatureDates,
                    generatedAttachments: signedAttachments,
                    combinedPacketFileId: compiledPacketResult?.combinedDoc?.id || p.combinedPacketFileId,
                    certificationChecklist: compiledPacketResult?.checklistItems || p.certificationChecklist,
                    complianceReviewMarginChecklist: nextMarginChecklist,
                    complianceReviewDocumentNotes: nextDocNotes,
                    ticData: {
                        ...(p.ticData || {}),
                        tenantSignatureUrl: signatureDataUrl,
                        needsClientSignature: false,
                        documentSignatures: nextDocumentSignatures,
                        documentSignatureDates: nextDocumentSignatureDates,
                        tenantSignatureDates: [todayStr],
                    },
                    documents: {
                        ...prevDocs,
                        app: Boolean(appFile?.content?.trim() || prevDocs.app),
                        tic: Boolean(ticFile?.content?.trim() || prevDocs.tic),
                        qualificationDocs: Boolean(qualFile?.content?.trim() || prevDocs.qualificationDocs),
                        consentToRelease: Boolean(consentFile?.content?.trim() || prevDocs.consentToRelease),
                        programGuidelines: Boolean(guidelinesFile?.content?.trim() || prevDocs.programGuidelines),
                        acceptanceOfProgramRules: Boolean(rulesFile?.content?.trim() || prevDocs.acceptanceOfProgramRules),
                        creditCheckVerification: Boolean(creditCheckFile?.content?.trim() || prevDocs.creditCheckVerification),
                        allDocsSignedByClient: true,
                        applicationId: appFile?.id || prevDocs.applicationId,
                        ticId: ticFile?.id || prevDocs.ticId,
                        qualificationDocsId: qualFile?.id || prevDocs.qualificationDocsId,
                        consentId: consentFile?.id || prevDocs.consentId,
                        programGuidelinesId: guidelinesFile?.id || prevDocs.programGuidelinesId,
                        acceptanceOfProgramRulesId: rulesFile?.id || prevDocs.acceptanceOfProgramRulesId,
                        creditCheckVerificationId: creditCheckFile?.id || prevDocs.creditCheckVerificationId,
                        customChecklistDocs: nextCustomDocs,
                        otherDocumentIds: Array.from(new Set([...existingOtherIds, ...addedIds])),
                    },
                    notes:
                        (p.notes || '') +
                        `[${timestamp}] ${agentSignerNoteAuthor}: Completed client signatures via "Sign & Complete Client Documents" — signature applied to Housing Application (L-30), HUD Form 0059 TIC, Consent to Release Information, Program Guidelines, Acceptance of Program Rules, and Qualification Packet; "Needs Client Signatures" notification removed.\n`,
                };
            };

            const latestProfiles = clientProfilesRef.current || [];
            const baseList = latestProfiles.some(p => p.id === profile.id)
                ? latestProfiles
                : [profile, ...latestProfiles];
            const completedProfile = applySignatureCompletion(profile);
            onUpdateState('clientProgramProfiles', baseList.map(p => (p.id === profile.id ? applySignatureCompletion(p) : p)));

            if ((waitlistAppsRef.current || []).some(w => w.id === profile.id)) {
                setWaitlistApps(prev => prev.map(w => (w.id === profile.id ? applySignatureCompletion(w) : w)));
            }

            if (Array.isArray(lihtcDocuments) && lihtcDocuments.length > 0) {
                const updatedDocs = lihtcDocuments.map((d) => {
                    const matchesDoc =
                        (profile.clientFileNumber && d.data?.clientFileNumber === profile.clientFileNumber) ||
                        (profile.documents?.ticId && d.fileId === profile.documents.ticId) ||
                        (profile.combinedPacketFileId && d.fileId === profile.combinedPacketFileId);
                    if (!matchesDoc) return d;
                    return {
                        ...d,
                        needsClientSignature: false,
                        signatureDataUrl,
                        fileId: compiledPacketResult?.combinedDoc?.id || ticFile?.id || d.fileId,
                        formData: d.formData
                            ? {
                                  ...d.formData,
                                  tenantSignatureUrl: signatureDataUrl,
                                  needsClientSignature: false,
                                  documentSignatures: nextDocumentSignatures,
                                  documentSignatureDates: nextDocumentSignatureDates,
                              }
                            : d.formData,
                    };
                });
                onUpdateState('lihtcDocuments', updatedDocs);
            }

            if (profile.submittedViaExternalLink || profile.id.startsWith('cp-ext-')) {
                fetch(`/api/public/tic-applications/${encodeURIComponent(profile.id)}/link-tic`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        ticData: completedProfile.ticData,
                        generatedAttachments: signedAttachments,
                        combinedPacketFileId: completedProfile.combinedPacketFileId,
                        certificationChecklist: completedProfile.certificationChecklist,
                    }),
                }).catch(() => {});
            }

            setClientSignModalProfile(null);

            const fileToPreview = ticFile || consentFile || appFile;
            if (fileToPreview) {
                handleViewPdf(fileToPreview.name, fileToPreview.content, {
                    profileId: profile.id,
                    fileId: fileToPreview.id,
                });
            }
        } finally {
            setIsSavingClientSignature(false);
        }
    };

    const handleDeleteGeneratedPdf = (
        profileId: string,
        fileId: string,
        fileName: string,
        docKey?: string,
        trackerId?: string
    ) => {
        const timestamp = new Date().toLocaleString();
        const targetProfile = clientProfiles.find(p => p.id === profileId) || waitlistApps.find(w => w.id === profileId);

        const applyDeletionToProfile = (p: ClientProgramProfile): ClientProgramProfile => {
            const prevDocs = p.documents || {
                app: false,
                tic: false,
                qualificationDocs: false,
                consentToRelease: false,
                programGuidelines: false,
            };
            const nextOtherIds = (prevDocs.otherDocumentIds || []).filter(id => id !== fileId);
            const nextDocs: ClientProgramProfile['documents'] = {
                ...prevDocs,
                otherDocumentIds: nextOtherIds,
            };

            if (docKey === 'app' || prevDocs.applicationId === fileId) {
                nextDocs.applicationId = undefined;
                nextDocs.app = false;
            }
            if (docKey === 'tic' || prevDocs.ticId === fileId) {
                nextDocs.ticId = undefined;
                nextDocs.tic = false;
            }
            if (docKey === 'consentToRelease' || prevDocs.consentId === fileId) {
                nextDocs.consentId = undefined;
                nextDocs.consentToRelease = false;
            }
            if (docKey === 'qualificationDocs' || prevDocs.qualificationDocsId === fileId) {
                nextDocs.qualificationDocsId = undefined;
                nextDocs.qualificationDocs = false;
            }
            if (docKey === 'programGuidelines' || prevDocs.programGuidelinesId === fileId) {
                nextDocs.programGuidelinesId = undefined;
                nextDocs.programGuidelines = false;
            }
            if (docKey === 'acceptanceOfProgramRules' || prevDocs.acceptanceOfProgramRulesId === fileId) {
                nextDocs.acceptanceOfProgramRulesId = undefined;
                nextDocs.acceptanceOfProgramRules = false;
            }
            if (docKey === 'creditCheckVerification' || prevDocs.creditCheckVerificationId === fileId) {
                nextDocs.creditCheckVerificationId = undefined;
                nextDocs.creditCheckVerification = false;
            }
            if (prevDocs.customChecklistDocs) {
                const updatedCustom = { ...prevDocs.customChecklistDocs };
                Object.keys(updatedCustom).forEach((ck) => {
                    if (ck === docKey || updatedCustom[ck]?.fileId === fileId) {
                        updatedCustom[ck] = {
                            ...updatedCustom[ck],
                            checked: false,
                            fileId: undefined,
                        };
                    }
                });
                nextDocs.customChecklistDocs = updatedCustom;
            }
            if (prevDocs.incomeId === fileId) {
                nextDocs.incomeId = undefined;
            }

            const removedGenDoc = (p.generatedAttachments || []).find(a => a.id === fileId);
            const nextGenAttachments = (p.generatedAttachments || []).filter(a => a.id !== fileId);
            const nextChecklist = Array.isArray(p.certificationChecklist)
                ? p.certificationChecklist.map(item =>
                      removedGenDoc && (item.key === removedGenDoc.key || item.filename === removedGenDoc.filename)
                          ? { ...item, status: 'Pending' as const }
                          : item
                  )
                : p.certificationChecklist;

            const nextTrackers = (p.verificationTrackers || []).filter(t => t.id !== trackerId && t.fileId !== fileId);

            return {
                ...p,
                documents: nextDocs,
                generatedAttachments: nextGenAttachments,
                combinedPacketFileId: p.combinedPacketFileId === fileId ? '' : p.combinedPacketFileId,
                certificationChecklist: nextChecklist,
                verificationTrackers: nextTrackers,
                notes: (p.notes || '') + `[${timestamp}] System: Deleted generated PDF '${fileName}'.\n`,
            };
        };

        if (clientProfiles.some(p => p.id === profileId)) {
            onUpdateState('clientProgramProfiles', clientProfiles.map(p => (p.id === profileId ? applyDeletionToProfile(p) : p)));
        }

        if (waitlistApps.some(w => w.id === profileId)) {
            setWaitlistApps(prev => prev.map(w => (w.id === profileId ? applyDeletionToProfile(w) : w)));
        }

        if (managedFiles && onUpdateState) {
            onUpdateState('managedFiles', managedFiles.filter(f => f.id !== fileId));
        }

        if (workflowItems && onUpdateState) {
            const nextWorkflow = workflowItems.filter(w => {
                if (w.type !== 'Outgoing Verification') return true;
                const fd = w.formData as OutgoingVerificationData;
                if (trackerId && fd?.trackerId === trackerId) return false;
                if (fd?.fileId === fileId) return false;
                return true;
            });
            if (nextWorkflow.length !== workflowItems.length) {
                onUpdateState('workflowItems', nextWorkflow);
            }
        }

        if (pdfViewerModal?.fileId === fileId) {
            setPdfViewerModal(null);
        }

        if (targetProfile?.submittedViaExternalLink || profileId.startsWith('cp-ext-')) {
            fetch(`/api/public/tic-applications/${encodeURIComponent(profileId)}/attachments/${encodeURIComponent(fileId)}`, {
                method: 'DELETE',
            }).catch(() => {});
        }
    };

    const handleUpdateDocStatus = async (profileId: string, docKey: keyof ClientProgramProfile['documents'], val: boolean) => {
        const keyStr = String(docKey);
        if (val) setGeneratingDocKey(keyStr);
        try {
            const currentProfiles = clientProfilesRef.current || [];
            const currentWaitlist = waitlistAppsRef.current || [];
            const targetProfile =
                currentProfiles.find(p => p.id === profileId) ||
                currentWaitlist.find(w => w.id === profileId);

            if (!targetProfile) return;

            let generatedFile: ManagedFile | null = null;
            let existingOrGeneratedFile: ManagedFile | undefined = undefined;

            if (val && typeof docKey === 'string' && docKey !== 'otherDocumentIds') {
                const resolvedExisting = resolveCoreDocFile(targetProfile, docKey);
                if (resolvedExisting && resolvedExisting.content?.trim()) {
                    existingOrGeneratedFile = resolvedExisting;
                } else {
                    const progName = activePrograms.find(ap => ap.id === targetProfile.programId)?.name || 'HUD / LIHTC Program';
                    generatedFile = await generateSignedPdfForDocKey(targetProfile, docKey, progName);
                    if (generatedFile) {
                        existingOrGeneratedFile = generatedFile;
                    }
                }
            }

            if (generatedFile) {
                const latestManaged = managedFilesRef.current || [];
                onUpdateState('managedFiles', [...latestManaged, generatedFile]);
            }

            const timestamp = new Date().toLocaleString();
            const docLabel =
                docKey === 'app' ? 'Application (Pre-filled L-30)' :
                docKey === 'tic' ? 'T.I.C' :
                docKey === 'qualificationDocs' ? 'Qualification Docs' :
                docKey === 'consentToRelease' ? 'Consent to Release' :
                docKey === 'programGuidelines' ? 'Program Guidelines' :
                docKey === 'acceptanceOfProgramRules' ? 'Acceptance of Program Rules' :
                docKey === 'creditCheckVerification' ? 'Credit Check & Financial Screening (Stripe)' : keyStr;

            const applyUpdate = (p: ClientProgramProfile): ClientProgramProfile => {
                const isVerifiedCheck = val ? Boolean(existingOrGeneratedFile?.content?.trim()) : false;
                const newDocs: ClientProgramProfile['documents'] = {
                    ...(p.documents || {
                        app: false,
                        tic: false,
                        qualificationDocs: false,
                        consentToRelease: false,
                        programGuidelines: false,
                        acceptanceOfProgramRules: false,
                        creditCheckVerification: false,
                    }),
                    [docKey]: isVerifiedCheck,
                };
                const updatedOtherDocIds = [...(p.documents?.otherDocumentIds || [])];
                if (isVerifiedCheck && existingOrGeneratedFile) {
                    if (docKey === 'app') newDocs.applicationId = existingOrGeneratedFile.id;
                    if (docKey === 'tic') newDocs.ticId = existingOrGeneratedFile.id;
                    if (docKey === 'consentToRelease') newDocs.consentId = existingOrGeneratedFile.id;
                    if (docKey === 'qualificationDocs') newDocs.qualificationDocsId = existingOrGeneratedFile.id;
                    if (docKey === 'programGuidelines') newDocs.programGuidelinesId = existingOrGeneratedFile.id;
                    if (docKey === 'acceptanceOfProgramRules') newDocs.acceptanceOfProgramRulesId = existingOrGeneratedFile.id;
                    if (docKey === 'creditCheckVerification') newDocs.creditCheckVerificationId = existingOrGeneratedFile.id;
                    if (!updatedOtherDocIds.includes(existingOrGeneratedFile.id)) {
                        updatedOtherDocIds.push(existingOrGeneratedFile.id);
                    }
                    newDocs.otherDocumentIds = updatedOtherDocIds;
                }
                let notes = p.notes || '';
                notes += `[${timestamp}] System: Document checklist for '${docLabel}' marked ${isVerifiedCheck ? 'Received (PDF Verified)' : 'Unselected / Pending Receipt'}.\n`;
                if (generatedFile) {
                    notes += `[${timestamp}] System: Generated signed PDF '${generatedFile.name}' and loaded in Certification Documents.\n`;
                }
                return {
                    ...p,
                    documents: newDocs,
                    notes,
                };
            };

            const latestProfiles = clientProfilesRef.current || [];
            const baseProfiles = latestProfiles.some(p => p.id === profileId)
                ? latestProfiles
                : [targetProfile, ...latestProfiles];
            onUpdateState('clientProgramProfiles', baseProfiles.map(p => (p.id === profileId ? applyUpdate(p) : p)));

            if ((waitlistAppsRef.current || []).some(w => w.id === profileId)) {
                setWaitlistApps(prev => prev.map(w => (w.id === profileId ? applyUpdate(w) : w)));
            }

            if (val && existingOrGeneratedFile?.content?.trim()) {
                handleViewPdf(existingOrGeneratedFile.name, existingOrGeneratedFile.content, {
                    profileId,
                    fileId: existingOrGeneratedFile.id,
                });
            }
        } finally {
            setGeneratingDocKey(null);
        }
    };

    const handleToggleCustomChecklistDoc = async (
        profileId: string,
        customItem: CustomComplianceChecklistTemplate,
        val: boolean
    ) => {
        if (val) setGeneratingDocKey(customItem.key);
        try {
            const currentProfiles = clientProfilesRef.current || [];
            const currentWaitlist = waitlistAppsRef.current || [];
            const targetProfile =
                currentProfiles.find(p => p.id === profileId) ||
                currentWaitlist.find(w => w.id === profileId);
            if (!targetProfile) return;

            let generatedFile: ManagedFile | null = null;
            let existingOrGeneratedFile: ManagedFile | undefined = undefined;
            if (val) {
                const resolvedExisting = resolveCoreDocFile(targetProfile, customItem.key);
                if (resolvedExisting && resolvedExisting.content?.trim()) {
                    existingOrGeneratedFile = resolvedExisting;
                } else {
                    const progName = activePrograms.find(ap => ap.id === targetProfile.programId)?.name || 'HUD / LIHTC Program';
                    generatedFile = await generateSignedPdfForDocKey(targetProfile, customItem.key, progName, customItem);
                    if (generatedFile) {
                        existingOrGeneratedFile = generatedFile;
                    }
                }
            }

            if (generatedFile) {
                const latestManaged = managedFilesRef.current || [];
                onUpdateState('managedFiles', [...latestManaged, generatedFile]);
            }

            const timestamp = new Date().toLocaleString();
            const applyCustomUpdate = (p: ClientProgramProfile): ClientProgramProfile => {
                const isVerifiedCheck = val ? Boolean(existingOrGeneratedFile?.content?.trim()) : false;
                const prevDocs = p.documents || {
                    app: false,
                    tic: false,
                    qualificationDocs: false,
                    consentToRelease: false,
                    programGuidelines: false,
                    acceptanceOfProgramRules: false,
                };
                const prevCustom = prevDocs.customChecklistDocs || {};
                const prevEntry = prevCustom[customItem.key];
                const fileId = isVerifiedCheck ? (existingOrGeneratedFile?.id || prevEntry?.fileId) : prevEntry?.fileId;
                const updatedOtherIds = [...(prevDocs.otherDocumentIds || [])];
                if (isVerifiedCheck && existingOrGeneratedFile?.id && !updatedOtherIds.includes(existingOrGeneratedFile.id)) {
                    updatedOtherIds.push(existingOrGeneratedFile.id);
                }
                return {
                    ...p,
                    documents: {
                        ...prevDocs,
                        otherDocumentIds: updatedOtherIds,
                        customChecklistDocs: {
                            ...prevCustom,
                            [customItem.key]: {
                                checked: isVerifiedCheck,
                                fileId,
                                required: customItem.required,
                                title: customItem.title,
                            },
                        },
                    },
                    notes:
                        (p.notes || '') +
                        `[${timestamp}] System: Custom checklist item '${customItem.title}' (${customItem.required ? 'Required' : 'Optional'}) marked ${isVerifiedCheck ? 'Received (PDF Verified)' : 'Unselected'}.\n`,
                };
            };

            const latestProfiles = clientProfilesRef.current || [];
            const baseProfiles = latestProfiles.some(p => p.id === profileId)
                ? latestProfiles
                : [targetProfile, ...latestProfiles];
            onUpdateState('clientProgramProfiles', baseProfiles.map(p => (p.id === profileId ? applyCustomUpdate(p) : p)));
            if ((waitlistAppsRef.current || []).some(w => w.id === profileId)) {
                setWaitlistApps(prev => prev.map(w => (w.id === profileId ? applyCustomUpdate(w) : w)));
            }

            if (val && existingOrGeneratedFile?.content?.trim()) {
                handleViewPdf(existingOrGeneratedFile.name, existingOrGeneratedFile.content, {
                    profileId,
                    fileId: existingOrGeneratedFile.id,
                });
            }
        } finally {
            setGeneratingDocKey(null);
        }
    };

    const syncProfileCustomChecklistRemote = (targetProfile: ClientProgramProfile, nextItems: CustomComplianceChecklistTemplate[]) => {
        if (targetProfile.submittedViaExternalLink || targetProfile.id.startsWith('cp-ext-')) {
            fetch(`/api/public/tic-applications/${encodeURIComponent(targetProfile.id)}/link-tic`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customChecklistItems: nextItems,
                    agentName: currentUser?.name || 'Compliance Staff',
                }),
            }).catch(() => {});
        }
    };

    const handleAddAppSpecificChecklistItem = (e: React.FormEvent, profileId: string) => {
        e.preventDefault();
        const title = appItemTitle.trim();
        if (!title) return;
        const currentProfiles = clientProfilesRef.current || [];
        const currentWaitlist = waitlistAppsRef.current || [];
        const targetProfile =
            currentProfiles.find(p => p.id === profileId) ||
            currentWaitlist.find(w => w.id === profileId);
        if (!targetProfile) return;

        const slug = title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '')
            .slice(0, 32);
        const newItem: CustomComplianceChecklistTemplate = {
            id: `app-chk-${Date.now()}`,
            key: `custom_app_${slug || 'req'}_${Date.now().toString(36).slice(-4)}`,
            title,
            category: appItemCategory.trim() || 'Application-Specific Compliance Requirement',
            description: appItemDesc.trim() || `Application-specific requirement for ${targetProfile.clientName}.`,
            required: appItemRequired,
            createdAt: new Date().toISOString(),
            createdBy: currentUser?.name || 'Caseworker / Compliance',
        };

        const existingAppItems = targetProfile.customChecklistItems || [];
        const nextAppItems = [...existingAppItems, newItem];
        const timestamp = new Date().toLocaleString();
        const applyAdd = (p: ClientProgramProfile): ClientProgramProfile => ({
            ...p,
            customChecklistItems: nextAppItems,
            notes:
                (p.notes || '') +
                `[${timestamp}] System: Added application-specific checklist item '${newItem.title}' (${newItem.required ? 'Required' : 'Optional'}) to this application only.\n`,
        });

        const baseProfiles = currentProfiles.some(p => p.id === profileId)
            ? currentProfiles
            : [targetProfile, ...currentProfiles];
        onUpdateState('clientProgramProfiles', baseProfiles.map(p => (p.id === profileId ? applyAdd(p) : p)));
        if (currentWaitlist.some(w => w.id === profileId)) {
            setWaitlistApps(prev => prev.map(w => (w.id === profileId ? applyAdd(w) : w)));
        }
        syncProfileCustomChecklistRemote(targetProfile, nextAppItems);

        setAppItemTitle('');
        setAppItemDesc('');
        setAppItemRequired(true);
        setShowAppSpecificAddForm(false);
        setSubmitFeedback({
            type: 'success',
            message: `Added application-specific checklist item "${newItem.title}" to ${targetProfile.clientName}'s file only.`,
        });
    };

    const handleToggleAppSpecificRequired = (profileId: string, itemKey: string, nextRequired: boolean) => {
        const currentProfiles = clientProfilesRef.current || [];
        const currentWaitlist = waitlistAppsRef.current || [];
        const targetProfile =
            currentProfiles.find(p => p.id === profileId) ||
            currentWaitlist.find(w => w.id === profileId);
        if (!targetProfile) return;

        const nextAppItems = (targetProfile.customChecklistItems || []).map(item =>
            item.key === itemKey ? { ...item, required: nextRequired } : item
        );
        const applyUpdate = (p: ClientProgramProfile): ClientProgramProfile => {
            const prevDocs = p.documents || {
                app: false,
                tic: false,
                qualificationDocs: false,
                consentToRelease: false,
                programGuidelines: false,
                acceptanceOfProgramRules: false,
            };
            const prevCustomDocs = prevDocs.customChecklistDocs || {};
            const existingDocEntry = prevCustomDocs[itemKey];
            return {
                ...p,
                customChecklistItems: nextAppItems,
                documents: existingDocEntry
                    ? {
                          ...prevDocs,
                          customChecklistDocs: {
                              ...prevCustomDocs,
                              [itemKey]: { ...existingDocEntry, required: nextRequired },
                          },
                      }
                    : prevDocs,
            };
        };

        const baseProfiles = currentProfiles.some(p => p.id === profileId)
            ? currentProfiles
            : [targetProfile, ...currentProfiles];
        onUpdateState('clientProgramProfiles', baseProfiles.map(p => (p.id === profileId ? applyUpdate(p) : p)));
        if (currentWaitlist.some(w => w.id === profileId)) {
            setWaitlistApps(prev => prev.map(w => (w.id === profileId ? applyUpdate(w) : w)));
        }
        syncProfileCustomChecklistRemote(targetProfile, nextAppItems);
    };

    const handleRemoveAppSpecificChecklistItem = (profileId: string, itemKey: string) => {
        const currentProfiles = clientProfilesRef.current || [];
        const currentWaitlist = waitlistAppsRef.current || [];
        const targetProfile =
            currentProfiles.find(p => p.id === profileId) ||
            currentWaitlist.find(w => w.id === profileId);
        if (!targetProfile) return;

        const removedItem = (targetProfile.customChecklistItems || []).find(i => i.key === itemKey);
        const nextAppItems = (targetProfile.customChecklistItems || []).filter(i => i.key !== itemKey);
        const timestamp = new Date().toLocaleString();

        const applyRemove = (p: ClientProgramProfile): ClientProgramProfile => {
            const prevDocs = p.documents || {
                app: false,
                tic: false,
                qualificationDocs: false,
                consentToRelease: false,
                programGuidelines: false,
                acceptanceOfProgramRules: false,
            };
            const nextCustomDocs = { ...(prevDocs.customChecklistDocs || {}) };
            delete nextCustomDocs[itemKey];
            return {
                ...p,
                customChecklistItems: nextAppItems,
                documents: {
                    ...prevDocs,
                    customChecklistDocs: nextCustomDocs,
                },
                notes: removedItem
                    ? (p.notes || '') + `[${timestamp}] System: Removed application-specific checklist item '${removedItem.title}'.\n`
                    : p.notes,
            };
        };

        const baseProfiles = currentProfiles.some(p => p.id === profileId)
            ? currentProfiles
            : [targetProfile, ...currentProfiles];
        onUpdateState('clientProgramProfiles', baseProfiles.map(p => (p.id === profileId ? applyRemove(p) : p)));
        if (currentWaitlist.some(w => w.id === profileId)) {
            setWaitlistApps(prev => prev.map(w => (w.id === profileId ? applyRemove(w) : w)));
        }
        syncProfileCustomChecklistRemote(targetProfile, nextAppItems);
    };

    const handleToggleVerificationChecklistItem = async (profileId: string, trackerId: string, isReceived: boolean) => {
        const currentProfiles = clientProfilesRef.current || [];
        const currentWaitlist = waitlistAppsRef.current || [];
        const targetProfileObj =
            currentProfiles.find(p => p.id === profileId) ||
            currentWaitlist.find(w => w.id === profileId);
        if (!targetProfileObj) return;

        const targetTrackerObj = (targetProfileObj.verificationTrackers || []).find(t => t.id === trackerId);
        if (!targetTrackerObj) return;

        let resolvedFile = resolveTrackerFile(targetTrackerObj, targetProfileObj);
        if (isReceived && !resolvedFile) {
            await handleGenerateDocument(targetProfileObj, targetTrackerObj.docType || 'income_verif');
            return;
        }

        const timestamp = new Date().toLocaleString();
        const applyTrackerToggle = (p: ClientProgramProfile): ClientProgramProfile => {
            const updatedTrackers = (p.verificationTrackers || []).map(t => {
                if (t.id !== trackerId) return t;
                const fallbackStatus = (t.recipientEmail && t.recipientEmail.trim() && t.docType !== 'zero_income_affidavit' && t.docType !== 'student_status_affidavit' && t.docType !== 'motion')
                    ? 'Sent / Out for Verification' as const
                    : 'Pending Review' as const;
                return {
                    ...t,
                    status: isReceived ? ('Received & Verified' as const) : fallbackStatus,
                    dateReceived: isReceived ? timestamp : undefined,
                };
            });
            const noteEntry = `[${timestamp}] System: Verification checklist item '${targetTrackerObj.docTitle || trackerId}' marked ${isReceived ? 'Received' : 'Unselected / Pending Receipt'}.\n`;
            return {
                ...p,
                verificationTrackers: updatedTrackers,
                notes: (p.notes || '') + noteEntry,
            };
        };

        const updatedProfiles = (clientProfilesRef.current || []).map(p => (p.id === profileId ? applyTrackerToggle(p) : p));
        onUpdateState('clientProgramProfiles', updatedProfiles);
        if ((waitlistAppsRef.current || []).some(w => w.id === profileId)) {
            setWaitlistApps(prev => prev.map(w => (w.id === profileId ? applyTrackerToggle(w) : w)));
        }

        if (workflowItemsRef.current && onUpdateState) {
            const updatedWorkflow = workflowItemsRef.current.map(w => {
                if (w.type === 'Outgoing Verification' && (w.formData as OutgoingVerificationData)?.trackerId === trackerId) {
                    return {
                        ...w,
                        status: isReceived ? ('Completed' as const) : ('New' as const),
                        formData: {
                            ...w.formData,
                            lifecycleStage: isReceived ? ('4. Returned & Verified' as const) : ('1. Sent / Dispatched' as const),
                            returnDate: isReceived ? timestamp : undefined
                        }
                    };
                }
                return w;
            });
            onUpdateState('workflowItems', updatedWorkflow);
        }

        if (isReceived && resolvedFile) {
            handleViewPdf(resolvedFile.name, resolvedFile.content, {
                profileId,
                fileId: resolvedFile.id,
            });
        }
    };

    const handleUnselectAllChecklistItems = (profileId: string) => {
        const timestamp = new Date().toLocaleString();
        const clearChecklist = (p: ClientProgramProfile): ClientProgramProfile => {
            const clearedCustom = p.documents?.customChecklistDocs
                ? Object.fromEntries(
                      Object.entries(p.documents.customChecklistDocs).map(([k, v]) => [k, { ...v, checked: false }])
                  )
                : undefined;
            const clearedDocs = {
                ...(p.documents || {}),
                app: false,
                tic: false,
                qualificationDocs: false,
                consentToRelease: false,
                programGuidelines: false,
                acceptanceOfProgramRules: false,
                creditCheckVerification: false,
                allDocsSignedByClient: false,
                customChecklistDocs: clearedCustom,
            };
            const clearedTrackers = (p.verificationTrackers || []).map(t => ({
                ...t,
                status: 'Pending Review' as const,
                dateReceived: undefined,
            }));
            return {
                ...p,
                documents: clearedDocs,
                verificationTrackers: clearedTrackers,
                notes: (p.notes || '') + `[${timestamp}] System: All items on Required Document Checklist unselected.\n`
            };
        };
        onUpdateState('clientProgramProfiles', (clientProfilesRef.current || []).map(p => (p.id === profileId ? clearChecklist(p) : p)));
        if ((waitlistAppsRef.current || []).some(w => w.id === profileId)) {
            setWaitlistApps(prev => prev.map(w => (w.id === profileId ? clearChecklist(w) : w)));
        }
    };

    const handleToggleAllDocsSignedChecklist = (profileId: string, val: boolean) => {
        const currentProfiles = clientProfilesRef.current || [];
        const currentWaitlist = waitlistAppsRef.current || [];
        const target = currentProfiles.find(p => p.id === profileId) || currentWaitlist.find(w => w.id === profileId);
        if (!target || target.needsClientSignature) return;

        const timestamp = new Date().toLocaleString();
        const applyToggle = (p: ClientProgramProfile): ClientProgramProfile => ({
            ...p,
            documents: {
                ...(p.documents || {
                    app: false,
                    tic: false,
                    qualificationDocs: false,
                    consentToRelease: false,
                    programGuidelines: false,
                    acceptanceOfProgramRules: false,
                }),
                allDocsSignedByClient: val,
            },
            notes: (p.notes || '') + `[${timestamp}] ${currentUser.name || 'Agent'}: Signature Certification ("All required documents signed by client") ${val ? 'selected' : 'unselected'}.\n`,
        });
        onUpdateState('clientProgramProfiles', currentProfiles.map(p => (p.id === profileId ? applyToggle(p) : p)));
        if (currentWaitlist.some(w => w.id === profileId)) {
            setWaitlistApps(prev => prev.map(w => (w.id === profileId ? applyToggle(w) : w)));
        }
    };

    const handleSubmitApplication = (profileId: string) => {
        const profile = clientProfiles.find(p => p.id === profileId) || waitlistApps.find(w => w.id === profileId);
        if (!profile) return;

        if (profile.submittedToCompliance && profile.status !== 'Corrections Requested') {
            const statusReason =
                profile.status === 'Approved'
                    ? 'has already been marked Compliance Approved.'
                    : profile.status === 'Denied'
                    ? 'was marked Compliance Reviewed Denied and is locked.'
                    : `was already submitted to Compliance Review${profile.submittedToComplianceAt ? ` on ${new Date(profile.submittedToComplianceAt).toLocaleString()}` : ''} and cannot be resubmitted while under review.`;
            setSubmitFeedback({
                type: 'error',
                message: `This file ${statusReason}`,
            });
            return;
        }

        if (profile.needsClientSignature) {
            setSubmitFeedback({
                type: 'error',
                message: 'Needs Client Signatures: "All required documents signed by client" cannot be checked and the file cannot be submitted until all client signatures are completed.',
            });
            return;
        }

        const coreMissing = [
            { key: 'app', label: 'Application (Pre-filled L-30)' },
            { key: 'tic', label: 'T.I.C (Tenant Income Certification)' },
            { key: 'qualificationDocs', label: 'Qualification Docs & Referral' },
            { key: 'consentToRelease', label: 'Consent To Release (Signed)' },
            { key: 'programGuidelines', label: 'Program Guidelines (Signed)' },
            { key: 'acceptanceOfProgramRules', label: 'Acceptance of Program Rules (Signed)' },
            { key: 'creditCheckVerification', label: 'Credit Check & Financial Screening (Stripe)' },
        ].filter(item => {
            const hasFlag = Boolean(profile.documents?.[item.key as keyof typeof profile.documents]);
            const hasPdf = Boolean(resolveCoreDocFile(profile, item.key)?.content?.trim());
            return !(hasFlag && hasPdf);
        }).map(i => i.label);

        const activeCustomItems = [...(customChecklistItems || []), ...(profile.customChecklistItems || [])].filter(
            (item, idx, arr) => arr.findIndex(x => x.key === item.key) === idx
        );
        const customMissing = activeCustomItems
            .filter(item => item.required)
            .filter(item => {
                const hasFlag = Boolean(profile.documents?.customChecklistDocs?.[item.key]?.checked);
                const hasPdf = Boolean(resolveCoreDocFile(profile, item.key)?.content?.trim());
                return !(hasFlag && hasPdf);
            })
            .map(item => `${item.title} (Admin Required)`);

        const verifMissing = (profile.verificationTrackers || [])
            .filter(t => !(t.status === 'Received & Verified' && Boolean(resolveTrackerFile(t, profile)?.content?.trim())))
            .map(t => t.docTitle);

        if (!profile.documents?.allDocsSignedByClient) {
            coreMissing.push('All required documents signed by client');
        }

        if (coreMissing.length > 0 || customMissing.length > 0 || verifMissing.length > 0) {
            setSubmitFeedback({
                type: 'error',
                message: `Missing required checklist items: ${[...coreMissing, ...customMissing, ...verifMissing].join(', ')}`,
            });
            return;
        }

        const timestamp = new Date().toLocaleString();
        const nowIso = new Date().toISOString();
        const totalDocsCount = 8 + activeCustomItems.filter(c => c.required).length + (profile.verificationTrackers?.length || 0);
        const submittedProfile: ClientProgramProfile = {
            ...profile,
            status: 'Compliance Review' as const,
            profileStatus: 'Active' as const,
            submittedToCompliance: true,
            submittedToComplianceAt: nowIso,
            submittedToComplianceBy: currentUser.name || 'Agent',
            notes: (profile.notes || '') + `[${timestamp}] ${currentUser.name || 'Agent'}: Application officially submitted to Compliance Review (Pending Review) with all ${totalDocsCount} required checklist items selected.\n`
        };

        const existingInProfiles = clientProfiles.some(p => p.id === profileId);
        const updatedProfiles = existingInProfiles
            ? clientProfiles.map(p => (p.id === profileId ? submittedProfile : p))
            : [submittedProfile, ...clientProfiles];
        onUpdateState('clientProgramProfiles', updatedProfiles);

        if (waitlistApps.some(w => w.id === profileId)) {
            setWaitlistApps(prev => prev.map(w => (w.id === profileId ? submittedProfile : w)));
        }

        if (workflowItems && onUpdateState) {
            const progName = activePrograms.find(ap => ap.id === profile.programId)?.name || 'Program';
            const submissionWf: WorkflowItem = {
                id: `wf-submit-${Date.now()}`,
                type: 'Intake Approval',
                title: `Application Submitted: ${profile.clientName} (${profile.clientFileNumber})`,
                submissionDate: nowIso,
                status: 'New',
                notes: [
                    {
                        timestamp: nowIso,
                        authorName: currentUser.name || 'Agent',
                        note: `Application submitted to Compliance Review for ${progName} with all ${totalDocsCount} required checklist items selected.`
                    }
                ],
                formData: {
                    clientId: profile.clientId,
                    clientName: profile.clientName,
                    clientFileNumber: profile.clientFileNumber,
                    email: profile.email || '',
                    programId: profile.programId,
                    programName: progName,
                    profileId: profile.id,
                    householdSize: profile.ticData?.householdSize || profile.ticData?.householdMembers?.length || 1,
                    annualIncome: profile.ticData?.annualIncome || 0,
                    totalAssets: profile.ticData?.totalAssets || 0,
                    moveInDate: profile.ticData?.moveInDate || '',
                    documents: {
                        applicationId: profile.documents?.applicationId,
                        ticId: profile.documents?.ticId,
                        consentId: profile.documents?.consentId,
                        incomeId: profile.documents?.incomeId
                    },
                    submittedBy: currentUser.name || 'Agent',
                    submissionTimestamp: nowIso
                }
            };
            onUpdateState('workflowItems', [submissionWf, ...workflowItems]);
        }

        if (onSubmitToComplianceReview) {
            onSubmitToComplianceReview(submittedProfile);
        }

        setSubmitFeedback({
            type: 'success',
            message: `Submitted ${profile.clientName} to Compliance Review — now listed under Pending Review in the Compliance Dashboard.`,
        });
    };

    const handleUpdateStatus = (profileId: string, status: ClientProgramProfile['status']) => {
        const nowIso = new Date().toISOString();
        const isComplianceOutcome = status === 'Approved' || status === 'Corrections Requested' || status === 'Denied';
        const targetProfile =
            clientProfiles.find(p => p.id === profileId) ||
            waitlistApps.find(w => w.id === profileId);

        if (isComplianceOutcome && (!targetProfile?.submittedToCompliance || currentUser.role !== 'admin')) {
            setSubmitFeedback({
                type: 'error',
                message: 'All new applications must be submitted to Compliance Review and reviewed by a Compliance Supervisor before Compliance Approved, Corrections, or Denied can be applied.',
            });
            return;
        }

        const applyStatusUpdate = (p: ClientProgramProfile): ClientProgramProfile => {
            const timestamp = new Date().toLocaleString();
            const noteEntry = `[${timestamp}] System: Participation Status changed to '${status}'.\n`;
            return {
                ...p,
                status,
                ...(isComplianceOutcome
                    ? {
                        submittedToCompliance: true,
                        complianceReviewedAt: nowIso,
                        complianceReviewedBy: currentUser.name || 'Compliance Supervisor',
                    }
                    : {}),
                notes: (p.notes || '') + noteEntry,
            };
        };

        const updated = clientProfiles.map(p => (p.id === profileId ? applyStatusUpdate(p) : p));
        onUpdateState('clientProgramProfiles', updated);
        if (waitlistApps.some(w => w.id === profileId)) {
            setWaitlistApps(prev => prev.map(w => (w.id === profileId ? applyStatusUpdate(w) : w)));
        }

        if (isComplianceOutcome && targetProfile && Array.isArray(lihtcDocuments) && lihtcDocuments.length > 0) {
            const mappedDocStatus: LihtcDocument['status'] =
                status === 'Approved'
                    ? 'Approved'
                    : status === 'Corrections Requested'
                    ? 'Awaiting Corrections'
                    : 'Denied';
            let docTouched = false;
            const updatedDocs = lihtcDocuments.map(d => {
                const isDocMatch =
                    (targetProfile.clientFileNumber && d.data?.clientFileNumber === targetProfile.clientFileNumber) ||
                    (targetProfile.documents?.ticId && d.fileId === targetProfile.documents.ticId) ||
                    (targetProfile.combinedPacketFileId && d.fileId === targetProfile.combinedPacketFileId);
                if (!isDocMatch) return d;
                docTouched = true;
                return {
                    ...d,
                    status: mappedDocStatus,
                    submittedToCompliance: true,
                    complianceReviewedAt: nowIso,
                    complianceReviewedBy: currentUser.name || 'Compliance Supervisor',
                };
            });
            if (docTouched) {
                onUpdateState('lihtcDocuments', updatedDocs);
            }
        }
    };
    
    const handleUpdateProfileStatus = (profileId: string, status: ClientProgramProfile['profileStatus']) => {
        const updated = clientProfiles.map(p => {
            if (p.id === profileId) {
                const timestamp = new Date().toLocaleString();
                const noteEntry = `[${timestamp}] System: Overall Profile Status changed to '${status}'.\n`;
                return { ...p, profileStatus: status, notes: (p.notes || '') + noteEntry };
            }
            return p;
        });
        onUpdateState('clientProgramProfiles', updated);
    };

    const handleUpdateProfileField = (profileId: string, field: 'certificationDate' | 'certificationExpirationDate' | 'certificationType', value: string) => {
        const updated = clientProfiles.map(p => {
            if (p.id === profileId) {
                const timestamp = new Date().toLocaleString();
                const noteEntry = `[${timestamp}] System: Field '${field}' updated to '${value}'.\n`;
                return { ...p, [field]: value, notes: (p.notes || '') + noteEntry };
            }
            return p;
        });
        onUpdateState('clientProgramProfiles', updated);
    };

    const handleAddNote = (profileId: string) => {
        if (!newNote.trim()) return;
        const profile = clientProfiles.find(p => p.id === profileId);
        if (!profile) return;
        
        const timestamp = new Date().toISOString();
        const noteEntry = `[${new Date(timestamp).toLocaleString()}] ${currentUser.name}: ${newNote}\n`;
        const updatedNotes = (profile.notes || '') + noteEntry;
        
        const updated = clientProfiles.map(p => p.id === profileId ? { ...p, notes: updatedNotes } : p);
        onUpdateState('clientProgramProfiles', updated);
        setNewNote('');
    };

    const filteredProfiles = useMemo(() => {
        if (!searchTerm) return clientProfiles;
        const term = searchTerm.toLowerCase();
        return (clientProfiles || []).filter(p => 
            p.clientName.toLowerCase().includes(term) || 
            p.clientFileNumber.toLowerCase().includes(term) ||
            p.email?.toLowerCase().includes(term) ||
            p.status.toLowerCase().includes(term)
        );
    }, [clientProfiles, searchTerm]);

    const selectedProfile = useMemo(() => {
        if (!selectedProfileId) return undefined;
        const cp = clientProfiles.find(p => p.id === selectedProfileId);
        const wl = waitlistApps.find(w => w.id === selectedProfileId);
        if (!cp && !wl) return undefined;
        if (!cp) return wl;
        if (!wl) return cp;
        const mergedOtherIds = Array.from(
            new Set([
                ...(wl.documents?.otherDocumentIds || []),
                ...((wl.generatedAttachments || []).map(a => a.id)),
                ...(cp.documents?.otherDocumentIds || []),
            ])
        );
        return {
            ...wl,
            ...cp,
            submitterInfo: cp.submitterInfo || wl.submitterInfo || cp.ticData?.submitterInfo || wl.ticData?.submitterInfo,
            employmentInfo: cp.employmentInfo || wl.employmentInfo || cp.ticData?.employmentInfo || wl.ticData?.employmentInfo,
            tosAgreement: cp.tosAgreement || wl.tosAgreement || cp.ticData?.tosAgreement || wl.ticData?.tosAgreement,
            certificationChecklist: cp.certificationChecklist || wl.certificationChecklist || cp.ticData?.certificationChecklist || wl.ticData?.certificationChecklist,
            generatedAttachments: (cp.generatedAttachments && cp.generatedAttachments.length > 0) ? cp.generatedAttachments : wl.generatedAttachments,
            combinedPacketFileId: cp.combinedPacketFileId || wl.combinedPacketFileId,
            documents: {
                ...(wl.documents || {}),
                ...(cp.documents || {}),
                otherDocumentIds: mergedOtherIds,
            },
        };
    }, [clientProfiles, waitlistApps, selectedProfileId]);

    const renderProfileModal = () => {
        if (!selectedProfile) return null;
        const prog = activePrograms.find(p => p.id === selectedProfile.programId);

        return (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[1000] p-4">
                <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
                    {/* Header */}
                    <div className="bg-gray-50 px-6 py-4 border-b flex justify-between items-start">
                        <div>
                            <div className="flex flex-wrap items-center gap-3">
                                <UserCircle className="w-8 h-8 text-blue-600" />
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="text-2xl font-bold text-gray-900">{selectedProfile.clientName}</h2>
                                        {(() => {
                                            const badge =
                                                selectedProfile.status === 'Approved'
                                                    ? { label: 'Compliance Approved', cls: 'bg-emerald-600 text-white', ts: selectedProfile.complianceReviewedAt ? `Approved ${new Date(selectedProfile.complianceReviewedAt).toLocaleString()}` : null }
                                                    : selectedProfile.status === 'Corrections Requested'
                                                    ? { label: 'Reviewed Needs Corrections', cls: 'bg-yellow-400 text-slate-950 border border-yellow-500', ts: selectedProfile.complianceReviewedAt ? `Reviewed ${new Date(selectedProfile.complianceReviewedAt).toLocaleString()}` : null }
                                                    : selectedProfile.status === 'Denied'
                                                    ? { label: 'Compliance Reviewed Denied', cls: 'bg-red-600 text-white', ts: selectedProfile.complianceReviewedAt ? `Denied ${new Date(selectedProfile.complianceReviewedAt).toLocaleString()}` : null }
                                                    : (selectedProfile.submittedToCompliance || selectedProfile.status === 'Compliance Review')
                                                    ? { label: 'Compliance Review', cls: 'bg-red-600 text-white', ts: selectedProfile.submittedToComplianceAt ? `Submitted ${new Date(selectedProfile.submittedToComplianceAt).toLocaleString()}` : null }
                                                    : null;
                                            if (!badge) return null;
                                            return (
                                                <span className={`px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs ${badge.cls}`}>
                                                    <span>{badge.label}</span>
                                                    {badge.ts && (
                                                        <span className="font-mono text-[11px] font-normal opacity-95">
                                                            · {badge.ts}
                                                        </span>
                                                    )}
                                                </span>
                                            );
                                        })()}
                                        {selectedProfile.needsClientSignature && (
                                            <button
                                                type="button"
                                                onClick={() => setClientSignModalProfile(selectedProfile)}
                                                className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 inline-flex items-center gap-1.5 transition-colors shadow-2xs"
                                                title="Click to reopen Documents for Review & Signature so the client can sign"
                                            >
                                                <FileSignature className="w-3.5 h-3.5 text-amber-700" />
                                                <span>Needs Client Signatures</span>
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-gray-500 font-mono text-sm">{selectedProfile.clientFileNumber} | {selectedProfile.email}</p>
                                </div>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                setSelectedProfileId(null);
                                closePdfViewerModal();
                                setEditRecipientModal(null);
                                setClientSignModalProfile(null);
                                setESigModalOpen(false);
                            }}
                            className="text-gray-400 hover:text-gray-600"
                            aria-label="Close client profile window"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                        </button>
                    </div>

                    {/* Tabs */}
                    <div className="flex border-b px-6 bg-white shrink-0">
                        <button id="btn-tab-details" onClick={() => setProfileTab('details')} className={`px-4 py-3 font-medium text-sm flex items-center gap-2 border-b-2 transition-colors ${profileTab === 'details' ? 'border-blue-600 text-blue-700 font-bold' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
                            <FileText className="w-4 h-4" /> Details & Status
                        </button>
                        <button id="btn-tab-documents" onClick={() => setProfileTab('documents')} className={`px-4 py-3 font-medium text-sm flex items-center gap-2 border-b-2 transition-colors ${profileTab === 'documents' ? 'border-blue-600 text-blue-700 font-bold' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
                            <CalendarDays className="w-4 h-4" /> Certification Documents
                        </button>
                        <button id="btn-tab-verifications" onClick={() => setProfileTab('verifications')} className={`px-4 py-3 font-medium text-sm flex items-center gap-2 border-b-2 transition-colors ${profileTab === 'verifications' ? 'border-teal-600 text-teal-700 font-bold' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
                            <CheckCircle className="w-4 h-4 text-teal-600" /> Verifications & Return Procedure
                        </button>
                        <button id="btn-tab-notes" onClick={() => setProfileTab('notes')} className={`px-4 py-3 font-medium text-sm flex items-center gap-2 border-b-2 transition-colors ${profileTab === 'notes' ? 'border-blue-600 text-blue-700 font-bold' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
                            <Clock className="w-4 h-4" /> Notes & History
                        </button>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
                        {profileTab === 'details' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                                    <h3 className="font-semibold text-gray-900 mb-4 border-b pb-2">Program Participation</h3>
                                    <dl className="space-y-3 text-sm">
                                        <div className="flex justify-between">
                                            <dt className="text-gray-500">Program Assigned:</dt>
                                            <dd className="font-medium text-gray-900">{prog?.name || 'None'}</dd>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <dt className="text-gray-500">Participation Status:</dt>
                                            <dd className="flex flex-col items-end gap-1">
                                                {(() => {
                                                    const canSetComplianceOutcome = Boolean(
                                                        currentUser?.role === 'admin' &&
                                                        (selectedProfile.submittedToCompliance || selectedProfile.complianceReviewedAt)
                                                    );
                                                    return (
                                                        <>
                                                            <select value={normalizeWaitlistStatus(selectedProfile.status)} onChange={e => handleUpdateStatus(selectedProfile.id, e.target.value as any)} className="p-1 border rounded text-sm w-48 bg-gray-50 font-medium">
                                                                <option value="Submitted New Application">Submitted New Application</option>
                                                                <option value="Application Review">Application Review</option>
                                                                <option value="Pending/Applied">Pending/Applied</option>
                                                                <option value="Compliance Review">Compliance Review</option>
                                                                <option value="Eligible">Eligible</option>
                                                                <option value="Approved" disabled={!canSetComplianceOutcome}>Compliance Approved {!canSetComplianceOutcome ? '(Requires Review)' : ''}</option>
                                                                <option value="Corrections Requested" disabled={!canSetComplianceOutcome}>Reviewed Needs Corrections {!canSetComplianceOutcome ? '(Requires Review)' : ''}</option>
                                                                <option value="Denied" disabled={!canSetComplianceOutcome}>Compliance Reviewed Denied {!canSetComplianceOutcome ? '(Requires Review)' : ''}</option>
                                                                <option value="Not Eligible">Not Eligible</option>
                                                                <option value="Cancelled">Cancelled</option>
                                                                <option value="Removed">Removed</option>
                                                            </select>
                                                            {!canSetComplianceOutcome && (
                                                                <span className="text-[10px] text-amber-700 font-medium text-right max-w-[200px]">
                                                                    Must be submitted to &amp; reviewed by Compliance before decision.
                                                                </span>
                                                            )}
                                                        </>
                                                    );
                                                })()}
                                            </dd>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <dt className="text-gray-500">Overall Profile Status:</dt>
                                            <dd className="flex flex-col items-end gap-1.5">
                                                <select value={selectedProfile.profileStatus || 'Pending'} onChange={e => handleUpdateProfileStatus(selectedProfile.id, e.target.value as any)} className="p-1 border rounded text-sm w-48 bg-gray-50 font-medium">
                                                    <option value="Pending">Pending</option>
                                                    <option value="Active">Active</option>
                                                    <option value="Inactive">Inactive</option>
                                                </select>
                                                {selectedProfile.needsClientSignature && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setClientSignModalProfile(selectedProfile)}
                                                        className="px-2.5 py-1 rounded-md text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 inline-flex items-center gap-1.5 transition-colors"
                                                    >
                                                        <FileSignature className="w-3.5 h-3.5 text-amber-700" />
                                                        <span>Needs Client Signatures — Collect Now</span>
                                                    </button>
                                                )}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>
                                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                                    <h3 className="font-semibold text-gray-900 mb-4 border-b pb-2">Dates & Certification Type</h3>
                                    <dl className="space-y-3 text-sm">
                                        <div className="flex justify-between items-center">
                                            <dt className="text-gray-500">Certification Date:</dt>
                                            <dd>
                                                <input 
                                                    type="date" 
                                                    value={selectedProfile.certificationDate || ''} 
                                                    onChange={e => handleUpdateProfileField(selectedProfile.id, 'certificationDate', e.target.value)} 
                                                    className="p-1 border rounded text-xs w-40 bg-gray-50 font-medium" 
                                                />
                                            </dd>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <dt className="text-gray-500">Expiration Date:</dt>
                                            <dd>
                                                <input 
                                                    type="date" 
                                                    value={selectedProfile.certificationExpirationDate || ''} 
                                                    onChange={e => handleUpdateProfileField(selectedProfile.id, 'certificationExpirationDate', e.target.value)} 
                                                    className="p-1 border rounded text-xs w-40 bg-gray-50 font-medium" 
                                                />
                                            </dd>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <dt className="text-gray-500">Certification Type:</dt>
                                            <dd>
                                                <select 
                                                    value={selectedProfile.certificationType || 'Annual'} 
                                                    onChange={e => handleUpdateProfileField(selectedProfile.id, 'certificationType', e.target.value)} 
                                                    className="p-1 border rounded text-xs w-40 bg-gray-50 font-medium"
                                                >
                                                    <option value="Annual">Annual</option>
                                                    <option value="Interim">Interim</option>
                                                    <option value="Change">Change</option>
                                                    <option value="As Needed">As Needed</option>
                                                </select>
                                            </dd>
                                        </div>
                                    </dl>
                                </div>
                                {(selectedProfile.complianceReviewedAt || selectedProfile.status === 'Approved' || selectedProfile.status === 'Corrections Requested' || selectedProfile.status === 'Denied') && (() => {
                                    const uncheckedMarginItems = (selectedProfile.complianceReviewMarginChecklist || []).filter(m => !m.checked);
                                    const correctionItemsList = selectedProfile.complianceCorrectionItems || [];
                                    const outcomeStyle =
                                        selectedProfile.status === 'Approved'
                                            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                                            : selectedProfile.status === 'Denied'
                                            ? 'bg-red-50 border-red-200 text-red-950'
                                            : 'bg-yellow-50 border-yellow-300 text-yellow-950';
                                    const outcomeLabel =
                                        selectedProfile.status === 'Approved'
                                            ? 'Compliance Approved'
                                            : selectedProfile.status === 'Denied'
                                            ? 'Compliance Reviewed Denied'
                                            : selectedProfile.status === 'Corrections Requested'
                                            ? 'Reviewed Needs Corrections'
                                            : selectedProfile.status;
                                    return (
                                        <div className={`p-5 rounded-xl border col-span-full space-y-3 ${outcomeStyle}`}>
                                            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-black/10">
                                                <h3 className="font-bold text-sm flex items-center gap-2">
                                                    <AlertTriangle className="w-4 h-4 shrink-0" />
                                                    <span>Compliance Review Decision: {outcomeLabel}</span>
                                                </h3>
                                                <span className="text-xs font-mono tabular-nums">
                                                    {selectedProfile.complianceReviewedBy ? `Reviewed by ${selectedProfile.complianceReviewedBy}` : 'Compliance Supervisor'}
                                                    {selectedProfile.complianceReviewedAt ? ` · ${new Date(selectedProfile.complianceReviewedAt).toLocaleString()}` : ''}
                                                </span>
                                            </div>
                                            {(selectedProfile.complianceCorrectionNotes || selectedProfile.complianceReviewNotes) && (
                                                <div className="text-xs whitespace-pre-wrap bg-white/80 p-3 rounded-lg border border-black/10">
                                                    <strong className="block mb-1">Reviewer Notes &amp; Necessary Corrections:</strong>
                                                    {selectedProfile.complianceCorrectionNotes || selectedProfile.complianceReviewNotes}
                                                </div>
                                            )}
                                            {correctionItemsList.length > 0 && (
                                                <ul className="space-y-1 text-xs">
                                                    {correctionItemsList.map(ci => (
                                                        <li key={ci.id} className="flex items-start gap-2 bg-white/80 px-3 py-1.5 rounded border border-black/10">
                                                            <span className="font-bold text-rose-700">•</span>
                                                            <span>{ci.text}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                            {uncheckedMarginItems.length > 0 && (
                                                <div className="text-xs space-y-1">
                                                    <strong className="block">Deselected Compliance Checklist Items:</strong>
                                                    {uncheckedMarginItems.map(m => (
                                                        <div key={m.id} className="bg-white/80 px-3 py-1.5 rounded border border-black/10">
                                                            <span className="font-semibold">{m.label}</span>
                                                            {(m.comment || selectedProfile.complianceReviewDocumentNotes?.[m.id]?.note) && (
                                                                <span className="block text-slate-600 mt-0.5">
                                                                    Comment: {m.comment || selectedProfile.complianceReviewDocumentNotes?.[m.id]?.note}
                                                                </span>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })()}
                                {selectedProfile.reviewedByAgentName && (
                                    <div className="bg-white p-5 rounded-xl border border-slate-200 col-span-full">
                                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-slate-100">
                                            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                                                <UserCheck className="w-4 h-4 text-blue-600" />
                                                Agent Reviewing Application
                                            </h3>
                                            <span className="text-xs font-mono text-slate-500 tabular-nums">
                                                Started {selectedProfile.reviewStartedAt ? new Date(selectedProfile.reviewStartedAt).toLocaleString() : '—'}
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                                            <div>
                                                <span className="block text-xs text-slate-500">Reviewing Agent</span>
                                                <span className="font-semibold text-slate-900">{selectedProfile.reviewedByAgentName}</span>
                                            </div>
                                            <div>
                                                <span className="block text-xs text-slate-500">Employee ID</span>
                                                <span className="font-mono text-slate-800">{selectedProfile.reviewedByAgentEmpId || 'STAFF'}</span>
                                            </div>
                                            <div>
                                                <span className="block text-xs text-slate-500">Agent Contact</span>
                                                <span className="text-slate-800">{selectedProfile.reviewedByAgentEmail || 'helpdesk@myampcg.online'}</span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                                {(selectedProfile.status === 'Cancelled' || selectedProfile.cancelledAt) && (
                                    <div className="bg-rose-50/60 p-5 rounded-xl border border-rose-200 col-span-full">
                                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                            <h3 className="font-semibold text-rose-900 flex items-center gap-2">
                                                <XCircle className="w-4 h-4 text-rose-600" />
                                                Application Cancellation Record
                                            </h3>
                                            <span className="text-xs font-mono text-rose-700 tabular-nums">
                                                {selectedProfile.cancelledAt ? new Date(selectedProfile.cancelledAt).toLocaleString() : ''}
                                            </span>
                                        </div>
                                        <p className="text-sm text-rose-900">
                                            <strong>Cancelled By:</strong> {selectedProfile.cancelledByAgentName || 'Staff'} ({selectedProfile.cancelledByAgentEmpId || 'STAFF'})
                                        </p>
                                        {selectedProfile.cancellationReason && (
                                            <p className="text-sm text-rose-800 mt-1">
                                                <strong>Reason:</strong> {selectedProfile.cancellationReason}
                                            </p>
                                        )}
                                    </div>
                                )}
                                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm col-span-full">
                                    <h3 className="font-semibold text-gray-900 mb-3 border-b pb-2">Application &amp; 0059 TIC Summary</h3>
                                    {selectedProfile.ticData ? (
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                                            <div>
                                                <span className="block text-xs text-slate-500">Development / Unit</span>
                                                <span className="font-medium text-slate-900">{selectedProfile.ticData.propertyName || '—'} {selectedProfile.ticData.unitNumber ? `· Unit ${selectedProfile.ticData.unitNumber}` : ''}</span>
                                            </div>
                                            <div>
                                                <span className="block text-xs text-slate-500">Household Size</span>
                                                <span className="font-medium text-slate-900 tabular-nums">{selectedProfile.ticData.householdSize || selectedProfile.ticData.householdMembers?.length || 1} Person(s)</span>
                                            </div>
                                            <div>
                                                <span className="block text-xs text-slate-500">Gross Annual Income</span>
                                                <span className="font-mono font-medium text-slate-900 tabular-nums">${Number(selectedProfile.ticData.annualIncome || 0).toLocaleString()}</span>
                                            </div>
                                            <div>
                                                <span className="block text-xs text-slate-500">Total Assets</span>
                                                <span className="font-mono font-medium text-slate-900 tabular-nums">${Number(selectedProfile.ticData.totalAssets || 0).toLocaleString()}</span>
                                            </div>
                                        </div>
                                    ) : (
                                        <p className="text-sm text-gray-500 italic">This profile was generated from an intake process. Detailed application values (like income, household size) are attached to the generated T.I.C. form in the documents tab.</p>
                                    )}
                                </div>

                                {(selectedProfile.submitterInfo || selectedProfile.employmentInfo || selectedProfile.tosAgreement || (selectedProfile.generatedAttachments && selectedProfile.generatedAttachments.length > 0)) && (() => {
                                    const sub = selectedProfile.submitterInfo || selectedProfile.ticData?.submitterInfo;
                                    const emp = selectedProfile.employmentInfo || selectedProfile.ticData?.employmentInfo;
                                    const tos = selectedProfile.tosAgreement || selectedProfile.ticData?.tosAgreement;
                                    const combinedDoc = (selectedProfile.generatedAttachments || []).find(a => a.isCombinedPacket || a.key === 'combined_packet');
                                    const empLabel =
                                        emp?.employmentSelection === 'both'
                                            ? 'Employed & Self-Employed'
                                            : emp?.isCurrentlyEmployed
                                            ? `Employed (${emp.employerName || 'Employer Verification Included'})`
                                            : emp?.isSelfEmployed
                                            ? `Self-Employed (${emp.businessName || 'Affidavit Included'})`
                                            : 'Not Currently Employed';
                                    return (
                                        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm col-span-full space-y-3">
                                            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
                                                <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                                                    <ClipboardList className="w-4 h-4 text-blue-600" />
                                                    Checklist Submitter, Employment &amp; TOS Disclosures
                                                </h3>
                                                {combinedDoc && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleViewPdf(combinedDoc.filename, combinedDoc.content)}
                                                        className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
                                                    >
                                                        <Eye className="w-3.5 h-3.5" />
                                                        <span>View Combined Packet PDF</span>
                                                    </button>
                                                )}
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                                                <div>
                                                    <span className="block text-xs text-slate-500">Submitter</span>
                                                    <span className="font-semibold text-slate-900">{sub?.submitterName || selectedProfile.clientName}</span>
                                                    <span className="block text-xs text-slate-500">
                                                        {sub?.submittedByType || 'Applicant (Self)'} · {sub?.submitterEmail || selectedProfile.email || '—'}
                                                    </span>
                                                </div>
                                                <div>
                                                    <span className="block text-xs text-slate-500">Employment Status</span>
                                                    <span className="font-semibold text-slate-900">{empLabel}</span>
                                                </div>
                                                <div>
                                                    <span className="block text-xs text-slate-500">Terms of Service (TOS.ampcg.online)</span>
                                                    <span className={`font-semibold ${tos?.accepted ? 'text-emerald-700' : 'text-amber-700'}`}>
                                                        {tos?.accepted ? 'Agreed & Verified' : 'Pending'}
                                                    </span>
                                                    {tos?.acceptedAt && (
                                                        <span className="block text-xs font-mono text-slate-500 tabular-nums">
                                                            {new Date(tos.acceptedAt).toLocaleString()}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>
                        )}

                        {profileTab === 'documents' && (
                            <div className="space-y-6">
                                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                                    {(() => {
                                        const coreItems = [
                                            { key: 'app', name: 'Application (Pre-filled L-30)' },
                                            { key: 'tic', name: 'T.I.C (Tenant Income Certification)' },
                                            { key: 'qualificationDocs', name: 'Qualification Docs & Referral' },
                                            { key: 'consentToRelease', name: 'Consent To Release (Signed)' },
                                            { key: 'programGuidelines', name: 'Program Guidelines (Signed)' },
                                            { key: 'acceptanceOfProgramRules', name: 'Acceptance of Program Rules (Signed)' },
                                            { key: 'creditCheckVerification', name: 'Credit Check & Financial Screening (Stripe)' }
                                        ];
                                        const mergedCustomTemplates = [...(customChecklistItems || []), ...(selectedProfile.customChecklistItems || [])].filter(
                                            (item, idx, arr) => arr.findIndex(x => x.key === item.key) === idx
                                        );
                                        const customStates = mergedCustomTemplates.map(ct => {
                                            const resolvedFile = resolveCoreDocFile(selectedProfile, ct.key);
                                            const hasViewablePdf = Boolean(resolvedFile?.content?.trim());
                                            const isChecked = Boolean(selectedProfile.documents?.customChecklistDocs?.[ct.key]?.checked && hasViewablePdf);
                                            return { ct, resolvedFile, hasViewablePdf, isChecked };
                                        });
                                        const generatedVerifs = selectedProfile.verificationTrackers || [];
                                        const coreStates = coreItems.map(doc => {
                                            const resolvedFile = resolveCoreDocFile(selectedProfile, doc.key);
                                            const hasViewablePdf = Boolean(resolvedFile?.content?.trim());
                                            const isChecked = Boolean(selectedProfile.documents?.[doc.key as keyof typeof selectedProfile.documents] && hasViewablePdf);
                                            return { doc, resolvedFile, hasViewablePdf, isChecked };
                                        });
                                        const coreReceivedCount = coreStates.filter(c => c.isChecked).length;
                                        const requiredCustomStates = customStates.filter(c => c.ct.required);
                                        const customRequiredReceivedCount = requiredCustomStates.filter(c => c.isChecked).length;
                                        const verifReceivedCount = generatedVerifs.filter(v => {
                                            const tf = resolveTrackerFile(v, selectedProfile);
                                            return v.status === 'Received & Verified' && Boolean(tf?.content?.trim());
                                        }).length;
                                        const isSigLocked = Boolean(selectedProfile.needsClientSignature);
                                        const isItem10Checked = Boolean(!isSigLocked && selectedProfile.documents?.allDocsSignedByClient);
                                        const totalRequiredCount = coreItems.length + requiredCustomStates.length + generatedVerifs.length + 1;
                                        const totalReceivedCount = coreReceivedCount + customRequiredReceivedCount + verifReceivedCount + (isItem10Checked ? 1 : 0);
                                        const allDocumentsReceived = !isSigLocked && totalRequiredCount > 0 && totalReceivedCount === totalRequiredCount;
                                        const finalRowNumber = coreItems.length + generatedVerifs.length + customStates.length + 1;

                                        return (
                                            <>
                                                <div className="flex flex-wrap items-center justify-between gap-3 mb-4 border-b pb-3">
                                                    <div>
                                                        <h3 className="font-semibold text-gray-900">Required Core Documents</h3>
                                                        <p className="text-xs text-gray-500 mt-0.5">
                                                            Check each document and generated verification as <strong>Received</strong> ({totalReceivedCount}/{totalRequiredCount} received) to enable application submission.
                                                        </p>
                                                    </div>
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        {selectedProfile.needsClientSignature && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setClientSignModalProfile(selectedProfile)}
                                                                className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 inline-flex items-center gap-1.5 transition-colors shadow-2xs"
                                                            >
                                                                <FileSignature className="w-3.5 h-3.5 text-amber-700" />
                                                                <span>Needs Client Signatures</span>
                                                            </button>
                                                        )}
                                                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${allDocumentsReceived ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-amber-100 text-amber-800 border border-amber-200'}`}>
                                                            {totalReceivedCount} / {totalRequiredCount} Received
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowAppSpecificAddForm(v => !v)}
                                                            className="px-3 py-1.5 text-xs font-bold text-purple-900 bg-purple-50 hover:bg-purple-100 border border-purple-300 rounded-lg inline-flex items-center gap-1 transition-colors"
                                                            title="Add a compliance checklist requirement specific to this application only"
                                                        >
                                                            <Plus className="w-3.5 h-3.5" />
                                                            <span>{showAppSpecificAddForm ? 'Close Add Item' : 'Add Checklist Item (This App)'}</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleUnselectAllChecklistItems(selectedProfile.id)}
                                                            className="px-3 py-1.5 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 border border-gray-300 rounded-lg transition-colors"
                                                            title="Unselect all items on the document checklist"
                                                        >
                                                            Unselect All
                                                        </button>
                                                    </div>
                                                </div>

                                                {showAppSpecificAddForm && (
                                                    <form
                                                        onSubmit={(e) => handleAddAppSpecificChecklistItem(e, selectedProfile.id)}
                                                        className="mb-4 p-4 rounded-xl border border-purple-200 bg-purple-50/60 space-y-3"
                                                    >
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <div>
                                                                <h4 className="text-xs font-bold uppercase tracking-wider text-purple-950">
                                                                    Add Application-Specific Checklist Requirement
                                                                </h4>
                                                                <p className="text-[11px] text-purple-800">
                                                                    Applies ONLY to <strong>{selectedProfile.clientName}</strong> ({selectedProfile.clientFileNumber || selectedProfile.id}) — does not modify global checklists for other applicants.
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                            <div>
                                                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                                                    Document / Requirement Title *
                                                                </label>
                                                                <input
                                                                    type="text"
                                                                    required
                                                                    value={appItemTitle}
                                                                    onChange={(e) => setAppItemTitle(e.target.value)}
                                                                    placeholder="e.g., Lease Addendum / Reasonable Accommodation Form"
                                                                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                                                    Category
                                                                </label>
                                                                <input
                                                                    type="text"
                                                                    value={appItemCategory}
                                                                    onChange={(e) => setAppItemCategory(e.target.value)}
                                                                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
                                                                />
                                                            </div>
                                                            <div className="sm:col-span-2">
                                                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                                                    Instructions / Notes (Optional)
                                                                </label>
                                                                <input
                                                                    type="text"
                                                                    value={appItemDesc}
                                                                    onChange={(e) => setAppItemDesc(e.target.value)}
                                                                    placeholder="Printed on this applicant's checklist and generated PDF..."
                                                                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
                                                                />
                                                            </div>
                                                        </div>
                                                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                                            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={appItemRequired}
                                                                    onChange={(e) => setAppItemRequired(e.target.checked)}
                                                                    className="w-4 h-4 accent-purple-700"
                                                                />
                                                                <span>Required for this application&apos;s Compliance Submission</span>
                                                            </label>
                                                            <button
                                                                type="submit"
                                                                disabled={!appItemTitle.trim()}
                                                                className="px-4 py-1.5 bg-purple-700 hover:bg-purple-800 disabled:bg-slate-300 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1"
                                                            >
                                                                <Plus className="w-3.5 h-3.5" />
                                                                <span>Add to This Application</span>
                                                            </button>
                                                        </div>
                                                    </form>
                                                )}

                                                {selectedProfile.needsClientSignature && (
                                                    <div className="mb-4 p-3.5 bg-amber-50 border border-amber-300 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                        <div className="flex items-start gap-2.5">
                                                            <FileSignature className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                                                            <div className="text-xs text-amber-950 leading-relaxed">
                                                                <strong className="block text-sm">Needs Client Signatures</strong>
                                                                This intake was saved with <strong>Client Not Present, to Sign</strong>. Click the button to reopen &ldquo;Documents for Review &amp; Signature&rdquo; and allow the client to sign.
                                                            </div>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => setClientSignModalProfile(selectedProfile)}
                                                            className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg shadow-xs whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors"
                                                        >
                                                            <FileSignature className="w-3.5 h-3.5" />
                                                            <span>Needs Client Signatures — Open Signing Screen</span>
                                                        </button>
                                                    </div>
                                                )}

                                                <div className="overflow-x-auto border border-gray-100 rounded-xl mb-4">
                                                    <table className="min-w-full divide-y divide-gray-100 text-sm">
                                                        <thead className="bg-gray-50/75 text-xs text-gray-500 uppercase tracking-wider font-semibold text-left">
                                                            <tr>
                                                                <th scope="col" className="px-4 py-3">Document Checklist</th>
                                                                <th scope="col" className="px-4 py-3">Receipt Status</th>
                                                                <th scope="col" className="px-4 py-3">Upload / Sent Date</th>
                                                                <th scope="col" className="px-4 py-3">Received / Signature Date</th>
                                                                <th scope="col" className="px-4 py-3 text-right">Generated PDF</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-gray-100 text-gray-700 bg-white">
                                                            {coreStates.map(({ doc, resolvedFile, hasViewablePdf, isChecked }) => {
                                                                const uploadDateStr = hasViewablePdf
                                                                    ? (resolvedFile?.uploadDate || selectedProfile.certificationDate || new Date().toLocaleDateString('en-US'))
                                                                    : '—';
                                                                const signatureDateStr = hasViewablePdf
                                                                    ? (resolvedFile?.signatureDate || selectedProfile.certificationDate || new Date().toLocaleDateString('en-US'))
                                                                    : '—';
                                                                const isBusyRow = generatingDocKey === doc.key;
                                                                const sigMap: Record<string, string> = {
                                                                    ...(selectedProfile.documentSignatures || {}),
                                                                    ...(selectedProfile.ticData?.documentSignatures || {}),
                                                                };
                                                                const docAliases: Record<string, string[]> = {
                                                                    app: ['app', 'application_pdf'],
                                                                    tic: ['tic', 'tic_0059'],
                                                                    qualificationDocs: ['qualificationDocs', 'qualification_docs'],
                                                                    consentToRelease: ['consentToRelease', 'consent_to_release', 'consent'],
                                                                    programGuidelines: ['programGuidelines', 'program_guidelines'],
                                                                    acceptanceOfProgramRules: ['acceptanceOfProgramRules', 'acceptance_of_program_rules'],
                                                                    creditCheckVerification: ['creditCheckVerification', 'credit_check_verification'],
                                                                };
                                                                const hasDocSignature =
                                                                    (docAliases[doc.key] || [doc.key]).some((k) => Boolean(sigMap[k])) ||
                                                                    (!isSigLocked && Boolean(selectedProfile.allFormsSigned || selectedProfile.signatureDataUrl || selectedProfile.ticData?.tenantSignatureUrl));
                                                                
                                                                return (
                                                                    <tr key={doc.key} className="hover:bg-gray-50/50 transition-colors">
                                                                        <td className="px-4 py-3">
                                                                            <div className="flex flex-wrap items-center gap-2">
                                                                                <label className="flex items-center gap-3 cursor-pointer">
                                                                                    <input 
                                                                                        type="checkbox" 
                                                                                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer accent-blue-600" 
                                                                                        checked={isChecked} 
                                                                                        disabled={isBusyRow}
                                                                                        onChange={e => handleUpdateDocStatus(selectedProfile.id, doc.key as any, e.target.checked)} 
                                                                                    />
                                                                                    <span className="font-medium text-gray-800">{doc.name}</span>
                                                                                </label>
                                                                                {hasDocSignature ? (
                                                                                    <span className="px-1.5 py-0.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 text-[10px] font-semibold inline-flex items-center gap-1 whitespace-nowrap">
                                                                                        <CheckCircle className="w-3 h-3 text-emerald-600" />
                                                                                        <span>Signed PDF</span>
                                                                                    </span>
                                                                                ) : (
                                                                                    <span className="px-1.5 py-0.5 rounded border border-amber-300 bg-amber-50 text-amber-900 text-[10px] font-semibold inline-flex items-center gap-1 whitespace-nowrap">
                                                                                        <PenTool className="w-3 h-3 text-amber-700" />
                                                                                        <span>Signature Required</span>
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                        </td>
                                                                        <td className="px-4 py-3">
                                                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                                                                                isChecked 
                                                                                    ? 'bg-green-50 text-green-700' 
                                                                                    : 'bg-amber-50 text-amber-700'
                                                                            }`}>
                                                                                <span className={`w-1.5 h-1.5 rounded-full ${isChecked ? 'bg-green-600' : 'bg-amber-600'}`} />
                                                                                {isChecked ? 'Received' : (hasViewablePdf ? 'PDF Ready (Unselected)' : 'Pending Receipt')}
                                                                            </span>
                                                                        </td>
                                                                        <td className="px-4 py-3 text-xs font-mono text-gray-500">
                                                                            {uploadDateStr}
                                                                        </td>
                                                                        <td className="px-4 py-3 text-xs font-mono text-gray-500">
                                                                            {signatureDateStr}
                                                                        </td>
                                                                        <td className="px-4 py-3 text-right whitespace-nowrap">
                                                                            {resolvedFile && hasViewablePdf ? (
                                                                                <div className="inline-flex items-center gap-2">
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => handleViewPdf(resolvedFile.name, resolvedFile.content, { profileId: selectedProfile.id, fileId: resolvedFile.id })}
                                                                                        className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-md text-xs font-semibold inline-flex items-center gap-1"
                                                                                        title={doc.key === 'tic' ? 'View Generated HUD 0059 TIC / Tenant Income Certification' : `View ${resolvedFile.name}`}
                                                                                    >
                                                                                        <Eye className="w-3.5 h-3.5" />
                                                                                        <span>{doc.key === 'tic' ? 'View PDF (HUD 0059 TIC)' : 'View PDF'}</span>
                                                                                    </button>
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => setDeleteDocModal({
                                                                                            profileId: selectedProfile.id,
                                                                                            fileId: resolvedFile.id,
                                                                                            fileName: resolvedFile.name,
                                                                                            docKey: doc.key,
                                                                                        })}
                                                                                        className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-md text-xs font-semibold inline-flex items-center gap-1"
                                                                                        title={`Delete ${resolvedFile.name}`}
                                                                                    >
                                                                                        <Trash2 className="w-3.5 h-3.5" />
                                                                                        <span>Delete</span>
                                                                                    </button>
                                                                                </div>
                                                                            ) : doc.key === 'tic' ? (
                                                                                <button
                                                                                    type="button"
                                                                                    disabled={isBusyRow}
                                                                                    onClick={() => handleViewOrGenerateHud0059Tic(selectedProfile)}
                                                                                    className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 disabled:opacity-50 text-blue-700 border border-blue-200 rounded-md text-xs font-semibold inline-flex items-center gap-1"
                                                                                    title="Generate & View HUD 0059 TIC / Tenant Income Certification PDF"
                                                                                >
                                                                                    <Eye className="w-3.5 h-3.5" />
                                                                                    <span>{isBusyRow ? 'Generating HUD 0059...' : 'View PDF (HUD 0059 TIC)'}</span>
                                                                                </button>
                                                                            ) : (
                                                                                <button
                                                                                    type="button"
                                                                                    disabled={isBusyRow}
                                                                                    onClick={() => handleUpdateDocStatus(selectedProfile.id, doc.key as any, true)}
                                                                                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 border border-slate-300 rounded-md text-xs font-semibold"
                                                                                >
                                                                                    {isBusyRow ? 'Generating...' : 'Generate PDF'}
                                                                                </button>
                                                                            )}
                                                                        </td>
                                                                    </tr>
                                                                );
                                                            })}
                                                            {generatedVerifs.map((tracker) => {
                                                                const trackerFile = resolveTrackerFile(tracker, selectedProfile);
                                                                const hasTrackerPdf = Boolean(trackerFile?.content?.trim());
                                                                const isVerifReceived = Boolean(tracker.status === 'Received & Verified' && hasTrackerPdf);
                                                                return (
                                                                    <tr key={tracker.id} className="bg-teal-50/20 hover:bg-teal-50/40 transition-colors">
                                                                        <td className="px-4 py-3">
                                                                            <label className="flex items-center gap-3 cursor-pointer">
                                                                                <input 
                                                                                    type="checkbox" 
                                                                                    className="w-4 h-4 text-teal-600 rounded border-gray-300 focus:ring-teal-500 cursor-pointer accent-teal-600" 
                                                                                    checked={isVerifReceived} 
                                                                                    onChange={e => handleToggleVerificationChecklistItem(selectedProfile.id, tracker.id, e.target.checked)} 
                                                                                />
                                                                                <span className="font-medium text-gray-800">
                                                                                    <span className="inline-block mr-1.5 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded bg-teal-100 text-teal-800">
                                                                                        Generated Verif
                                                                                    </span>
                                                                                    {tracker.docTitle}
                                                                                </span>
                                                                            </label>
                                                                        </td>
                                                                        <td className="px-4 py-3">
                                                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                                                                                isVerifReceived 
                                                                                    ? 'bg-green-50 text-green-700' 
                                                                                    : 'bg-amber-50 text-amber-700'
                                                                            }`}>
                                                                                <span className={`w-1.5 h-1.5 rounded-full ${isVerifReceived ? 'bg-green-600' : 'bg-amber-600'}`} />
                                                                                {isVerifReceived ? 'Received' : (hasTrackerPdf ? 'PDF Ready (Pending Check)' : 'Pending Receipt')}
                                                                            </span>
                                                                        </td>
                                                                        <td className="px-4 py-3 text-xs font-mono text-gray-500">
                                                                            {tracker.dateSent || '—'}
                                                                        </td>
                                                                        <td className="px-4 py-3 text-xs font-mono text-gray-500">
                                                                            {isVerifReceived ? (tracker.dateReceived || new Date().toLocaleDateString()) : '—'}
                                                                        </td>
                                                                        <td className="px-4 py-3 text-right whitespace-nowrap">
                                                                            <div className="inline-flex items-center gap-2">
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => handleViewTrackerPdf(tracker, selectedProfile)}
                                                                                    className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-md text-xs font-semibold inline-flex items-center gap-1"
                                                                                >
                                                                                    <Eye className="w-3.5 h-3.5" />
                                                                                    <span>{hasTrackerPdf ? 'View PDF' : 'Generate PDF'}</span>
                                                                                </button>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => {
                                                                                        if (trackerFile) {
                                                                                            setDeleteDocModal({
                                                                                                profileId: selectedProfile.id,
                                                                                                fileId: trackerFile.id,
                                                                                                fileName: trackerFile.name,
                                                                                                trackerId: tracker.id,
                                                                                            });
                                                                                        } else {
                                                                                            setDeleteConfirmModal({
                                                                                                profileId: selectedProfile.id,
                                                                                                trackerId: tracker.id,
                                                                                                docTitle: tracker.docTitle,
                                                                                            });
                                                                                        }
                                                                                    }}
                                                                                    className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-md text-xs font-semibold inline-flex items-center gap-1"
                                                                                >
                                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                                    <span>Delete</span>
                                                                                </button>
                                                                            </div>
                                                                        </td>
                                                                    </tr>
                                                                );
                                                            })}
                                                            {customStates.map(({ ct, resolvedFile, hasViewablePdf, isChecked }) => {
                                                                const uploadDateStr = hasViewablePdf
                                                                    ? (resolvedFile?.uploadDate || selectedProfile.certificationDate || new Date().toLocaleDateString('en-US'))
                                                                    : '—';
                                                                const signatureDateStr = hasViewablePdf
                                                                    ? (resolvedFile?.signatureDate || selectedProfile.certificationDate || new Date().toLocaleDateString('en-US'))
                                                                    : '—';
                                                                const isBusyRow = generatingDocKey === ct.key;
                                                                const isAppSpecific = (selectedProfile.customChecklistItems || []).some(a => a.key === ct.key);
                                                                return (
                                                                    <tr key={ct.key} className={`${isAppSpecific ? 'bg-purple-50/30 hover:bg-purple-50/50' : 'bg-indigo-50/20 hover:bg-indigo-50/40'} transition-colors`}>
                                                                        <td className="px-4 py-3">
                                                                            <div className="flex flex-wrap items-center gap-2">
                                                                                <label className="flex items-center gap-3 cursor-pointer">
                                                                                    <input
                                                                                        type="checkbox"
                                                                                        className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500 cursor-pointer accent-indigo-600"
                                                                                        checked={isChecked}
                                                                                        disabled={isBusyRow}
                                                                                        onChange={e => handleToggleCustomChecklistDoc(selectedProfile.id, ct, e.target.checked)}
                                                                                    />
                                                                                    <span className="font-medium text-gray-800 flex flex-wrap items-center gap-1.5">
                                                                                        <span className={`px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded ${
                                                                                            isAppSpecific
                                                                                                ? 'bg-purple-100 text-purple-900 border border-purple-200'
                                                                                                : 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                                                                                        }`}>
                                                                                            {isAppSpecific ? 'This App Only' : 'Global Admin'}
                                                                                        </span>
                                                                                        <span className={`px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded ${
                                                                                            ct.required
                                                                                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                                                                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                                                                                        }`}>
                                                                                            {ct.required ? 'Required' : 'Optional'}
                                                                                        </span>
                                                                                        <span>{ct.title}</span>
                                                                                    </span>
                                                                                </label>
                                                                                {Boolean(selectedProfile.documentSignatures?.[ct.key] || selectedProfile.ticData?.documentSignatures?.[ct.key] || (!isSigLocked && (selectedProfile.allFormsSigned || selectedProfile.signatureDataUrl))) ? (
                                                                                    <span className="px-1.5 py-0.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 text-[10px] font-semibold inline-flex items-center gap-1 whitespace-nowrap">
                                                                                        <CheckCircle className="w-3 h-3 text-emerald-600" />
                                                                                        <span>Signed PDF</span>
                                                                                    </span>
                                                                                ) : (
                                                                                    <span className="px-1.5 py-0.5 rounded border border-amber-300 bg-amber-50 text-amber-900 text-[10px] font-semibold inline-flex items-center gap-1 whitespace-nowrap">
                                                                                        <PenTool className="w-3 h-3 text-amber-700" />
                                                                                        <span>Signature Required</span>
                                                                                    </span>
                                                                                )}
                                                                                {isAppSpecific && (
                                                                                    <div className="inline-flex items-center gap-2 ml-1 text-[11px]">
                                                                                        <button
                                                                                            type="button"
                                                                                            onClick={() => handleToggleAppSpecificRequired(selectedProfile.id, ct.key, !ct.required)}
                                                                                            className="px-1.5 py-0.5 rounded border border-purple-200 bg-white hover:bg-purple-100 text-purple-800 font-semibold"
                                                                                        >
                                                                                            Set {ct.required ? 'Optional' : 'Required'}
                                                                                        </button>
                                                                                        <button
                                                                                            type="button"
                                                                                            onClick={() => handleRemoveAppSpecificChecklistItem(selectedProfile.id, ct.key)}
                                                                                            className="px-1.5 py-0.5 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold"
                                                                                        >
                                                                                            Remove Item
                                                                                        </button>
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        </td>
                                                                        <td className="px-4 py-3">
                                                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                                                                                isChecked
                                                                                    ? 'bg-green-50 text-green-700'
                                                                                    : ct.required
                                                                                    ? 'bg-amber-50 text-amber-700'
                                                                                    : 'bg-slate-100 text-slate-600'
                                                                            }`}>
                                                                                <span className={`w-1.5 h-1.5 rounded-full ${isChecked ? 'bg-green-600' : ct.required ? 'bg-amber-600' : 'bg-slate-400'}`} />
                                                                                {isChecked ? 'Received' : (hasViewablePdf ? 'PDF Ready (Unselected)' : ct.required ? 'Pending Receipt' : 'Optional')}
                                                                            </span>
                                                                        </td>
                                                                        <td className="px-4 py-3 text-xs font-mono text-gray-500">
                                                                            {uploadDateStr}
                                                                        </td>
                                                                        <td className="px-4 py-3 text-xs font-mono text-gray-500">
                                                                            {signatureDateStr}
                                                                        </td>
                                                                        <td className="px-4 py-3 text-right whitespace-nowrap">
                                                                            {resolvedFile && hasViewablePdf ? (
                                                                                <div className="inline-flex items-center gap-2">
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => handleViewPdf(resolvedFile.name, resolvedFile.content, { profileId: selectedProfile.id, fileId: resolvedFile.id })}
                                                                                        className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-md text-xs font-semibold inline-flex items-center gap-1"
                                                                                    >
                                                                                        <Eye className="w-3.5 h-3.5" />
                                                                                        <span>View PDF</span>
                                                                                    </button>
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => setDeleteDocModal({
                                                                                            profileId: selectedProfile.id,
                                                                                            fileId: resolvedFile.id,
                                                                                            fileName: resolvedFile.name,
                                                                                            docKey: ct.key,
                                                                                        })}
                                                                                        className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-md text-xs font-semibold inline-flex items-center gap-1"
                                                                                    >
                                                                                        <Trash2 className="w-3.5 h-3.5" />
                                                                                        <span>Delete</span>
                                                                                    </button>
                                                                                </div>
                                                                            ) : (
                                                                                <button
                                                                                    type="button"
                                                                                    disabled={isBusyRow}
                                                                                    onClick={() => handleToggleCustomChecklistDoc(selectedProfile.id, ct, true)}
                                                                                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 border border-slate-300 rounded-md text-xs font-semibold"
                                                                                >
                                                                                    {isBusyRow ? 'Generating...' : 'Generate PDF'}
                                                                                </button>
                                                                            )}
                                                                        </td>
                                                                    </tr>
                                                                );
                                                            })}
                                                            {/* Final Checklist Signature Attestation Row */}
                                                            <tr className={isSigLocked ? 'bg-amber-50/70' : 'bg-blue-50/20 hover:bg-blue-50/40 transition-colors'}>
                                                                <td className="px-4 py-3">
                                                                    <label className={`flex items-center gap-3 ${isSigLocked ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                                                                        <input
                                                                            type="checkbox"
                                                                            className="w-4 h-4 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500 cursor-pointer accent-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
                                                                            checked={isItem10Checked}
                                                                            disabled={isSigLocked}
                                                                            onChange={e => handleToggleAllDocsSignedChecklist(selectedProfile.id, e.target.checked)}
                                                                        />
                                                                        <span className="font-semibold text-gray-900">
                                                                            {finalRowNumber}. All required documents signed by client
                                                                        </span>
                                                                    </label>
                                                                </td>
                                                                <td className="px-4 py-3">
                                                                    {isSigLocked ? (
                                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                                                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
                                                                            Needs Client Signatures
                                                                        </span>
                                                                    ) : isItem10Checked ? (
                                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-green-50 text-green-700">
                                                                            <span className="w-1.5 h-1.5 rounded-full bg-green-600" />
                                                                            Certified Signed
                                                                        </span>
                                                                    ) : (
                                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
                                                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
                                                                            Pending Selection
                                                                        </span>
                                                                    )}
                                                                </td>
                                                                <td className="px-4 py-3 text-xs font-mono text-gray-500">
                                                                    {selectedProfile.submittedAt ? new Date(selectedProfile.submittedAt).toLocaleDateString('en-US') : (selectedProfile.certificationDate || '—')}
                                                                </td>
                                                                <td className="px-4 py-3 text-xs font-mono text-gray-500">
                                                                    {isSigLocked ? 'Awaiting Signatures' : (selectedProfile.certificationDate || new Date().toLocaleDateString('en-US'))}
                                                                </td>
                                                                <td className="px-4 py-3 text-right whitespace-nowrap">
                                                                    {isSigLocked ? (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setClientSignModalProfile(selectedProfile)}
                                                                            className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-md text-xs font-bold inline-flex items-center gap-1"
                                                                        >
                                                                            <FileSignature className="w-3.5 h-3.5" />
                                                                            <span>Open Signing Screen</span>
                                                                        </button>
                                                                    ) : (
                                                                        <span className="text-xs font-semibold text-emerald-700">
                                                                            Signature Certification
                                                                        </span>
                                                                    )}
                                                                </td>
                                                            </tr>
                                                        </tbody>
                                                    </table>
                                                </div>

                                                {submitFeedback && (
                                                    <div className={`mb-4 p-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
                                                        submitFeedback.type === 'success'
                                                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                                            : 'bg-rose-50 border-rose-200 text-rose-900'
                                                    }`}>
                                                        <span>{submitFeedback.message}</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => setSubmitFeedback(null)}
                                                            className="text-xs font-bold px-2 py-0.5 rounded hover:bg-black/5"
                                                        >
                                                            &times;
                                                        </button>
                                                    </div>
                                                )}

                                                {/* Application Submission Gate */}
                                                {(() => {
                                                    const isComplianceApproved = selectedProfile.status === 'Approved';
                                                    const isComplianceDenied = selectedProfile.status === 'Denied';
                                                    const isNeedsCorrections = selectedProfile.status === 'Corrections Requested';
                                                    const isPendingComplianceReview = Boolean(
                                                        !isComplianceApproved &&
                                                        !isComplianceDenied &&
                                                        !isNeedsCorrections &&
                                                        (selectedProfile.submittedToCompliance || selectedProfile.status === 'Compliance Review')
                                                    );
                                                    const isSubmittedLocked = isPendingComplianceReview || isComplianceApproved || isComplianceDenied;
                                                    const showSubmitGate = isSubmittedLocked || isNeedsCorrections || allDocumentsReceived;
                                                    return (
                                                        <div className={`mb-4 p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                                            isComplianceApproved
                                                                ? 'bg-emerald-50 border-emerald-300'
                                                                : isComplianceDenied
                                                                ? 'bg-red-50 border-red-300'
                                                                : isNeedsCorrections
                                                                ? 'bg-yellow-50 border-yellow-300'
                                                                : isPendingComplianceReview
                                                                ? 'bg-red-50 border-red-300'
                                                                : allDocumentsReceived
                                                                ? 'bg-emerald-50 border-emerald-200'
                                                                : 'bg-amber-50/70 border-amber-200'
                                                        }`}>
                                                            <div className="text-xs">
                                                                {isComplianceApproved ? (
                                                                    <div className="space-y-1">
                                                                        <div className="flex flex-wrap items-center gap-2">
                                                                            <span className="px-2.5 py-0.5 rounded bg-emerald-600 text-white font-bold text-xs">
                                                                                Compliance Approved
                                                                            </span>
                                                                            {selectedProfile.complianceReviewedAt && (
                                                                                <span className="font-mono font-semibold text-emerald-900">
                                                                                    Approved {new Date(selectedProfile.complianceReviewedAt).toLocaleString()}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        <p className="text-emerald-900 font-medium">
                                                                            Compliance review complete — file is approved{selectedProfile.complianceReviewedBy ? ` by ${selectedProfile.complianceReviewedBy}` : ''}.
                                                                        </p>
                                                                    </div>
                                                                ) : isComplianceDenied ? (
                                                                    <div className="space-y-1">
                                                                        <div className="flex flex-wrap items-center gap-2">
                                                                            <span className="px-2.5 py-0.5 rounded bg-red-600 text-white font-bold text-xs">
                                                                                Compliance Reviewed Denied
                                                                            </span>
                                                                            {selectedProfile.complianceReviewedAt && (
                                                                                <span className="font-mono font-semibold text-red-900">
                                                                                    Denied {new Date(selectedProfile.complianceReviewedAt).toLocaleString()}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        <p className="text-red-900 font-medium">
                                                                            Compliance review complete — file was denied{selectedProfile.complianceReviewedBy ? ` by ${selectedProfile.complianceReviewedBy}` : ''}.
                                                                        </p>
                                                                    </div>
                                                                ) : isNeedsCorrections ? (
                                                                    <div className="space-y-1">
                                                                        <div className="flex flex-wrap items-center gap-2">
                                                                            <span className="px-2.5 py-0.5 rounded bg-yellow-400 text-slate-950 border border-yellow-500 font-bold text-xs">
                                                                                Reviewed Needs Corrections
                                                                            </span>
                                                                            {selectedProfile.complianceReviewedAt && (
                                                                                <span className="font-mono font-semibold text-yellow-900">
                                                                                    Reviewed {new Date(selectedProfile.complianceReviewedAt).toLocaleString()}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        <p className="text-yellow-900 font-medium">
                                                                            {allDocumentsReceived
                                                                                ? 'Corrections reviewed — address supervisor feedback and click Resubmit to Compliance Review.'
                                                                                : `Address supervisor corrections and ensure all ${totalRequiredCount} checklist items are selected to resubmit.`}
                                                                        </p>
                                                                    </div>
                                                                ) : isPendingComplianceReview ? (
                                                                    <div className="space-y-1">
                                                                        <div className="flex flex-wrap items-center gap-2">
                                                                            <span className="px-2.5 py-0.5 rounded bg-red-600 text-white font-bold text-xs">
                                                                                Compliance Review
                                                                            </span>
                                                                            {selectedProfile.submittedToComplianceAt && (
                                                                                <span className="font-mono font-semibold text-red-900">
                                                                                    Submitted {new Date(selectedProfile.submittedToComplianceAt).toLocaleString()}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        <p className="text-red-900 font-medium">
                                                                            Application submitted to Compliance Review (Status: {selectedProfile.status}). Submit to Compliance Review is locked until reviewed.
                                                                        </p>
                                                                    </div>
                                                                ) : (
                                                                    <p className={`font-bold ${allDocumentsReceived ? 'text-emerald-900' : 'text-amber-900'}`}>
                                                                        {isSigLocked
                                                                            ? 'Needs Client Signatures — Signature Certification cannot be selected and Submit to Compliance Review is hidden until client signatures are completed.'
                                                                            : allDocumentsReceived
                                                                            ? `All ${totalRequiredCount} required checklist items (including Acceptance of Program Rules & Signature Certification) are selected.`
                                                                            : `All ${totalRequiredCount} required documents, verifications, Acceptance of Program Rules, and Signature Certification must be selected to display Submit to Compliance Review.`}
                                                                    </p>
                                                                )}
                                                            </div>
                                                            {showSubmitGate && (
                                                                <button
                                                                    type="button"
                                                                    disabled={isSubmittedLocked || (isNeedsCorrections && !allDocumentsReceived)}
                                                                    onClick={() => handleSubmitApplication(selectedProfile.id)}
                                                                    className={`px-4 py-2 rounded-lg text-sm font-bold shadow-sm transition-colors shrink-0 ${
                                                                        isComplianceApproved
                                                                            ? 'bg-emerald-600 text-white cursor-default'
                                                                            : isComplianceDenied
                                                                            ? 'bg-red-600 text-white cursor-default'
                                                                            : isPendingComplianceReview
                                                                            ? 'bg-slate-300 text-slate-600 cursor-not-allowed'
                                                                            : isNeedsCorrections && !allDocumentsReceived
                                                                            ? 'bg-yellow-200 text-yellow-900 cursor-not-allowed'
                                                                            : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                                                                    }`}
                                                                >
                                                                    {isComplianceApproved
                                                                        ? 'Compliance Approved'
                                                                        : isComplianceDenied
                                                                        ? 'Compliance Reviewed Denied'
                                                                        : isPendingComplianceReview
                                                                        ? 'Submitted to Compliance Review'
                                                                        : isNeedsCorrections
                                                                        ? 'Resubmit to Compliance Review'
                                                                        : 'Submit to Compliance Review'}
                                                                </button>
                                                            )}
                                                        </div>
                                                    );
                                                })()}
                                            </>
                                        );
                                    })()}

                                    {/* GENERATION TOOLBAR & E-SIGNATURE PAD */}
                                    <div className="mt-4 pt-4 border-t flex flex-wrap items-center justify-between gap-3 bg-gray-50/70 p-4 rounded-xl border border-gray-100">
                                        <div className="flex items-center gap-2">
                                            <button 
                                              type="button" 
                                              onClick={() => {
                                                setESigDocName(`Consent & Program Release Form - ${selectedProfile.clientName}`);
                                                setESigModalOpen(true);
                                              }} 
                                              className="bg-indigo-600 text-white font-bold px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm shadow flex items-center gap-1.5 transition-colors"
                                            >
                                              🖊️ Capture E-Signature Pad
                                            </button>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <div className="relative">
                                                <label htmlFor="activeCertDocTypeSelect" className="sr-only">Select Document Type to Generate</label>
                                                <select
                                                    id="activeCertDocTypeSelect"
                                                    value={selectedDocToGenerate}
                                                    onChange={(e) => setSelectedDocToGenerate(e.target.value)}
                                                    className="bg-white border border-gray-300 text-gray-800 text-sm font-semibold rounded-lg px-3.5 py-2 shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                >
                                                    <option value="income_verif">💼 Employment & Gross Income Verification Form</option>
                                                    <option value="asset_verif">🏦 Asset & Bank Account Verification Form</option>
                                                    <option value="self_employment_affidavit">🧾 Self-Employment Income & Business Affidavit</option>
                                                    <option value="zero_income_affidavit">📋 Under $5,000 / Zero Income Affidavit</option>
                                                    <option value="student_status_affidavit">🎓 Student Status Certification Affidavit</option>
                                                    <option value="app">📝 Tenant Application (Pre-filled L-30)</option>
                                                    <option value="tic">📊 Tenant Income Certification (Form 0059 T.I.C.)</option>
                                                    <option value="qualificationDocs">📑 Qualification Docs & Eligibility Determination</option>
                                                    <option value="consentToRelease">🔒 Consent to Release (Signed Form L-30)</option>
                                                    <option value="programGuidelines">📜 Program Guidelines & TOS Agreement (Signed)</option>
                                                    <option value="acceptanceOfProgramRules">✅ Acceptance of Program Rules (Signed Required)</option>
                                                    <option value="creditCheckVerification">💳 Credit Check & Financial Screening (Stripe)</option>
                                                    <option value="motion">⚖️ Legal Motion / Request for Oral Hearing (Pleading Format)</option>
                                                    {[...(customChecklistItems || []), ...(selectedProfile.customChecklistItems || [])]
                                                        .filter((ci, idx, arr) => arr.findIndex(x => x.key === ci.key) === idx)
                                                        .map((ci) => (
                                                            <option key={ci.key} value={ci.key}>
                                                                📌 {ci.title} ({ci.required ? 'Required' : 'Optional'})
                                                            </option>
                                                        ))}
                                                </select>
                                            </div>

                                            <button 
                                                type="button"
                                                disabled={Boolean(generatingDocKey)}
                                                onClick={() => handleGenerateDocument(selectedProfile, selectedDocToGenerate)}
                                                className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white font-bold px-4 py-2 rounded-lg text-sm shadow flex items-center gap-1.5 transition-colors"
                                            >
                                                {generatingDocKey ? '⏳ Generating PDF...' : '⚡ Generate Selected Verification / Doc'}
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <StripeCreditCheckWidget
                                    compact
                                    applicantName={selectedProfile.clientName}
                                    applicantEmail={selectedProfile.email || ''}
                                    ssnLastFour={selectedProfile.ticData?.householdMembers?.[0]?.ssnLastFour}
                                    annualIncome={selectedProfile.ticData?.incomes?.reduce(
                                        (sum, inc) => sum + (Number(inc.employmentWages || 0) + Number(inc.socSecurityPensions || 0) + Number(inc.publicAssistance || 0) + Number(inc.otherIncome || 0)),
                                        0
                                    )}
                                    profileId={selectedProfile.id}
                                    existingRecord={selectedProfile.creditCheck || selectedProfile.ticData?.creditCheck || null}
                                    onComplete={async (record: CreditCheckRecord) => {
                                        const progName = activePrograms.find(ap => ap.id === selectedProfile.programId)?.name || selectedProfile.programName || 'HUD / LIHTC Program';
                                        const updatedProfile: ClientProgramProfile = {
                                            ...selectedProfile,
                                            creditCheck: record,
                                            ticData: {
                                                ...(selectedProfile.ticData || {}),
                                                creditCheck: record,
                                            },
                                        };
                                        const creditPdfFile = await generateSignedPdfForDocKey(updatedProfile, 'creditCheckVerification', progName);
                                        if (creditPdfFile) {
                                            const latestManaged = managedFilesRef.current || [];
                                            onUpdateState('managedFiles', [...latestManaged, creditPdfFile]);
                                        }
                                        const timestamp = new Date().toLocaleString();
                                        const mergeCreditUpdate = (p: ClientProgramProfile): ClientProgramProfile => {
                                            const prevDocs = p.documents || {
                                                app: false,
                                                tic: false,
                                                qualificationDocs: false,
                                                consentToRelease: false,
                                                programGuidelines: false,
                                                acceptanceOfProgramRules: false,
                                            };
                                            const existingOtherIds = prevDocs.otherDocumentIds || [];
                                            return {
                                                ...p,
                                                creditCheck: record,
                                                ticData: {
                                                    ...(p.ticData || {}),
                                                    creditCheck: record,
                                                },
                                                documents: {
                                                    ...prevDocs,
                                                    creditCheckVerification: Boolean(creditPdfFile?.content?.trim() || prevDocs.creditCheckVerification),
                                                    creditCheckVerificationId: creditPdfFile?.id || prevDocs.creditCheckVerificationId,
                                                    otherDocumentIds: creditPdfFile
                                                        ? Array.from(new Set([...existingOtherIds, creditPdfFile.id]))
                                                        : existingOtherIds,
                                                },
                                                notes:
                                                    (p.notes || '') +
                                                    `[${timestamp}] ${currentUser?.name || 'Agent'}: Stripe Credit Check completed (${record.status.toUpperCase()} · ${record.scoreBand || record.estimatedScore || 'Verified'} · Ref: ${record.stripePaymentIntentId || record.stripeSessionId || record.id}).\n`,
                                            };
                                        };
                                        const latestProfiles = clientProfilesRef.current || [];
                                        const baseProfiles = latestProfiles.some(p => p.id === selectedProfile.id)
                                            ? latestProfiles
                                            : [selectedProfile, ...latestProfiles];
                                        onUpdateState('clientProgramProfiles', baseProfiles.map(p => (p.id === selectedProfile.id ? mergeCreditUpdate(p) : p)));
                                        if ((waitlistAppsRef.current || []).some(w => w.id === selectedProfile.id)) {
                                            setWaitlistApps(prev => prev.map(w => (w.id === selectedProfile.id ? mergeCreditUpdate(w) : w)));
                                        }
                                    }}
                                />

                                {/* VERIFICATION TRACKING QUICK BANNER */}
                                <div className="p-3.5 bg-teal-50 border border-teal-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-teal-900">
                                    <div className="flex items-center gap-2">
                                        <CheckCircle className="w-4 h-4 text-teal-600 shrink-0" />
                                        <span><strong>Verification Tracking:</strong> Track dispatch status, edit recipients, auto-send PDF attachments, and mark verifications received in the <strong>Verifications & Return Procedure</strong> tab.</span>
                                    </div>
                                    <button 
                                        type="button" 
                                        onClick={() => setProfileTab('verifications')} 
                                        className="bg-teal-700 hover:bg-teal-800 text-white font-bold px-3 py-1.5 rounded-lg shrink-0 transition-colors shadow-sm"
                                    >
                                        Go to Verifications Tab →
                                    </button>
                                </div>
                                
                                {((selectedProfile.generatedAttachments && selectedProfile.generatedAttachments.length > 0) || (selectedProfile.certificationChecklist && selectedProfile.certificationChecklist.length > 0)) && (() => {
                                    const genAttachments = selectedProfile.generatedAttachments || [];
                                    const combinedDoc = genAttachments.find(a => a.isCombinedPacket || a.key === 'combined_packet');
                                    const orderedDocs = genAttachments
                                        .filter(a => !a.isCombinedPacket && a.key !== 'combined_packet')
                                        .sort((a, b) => (a.order || 0) - (b.order || 0));
                                    const checklist = selectedProfile.certificationChecklist || [];

                                    return (
                                        <div className="bg-white p-5 rounded-xl border-2 border-slate-900 shadow-sm space-y-4">
                                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                                                <div>
                                                    <h3 className="font-bold text-slate-900 flex items-center gap-2">
                                                        <ClipboardList className="w-5 h-5 text-blue-600" />
                                                        Compiled External Application Packet &amp; Checklist Order
                                                    </h3>
                                                    <p className="text-xs text-slate-500 mt-0.5">
                                                        Combined PDF compiled in Client Certification Checklist order upon submission (TOS: TOS.ampcg.online).
                                                    </p>
                                                </div>
                                                {combinedDoc && (
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleViewPdf(combinedDoc.filename, combinedDoc.content, { profileId: selectedProfile.id, fileId: combinedDoc.id })}
                                                            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5"
                                                        >
                                                            <Eye className="w-3.5 h-3.5" />
                                                            <span>View Combined Packet PDF</span>
                                                        </button>
                                                        <a
                                                            href={combinedDoc.content}
                                                            download={combinedDoc.filename}
                                                            className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5"
                                                        >
                                                            <Download className="w-3.5 h-3.5" />
                                                            <span>Download</span>
                                                        </a>
                                                        <button
                                                            type="button"
                                                            onClick={() => setDeleteDocModal({
                                                                profileId: selectedProfile.id,
                                                                fileId: combinedDoc.id,
                                                                fileName: combinedDoc.filename,
                                                            })}
                                                            className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold rounded-lg inline-flex items-center gap-1"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                            <span>Delete</span>
                                                        </button>
                                                    </div>
                                                )}
                                            </div>

                                            {orderedDocs.length > 0 ? (
                                                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                                                    {orderedDocs.map((doc) => (
                                                        <div key={doc.id} className="px-4 py-2.5 bg-slate-50/70 hover:bg-white flex items-center justify-between gap-3 text-xs transition-colors">
                                                            <div className="min-w-0">
                                                                <span className="font-mono font-bold text-slate-500 mr-2">#{doc.order}</span>
                                                                <span className="font-semibold text-slate-900">{doc.title}</span>
                                                                <span className="ml-2 font-mono text-slate-400">{(doc.size / 1024).toFixed(1)} KB</span>
                                                            </div>
                                                            <div className="flex items-center gap-3 shrink-0">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleViewPdf(doc.filename, doc.content, { profileId: selectedProfile.id, fileId: doc.id })}
                                                                    className="font-semibold text-blue-600 hover:underline"
                                                                >
                                                                    View PDF
                                                                </button>
                                                                <a
                                                                    href={doc.content}
                                                                    download={doc.filename}
                                                                    className="font-semibold text-slate-700 hover:text-slate-900"
                                                                >
                                                                    Download
                                                                </a>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setDeleteDocModal({
                                                                        profileId: selectedProfile.id,
                                                                        fileId: doc.id,
                                                                        fileName: doc.filename,
                                                                    })}
                                                                    className="font-semibold text-rose-600 hover:text-rose-800"
                                                                >
                                                                    Delete
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : checklist.length > 0 && (
                                                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden text-xs">
                                                    {checklist.map((c) => (
                                                        <div key={c.key} className="px-4 py-2 flex items-center justify-between gap-2">
                                                            <span><strong className="font-mono mr-2">#{c.order}</strong>{c.title}</span>
                                                            <span className={c.included ? 'font-semibold text-emerald-700' : 'text-slate-400'}>{c.status}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })()}

                                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                                    <div className="flex justify-between items-center mb-4 border-b pb-2">
                                        <h3 className="font-semibold text-gray-900">Uploaded Certification Documents &amp; Attachments</h3>
                                        <button onClick={() => {
                                            if (onSubmitFile) {
                                                onSubmitFile(selectedProfile);
                                            } else {
                                                alert("Upload functionality would open here.");
                                            }
                                        }} className="text-sm bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium px-3 py-1.5 rounded-lg">Upload New</button>
                                    </div>
                                    
                                    <div className="space-y-2">
                                        {(() => {
                                            const genMap = new Map<string, ManagedFile>();
                                            (selectedProfile.generatedAttachments || []).forEach((att) => {
                                                genMap.set(att.id, {
                                                    id: att.id,
                                                    name: att.filename || `${att.title}.pdf`,
                                                    type: att.mimeType || 'application/pdf',
                                                    size: att.size || Math.round((att.content.length * 3) / 4),
                                                    content: att.content,
                                                    parentId: null,
                                                    uploadDate: att.uploadDate || selectedProfile.certificationDate,
                                                    signatureDate: att.signatureDate || selectedProfile.certificationDate,
                                                });
                                            });
                                            const trackerFileIds = (selectedProfile.verificationTrackers || [])
                                                .map((t) => t.fileId)
                                                .filter((id): id is string => Boolean(id));
                                            const linkedCustomIds = (Object.values(selectedProfile.documents?.customChecklistDocs || {}) as Array<{ fileId?: string } | undefined>)
                                                .map((entry) => entry?.fileId)
                                                .filter((id): id is string => Boolean(id));
                                            const linkedCoreIds = [
                                                selectedProfile.documents?.applicationId,
                                                selectedProfile.documents?.ticId,
                                                selectedProfile.documents?.consentId,
                                                selectedProfile.documents?.qualificationDocsId,
                                                selectedProfile.documents?.programGuidelinesId,
                                                selectedProfile.documents?.acceptanceOfProgramRulesId,
                                                selectedProfile.documents?.incomeId,
                                                selectedProfile.documents?.agencyReferralId,
                                                ...linkedCustomIds,
                                            ].filter((id): id is string => Boolean(id));
                                            const resolvedIds = Array.from(
                                                new Set([
                                                    ...linkedCoreIds,
                                                    ...trackerFileIds,
                                                    ...(selectedProfile.documents.otherDocumentIds || []),
                                                    ...((selectedProfile.generatedAttachments || []).map((a) => a.id)),
                                                ])
                                            );
                                            const resolvedFiles = resolvedIds
                                                .map((fid) => managedFiles?.find((f) => f.id === fid) || genMap.get(fid))
                                                .filter((f): f is ManagedFile => Boolean(f));

                                            if (resolvedFiles.length === 0) {
                                                return <p className="text-sm text-gray-500 py-4 text-center">No certification documents generated or uploaded yet.</p>;
                                            }

                                            return resolvedFiles.map((file) => (
                                                <div key={file.id} className="flex flex-col p-4 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors">
                                                    <div className="flex items-center justify-between gap-3">
                                                        <div className="flex items-center gap-3 min-w-0">
                                                            <FileText className="w-6 h-6 text-red-500 flex-shrink-0" />
                                                            <div className="min-w-0">
                                                                <p className="text-sm font-semibold text-gray-800 leading-snug truncate">{file.name}</p>
                                                                <p className="text-xs text-gray-500 mt-0.5 font-medium">{(file.size / 1024).toFixed(1)} KB</p>
                                                            </div>
                                                        </div>
                                                        <div className="flex gap-3 shrink-0">
                                                            <button onClick={() => {
                                                                handleViewPdf(file.name, file.content, { profileId: selectedProfile.id, fileId: file.id });
                                                            }} className="text-sm font-semibold text-blue-600 hover:underline">View PDF</button>
                                                            <button onClick={() => {
                                                                let cleanContent = file.content || '';
                                                                if (cleanContent.includes('base64,')) {
                                                                    cleanContent = cleanContent.split('base64,')[1];
                                                                }
                                                                if (onComposeWithAttachment) {
                                                                    try {
                                                                        const byteCharacters = atob(cleanContent);
                                                                        const byteNumbers = new Array(byteCharacters.length);
                                                                        for (let i = 0; i < byteCharacters.length; i++) {
                                                                            byteNumbers[i] = byteCharacters.charCodeAt(i);
                                                                        }
                                                                        const byteArray = new Uint8Array(byteNumbers);
                                                                        const blob = new Blob([byteArray], { type: file.type || 'application/pdf' });
                                                                        onComposeWithAttachment(
                                                                            blob,
                                                                            file.name,
                                                                            `Document Transmission: ${file.name} - ${selectedProfile.clientName}`,
                                                                            `Dear Recipient,\n\nPlease review the attached document "${file.name}" for applicant ${selectedProfile.clientName} (File #${selectedProfile.clientFileNumber}).\n\nBest regards,\n${currentUser.name || 'AMPCG Support Team'}`,
                                                                            selectedProfile.email || ''
                                                                        );
                                                                    } catch {
                                                                        alert(`Could not parse file data for ${file.name}.`);
                                                                    }
                                                                } else {
                                                                    alert("Email composer unavailable.");
                                                                }
                                                            }} className="text-sm font-semibold text-emerald-600 hover:underline flex items-center gap-1">Email</button>
                                                            <a href={file.content} download={file.name} className="text-sm font-semibold text-gray-600 hover:text-gray-900">Download</a>
                                                            <button onClick={() => {
                                                                const matchedTracker = (selectedProfile.verificationTrackers || []).find(t => t.fileId === file.id);
                                                                setDeleteDocModal({
                                                                    profileId: selectedProfile.id,
                                                                    fileId: file.id,
                                                                    fileName: file.name,
                                                                    trackerId: matchedTracker?.id,
                                                                });
                                                            }} className="text-sm font-semibold text-red-600 hover:text-red-900">Delete</button>
                                                        </div>
                                                    </div>
                                                    
                                                    {/* Metadata Dates Row */}
                                                    <div className="flex flex-wrap gap-x-6 gap-y-1.5 mt-3 pt-3 border-t border-gray-100 text-xs text-gray-500 font-medium">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="text-gray-400">Uploaded:</span> 
                                                            <span className="font-mono text-gray-700 bg-gray-50 px-1.5 py-0.5 rounded">{file.uploadDate || new Date().toLocaleDateString()}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="text-gray-400">Signed:</span> 
                                                            <span className="font-mono text-gray-700 bg-gray-50 px-1.5 py-0.5 rounded">{file.signatureDate || selectedProfile.certificationDate || new Date().toLocaleDateString()}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            ));
                                        })()}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* --- VERIFICATIONS & RETURN PROCEDURE TAB --- */}
                        {profileTab === 'verifications' && (
                            <div className="space-y-6">
                                {/* VERIFICATION GENERATION & DISPATCH CARD */}
                                <div className="bg-white p-5 rounded-xl border border-teal-100 shadow-sm">
                                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 border-b pb-3">
                                        <div>
                                            <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
                                                <CheckCircle className="w-5 h-5 text-teal-600" />
                                                Verification Form Generation & Dispatch
                                            </h3>
                                            <p className="text-xs text-gray-500 mt-0.5">
                                                Select a verification form to auto-generate a PDF document with pre-filled client details and auto-dispatch to the verifying recipient.
                                            </p>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <div className="relative">
                                                <label htmlFor="verifTabDocTypeSelect" className="sr-only">Select Verification Form</label>
                                                <select
                                                    id="verifTabDocTypeSelect"
                                                    value={selectedDocToGenerate}
                                                    onChange={(e) => setSelectedDocToGenerate(e.target.value)}
                                                    className="bg-white border border-gray-300 text-gray-800 text-sm font-semibold rounded-lg px-3.5 py-2 shadow-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                                                >
                                                    <option value="income_verif">💼 Employment & Gross Income Verification Form</option>
                                                    <option value="asset_verif">🏦 Asset & Bank Account Verification Form</option>
                                                    <option value="zero_income_affidavit">📋 Under $5,000 / Zero Income Affidavit</option>
                                                    <option value="student_status_affidavit">🎓 Student Status Certification Affidavit</option>
                                                    <option value="motion">⚖️ Legal Motion / Request for Oral Hearing (Pleading Format)</option>
                                                </select>
                                            </div>

                                            <button 
                                                type="button"
                                                onClick={() => handleGenerateDocument(selectedProfile, selectedDocToGenerate)}
                                                className="bg-teal-600 hover:bg-teal-700 text-white font-bold px-4 py-2 rounded-lg text-sm shadow flex items-center gap-1.5 transition-colors"
                                            >
                                                ⚡ Generate & Dispatch Verification
                                            </button>
                                        </div>
                                    </div>

                                    <div className="p-3 bg-teal-50/60 border border-teal-200 rounded-xl text-xs text-teal-900 flex items-start gap-2.5">
                                        <span className="text-base">ℹ️</span>
                                        <p className="leading-relaxed">
                                            <strong>Verification Return Protocol:</strong> Generating a verification creates an audit tracking record below. Dispatched verification emails automatically attach a PDF copy for the verifying entity to complete and return to <a href="mailto:helpdesk@myampcg.online" className="font-bold underline text-teal-800">helpdesk@myampcg.online</a>. Once returned, mark as received to automatically update the client's certification checklist.
                                        </p>
                                    </div>
                                </div>

                                {/* VERIFICATION DOCUMENTS RETURN & TRACKING PROCEDURE CARD */}
                                <div className="bg-white p-5 rounded-xl border border-blue-100 shadow-sm">
                                    <div className="flex justify-between items-center mb-3 border-b pb-2">
                                        <div>
                                            <h3 className="font-bold text-gray-900 flex items-center gap-2 text-base">
                                                <span>🔄</span> Verification Return Procedure & Audit Tracking
                                            </h3>
                                            <p className="text-xs text-gray-500 mt-0.5">
                                                Procedure for ensuring generated verifications are sent, completed by recipient, uploaded, and checked off on client checklist.
                                            </p>
                                        </div>
                                    </div>

                                     {(selectedProfile.verificationTrackers || []).length > 0 ? (
                                        <div className="space-y-3">
                                            {(selectedProfile.verificationTrackers || []).map((tracker) => {
                                                const isAffidavit = tracker.docType === 'zero_income_affidavit' || tracker.docType === 'student_status_affidavit' || tracker.status === 'Completed / Executed Affidavit';
                                                const isReceived = tracker.status === 'Received & Verified';
                                                const hasEmail = tracker.recipientEmail && tracker.recipientEmail.trim() !== '' && tracker.recipientEmail !== 'recipient@example.com';
                                                const isNoRecipient = !isAffidavit && (!hasEmail || tracker.status === 'No Recipient Details Available');

                                                return (
                                                    <div 
                                                        key={tracker.id} 
                                                        className={`p-4 rounded-xl border transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                                                            isReceived ? 'bg-emerald-50/50 border-emerald-200' : isAffidavit ? 'bg-purple-50/50 border-purple-200' : isNoRecipient ? 'bg-amber-50/80 border-amber-300' : 'bg-blue-50/40 border-blue-200'
                                                        }`}
                                                    >
                                                        <div className="space-y-1">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <span className="font-bold text-sm text-gray-900">{tracker.docTitle}</span>
                                                                <span className={`px-2 py-0.5 text-xs font-bold rounded-full flex items-center gap-1 ${
                                                                    isReceived ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : isAffidavit ? 'bg-purple-100 text-purple-900 border border-purple-300' : isNoRecipient ? 'bg-amber-100 text-amber-900 border border-amber-300' : 'bg-blue-100 text-blue-800 border border-blue-200'
                                                                }`}>
                                                                    {isReceived ? '✅ Received & Verified (Checked Off)' : isAffidavit ? '📋 Self-Certified Affidavit (Pending Receipt Check)' : isNoRecipient ? '⚠️ No Recipient Details Available' : '📤 Out for Verification (Dispatched)'}
                                                                </span>
                                                            </div>
                                                            <div className="text-xs text-gray-600 flex flex-wrap gap-x-4 gap-y-1 items-center">
                                                                <span>
                                                                    <strong>{isAffidavit ? 'Applicant / Self-Certified:' : 'Verifying Entity / Recipient:'}</strong> {tracker.recipientName || selectedProfile.clientName} {hasEmail && !isAffidavit ? `(${tracker.recipientEmail})` : !isAffidavit ? <span className="text-amber-800 font-bold ml-1 bg-amber-100 px-1.5 py-0.5 rounded border border-amber-300">(No Recipient Details Available)</span> : null}
                                                                </span>
                                                                <span><strong>{isAffidavit ? 'Date Filed:' : 'Date Sent:'}</strong> {tracker.dateSent}</span>
                                                                {tracker.dateReceived && (
                                                                    <span className="text-emerald-700"><strong>Date Received:</strong> {tracker.dateReceived}</span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        <div className="flex flex-wrap items-center gap-2">
                                                            {!isReceived && !isAffidavit && tracker.docType !== 'motion' && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setEditRecipientModal({
                                                                        profileId: selectedProfile.id,
                                                                        trackerId: tracker.id,
                                                                        recipientName: tracker.recipientName || 'Employer / HR Department',
                                                                        recipientEmail: hasEmail ? tracker.recipientEmail : '',
                                                                        docTitle: tracker.docTitle
                                                                    })}
                                                                    className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs shadow transition-colors flex items-center gap-1"
                                                                >
                                                                    ✏️ *Update Recipient & Auto-Send
                                                                </button>
                                                            )}

                                                            {tracker.status !== 'Received & Verified' && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleMarkVerificationReceived(selectedProfile.id, tracker.id, tracker.docType)}
                                                                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs shadow transition-colors flex items-center gap-1"
                                                                >
                                                                    📥 Mark Received & Check Off
                                                                </button>
                                                            )}

                                                            {tracker.fileId && (
                                                                <>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleViewTrackerPdf(tracker, selectedProfile)}
                                                                        className="bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 font-semibold px-3 py-1.5 rounded-lg text-xs shadow-sm transition-colors flex items-center gap-1"
                                                                    >
                                                                        👁️ View Form PDF
                                                                    </button>

                                                                    {!isAffidavit && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                const f = managedFiles?.find(mf => mf.id === tracker.fileId);
                                                                                if (f && onComposeWithAttachment) {
                                                                                    let cleanContent = f.content || '';
                                                                                    if (cleanContent.includes('base64,')) {
                                                                                        cleanContent = cleanContent.split('base64,')[1];
                                                                                    }
                                                                                    try {
                                                                                        const byteCharacters = atob(cleanContent);
                                                                                        const byteNumbers = new Array(byteCharacters.length);
                                                                                        for (let i = 0; i < byteCharacters.length; i++) {
                                                                                            byteNumbers[i] = byteCharacters.charCodeAt(i);
                                                                                        }
                                                                                        const byteArray = new Uint8Array(byteNumbers);
                                                                                        const blob = new Blob([byteArray], { type: f.type || 'application/pdf' });
                                                                                        onComposeWithAttachment(
                                                                                            blob,
                                                                                            f.name,
                                                                                            `Verification Request: ${tracker.docTitle} - ${selectedProfile.clientName}`,
                                                                                            `Dear ${tracker.recipientName || 'Verifying Official'},\n\nPlease complete and return the attached ${tracker.docTitle} for applicant ${selectedProfile.clientName} (File #${selectedProfile.clientFileNumber}).\n\nPlease return completed forms to helpdesk@myampcg.online or reply directly to this email.\n\nThank you,\n${currentUser.name || 'AMPCG Support Team'}`,
                                                                                            tracker.recipientEmail || selectedProfile.email || ''
                                                                                        );
                                                                                    } catch {
                                                                                        alert(`Could not parse file data for ${f.name}.`);
                                                                                    }
                                                                                } else if (f) {
                                                                                    handleViewPdf(f.name, f.content);
                                                                                } else {
                                                                                    alert("Document file not found.");
                                                                                }
                                                                            }}
                                                                            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-3 py-1.5 rounded-lg text-xs shadow transition-colors flex items-center gap-1"
                                                                        >
                                                                            📧 Email Form PDF
                                                                        </button>
                                                                    )}
                                                                </>
                                                            )}

                                                            <button
                                                                type="button"
                                                                onClick={() => setDeleteConfirmModal({ profileId: selectedProfile.id, trackerId: tracker.id, docTitle: tracker.docTitle })}
                                                                className="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold px-3 py-1.5 rounded-lg text-xs transition-colors flex items-center gap-1"
                                                                title="Delete this verification or affidavit record"
                                                            >
                                                                🗑️ Delete Record
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="p-4 bg-gray-50 rounded-xl text-center border border-dashed border-gray-200">
                                            <p className="text-xs text-gray-500">
                                                No verification tracking records yet. Select a document above (e.g., Employment Income Verification, Asset Verification, Zero Income Affidavit, or Student Status Affidavit) and click <strong>Generate & Dispatch Verification</strong> to begin tracking.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {profileTab === 'notes' && (
                            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col h-full">
                                <h3 className="font-semibold text-gray-900 mb-4 border-b pb-2">Client Notes</h3>
                                <div className="flex-1 overflow-y-auto mb-4 bg-gray-50 p-4 rounded-lg font-mono text-sm whitespace-pre-wrap">
                                    {selectedProfile.notes || <span className="text-gray-400">No notes available. Add a note below.</span>}
                                </div>
                                <div className="flex gap-2">
                                    <input 
                                        type="text" 
                                        value={newNote}
                                        onChange={e => setNewNote(e.target.value)}
                                        placeholder="Add a new note..."
                                        className="flex-1 p-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        onKeyDown={(e) => { if (e.key === 'Enter') handleAddNote(selectedProfile.id); }}
                                    />
                                    <button onClick={() => handleAddNote(selectedProfile.id)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">Add</button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="flex-1 flex flex-col h-full bg-gray-50/50 p-6 overflow-y-auto relative">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">AMPCAP CMS &amp; Active Programs</h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Client Applications / Waitlist, 0059 Tenant Income Certification intake, and program compliance management · All correspondence via <span className="font-mono text-slate-700">helpdesk@myampcg.online</span>
                    </p>
                </div>
            </div>

            {(() => {
                const reviewedCount = clientProfiles.filter(
                    p =>
                        Boolean(p.complianceReviewedAt) ||
                        p.status === 'Approved' ||
                        p.status === 'Corrections Requested' ||
                        p.status === 'Denied'
                ).length;
                return (
                    <div className="flex flex-wrap gap-6 mb-6 border-b border-gray-200">
                        <button onClick={() => setActiveTab('waitlist')} className={`pb-3 font-medium text-sm transition-colors relative flex items-center gap-2 whitespace-nowrap shrink-0 ${activeTab === 'waitlist' ? 'text-blue-600 font-semibold' : 'text-gray-500 hover:text-gray-800'}`}>
                            <ClipboardList className="w-4 h-4" />
                            <span>Applications / Waitlist</span>
                            {waitlistCounts.submitted > 0 && (
                                <span className="px-1.5 py-0.5 text-xs font-mono font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded tabular-nums">
                                    {waitlistCounts.submitted}
                                </span>
                            )}
                            {activeTab === 'waitlist' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600"></span>}
                        </button>
                        <button onClick={() => setActiveTab('profiles')} className={`pb-3 font-medium text-sm transition-colors relative flex items-center gap-2 whitespace-nowrap shrink-0 ${activeTab === 'profiles' ? 'text-blue-600 font-semibold' : 'text-gray-500 hover:text-gray-800'}`}>
                            <UserCircle className="w-4 h-4" />
                            <span>Client Profiles CMS</span>
                            {activeTab === 'profiles' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600"></span>}
                        </button>
                        <button onClick={() => setActiveTab('reviewed')} className={`pb-3 font-medium text-sm transition-colors relative flex items-center gap-2 whitespace-nowrap shrink-0 ${activeTab === 'reviewed' ? 'text-blue-600 font-semibold' : 'text-gray-500 hover:text-gray-800'}`}>
                            <CheckCircle className="w-4 h-4" />
                            <span>Compliance Reviewed</span>
                            {reviewedCount > 0 && (
                                <span className="px-1.5 py-0.5 text-xs font-mono font-semibold bg-amber-100 text-amber-800 border border-amber-300 rounded tabular-nums">
                                    {reviewedCount}
                                </span>
                            )}
                            {activeTab === 'reviewed' && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600"></span>}
                        </button>
                        <button onClick={() => {
                            setActiveTab(isSettingsUnlocked ? 'programs' : 'settings');
                        }} className={`pb-3 font-medium text-sm transition-colors relative flex items-center gap-2 whitespace-nowrap shrink-0 ${(activeTab === 'settings' || activeTab === 'programs' || activeTab === 'intake') ? 'text-blue-600 font-semibold' : 'text-gray-500 hover:text-gray-800'}`}>
                            {isSettingsUnlocked ? <span className="text-green-500">🔓</span> : <Lock className="w-4 h-4 text-amber-500" />}
                            <span>Programs &amp; Intake</span>
                            {(activeTab === 'settings' || activeTab === 'programs' || activeTab === 'intake') && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600"></span>}
                        </button>
                    </div>
                );
            })()}

            {/* --- Applications / Waitlist Tab --- */}
            {activeTab === 'waitlist' && (
                <div className="space-y-4">
                    {/* External Client 0059 TIC Link Share Bar */}
                    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                            <div className="space-y-1 min-w-0">
                                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                                    <Link2 className="w-4 h-4 text-blue-600 shrink-0" />
                                    <span>External Client 0059 TIC Application Link</span>
                                </div>
                                <p className="text-xs text-slate-500">
                                    Clients can complete Form 0059 externally. Submissions trigger an automatic confirmation email and enter the waitlist as Submitted New Application.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <code className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-700 max-w-xs sm:max-w-sm truncate">
                                    {external0059Url}
                                </code>
                                <button
                                    type="button"
                                    onClick={handleCopy0059Link}
                                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                                >
                                    {linkCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                    <span>{linkCopied ? 'Copied' : 'Copy Link'}</span>
                                </button>
                                <a
                                    href={external0059Url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                                >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                    <span>Open Form</span>
                                </a>
                                <button
                                    type="button"
                                    onClick={() => setShowEmailLinkBox((v) => !v)}
                                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                                >
                                    <Mail className="w-3.5 h-3.5" />
                                    <span>Email Link to Client</span>
                                </button>
                            </div>
                        </div>

                        {showEmailLinkBox && (
                            <form onSubmit={handleDispatch0059LinkEmail} className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <input
                                    type="text"
                                    value={emailLinkClientName}
                                    onChange={(e) => setEmailLinkClientName(e.target.value)}
                                    placeholder="Client Full Name (Optional)"
                                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white outline-none focus:ring-2 focus:ring-blue-500"
                                />
                                <input
                                    type="email"
                                    required
                                    value={emailLinkRecipient}
                                    onChange={(e) => setEmailLinkRecipient(e.target.value)}
                                    placeholder="Client Email Address *"
                                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white outline-none focus:ring-2 focus:ring-blue-500"
                                />
                                <div className="flex items-center gap-2">
                                    <button
                                        type="submit"
                                        disabled={isSendingLinkEmail}
                                        className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
                                    >
                                        <Send className="w-3.5 h-3.5" />
                                        <span>{isSendingLinkEmail ? 'Sending...' : 'Send 0059 Link'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowEmailLinkBox(false)}
                                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>

                    {waitlistFeedback && (
                        <div className={`p-3 rounded-lg border text-xs flex flex-wrap items-center justify-between gap-2 ${
                            waitlistFeedback.type === 'success'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                : 'bg-rose-50 border-rose-200 text-rose-900'
                        }`}>
                            <span className="font-medium">{waitlistFeedback.message}</span>
                            <div className="flex items-center gap-3">
                                {waitlistFeedback.profileId && (
                                    <button
                                        type="button"
                                        onClick={() => openClientProfile(waitlistFeedback.profileId || null, 'details')}
                                        className="font-semibold underline text-emerald-800 hover:text-emerald-950 whitespace-nowrap"
                                    >
                                        Open Client Profile
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setWaitlistFeedback(null)}
                                    className="text-slate-500 hover:text-slate-800 font-semibold"
                                >
                                    Dismiss
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Filter & Search Toolbar */}
                    <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {([
                                { id: 'Submitted New Application', label: 'Submitted New Application', count: waitlistCounts.submitted },
                                { id: 'Application Review', label: 'Application Review', count: waitlistCounts.review },
                                { id: 'Cancelled', label: 'Cancelled', count: waitlistCounts.cancelled },
                                { id: 'ALL', label: 'All Applications', count: waitlistCounts.total },
                            ] as const).map((f) => (
                                <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => setWaitlistFilter(f.id)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 ${
                                        waitlistFilter === f.id
                                            ? 'bg-slate-900 text-white border-slate-900'
                                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                    }`}
                                >
                                    <span>{f.label}</span>
                                    <span className={`font-mono tabular-nums text-[11px] px-1 rounded ${
                                        waitlistFilter === f.id ? 'bg-slate-700 text-slate-100' : 'bg-slate-100 text-slate-600'
                                    }`}>
                                        {f.count}
                                    </span>
                                </button>
                            ))}
                        </div>

                        <div className="flex items-center gap-2">
                            <div className="relative flex-1 md:w-64">
                                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={waitlistSearch}
                                    onChange={(e) => setWaitlistSearch(e.target.value)}
                                    placeholder="Search applicant, file #, unit..."
                                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={loadWaitlistApplications}
                                disabled={isLoadingWaitlist}
                                className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                            >
                                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingWaitlist ? 'animate-spin' : ''}`} />
                                <span>Refresh</span>
                            </button>
                        </div>
                    </div>

                    {/* Two-Pane Waitlist Queue + Application Detail */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                        {/* Queue List */}
                        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
                            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
                                    Waitlist Queue ({filteredWaitlist.length})
                                </span>
                                <span className="text-[11px] text-slate-500">Select application to review</span>
                            </div>

                            {filteredWaitlist.length === 0 ? (
                                <div className="p-8 text-center text-sm text-slate-500 space-y-2">
                                    <p className="font-medium text-slate-700">No applications in "{waitlistFilter === 'ALL' ? 'All Applications' : waitlistFilter}".</p>
                                    <p className="text-xs text-slate-500">
                                        Share the External 0059 TIC Link above so applicants can submit Form 0059 directly into this waitlist.
                                    </p>
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
                                    {filteredWaitlist.map((app) => {
                                        const normStatus = normalizeWaitlistStatus(app.status);
                                        const isSelected = selectedWaitlistApp?.id === app.id;
                                        const statusTagClass =
                                            normStatus === 'Submitted New Application'
                                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                                : normStatus === 'Application Review'
                                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                                : 'bg-slate-100 text-slate-600 border-slate-200';

                                        return (
                                            <button
                                                key={app.id}
                                                type="button"
                                                onClick={() => setSelectedWaitlistId(app.id)}
                                                className={`w-full text-left p-4 transition-colors block ${
                                                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                                                }`}
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-semibold text-slate-900 truncate">{app.clientName}</p>
                                                        <p className="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">
                                                            {app.clientFileNumber} · {app.ticData?.propertyName || app.programName || '0059 TIC'}
                                                        </p>
                                                    </div>
                                                    <div className="flex flex-col items-end gap-1 shrink-0">
                                                        <span className={`px-2 py-0.5 text-[11px] font-medium border rounded whitespace-nowrap ${statusTagClass}`}>
                                                            {normStatus === 'Approved' ? 'Compliance Approved' : normStatus === 'Corrections Requested' ? 'Reviewed Needs Corrections' : normStatus === 'Denied' ? 'Compliance Reviewed Denied' : normStatus}
                                                        </span>
                                                        {app.status === 'Approved' ? (
                                                            <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-600 text-white rounded whitespace-nowrap">
                                                                Compliance Approved{app.complianceReviewedAt ? ` · ${new Date(app.complianceReviewedAt).toLocaleDateString()}` : ''}
                                                            </span>
                                                        ) : app.status === 'Corrections Requested' ? (
                                                            <span className="px-2 py-0.5 text-[10px] font-bold bg-yellow-400 text-slate-950 border border-yellow-500 rounded whitespace-nowrap">
                                                                Reviewed Needs Corrections{app.complianceReviewedAt ? ` · ${new Date(app.complianceReviewedAt).toLocaleDateString()}` : ''}
                                                            </span>
                                                        ) : app.status === 'Denied' ? (
                                                            <span className="px-2 py-0.5 text-[10px] font-bold bg-red-600 text-white rounded whitespace-nowrap">
                                                                Compliance Reviewed Denied{app.complianceReviewedAt ? ` · ${new Date(app.complianceReviewedAt).toLocaleDateString()}` : ''}
                                                            </span>
                                                        ) : (app.submittedToCompliance || app.status === 'Compliance Review') ? (
                                                            <span className="px-2 py-0.5 text-[10px] font-bold bg-red-600 text-white rounded whitespace-nowrap">
                                                                Compliance Review{app.submittedToComplianceAt ? ` · ${new Date(app.submittedToComplianceAt).toLocaleDateString()}` : ''}
                                                            </span>
                                                        ) : null}
                                                        {app.needsClientSignature && (
                                                            <span
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setClientSignModalProfile(app);
                                                                }}
                                                                className="px-2 py-0.5 text-[10px] font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 rounded inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                                                            >
                                                                <FileSignature className="w-3 h-3 text-amber-700" />
                                                                <span>Needs Client Signatures</span>
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                                                    <span className="truncate">{app.email || 'No email'}</span>
                                                    <span className="font-mono text-[11px] tabular-nums shrink-0">
                                                        {app.submittedAt ? new Date(app.submittedAt).toLocaleDateString() : (app.certificationDate || '—')}
                                                    </span>
                                                </div>

                                                {normStatus === 'Application Review' && app.reviewedByAgentName && (
                                                    <div className="mt-2 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded px-2.5 py-1">
                                                        Reviewing Agent: <strong>{app.reviewedByAgentName}</strong> ({app.reviewedByAgentEmpId || 'STAFF'})
                                                    </div>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Application Detail & Actions */}
                        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
                            {!selectedWaitlistApp ? (
                                <div className="py-16 text-center text-sm text-slate-500">
                                    Select an application from the waitlist queue to inspect 0059 Tenant Income Certification details and take action.
                                </div>
                            ) : (() => {
                                const app = selectedWaitlistApp;
                                const normStatus = normalizeWaitlistStatus(app.status);
                                const tic = app.ticData || {};
                                const members: any[] = Array.isArray(tic.householdMembers) ? tic.householdMembers : [];
                                const incomes: any[] = Array.isArray(tic.incomes) ? tic.incomes : [];
                                const assets: any[] = Array.isArray(tic.assets) ? tic.assets : [];
                                const isBusy = waitlistActionBusyId === app.id;

                                return (
                                    <>
                                        {/* Header & Primary Action Buttons */}
                                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200">
                                            <div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h2 className="text-lg font-bold text-slate-900">{app.clientName}</h2>
                                                    <span className="font-mono text-xs text-slate-500 tabular-nums">{app.clientFileNumber}</span>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-2 mt-1">
                                                    <p className="text-xs text-slate-600">
                                                        Status:{' '}
                                                        <strong className="text-slate-900">
                                                            {normStatus === 'Approved'
                                                                ? 'Compliance Approved'
                                                                : normStatus === 'Corrections Requested'
                                                                ? 'Reviewed Needs Corrections'
                                                                : normStatus === 'Denied'
                                                                ? 'Compliance Reviewed Denied'
                                                                : normStatus}
                                                        </strong>{' '}
                                                        · {app.email || 'No email'} {app.phone ? `· ${app.phone}` : ''}
                                                    </p>
                                                    {app.status === 'Approved' ? (
                                                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-600 text-white inline-flex items-center gap-1">
                                                            <span>Compliance Approved</span>
                                                            {app.complianceReviewedAt && (
                                                                <span className="font-mono font-normal opacity-95">
                                                                    · {new Date(app.complianceReviewedAt).toLocaleString()}
                                                                </span>
                                                            )}
                                                        </span>
                                                    ) : app.status === 'Corrections Requested' ? (
                                                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-yellow-400 text-slate-950 border border-yellow-500 inline-flex items-center gap-1">
                                                            <span>Reviewed Needs Corrections</span>
                                                            {app.complianceReviewedAt && (
                                                                <span className="font-mono font-normal opacity-90">
                                                                    · {new Date(app.complianceReviewedAt).toLocaleString()}
                                                                </span>
                                                            )}
                                                        </span>
                                                    ) : app.status === 'Denied' ? (
                                                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-600 text-white inline-flex items-center gap-1">
                                                            <span>Compliance Reviewed Denied</span>
                                                            {app.complianceReviewedAt && (
                                                                <span className="font-mono font-normal opacity-95">
                                                                    · {new Date(app.complianceReviewedAt).toLocaleString()}
                                                                </span>
                                                            )}
                                                        </span>
                                                    ) : (app.submittedToCompliance || app.status === 'Compliance Review') ? (
                                                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-600 text-white inline-flex items-center gap-1">
                                                            <span>Compliance Review</span>
                                                            {app.submittedToComplianceAt && (
                                                                <span className="font-mono font-normal opacity-95">
                                                                    · Submitted {new Date(app.submittedToComplianceAt).toLocaleString()}
                                                                </span>
                                                            )}
                                                        </span>
                                                    ) : null}
                                                    {app.needsClientSignature && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setClientSignModalProfile(app)}
                                                            className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 inline-flex items-center gap-1 transition-colors"
                                                        >
                                                            <FileSignature className="w-3 h-3 text-amber-700" />
                                                            <span>Needs Client Signatures</span>
                                                        </button>
                                                    )}
                                                </div>
                                                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                                                    Submitted {app.submittedAt ? new Date(app.submittedAt).toLocaleString() : (app.certificationDate || '—')} · Program: {app.programName || '0059 Tenant Income Certification'}
                                                </p>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                                {onGenerateTic && normStatus !== 'Cancelled' && (
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() => {
                                                            syncApplicationToProfiles(app);
                                                            onGenerateTic(app);
                                                        }}
                                                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                                                    >
                                                        <FileText className="w-3.5 h-3.5" />
                                                        <span>{app.documents?.tic || app.documents?.ticId ? 'View / Edit TIC' : 'Generate TIC'}</span>
                                                    </button>
                                                )}

                                                {normStatus !== 'Application Review' && normStatus !== 'Cancelled' && (
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() => handleBeginApplicationReview(app)}
                                                        className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                                                    >
                                                        <Play className="w-3.5 h-3.5" />
                                                        <span>{isBusy ? 'Starting...' : 'Begin/Start Application'}</span>
                                                    </button>
                                                )}

                                                {normStatus !== 'Cancelled' && (
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() => setCancelWaitlistModal({ app, reason: '' })}
                                                        className="px-3.5 py-2 bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                                                    >
                                                        <XCircle className="w-3.5 h-3.5" />
                                                        <span>Cancel Application</span>
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        syncApplicationToProfiles(app);
                                                        openClientProfile(app.id, 'details');
                                                    }}
                                                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                                                >
                                                    Open Client Profile
                                                </button>
                                            </div>
                                        </div>

                                        {/* Reviewing Agent Banner when in Application Review */}
                                        {normStatus === 'Application Review' && (
                                            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                                                        <UserCheck className="w-4 h-4 text-blue-600" />
                                                        Agent Reviewing Application
                                                    </span>
                                                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                                                        {app.reviewStartedAt ? `Started ${new Date(app.reviewStartedAt).toLocaleString()}` : ''}
                                                    </span>
                                                </div>
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                                    <div>
                                                        <span className="block text-slate-500">Agent Name</span>
                                                        <span className="font-semibold text-slate-900">{app.reviewedByAgentName || currentUser.name}</span>
                                                    </div>
                                                    <div>
                                                        <span className="block text-slate-500">Employee ID</span>
                                                        <span className="font-mono text-slate-900">{app.reviewedByAgentEmpId || currentUser.empId}</span>
                                                    </div>
                                                    <div>
                                                        <span className="block text-slate-500">Correspondence Email</span>
                                                        <span className="text-slate-900">{app.reviewedByAgentEmail || 'helpdesk@myampcg.online'}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* Cancellation Audit Card */}
                                        {normStatus === 'Cancelled' && (
                                            <div className="p-4 bg-rose-50/60 border border-rose-200 rounded-xl space-y-1 text-xs">
                                                <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-rose-900">
                                                    <span>Application Cancelled</span>
                                                    <span className="font-mono tabular-nums">{app.cancelledAt ? new Date(app.cancelledAt).toLocaleString() : ''}</span>
                                                </div>
                                                <p className="text-rose-800">
                                                    Cancelled by <strong>{app.cancelledByAgentName || 'Staff'}</strong> ({app.cancelledByAgentEmpId || 'STAFF'})
                                                </p>
                                                {app.cancellationReason && (
                                                    <p className="text-rose-900">Reason: {app.cancellationReason}</p>
                                                )}
                                            </div>
                                        )}

                                        {/* 0059 TIC Summary Metrics */}
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                                            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                                                <span className="block text-slate-500">Development / Unit</span>
                                                <span className="font-semibold text-slate-900 mt-0.5 block">
                                                    {tic.propertyName || '—'} {tic.unitNumber ? `· #${tic.unitNumber}` : ''}
                                                </span>
                                            </div>
                                            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                                                <span className="block text-slate-500">Cert / Move-In Date</span>
                                                <span className="font-mono font-semibold text-slate-900 mt-0.5 block tabular-nums">
                                                    {tic.effectiveDate || app.certificationDate || '—'}
                                                </span>
                                            </div>
                                            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                                                <span className="block text-slate-500">Gross Annual Income</span>
                                                <span className="font-mono font-semibold text-slate-900 mt-0.5 block tabular-nums">
                                                    ${Number(tic.annualIncome || 0).toLocaleString()}
                                                </span>
                                            </div>
                                            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                                                <span className="block text-slate-500">Tenant Rent / Assets</span>
                                                <span className="font-mono font-semibold text-slate-900 mt-0.5 block tabular-nums">
                                                    ${Number(tic.tenantPaidRent || 0).toLocaleString()}/mo · ${Number(tic.totalAssets || 0).toLocaleString()}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Part II & III: Household Members & Annual Income */}
                                        <div className="space-y-2">
                                            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                                                Form 0059 Household Composition &amp; Annual Income ({members.length} Member{members.length === 1 ? '' : 's'})
                                            </h3>
                                            <div className="overflow-x-auto border border-slate-200 rounded-lg">
                                                <table className="w-full text-left text-xs border-collapse">
                                                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                                                        <tr>
                                                            <th className="px-3 py-2 font-semibold">Member</th>
                                                            <th className="px-3 py-2 font-semibold">Relation</th>
                                                            <th className="px-3 py-2 font-semibold">DOB</th>
                                                            <th className="px-3 py-2 font-semibold">Student</th>
                                                            <th className="px-3 py-2 font-semibold text-right">Annual Income</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100">
                                                        {members.length > 0 ? members.map((m, idx) => {
                                                            const inc = incomes.find((i) => i.memberId === m.id) || incomes[idx] || {};
                                                            const memberTotal =
                                                                Number(inc.employmentWages || 0) +
                                                                Number(inc.socSecurityPensions || 0) +
                                                                Number(inc.publicAssistance || 0) +
                                                                Number(inc.otherIncome || 0);
                                                            return (
                                                                <tr key={m.id || idx}>
                                                                    <td className="px-3 py-2 font-medium text-slate-900">
                                                                        {m.firstName} {m.lastName}
                                                                    </td>
                                                                    <td className="px-3 py-2 text-slate-600">{m.relationship || 'HEAD'}</td>
                                                                    <td className="px-3 py-2 font-mono text-slate-600 tabular-nums">{m.dob || '—'}</td>
                                                                    <td className="px-3 py-2 text-slate-600">{m.studentStatus || 'NA'}</td>
                                                                    <td className="px-3 py-2 font-mono text-right text-slate-900 tabular-nums">
                                                                        ${memberTotal.toLocaleString()}
                                                                    </td>
                                                                </tr>
                                                            );
                                                        }) : (
                                                            <tr>
                                                                <td colSpan={5} className="px-3 py-4 text-center text-slate-500">
                                                                    No household member rows attached.
                                                                </td>
                                                            </tr>
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>

                                        {/* Part IV Assets & Applicant Signature */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                                            <div className="p-3.5 border border-slate-200 rounded-lg space-y-1.5 text-xs">
                                                <span className="font-semibold text-slate-700 uppercase tracking-wide block">
                                                    Assets &amp; Student Eligibility
                                                </span>
                                                <p className="text-slate-600">
                                                    Reported Asset Accounts: <strong className="font-mono text-slate-900 tabular-nums">{assets.length}</strong> (${Number(tic.totalAssets || 0).toLocaleString()})
                                                </p>
                                                <p className="text-slate-600">
                                                    All Full-Time Students: <strong className="text-slate-900">{tic.areAllFullTimeStudents || 'No'}</strong>
                                                    {tic.studentExplanationCode ? ` (Code ${tic.studentExplanationCode})` : ''}
                                                </p>
                                                <p className="text-slate-600">
                                                    Federal Rental Assistance: <strong className="text-slate-900">{tic.isFederalAssistance || 'No'}</strong>
                                                    {tic.federalAssistanceType ? ` (${tic.federalAssistanceType})` : ''}
                                                </p>
                                            </div>

                                            <div className="p-3.5 border border-slate-200 rounded-lg space-y-1.5 text-xs">
                                                <span className="font-semibold text-slate-700 uppercase tracking-wide block">
                                                    Applicant E-Signature
                                                </span>
                                                {app.signatureDataUrl || tic.tenantSignatureUrl ? (
                                                    <div className="bg-slate-50 border border-slate-200 rounded p-2 flex items-center justify-center">
                                                        <img
                                                            src={app.signatureDataUrl || tic.tenantSignatureUrl}
                                                            alt={`Signature for ${app.clientName}`}
                                                            className="max-h-14 object-contain"
                                                        />
                                                    </div>
                                                ) : (
                                                    <p className="text-slate-500 italic">No signature image attached.</p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Submitter, Employment, TOS & Compiled PDF Packet Attachments */}
                                        {(() => {
                                            const sub = app.submitterInfo || tic.submitterInfo;
                                            const emp = app.employmentInfo || tic.employmentInfo;
                                            const tos = app.tosAgreement || tic.tosAgreement;
                                            const genAttachments = Array.isArray(app.generatedAttachments) ? app.generatedAttachments : [];
                                            const combinedDoc = genAttachments.find((a) => a.isCombinedPacket || a.key === 'combined_packet');
                                            const orderedDocs = genAttachments
                                                .filter((a) => !a.isCombinedPacket && a.key !== 'combined_packet')
                                                .sort((a, b) => (a.order || 0) - (b.order || 0));
                                            const empSummary =
                                                emp?.employmentSelection === 'both'
                                                    ? 'Employed & Self-Employed'
                                                    : emp?.isCurrentlyEmployed
                                                    ? `Currently Employed (${emp.employerName || 'Verification Form'})`
                                                    : emp?.isSelfEmployed
                                                    ? `Self-Employed (${emp.businessName || 'Affidavit'})`
                                                    : 'Not Currently Employed';

                                            return (
                                                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-3 text-xs">
                                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                                                        <div>
                                                            <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wide flex items-center gap-1.5">
                                                                <ClipboardList className="w-4 h-4 text-blue-600" />
                                                                Client Certification Checklist &amp; Packet Attachments
                                                            </h3>
                                                            <p className="text-[11px] text-slate-500 mt-0.5">
                                                                Submitter: <strong className="text-slate-800">{sub?.submitterName || app.clientName}</strong> ({sub?.submittedByType || 'Applicant (Self)'}) · Employment: <strong className="text-slate-800">{empSummary}</strong> · TOS (<span className="font-mono">TOS.ampcg.online</span>): <strong className={tos?.accepted ? 'text-emerald-700' : 'text-amber-700'}>{tos?.accepted ? 'Agreed' : 'Pending'}</strong>
                                                            </p>
                                                        </div>
                                                        {combinedDoc ? (
                                                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        syncApplicationToProfiles(app);
                                                                        handleViewPdf(combinedDoc.filename, combinedDoc.content, { profileId: app.id, fileId: combinedDoc.id });
                                                                    }}
                                                                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
                                                                >
                                                                    <Eye className="w-3.5 h-3.5" />
                                                                    <span>View Combined PDF</span>
                                                                </button>
                                                                <a
                                                                    href={combinedDoc.content}
                                                                    download={combinedDoc.filename}
                                                                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
                                                                >
                                                                    <Download className="w-3.5 h-3.5" />
                                                                    <span>Download</span>
                                                                </a>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        syncApplicationToProfiles(app);
                                                                        setDeleteDocModal({
                                                                            profileId: app.id,
                                                                            fileId: combinedDoc.id,
                                                                            fileName: combinedDoc.filename,
                                                                        });
                                                                    }}
                                                                    className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold rounded-lg inline-flex items-center gap-1 whitespace-nowrap"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                    <span>Delete</span>
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        syncApplicationToProfiles(app);
                                                                        openClientProfile(app.id, 'documents');
                                                                    }}
                                                                    className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-semibold rounded-lg whitespace-nowrap"
                                                                >
                                                                    Open Attachments Tab
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    syncApplicationToProfiles(app);
                                                                    openClientProfile(app.id, 'documents');
                                                                }}
                                                                className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-semibold rounded-lg whitespace-nowrap"
                                                            >
                                                                Manage Attachments
                                                            </button>
                                                        )}
                                                    </div>

                                                    {orderedDocs.length > 0 && (
                                                        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
                                                            {orderedDocs.map((doc) => (
                                                                <div key={doc.id} className="px-3 py-2 flex items-center justify-between gap-2">
                                                                    <div className="min-w-0">
                                                                        <span className="font-mono font-bold text-slate-500 mr-2">#{doc.order}</span>
                                                                        <span className="font-semibold text-slate-900">{doc.title}</span>
                                                                    </div>
                                                                    <div className="flex items-center gap-3 shrink-0">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                syncApplicationToProfiles(app);
                                                                                handleViewPdf(doc.filename, doc.content, { profileId: app.id, fileId: doc.id });
                                                                            }}
                                                                            className="text-blue-600 hover:underline font-semibold"
                                                                        >
                                                                            View PDF
                                                                        </button>
                                                                        <a
                                                                            href={doc.content}
                                                                            download={doc.filename}
                                                                            className="text-slate-600 hover:text-slate-900 font-semibold"
                                                                        >
                                                                            Download
                                                                        </a>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                syncApplicationToProfiles(app);
                                                                                setDeleteDocModal({
                                                                                    profileId: app.id,
                                                                                    fileId: doc.id,
                                                                                    fileName: doc.filename,
                                                                                });
                                                                            }}
                                                                            className="text-rose-600 hover:text-rose-800 font-semibold"
                                                                        >
                                                                            Delete
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })()}
                                    </>
                                );
                            })()}
                        </div>
                    </div>
                </div>
            )}

            {/* PIN PROTECTION FOR SETTINGS */}
            {(activeTab === 'settings' || activeTab === 'programs' || activeTab === 'intake') && !isSettingsUnlocked && (
                <div className="bg-white p-8 rounded-xl shadow-md border border-gray-100 max-w-md mx-auto w-full my-12 text-center">
                    <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4 border border-amber-100">
                        <Lock className="w-8 h-8" />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Security Verification Required</h2>
                    <p className="text-gray-500 text-sm mb-6">
                        Accessing the program configurations and intake forms requires authorization. Please enter your 4-digit Compliance PIN.
                    </p>
                    <form onSubmit={(e) => {
                        e.preventDefault();
                        if (pinInput === '2024') {
                            setIsSettingsUnlocked(true);
                            setPinError('');
                            setActiveTab('programs'); // Go directly to programs config!
                        } else {
                            setPinError('Invalid Compliance PIN. Please try again.');
                            setPinInput('');
                        }
                    }} className="space-y-4">
                        <input 
                            type="password"
                            placeholder="••••"
                            maxLength={4}
                            value={pinInput}
                            onChange={e => {
                                const val = e.target.value.replace(/\D/g, '');
                                setPinInput(val);
                                if (val === '2024') {
                                    setIsSettingsUnlocked(true);
                                    setPinError('');
                                    setActiveTab('programs');
                                }
                            }}
                            className="w-32 text-center p-3 text-2xl font-bold tracking-widest border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50 focus:bg-white"
                        />
                        {pinError && <p className="text-red-500 text-xs font-semibold">{pinError}</p>}
                        <div className="pt-2">
                            <button type="submit" className="w-full bg-gray-900 text-white font-medium py-2.5 rounded-lg hover:bg-black transition-colors shadow-sm text-sm">
                                Verify and Unlock
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* SUBTABS BAR FOR SETTINGS */}
            {(activeTab === 'programs' || activeTab === 'intake') && isSettingsUnlocked && (
                <div className="mb-6 bg-slate-100 p-1.5 rounded-lg inline-flex gap-2 border border-slate-200 shrink-0">
                    <button 
                        onClick={() => setActiveTab('programs')} 
                        className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${activeTab === 'programs' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                    >
                        Programs Configuration
                    </button>
                    <button 
                        onClick={() => setActiveTab('intake')} 
                        className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${activeTab === 'intake' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                    >
                        New Intake
                    </button>
                </div>
            )}

            {/* --- Programs Tab --- */}
            {activeTab === 'programs' && isSettingsUnlocked && (
                <div className="space-y-6">
                    <form onSubmit={handleAddProgram} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <h2 className="col-span-full text-lg font-bold text-gray-800 mb-2">Add New Program / Vendor</h2>
                        
                        <input className="p-2.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Program Name" required value={newProgram.name || ''} onChange={e => setNewProgram({...newProgram, name: e.target.value})} />
                        <input className="p-2.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Award Details" value={newProgram.awardAmount || ''} onChange={e => setNewProgram({...newProgram, awardAmount: e.target.value})} />
                        <input className="p-2.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Contact Person" value={newProgram.contactPerson || ''} onChange={e => setNewProgram({...newProgram, contactPerson: e.target.value})} />
                        <input className="p-2.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Requirements" value={newProgram.requirements || ''} onChange={e => setNewProgram({...newProgram, requirements: e.target.value})} />
                        
                        <input className="p-2.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Sam.gov Link" value={newProgram.samGovLink || ''} onChange={e => setNewProgram({...newProgram, samGovLink: e.target.value})} />
                        <input className="p-2.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="HUD.gov Link" value={newProgram.hudGovLink || ''} onChange={e => setNewProgram({...newProgram, hudGovLink: e.target.value})} />
                        <input className="p-2.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Exchange Link" value={newProgram.exchangeLink || ''} onChange={e => setNewProgram({...newProgram, exchangeLink: e.target.value})} />
                        
                        <div className="col-span-full flex gap-6 items-center mt-2 p-3 bg-gray-50 rounded-lg border border-gray-100">
                            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer">
                                <input type="checkbox" className="w-4 h-4 text-blue-600 rounded" checked={newProgram.isVendor || false} onChange={e => setNewProgram({...newProgram, isVendor: e.target.checked})} />
                                Add as Vendor
                            </label>
                            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer">
                                <input type="checkbox" className="w-4 h-4 text-blue-600 rounded" checked={newProgram.hasCustomApp || false} onChange={e => setNewProgram({...newProgram, hasCustomApp: e.target.checked})} />
                                Uses Custom Application
                            </label>
                        </div>

                        {newProgram.hasCustomApp && (
                            <input className="p-2.5 text-sm border border-gray-200 rounded-lg col-span-full focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Custom App URL (e.g., https://.../hopwa.pdf)" value={newProgram.customAppUrl || ''} onChange={e => setNewProgram({...newProgram, customAppUrl: e.target.value})} />
                        )}

                        <div className="col-span-full flex justify-end mt-2">
                            <button type="submit" className="bg-gray-900 text-white font-medium py-2.5 px-6 rounded-lg hover:bg-black transition-colors shadow-sm">Add Program</button>
                        </div>
                    </form>

                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <h2 className="text-lg font-bold text-gray-800 mb-4">Existing Programs</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {(activePrograms || []).map(p => (
                                <div key={p.id} className="border border-gray-100 p-5 rounded-xl shadow-sm bg-white hover:border-gray-200 transition-colors">
                                    <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                                        {p.name}
                                        {p.isVendor && <span className="text-[10px] uppercase tracking-wider font-bold bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">Vendor</span>}
                                    </h3>
                                    <div className="mt-3 space-y-1 text-sm text-gray-600">
                                        <p><strong className="text-gray-900">Award:</strong> {p.awardAmount}</p>
                                        <p><strong className="text-gray-900">Contact:</strong> {p.contactPerson}</p>
                                        <p className="truncate"><strong className="text-gray-900">Reqs:</strong> {p.requirements}</p>
                                    </div>
                                    <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-gray-50 text-xs font-medium text-blue-600">
                                        {p.samGovLink && <a href={p.samGovLink} target="_blank" rel="noreferrer" className="hover:underline">Sam.gov</a>}
                                        {p.hudGovLink && <a href={p.hudGovLink} target="_blank" rel="noreferrer" className="hover:underline">HUD.gov</a>}
                                        {p.exchangeLink && <a href={p.exchangeLink} target="_blank" rel="noreferrer" className="hover:underline">Exchange</a>}
                                    </div>
                                    {p.hasCustomApp && <p className="mt-3 text-xs"><strong>App:</strong> <a href={p.customAppUrl} target="_blank" rel="noreferrer" className="text-blue-600 underline">View Custom App</a></p>}
                                </div>
                            ))}
                            {(!activePrograms || activePrograms.length === 0) && <p className="text-gray-500 col-span-full">No active programs added yet.</p>}
                        </div>
                    </div>
                </div>
            )}

            {/* --- Intake Tab --- */}
            {activeTab === 'intake' && isSettingsUnlocked && (
                <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 max-w-2xl mx-auto w-full">
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Client Intake Process</h2>
                    <p className="text-gray-500 text-sm mb-6">Assign an existing lead or client to a participating program to begin their compliance tracking.</p>
                    
                    <form onSubmit={handleProcessIntake} className="flex flex-col gap-5">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Select Client / Lead</label>
                            <select required value={intakeLeadId} onChange={e => setIntakeLeadId(e.target.value)} className="w-full p-2.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                                <option value="">-- Select Client --</option>
                                {(leads || []).map(l => (
                                    <option key={l.id} value={l.id}>{l.fullName} ({l.email})</option>
                                ))}
                            </select>
                        </div>
                        
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Participating Program</label>
                            <select required value={intakeProgramId} onChange={e => setIntakeProgramId(e.target.value)} className="w-full p-2.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                                <option value="">-- None Assigned --</option>
                                {(activePrograms || []).map(p => (
                                    <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                            </select>
                        </div>

                        {intakeProgramId && (
                            <div className="bg-gray-50 p-4 rounded-lg border border-gray-100 mt-2">
                                {activePrograms.find(p => p.id === intakeProgramId)?.hasCustomApp ? (
                                    <div className="mt-2">
                                        <p className="text-sm font-medium text-gray-800 mb-3">This program requires a custom application.</p>
                                        <div className="w-full h-96 border rounded bg-white overflow-hidden shadow-inner">
                                            <iframe src={activePrograms.find(p => p.id === intakeProgramId)?.customAppUrl} className="w-full h-full" title="Custom App"></iframe>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-between">
                                        <p className="text-sm font-medium text-gray-800">Standard application is applicable for this program.</p>
                                        <button type="button" onClick={() => alert('Standard Application Form Opened')} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-300 transition-colors">Open App</button>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="border-t border-gray-100 pt-5 mt-2">
                            <button type="submit" className="w-full bg-blue-600 text-white font-medium py-3 rounded-xl hover:bg-blue-700 transition-colors shadow-sm">Create Profile & Assign Program</button>
                        </div>
                    </form>
                </div>
            )}

            {/* --- CMS Profiles Tab --- */}
            {activeTab === 'profiles' && (
                <div className="flex flex-col h-full bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    {/* Header & Search */}
                    <div className="p-5 border-b border-gray-100 bg-white flex flex-col sm:flex-row gap-4 justify-between items-center shrink-0">
                        <h2 className="text-xl font-bold text-gray-900">AMPCAP CMS (Compliance Management System)</h2>
                        <div className="relative w-full sm:w-96">
                            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input 
                                type="text"
                                placeholder="Search by name, email, or file #..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                            />
                        </div>
                    </div>
                    
                    {/* Data Table */}
                    <div className="flex-1 overflow-auto">
                        <table className="w-full border-collapse text-left text-sm">
                            <thead className="bg-gray-50/50 sticky top-0 z-10 backdrop-blur-sm">
                                <tr>
                                    <th className="px-6 py-3 font-semibold text-gray-600 border-b border-gray-100">File #</th>
                                    <th className="px-6 py-3 font-semibold text-gray-600 border-b border-gray-100">Client</th>
                                    <th className="px-6 py-3 font-semibold text-gray-600 border-b border-gray-100">Program</th>
                                    <th className="px-6 py-3 font-semibold text-gray-600 border-b border-gray-100">Cert Date</th>
                                    <th className="px-6 py-3 font-semibold text-gray-600 border-b border-gray-100">Status</th>
                                    <th className="px-6 py-3 font-semibold text-gray-600 border-b border-gray-100 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 bg-white">
                                {filteredProfiles.length > 0 ? filteredProfiles.map(cp => {
                                    const prog = activePrograms.find(p => p.id === cp.programId);
                                    
                                    const getStatusColor = (status: string) => {
                                        if(status === 'Active' || status === 'Eligible' || status === 'Approved') return 'bg-green-100 text-green-800 font-semibold';
                                        if(status === 'Compliance Review') return 'bg-red-600 text-white font-bold';
                                        if(status === 'Corrections Requested') return 'bg-yellow-100 text-yellow-900 font-semibold';
                                        if(status === 'Denied') return 'bg-red-100 text-red-800 font-semibold';
                                        if(status === 'Pending' || status === 'Pending/Applied') return 'bg-yellow-100 text-yellow-700';
                                        if(status === 'Inactive' || status === 'Removed') return 'bg-gray-100 text-gray-700';
                                        return 'bg-blue-100 text-blue-700';
                                    };

                                    const getDisplayStatus = (status: string) => {
                                        if (status === 'Approved') return 'Compliance Approved';
                                        if (status === 'Corrections Requested') return 'Reviewed Needs Corrections';
                                        if (status === 'Denied') return 'Compliance Reviewed Denied';
                                        return status;
                                    };

                                    return (
                                        <tr key={cp.id} className="hover:bg-gray-50/80 transition-colors group cursor-pointer" onClick={() => openClientProfile(cp.id, 'details')}>
                                            <td className="px-6 py-4 font-mono text-xs text-gray-500">{cp.clientFileNumber}</td>
                                            <td className="px-6 py-4">
                                                <div className="font-medium text-gray-900">{cp.clientName}</div>
                                                <div className="text-xs text-gray-500">{cp.email || 'No email provided'}</div>
                                            </td>
                                            <td className="px-6 py-4 text-gray-600">{prog ? prog.name : 'Unknown'}</td>
                                            <td className="px-6 py-4 text-gray-600">{cp.certificationDate || '-'}</td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col gap-1 items-start">
                                                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(cp.profileStatus || 'Pending')}`}>
                                                        Profile: {cp.profileStatus || 'Pending'}
                                                    </span>
                                                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(cp.status)}`}>
                                                        Prog: {getDisplayStatus(cp.status)}
                                                    </span>
                                                    {cp.status === 'Approved' ? (
                                                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-600 text-white inline-flex items-center gap-1">
                                                            <span>Compliance Approved</span>
                                                            {cp.complianceReviewedAt && (
                                                                <span className="font-mono font-normal opacity-95">
                                                                    · {new Date(cp.complianceReviewedAt).toLocaleString()}
                                                                </span>
                                                            )}
                                                        </span>
                                                    ) : cp.status === 'Corrections Requested' ? (
                                                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-yellow-400 text-slate-950 border border-yellow-500 inline-flex items-center gap-1">
                                                            <span>Reviewed Needs Corrections</span>
                                                            {cp.complianceReviewedAt && (
                                                                <span className="font-mono font-normal opacity-90">
                                                                    · {new Date(cp.complianceReviewedAt).toLocaleString()}
                                                                </span>
                                                            )}
                                                        </span>
                                                    ) : cp.status === 'Denied' ? (
                                                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-600 text-white inline-flex items-center gap-1">
                                                            <span>Compliance Reviewed Denied</span>
                                                            {cp.complianceReviewedAt && (
                                                                <span className="font-mono font-normal opacity-95">
                                                                    · {new Date(cp.complianceReviewedAt).toLocaleString()}
                                                                </span>
                                                            )}
                                                        </span>
                                                    ) : (cp.submittedToCompliance || cp.status === 'Compliance Review') ? (
                                                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-600 text-white inline-flex items-center gap-1">
                                                            <span>Compliance Review</span>
                                                            {cp.submittedToComplianceAt && (
                                                                <span className="font-mono font-normal opacity-95">
                                                                    · {new Date(cp.submittedToComplianceAt).toLocaleString()}
                                                                </span>
                                                            )}
                                                        </span>
                                                    ) : null}
                                                    {cp.needsClientSignature && (
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setClientSignModalProfile(cp);
                                                            }}
                                                            className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 inline-flex items-center gap-1 transition-colors"
                                                        >
                                                            <FileSignature className="w-3 h-3 text-amber-700" />
                                                            <span>Needs Client Signatures</span>
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <button onClick={(e) => { e.stopPropagation(); openClientProfile(cp.id, 'details'); }} className="text-blue-600 font-medium text-sm hover:text-blue-800 px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-colors">
                                                    Open Profile
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                }) : (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                                            {searchTerm ? 'No client profiles matched your search.' : 'No client profiles created yet.'}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* --- Compliance Reviewed Tab --- */}
            {activeTab === 'reviewed' && (() => {
                const reviewedProfiles = clientProfiles
                    .filter(
                        p =>
                            Boolean(p.complianceReviewedAt) ||
                            p.status === 'Approved' ||
                            p.status === 'Corrections Requested' ||
                            p.status === 'Denied'
                    )
                    .sort((a, b) => {
                        const ta = new Date(a.complianceReviewedAt || a.submittedToComplianceAt || 0).getTime();
                        const tb = new Date(b.complianceReviewedAt || b.submittedToComplianceAt || 0).getTime();
                        return tb - ta;
                    });

                return (
                    <div className="space-y-4">
                        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-xl font-bold text-slate-900">Compliance Reviewed Files</h2>
                                <p className="text-xs text-slate-600 mt-0.5">
                                    Files reviewed by Compliance Supervisors (Approved, Corrections Requested, or Denied) with itemized checklist findings &amp; necessary corrections.
                                </p>
                            </div>
                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200 tabular-nums">
                                {reviewedProfiles.length} Reviewed File{reviewedProfiles.length === 1 ? '' : 's'}
                            </span>
                        </div>

                        {reviewedProfiles.length === 0 ? (
                            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-sm text-slate-500">
                                No client files have completed compliance review yet. Files approved, denied, or returned for corrections appear here automatically.
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {reviewedProfiles.map(rp => {
                                    const prog = activePrograms.find(ap => ap.id === rp.programId);
                                    const linkedDoc = (lihtcDocuments || []).find(
                                        d =>
                                            (rp.clientFileNumber && d.data?.clientFileNumber === rp.clientFileNumber) ||
                                            (rp.documents?.ticId && d.fileId === rp.documents.ticId) ||
                                            (rp.combinedPacketFileId && d.fileId === rp.combinedPacketFileId)
                                    );
                                    const uncheckedMargin = (
                                        rp.complianceReviewMarginChecklist ||
                                        linkedDoc?.complianceReviewMarginChecklist ||
                                        []
                                    ).filter(m => !m.checked);
                                    const corrItems = rp.complianceCorrectionItems || linkedDoc?.correctionItems || [];
                                    const corrNotes =
                                        rp.complianceCorrectionNotes ||
                                        linkedDoc?.correctionNotes ||
                                        rp.complianceReviewNotes ||
                                        linkedDoc?.complianceReviewNotes ||
                                        '';
                                    const badgeCls =
                                        rp.status === 'Approved'
                                            ? 'bg-emerald-600 text-white border-emerald-700'
                                            : rp.status === 'Denied'
                                            ? 'bg-red-600 text-white border-red-700'
                                            : 'bg-yellow-400 text-slate-950 border-yellow-500';
                                    const badgeText =
                                        rp.status === 'Approved'
                                            ? 'Compliance Approved'
                                            : rp.status === 'Denied'
                                            ? 'Compliance Reviewed Denied'
                                            : rp.status === 'Corrections Requested'
                                            ? 'Reviewed Needs Corrections'
                                            : rp.status;

                                    return (
                                        <div key={rp.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-3">
                                            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
                                                <div>
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <h3 className="text-base font-bold text-slate-900">{rp.clientName}</h3>
                                                        <span className="font-mono text-xs text-slate-500">{rp.clientFileNumber}</span>
                                                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${badgeCls}`}>
                                                            {badgeText}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-slate-600 mt-1">
                                                        Program: <strong>{prog?.name || rp.programName || 'Housing Program'}</strong>
                                                        {rp.complianceReviewedBy ? ` · Reviewed by ${rp.complianceReviewedBy}` : ''}
                                                        {rp.complianceReviewedAt ? ` · ${new Date(rp.complianceReviewedAt).toLocaleString()}` : ''}
                                                    </p>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    {onGenerateTic && (
                                                        <button
                                                            type="button"
                                                            onClick={() => onGenerateTic(rp)}
                                                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
                                                        >
                                                            <FileText className="w-3.5 h-3.5" />
                                                            <span>View / Edit TIC &amp; Checklist</span>
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => openClientProfile(rp.id, 'details')}
                                                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-lg text-xs font-semibold"
                                                    >
                                                        Open Client Profile
                                                    </button>
                                                </div>
                                            </div>

                                            {(corrNotes || corrItems.length > 0 || uncheckedMargin.length > 0) ? (
                                                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2.5 text-xs">
                                                    {corrNotes && (
                                                        <div>
                                                            <strong className="text-slate-900 block mb-1">
                                                                {rp.status === 'Approved' ? 'Reviewer Comments:' : 'Necessary Corrections & Reviewer Comments:'}
                                                            </strong>
                                                            <p className="text-slate-700 whitespace-pre-wrap">{corrNotes}</p>
                                                        </div>
                                                    )}
                                                    {corrItems.length > 0 && (
                                                        <div>
                                                            <strong className="text-slate-900 block mb-1">Actionable Correction Items:</strong>
                                                            <ul className="space-y-1">
                                                                {corrItems.map(ci => (
                                                                    <li key={ci.id} className="flex items-start gap-2 text-slate-800 bg-white px-2.5 py-1.5 rounded border border-slate-200">
                                                                        <span className="font-bold text-amber-700">•</span>
                                                                        <span>{ci.text}</span>
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        </div>
                                                    )}
                                                    {uncheckedMargin.length > 0 && (
                                                        <div>
                                                            <strong className="text-rose-800 block mb-1">Deselected Checklist Items:</strong>
                                                            <div className="space-y-1">
                                                                {uncheckedMargin.map(m => (
                                                                    <div key={m.id} className="bg-rose-50/70 border border-rose-200 rounded px-2.5 py-1.5 text-rose-950">
                                                                        <span className="font-semibold">{m.label}</span>
                                                                        {(m.comment || rp.complianceReviewDocumentNotes?.[m.id]?.note || linkedDoc?.complianceReviewDocumentNotes?.[m.id]?.note) && (
                                                                            <span className="block text-rose-800 mt-0.5">
                                                                                Note: {m.comment || rp.complianceReviewDocumentNotes?.[m.id]?.note || linkedDoc?.complianceReviewDocumentNotes?.[m.id]?.note}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <p className="text-xs text-slate-500 italic">No additional correction notes recorded.</p>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                );
            })()}
            
            {/* Render modal if profile selected */}
            {renderProfileModal()}

            {/* Render E-Signature Pad Modal when triggered */}
            {eSigModalOpen && (
              <DocumentESignaturePadModal
                documentTitle={eSigDocName}
                signerName={clientProfiles.find(p => p.id === selectedProfileId)?.clientName || 'Client Applicant'}
                signerRole="Tenant / Applicant"
                onClose={() => setESigModalOpen(false)}
                onSaveSignature={async (signatureDataUrl) => {
                  const targetProfile = selectedProfileId
                    ? ((clientProfilesRef.current || []).find(p => p.id === selectedProfileId) || (waitlistAppsRef.current || []).find(w => w.id === selectedProfileId))
                    : undefined;
                  if (targetProfile) {
                    const todayStr = new Date().toLocaleDateString('en-US');
                    const progName = activePrograms.find(ap => ap.id === targetProfile.programId)?.name || 'HUD / LIHTC Program';
                    const signedProfile: ClientProgramProfile = {
                      ...targetProfile,
                      signatureDataUrl,
                      certificationDate: todayStr,
                    };
                    const [signedConsentFile, signedGuidelinesFile, signedProgramRulesFile] = await Promise.all([
                      generateSignedPdfForDocKey(signedProfile, 'consentToRelease', progName),
                      generateSignedPdfForDocKey(signedProfile, 'programGuidelines', progName),
                      generateSignedPdfForDocKey(signedProfile, 'acceptanceOfProgramRules', progName),
                    ]);
                    const newlyGeneratedFiles = [signedConsentFile, signedGuidelinesFile, signedProgramRulesFile].filter(
                      (f): f is ManagedFile => Boolean(f)
                    );

                    if (newlyGeneratedFiles.length > 0) {
                      onUpdateState('managedFiles', [...(managedFilesRef.current || []), ...newlyGeneratedFiles]);
                    }

                    const applyESigUpdate = (p: ClientProgramProfile): ClientProgramProfile => {
                      const existingOtherIds = p.documents?.otherDocumentIds || [];
                      const addedIds = newlyGeneratedFiles.map(f => f.id);
                      return {
                        ...p,
                        signatureDataUrl,
                        certificationDate: todayStr,
                        allFormsSigned: true,
                        documents: {
                          ...({
                            app: false,
                            tic: false,
                            qualificationDocs: false,
                            consentToRelease: false,
                            programGuidelines: false,
                            acceptanceOfProgramRules: false,
                            ...(p.documents || {}),
                          }),
                          consentToRelease: Boolean(signedConsentFile?.content?.trim() || p.documents?.consentToRelease),
                          programGuidelines: Boolean(signedGuidelinesFile?.content?.trim() || p.documents?.programGuidelines),
                          acceptanceOfProgramRules: Boolean(signedProgramRulesFile?.content?.trim() || p.documents?.acceptanceOfProgramRules),
                          consentId: signedConsentFile?.id || p.documents?.consentId,
                          programGuidelinesId: signedGuidelinesFile?.id || p.documents?.programGuidelinesId,
                          acceptanceOfProgramRulesId: signedProgramRulesFile?.id || p.documents?.acceptanceOfProgramRulesId,
                          otherDocumentIds: Array.from(new Set([...existingOtherIds, ...addedIds])),
                        },
                        notes: (p.notes || '') + `[${new Date().toLocaleString()}] System: E-Signature captured; signed Consent, Program Guidelines & Acceptance of Program Rules PDFs generated and loaded.\n`,
                      };
                    };

                    const latestProfiles = clientProfilesRef.current || [];
                    const baseList = latestProfiles.some(p => p.id === targetProfile.id)
                      ? latestProfiles
                      : [targetProfile, ...latestProfiles];
                    onUpdateState('clientProgramProfiles', baseList.map(p => (p.id === targetProfile.id ? applyESigUpdate(p) : p)));
                    if ((waitlistAppsRef.current || []).some(w => w.id === targetProfile.id)) {
                      setWaitlistApps(prev => prev.map(w => (w.id === targetProfile.id ? applyESigUpdate(w) : w)));
                    }
                    setESigModalOpen(false);
                    if (signedConsentFile) {
                      handleViewPdf(signedConsentFile.name, signedConsentFile.content, {
                        profileId: targetProfile.id,
                        fileId: signedConsentFile.id,
                      });
                    }
                    return;
                  }
                  setESigModalOpen(false);
                }}
              />
            )}

            {/* Render Re-openable Documents for Review & Signature Modal */}
            {clientSignModalProfile && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[1200] flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200">
                        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white shrink-0">
                            <div className="flex items-center gap-2.5">
                                <FileSignature className="w-5 h-5 text-amber-400" />
                                <div>
                                    <h3 className="font-bold text-base text-white">Documents for Review &amp; Signature</h3>
                                    <p className="text-xs text-slate-300 font-mono">
                                        {clientSignModalProfile.clientName} · {clientSignModalProfile.clientFileNumber}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setClientSignModalProfile(null)}
                                className="text-slate-300 hover:text-white font-bold text-xl px-2"
                                aria-label="Close signing modal"
                            >
                                &times;
                            </button>
                        </div>
                        <div className="p-6 overflow-y-auto">
                            <DocumentsReviewSignaturePanel
                                clientName={clientSignModalProfile.clientName}
                                clientEmail={clientSignModalProfile.email}
                                clientAddress={clientSignModalProfile.ticData?.address || ''}
                                clientFileNumber={clientSignModalProfile.clientFileNumber}
                                programLabel={activePrograms.find(ap => ap.id === clientSignModalProfile.programId)?.name || clientSignModalProfile.programName || 'Selected Housing Program'}
                                householdSize={clientSignModalProfile.ticData?.householdSize || 1}
                                annualIncome={clientSignModalProfile.ticData?.annualIncome || 0}
                                totalAssets={clientSignModalProfile.ticData?.totalAssets || 0}
                                profile={clientSignModalProfile}
                                ticData={clientSignModalProfile.ticData}
                                generatedAttachments={clientSignModalProfile.generatedAttachments}
                                managedFiles={managedFiles}
                                customChecklistItems={customChecklistItems}
                                allowClientNotPresent={false}
                                isSubmitting={isSavingClientSignature}
                                signButtonLabel="Sign & Complete Client Documents"
                                onBack={() => setClientSignModalProfile(null)}
                                backLabel="Cancel"
                                onSignSubmit={(sigUrl, sigPaths) =>
                                    handleCompletePendingClientSignatures(clientSignModalProfile, sigUrl, sigPaths)
                                }
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* --- UPDATE RECIPIENT DETAILS MODAL --- */}
            {editRecipientModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[1200] flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 animate-in fade-in zoom-in duration-200">
                        <div className="flex justify-between items-center pb-3 mb-4 border-b">
                            <div>
                                <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                                    <span>💼</span> Update Verifying Entity / Recipient Details
                                </h3>
                                <p className="text-xs text-gray-500 mt-0.5">{editRecipientModal.docTitle}</p>
                            </div>
                            <button 
                                onClick={() => setEditRecipientModal(null)} 
                                className="text-gray-400 hover:text-gray-600 font-bold text-lg"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 leading-relaxed">
                                <strong>Note:</strong> The recipient is the employer, financial institution, or organization completing and verifying the information (NOT the client/applicant). Updating these details will dispatch the verification request automatically.
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">
                                    Verifying Entity / Organization Name *
                                </label>
                                <input 
                                    type="text"
                                    value={editRecipientModal.recipientName}
                                    onChange={(e) => setEditRecipientModal({ ...editRecipientModal, recipientName: e.target.value })}
                                    placeholder="e.g., ABC Corporation HR / Chase Bank"
                                    className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">
                                    Recipient Email Address (For Auto-Sending) *
                                </label>
                                <input 
                                    type="email"
                                    value={editRecipientModal.recipientEmail}
                                    onChange={(e) => setEditRecipientModal({ ...editRecipientModal, recipientEmail: e.target.value })}
                                    placeholder="e.g., hr@abccorp.com or verification@bank.com"
                                    className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
                            <button 
                                type="button" 
                                onClick={() => setEditRecipientModal(null)}
                                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-xs font-bold hover:bg-gray-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button 
                                type="button" 
                                onClick={() => handleSaveRecipientAndSend(
                                    editRecipientModal.profileId, 
                                    editRecipientModal.trackerId, 
                                    editRecipientModal.recipientName, 
                                    editRecipientModal.recipientEmail
                                )}
                                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow transition-colors flex items-center gap-1.5"
                            >
                                ✉️ Save & Auto-Send Verification
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- IN-APP PDF PREVIEW MODAL --- */}
            {pdfViewerModal && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[1300] flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-4xl w-full h-[90vh] flex flex-col shadow-2xl overflow-hidden">
                        <div className="flex justify-between items-center px-6 py-4 bg-slate-900 text-white">
                            <div className="flex items-center gap-2 min-w-0">
                                <FileText className="w-5 h-5 text-blue-400 shrink-0" />
                                <div className="min-w-0">
                                    <h3 className="font-bold text-sm text-white truncate">{pdfViewerModal.name}</h3>
                                    <p className="text-[11px] text-slate-300">Generated Compliance &amp; Verification Document</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <a 
                                    href={pdfViewerModal.blobUrl} 
                                    download={pdfViewerModal.name}
                                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>Download PDF</span>
                                </a>
                                <a
                                    href={pdfViewerModal.blobUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold border border-slate-700 transition-colors flex items-center gap-1"
                                >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                    <span>Open Tab</span>
                                </a>
                                {pdfViewerModal.profileId && pdfViewerModal.fileId && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setDeleteDocModal({
                                                profileId: pdfViewerModal.profileId!,
                                                fileId: pdfViewerModal.fileId!,
                                                fileName: pdfViewerModal.name,
                                            });
                                        }}
                                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>Delete PDF</span>
                                    </button>
                                )}
                                <button 
                                    onClick={closePdfViewerModal} 
                                    className="text-slate-400 hover:text-white font-bold text-xl ml-2 px-2"
                                    aria-label="Close PDF preview"
                                >
                                    ✕
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 bg-slate-100 p-2 overflow-hidden flex flex-col justify-center items-center">
                            <PdfCanvasViewer
                                src={pdfViewerModal.content || pdfViewerModal.blobUrl}
                                title={pdfViewerModal.name}
                                className="w-full h-full rounded-xl"
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* --- DELETE VERIFICATION RECORD CONFIRMATION MODAL --- */}
            {deleteConfirmModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[1100] flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 animate-in fade-in zoom-in-95">
                        <div className="flex items-center gap-3 text-red-600 mb-3">
                            <span className="text-2xl">⚠️</span>
                            <h3 className="font-bold text-lg text-gray-900">Delete Verification Record?</h3>
                        </div>
                        <p className="text-sm text-gray-600 mb-6 leading-relaxed">
                            Are you sure you want to remove the record for <strong>"{deleteConfirmModal.docTitle}"</strong>? This will delete the entry from tracking and append an audit note to the client file.
                        </p>
                        <div className="flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setDeleteConfirmModal(null)}
                                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    handleDeleteVerificationTracker(deleteConfirmModal.profileId, deleteConfirmModal.trackerId, deleteConfirmModal.docTitle);
                                    setDeleteConfirmModal(null);
                                }}
                                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg shadow transition-colors"
                            >
                                Confirm Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- REMOVE UPLOADED / GENERATED PDF CONFIRMATION MODAL --- */}
            {deleteDocModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[1100] flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 animate-in fade-in zoom-in-95">
                        <div className="flex items-center gap-3 text-red-600 mb-3">
                            <Trash2 className="w-6 h-6 shrink-0" />
                            <h3 className="font-bold text-lg text-gray-900">Delete Generated PDF?</h3>
                        </div>
                        <p className="text-sm text-gray-600 mb-6 leading-relaxed">
                            Are you sure you want to delete <strong>"{deleteDocModal.fileName}"</strong> from this applicant&apos;s documents and checklist attachments?
                        </p>
                        <div className="flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setDeleteDocModal(null)}
                                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    handleDeleteGeneratedPdf(
                                        deleteDocModal.profileId,
                                        deleteDocModal.fileId,
                                        deleteDocModal.fileName,
                                        deleteDocModal.docKey,
                                        deleteDocModal.trackerId
                                    );
                                    setDeleteDocModal(null);
                                }}
                                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg shadow transition-colors"
                            >
                                Confirm Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- CANCEL WAITLIST APPLICATION CONFIRMATION MODAL --- */}
            {cancelWaitlistModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[1100] flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl max-w-md w-full p-6 border border-slate-200 shadow-2xl space-y-4">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h3 className="font-bold text-base text-slate-900">Cancel 0059 TIC Application</h3>
                                <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                                    {cancelWaitlistModal.app.clientName} · {cancelWaitlistModal.app.clientFileNumber}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setCancelWaitlistModal(null)}
                                className="text-slate-400 hover:text-slate-600 font-bold text-lg leading-none"
                            >
                                &times;
                            </button>
                        </div>

                        <p className="text-xs text-slate-600 leading-relaxed">
                            Cancelling marks this application as <strong>Cancelled</strong>, moves it out of the active review queue, and sends an email notification from <strong>helpdesk@myampcg.online</strong>.
                        </p>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Cancellation Reason (Optional)
                            </label>
                            <textarea
                                rows={3}
                                value={cancelWaitlistModal.reason}
                                onChange={(e) => setCancelWaitlistModal({ ...cancelWaitlistModal, reason: e.target.value })}
                                placeholder="e.g., Duplicate submission or client withdrew application"
                                className="w-full p-2.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                        </div>

                        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                            <button
                                type="button"
                                onClick={() => setCancelWaitlistModal(null)}
                                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
                            >
                                Keep Application
                            </button>
                            <button
                                type="button"
                                disabled={waitlistActionBusyId === cancelWaitlistModal.app.id}
                                onClick={handleConfirmCancelApplication}
                                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-400 text-white text-xs font-semibold rounded-lg"
                            >
                                {waitlistActionBusyId === cancelWaitlistModal.app.id ? 'Cancelling...' : 'Confirm Cancel Application'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ActiveProgramsDashboard;
