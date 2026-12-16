import React, { useState, useEffect } from 'react';
import { ActiveProgram, ClientProgramProfile, Lead, ManagedFile, LihtcProperty, LihtcTicFormData, WorkflowItem, User } from '../types';
import { Point } from './SignaturePad';
import DocumentsReviewSignaturePanel from './DocumentsReviewSignaturePanel';
import { generateConsentPdf, generateApplicationPdf, generateIncomePdf } from '../services/consentPdfService';
import { generateChecklistDocumentDataUrl } from '../services/applicationPacketPdfService';
import * as emailService from '../services/emailService';
import { Copy, Check, Send, ExternalLink } from 'lucide-react';
import LihtcTicForm from './LihtcTicForm';

interface NewIntakeModalProps {
    onClose: () => void;
    activePrograms: ActiveProgram[];
    leads: Lead[];
    onUpdateState: (key: string, value: any) => void;
    clientProfiles: ClientProgramProfile[];
    managedFiles: ManagedFile[];
    properties: LihtcProperty[];
    workflowItems?: WorkflowItem[];
    currentUser?: User;
    emailServiceEndpoint?: string;
}

const NewIntakeModal: React.FC<NewIntakeModalProps> = ({ onClose, activePrograms = [], leads = [], onUpdateState, clientProfiles = [], managedFiles = [], properties = [], workflowItems = [], currentUser, emailServiceEndpoint }) => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [address, setAddress] = useState('');
    const [programId, setProgramId] = useState('');
    const [statusMessage, setStatusMessage] = useState('');
    
    const [householdSize, setHouseholdSize] = useState('1');
    const [annualIncome, setAnnualIncome] = useState('');
    const [totalAssets, setTotalAssets] = useState('');
    const [moveInDate, setMoveInDate] = useState('');
    const [nextCertDate, setNextCertDate] = useState('');
    
    const [cfNumber, setCfNumber] = useState('');
    const [intakeType, setIntakeType] = useState<'basic' | 'tic'>('tic');
    const [ticData, setTicData] = useState<LihtcTicFormData | null>(null);
    const [step, setStep] = useState<'intake' | 'signature' | 'done'>('intake');
    const [externalLinkCopied, setExternalLinkCopied] = useState(false);
    const [showSendExternalForm, setShowSendExternalForm] = useState(false);
    const [externalRecipientEmail, setExternalRecipientEmail] = useState('');
    const [sendingExternalLink, setSendingExternalLink] = useState(false);
    const [externalSendNotice, setExternalSendNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
    const [isFinalizingIntake, setIsFinalizingIntake] = useState(false);

    const externalAppUrl = typeof window !== 'undefined' ? `${window.location.origin}/?apply=0059` : '/?apply=0059';

    useEffect(() => {
        const generatedCf = `CF-${Math.floor(1000 + Math.random() * 9000)}`;
        setCfNumber(generatedCf);
        setEmail(`${generatedCf.toLowerCase()}@myampcaps.com`);
        
        const nextYear = new Date();
        nextYear.setFullYear(nextYear.getFullYear() + 1);
        setNextCertDate(nextYear.toISOString().split('T')[0]);
    }, []);

    const handleCopyExternalAppLink = () => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(externalAppUrl).catch(() => {});
        }
        setExternalLinkCopied(true);
        setTimeout(() => setExternalLinkCopied(false), 2500);
    };

    const handleSendExternalAppLink = async () => {
        const to = externalRecipientEmail.trim();
        if (!to) {
            setExternalSendNotice({ type: 'error', message: 'Enter client email address.' });
            return;
        }
        setSendingExternalLink(true);
        setExternalSendNotice(null);
        try {
            const clientLabel = name.trim() || 'Applicant';
            const senderSignature = currentUser ? emailService.generateSignature(currentUser) : '';
            const res = await emailService.sendEmail(emailServiceEndpoint || '/api/email/send', {
                to,
                replyTo: 'helpdesk@myampcg.online',
                bcc: 'helpdesk@myampcg.online',
                subject: 'Action Required: Complete Form 0059 Tenant Income Certification Application',
                body: `Dear ${clientLabel},\n\nPlease complete and sign your AMPCGFoundation.org Client Assistance Eligibility Certification / Form 0059 Application using our secure portal link:\n\n${externalAppUrl}\n\nIf you have any questions, contact helpdesk@myampcg.online.\n\nThank you,\n${currentUser?.name || 'AMPCG Compliance Team'}`,
                htmlBody: `
                    <div style="font-family: Arial, sans-serif; font-size: 14px; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden; background-color: #ffffff;">
                        <div style="background-color: #0f172a; color: #ffffff; padding: 20px 24px;">
                            <h2 style="margin: 0; font-size: 18px;">Client Assistance Eligibility Certification / Application</h2>
                            <p style="margin: 4px 0 0 0; font-size: 12px; color: #94a3b8;">AMPCGFoundation.org Housing &amp; Compliance Intake Portal</p>
                        </div>
                        <div style="padding: 24px;">
                            <p style="margin-top: 0;">Dear <strong>${clientLabel}</strong>,</p>
                            <p>Please complete and sign your <strong>Housing Assistance &amp; Form 0059 TIC Application</strong> online using the link below:</p>
                            <div style="margin: 18px 0; text-align: center;">
                                <a href="${externalAppUrl}" style="display: inline-block; background-color: #2563eb; color: #ffffff; font-weight: bold; text-decoration: none; padding: 12px 24px; border-radius: 8px;">Open External Application</a>
                            </div>
                            <p style="font-size: 12px; color: #475569; word-break: break-all;">Direct Link: <a href="${externalAppUrl}">${externalAppUrl}</a></p>
                        </div>
                        ${senderSignature}
                    </div>
                `,
            });
            if (res.success) {
                setExternalSendNotice({ type: 'success', message: `External app link sent to ${to}.` });
                setExternalRecipientEmail('');
                setTimeout(() => setShowSendExternalForm(false), 1800);
            } else {
                setExternalSendNotice({ type: 'error', message: res.message || 'Failed to send link.' });
            }
        } catch (err: any) {
            setExternalSendNotice({ type: 'error', message: err?.message || 'Error sending link.' });
        } finally {
            setSendingExternalLink(false);
        }
    };

    const handleTicSubmit = (data: LihtcTicFormData) => {
        setTicData(data);
        setName(data.householdMembers[0].firstName + ' ' + data.householdMembers[0].lastName);
        setProgramId(data.propertyId);
        setHouseholdSize(data.householdMembers.length.toString());
        setAnnualIncome(data.incomes.reduce((acc, i) => acc + i.employmentWages + i.socSecurityPensions + i.publicAssistance + i.otherIncome, 0).toString());
        setTotalAssets(data.assets.reduce((acc, a) => acc + a.cashValue, 0).toString());
        setMoveInDate(data.moveInDate);
        setStep('signature');
    };

    const handleInitialSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setStep('signature');
    };

    const finalizeIntakeProfile = async (options: {
        clientNotPresent: boolean;
        signatureData?: string;
        signaturePaths?: Point[][];
    }) => {
        if (isFinalizingIntake) return;
        setIsFinalizingIntake(true);
        try {
            const { clientNotPresent, signatureData, signaturePaths = [] } = options;

            let leadId = `lead-${Date.now()}`;
            const existingLead = leads.find(l => l.email.toLowerCase() === email.toLowerCase());

            if (existingLead) {
                leadId = existingLead.id;
            } else {
                const newLead: Lead = {
                    id: leadId,
                    submissionDate: new Date().toISOString(),
                    status: 'New',
                    fullName: name,
                    email: email,
                    businessDescription: clientNotPresent
                        ? 'Generated from New Intake (Needs Client Signatures)'
                        : 'Generated from New Intake',
                    productsServices: '',
                    targetAudience: '',
                    websiteGoals: [],
                    marketingGoals: [],
                    budget: ''
                };
                onUpdateState('leads', [...leads, newLead]);
            }

            const createManagedFileFromBlobUrl = async (blobUrl: string, fileName: string): Promise<ManagedFile> => {
                const blobRes = await fetch(blobUrl);
                const pdfBlob = await blobRes.blob();
                const base64data = await new Promise<string>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onloadend = () => resolve(reader.result as string);
                    reader.onerror = reject;
                    reader.readAsDataURL(pdfBlob);
                });
                return {
                    id: `file-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                    name: fileName,
                    type: 'application/pdf',
                    size: pdfBlob.size,
                    content: base64data,
                    parentId: null,
                    uploadDate: new Date().toLocaleDateString('en-US'),
                    signatureDate: clientNotPresent ? undefined : new Date().toLocaleDateString('en-US'),
                };
            };

            const assignedProgName = activePrograms.find(p => p.id === programId)?.name || 'HUD / LIHTC Housing Assistance';
            const cleanClientName = (name || 'Client').replace(/\s+/g, '_');
            const todayIso = new Date().toISOString().split('T')[0];
            const todayUs = new Date().toLocaleDateString('en-US');

            const draftProfile: ClientProgramProfile = {
                id: `cp-${Date.now()}`,
                clientFileNumber: cfNumber,
                clientId: leadId,
                clientName: name || 'Applicant',
                email,
                programId: programId || '',
                programName: assignedProgName,
                status: 'Pending/Applied',
                profileStatus: clientNotPresent ? 'Pending' : 'Active',
                certificationDate: todayIso,
                certificationExpirationDate: nextCertDate,
                signatureDataUrl: clientNotPresent ? undefined : signatureData,
                allFormsSigned: !clientNotPresent,
                needsClientSignature: clientNotPresent,
                documents: {
                    app: false,
                    tic: false,
                    qualificationDocs: false,
                    consentToRelease: false,
                    programGuidelines: false,
                    acceptanceOfProgramRules: false,
                },
                ticData: ticData ? {
                    ...ticData,
                    clientFileNumber: cfNumber,
                    address: ticData.address || address || '',
                    moveInDate,
                    householdSize: parseInt(householdSize) || 1,
                    annualIncome: parseFloat(annualIncome) || 0,
                    totalAssets: parseFloat(totalAssets) || 0,
                    tenantSignatureUrl: clientNotPresent ? undefined : signatureData,
                } : {
                    clientFileNumber: cfNumber,
                    address: address || '',
                    moveInDate,
                    householdSize: parseInt(householdSize) || 1,
                    annualIncome: parseFloat(annualIncome) || 0,
                    totalAssets: parseFloat(totalAssets) || 0,
                    tenantSignatureUrl: clientNotPresent ? undefined : signatureData,
                }
            };

            const newGeneratedFiles: ManagedFile[] = [];

            // Always generate the official HUD 0059 TIC PDF
            let ticFileId: string | undefined = undefined;
            try {
                const tic0059 = await generateChecklistDocumentDataUrl(draftProfile, 'tic', assignedProgName, {
                    reviewerName: currentUser?.name,
                });
                const ticFile: ManagedFile = {
                    id: `file-tic0059-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                    name: tic0059.filename,
                    type: 'application/pdf',
                    size: tic0059.size || 25000,
                    content: tic0059.content,
                    parentId: null,
                    uploadDate: todayUs,
                    signatureDate: clientNotPresent ? undefined : todayUs,
                };
                newGeneratedFiles.push(ticFile);
                ticFileId = ticFile.id;
            } catch (e) {
                console.error("Error generating HUD 0059 TIC PDF", e);
            }

            let appFileId: string | undefined = undefined;
            let consentFileId: string | undefined = undefined;
            let guidelinesFileId: string | undefined = undefined;
            let rulesFileId: string | undefined = undefined;
            let incomeFileId: string | undefined = undefined;

            if (!clientNotPresent && signatureData) {
                // 1. Application L-30 PDF
                try {
                    const appBlobUrl = await generateApplicationPdf(
                        name,
                        address || 'Address Not Provided',
                        email,
                        cfNumber,
                        programId,
                        householdSize,
                        annualIncome,
                        totalAssets,
                        moveInDate,
                        signatureData,
                        signaturePaths
                    );
                    const appFile = await createManagedFileFromBlobUrl(appBlobUrl, `Application_${cleanClientName}.pdf`);
                    newGeneratedFiles.push(appFile);
                    appFileId = appFile.id;
                } catch (e) {
                    console.error("Error generating Application PDF", e);
                }

                // 2. Consent PDF
                try {
                    const consentBlobUrl = await generateConsentPdf(name, address || 'Address Not Provided', signatureData, signaturePaths);
                    const consentFile = await createManagedFileFromBlobUrl(consentBlobUrl, `Consent_to_Release_${cleanClientName}.pdf`);
                    newGeneratedFiles.push(consentFile);
                    consentFileId = consentFile.id;
                } catch (e) {
                    console.error("Error generating Consent PDF", e);
                }

                // 3. Program Guidelines PDF
                try {
                    const guidelinesDoc = await generateChecklistDocumentDataUrl(draftProfile, 'programGuidelines', assignedProgName, {
                        reviewerName: currentUser?.name,
                    });
                    const guidelinesFile: ManagedFile = {
                        id: `file-guide-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                        name: guidelinesDoc.filename,
                        type: 'application/pdf',
                        size: guidelinesDoc.size || 25000,
                        content: guidelinesDoc.content,
                        parentId: null,
                        uploadDate: todayUs,
                        signatureDate: todayUs,
                    };
                    newGeneratedFiles.push(guidelinesFile);
                    guidelinesFileId = guidelinesFile.id;
                } catch (e) {
                    console.error("Error generating Program Guidelines PDF", e);
                }

                // 3b. Acceptance of Program Rules PDF
                try {
                    const rulesDoc = await generateChecklistDocumentDataUrl(draftProfile, 'acceptanceOfProgramRules', assignedProgName, {
                        reviewerName: currentUser?.name,
                    });
                    const rulesFile: ManagedFile = {
                        id: `file-rules-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                        name: rulesDoc.filename,
                        type: 'application/pdf',
                        size: rulesDoc.size || 25000,
                        content: rulesDoc.content,
                        parentId: null,
                        uploadDate: todayUs,
                        signatureDate: todayUs,
                    };
                    newGeneratedFiles.push(rulesFile);
                    rulesFileId = rulesFile.id;
                } catch (e) {
                    console.error("Error generating Acceptance of Program Rules PDF", e);
                }

                // 4. Income PDF
                try {
                    const incomeBlobUrl = await generateIncomePdf(
                        name,
                        cfNumber,
                        programId,
                        ticData,
                        householdSize,
                        annualIncome,
                        totalAssets,
                        signatureData,
                        signaturePaths
                    );
                    const incomeFile = await createManagedFileFromBlobUrl(incomeBlobUrl, `Income_Asset_Worksheet_${cleanClientName}.pdf`);
                    newGeneratedFiles.push(incomeFile);
                    incomeFileId = incomeFile.id;
                } catch (e) {
                    console.error("Error generating Income PDF", e);
                }
            }

            if (newGeneratedFiles.length > 0) {
                onUpdateState('managedFiles', [...(managedFiles || []), ...newGeneratedFiles]);
            }

            const docIds = [appFileId, ticFileId, consentFileId, guidelinesFileId, rulesFileId, incomeFileId].filter(Boolean) as string[];

            const newProfile: ClientProgramProfile = {
                ...draftProfile,
                notes: clientNotPresent
                    ? `[${new Date().toLocaleString()}] Intake Saved (Client Not Present, to Sign): Status flagged as Needs Client Signatures. Draft HUD 0059 TIC prepared.\n`
                    : `[${new Date().toLocaleString()}] Intake Completed: Client signature captured and core certification documents (Application, HUD 0059 TIC, Consent to Release, Program Guidelines, Acceptance of Program Rules, Income Worksheet) generated.\n`,
                documents: {
                    app: Boolean(appFileId),
                    tic: !clientNotPresent && Boolean(ticFileId),
                    qualificationDocs: false,
                    consentToRelease: Boolean(consentFileId),
                    programGuidelines: Boolean(guidelinesFileId),
                    acceptanceOfProgramRules: Boolean(rulesFileId),
                    applicationId: appFileId,
                    ticId: ticFileId,
                    consentId: consentFileId,
                    programGuidelinesId: guidelinesFileId,
                    acceptanceOfProgramRulesId: rulesFileId,
                    incomeId: incomeFileId,
                    otherDocumentIds: docIds,
                },
            };

            onUpdateState('clientProgramProfiles', [...(clientProfiles || []), newProfile]);

            const intakeWorkflowItem: WorkflowItem = {
                id: `wf-intake-${Date.now()}`,
                type: 'Intake Approval',
                title: clientNotPresent
                    ? `Needs Client Signatures: ${name} (${cfNumber})`
                    : `Intake Approval Review: ${name} (${cfNumber})`,
                submissionDate: new Date().toISOString(),
                status: 'New',
                notes: [
                    {
                        timestamp: new Date().toISOString(),
                        authorName: currentUser?.name || 'System Intake Service',
                        note: clientNotPresent
                            ? `Intake saved with Client Not Present. Flagged as Needs Client Signatures on client status and checklist.`
                            : `New Intake submitted with client signature and generated HUD 0059 TIC + certification documents.`
                    }
                ],
                formData: {
                    clientId: leadId,
                    clientName: name,
                    clientFileNumber: cfNumber,
                    email: email,
                    programId: programId,
                    profileId: newProfile.id,
                    householdSize: parseInt(householdSize) || 1,
                    annualIncome: parseFloat(annualIncome) || 0,
                    totalAssets: parseFloat(totalAssets) || 0,
                    moveInDate: moveInDate,
                    applicationFileId: appFileId,
                    ticFileId: ticFileId,
                    consentFileId: consentFileId,
                    incomeFileId: incomeFileId,
                    documents: {
                        applicationId: appFileId,
                        ticId: ticFileId,
                        consentId: consentFileId,
                        incomeId: incomeFileId
                    },
                    submissionTimestamp: new Date().toISOString()
                } as any
            };

            onUpdateState('workflowItems', [intakeWorkflowItem, ...(workflowItems || [])]);

            setStatusMessage(
                clientNotPresent
                    ? `Intake saved for ${name} (${cfNumber}) with "Needs Client Signatures" status alert on client status & Required Document Checklist.`
                    : `Intake complete! Client File # is ${cfNumber}. All signed documents including HUD 0059 TIC have been generated.`
            );
            setStep('done');
            setTimeout(() => onClose(), 3200);
        } finally {
            setIsFinalizingIntake(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[3000]">
            <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-5xl max-h-[95vh] overflow-y-auto">
                <h2 className="text-xl font-bold mb-4">New Intake - {cfNumber}</h2>
                
                {step === 'done' && (
                    <div className="text-green-600 font-bold mb-4">{statusMessage}</div>
                )}
                
                {step === 'intake' && (
                    <div className="flex flex-col gap-4">
                        <div className="mb-2 bg-gray-50 p-3 rounded-lg border space-y-2.5">
                            <div className="flex flex-wrap items-center gap-4">
                                <span className="font-semibold text-gray-700">Intake Type:</span>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="radio" name="intakeType" checked={intakeType === 'tic'} onChange={() => setIntakeType('tic')} />
                                    Initial Certification (Full TIC)
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="radio" name="intakeType" checked={intakeType === 'basic'} onChange={() => setIntakeType('basic')} />
                                    Basic Intake
                                </label>
                                <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                                    <button
                                        type="button"
                                        onClick={handleCopyExternalAppLink}
                                        className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                                        title={externalAppUrl}
                                    >
                                        {externalLinkCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-600" />}
                                        <span>{externalLinkCopied ? 'Copied External App Link' : 'Copy External App Link'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowSendExternalForm((prev) => !prev);
                                            setExternalSendNotice(null);
                                        }}
                                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                                    >
                                        <Send className="w-3.5 h-3.5" />
                                        <span>Send External App Link</span>
                                    </button>
                                    <a
                                        href={externalAppUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-md text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                                        title="Open External Application"
                                    >
                                        <ExternalLink className="w-3.5 h-3.5" />
                                        <span>Open</span>
                                    </a>
                                </div>
                            </div>

                            {showSendExternalForm && (
                                <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center gap-2">
                                    <span className="text-xs font-mono text-slate-500 truncate max-w-xs" title={externalAppUrl}>
                                        {externalAppUrl}
                                    </span>
                                    <div className="flex flex-1 items-center gap-2">
                                        <input
                                            type="email"
                                            value={externalRecipientEmail}
                                            onChange={(e) => setExternalRecipientEmail(e.target.value)}
                                            placeholder="Enter client email to send external app link..."
                                            className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            disabled={sendingExternalLink}
                                        />
                                        <button
                                            type="button"
                                            onClick={handleSendExternalAppLink}
                                            disabled={sendingExternalLink || !externalRecipientEmail.trim()}
                                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white text-xs font-semibold rounded-md whitespace-nowrap shrink-0"
                                        >
                                            {sendingExternalLink ? 'Sending...' : 'Send Link'}
                                        </button>
                                    </div>
                                    {externalSendNotice && (
                                        <span className={`text-xs font-semibold ${externalSendNotice.type === 'success' ? 'text-emerald-700' : 'text-rose-600'}`}>
                                            {externalSendNotice.message}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                        {intakeType === 'tic' ? (
                            <div className="border border-gray-300 rounded-xl overflow-hidden shadow-sm relative" style={{ minHeight: '600px' }}>
                                <div className="absolute inset-0 overflow-y-auto">
                                    <LihtcTicForm onClose={onClose} properties={properties} onSubmit={handleTicSubmit} />
                                </div>
                            </div>
                        ) : (
                            <form onSubmit={handleInitialSubmit} className="flex flex-col gap-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-xs font-semibold text-gray-500 uppercase">Client Name</label>
                                        <input required type="text" placeholder="Client Name" className="border p-2 rounded w-full" value={name} onChange={e => setName(e.target.value)} />
                                    </div>
                                    <div>
                                        <label className="text-xs font-semibold text-gray-500 uppercase">Client Address</label>
                                        <input type="text" placeholder="Client Address" className="border p-2 rounded w-full" value={address} onChange={e => setAddress(e.target.value)} />
                                    </div>
                                    <div className="col-span-2">
                                        <label className="text-xs font-semibold text-gray-500 uppercase">Auto-Generated Email</label>
                                        <input required type="email" placeholder="Client Email" className="border p-2 rounded w-full bg-gray-100" value={email} onChange={e => setEmail(e.target.value)} />
                                    </div>
                                </div>
                                
                                <div className="border-t pt-4 mt-2">
                                    <h3 className="font-semibold mb-2">Program Selection</h3>
                                    <label className="text-xs font-semibold text-gray-500 uppercase">Assign to Program</label>
                                    <select required className="border p-2 rounded w-full" value={programId} onChange={e => setProgramId(e.target.value)}>
                                        <option value="">-- Select Program --</option>
                                        {(activePrograms || []).map(p => (
                                            <option key={p.id} value={p.id}>{p.name}</option>
                                        ))}
                                    </select>
                                </div>
                                
                                <div className="border-t pt-4 mt-2">
                                    <h3 className="font-semibold mb-2">Application Information</h3>
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div>
                                            <label className="text-xs font-semibold text-gray-500 uppercase">Household Size</label>
                                            <input type="number" placeholder="Household Size" className="border p-2 rounded w-full" required value={householdSize} onChange={e => setHouseholdSize(e.target.value)} />
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-gray-500 uppercase">Annual Income ($)</label>
                                            <input type="number" placeholder="Annual Income ($)" className="border p-2 rounded w-full" required value={annualIncome} onChange={e => setAnnualIncome(e.target.value)} />
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-gray-500 uppercase">Total Assets ($)</label>
                                            <input type="number" placeholder="Total Assets ($)" className="border p-2 rounded w-full" value={totalAssets} onChange={e => setTotalAssets(e.target.value)} />
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-gray-500 uppercase">Move-in Date</label>
                                            <input type="date" placeholder="Move-in Date" className="border p-2 rounded w-full" required value={moveInDate} onChange={e => setMoveInDate(e.target.value)} />
                                        </div>
                                        <div>
                                            <label className="text-xs font-semibold text-gray-500 uppercase">Next Cert Date</label>
                                            <input type="date" placeholder="Next Certification" className="border p-2 rounded w-full" required value={nextCertDate} onChange={e => setNextCertDate(e.target.value)} />
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="flex gap-2 justify-end mt-4">
                                    <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 rounded">Cancel</button>
                                    <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded">Continue to Signatures</button>
                                </div>
                            </form>
                        )}
                    </div>
                )}
                
                {step === 'signature' && (
                    <DocumentsReviewSignaturePanel
                        clientName={name}
                        clientEmail={email}
                        clientAddress={address || ticData?.address || ''}
                        clientFileNumber={cfNumber}
                        programLabel={activePrograms.find(p => p.id === programId)?.name || programId}
                        householdSize={householdSize}
                        annualIncome={annualIncome}
                        totalAssets={totalAssets}
                        ticData={ticData}
                        managedFiles={managedFiles}
                        allowClientNotPresent={true}
                        isSubmitting={isFinalizingIntake}
                        signButtonLabel="Sign & Finalize Intake"
                        pendingButtonLabel="Save & Submit (Needs Client Signatures)"
                        onBack={() => setStep('intake')}
                        onSignSubmit={(sigUrl, sigPaths) =>
                            finalizeIntakeProfile({
                                clientNotPresent: false,
                                signatureData: sigUrl,
                                signaturePaths: sigPaths,
                            })
                        }
                        onSavePendingClientSignature={() =>
                            finalizeIntakeProfile({
                                clientNotPresent: true,
                            })
                        }
                    />
                )}
            </div>
        </div>
    );
};
export default NewIntakeModal;
