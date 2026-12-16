import { Invoice, WorkLog, Lead, CallLog, CalendarEvent, Announcement, Email, LinkCard, User, Task, CommissionRequest, W9Data, Stamp as StampType, CloseoutRequest, ManagedFile, Folder, AppState, IRReport, SystemLogEntry, Notification, TimeClockEntry, DayAdvancementLog, WorkflowItem, AgentGroup, SignatureRecord, ClientFormTemplate, QuickLogEntry, HelpdeskTicket, LihtcProperty, LihtcDocument } from '../types';
import { LINK_CARDS, getTodaysScripture } from '../constants';
import { generateInvoicePdfAsBase64 } from './pdfService';
import { DESIGNATED_HANDBOOKS_FOLDER, getAutoIncludedComplianceFiles } from './complianceDocuments';
import {
  getMemoryBlob,
  loadAllBlobsFromIdb,
  loadManagedFilesFromIdb,
  saveBlobsToIdb,
  saveManagedFilesToIdb,
  setMemoryBlob,
} from './blobStore';

const IDB_MARKER = '__IDB__';

// --- DATABASE MIGRATION PLAN (Firebase) ---
// This application is being migrated from localStorage to a Firebase backend.
//
// STAGE 1: Implement Firebase Authentication. (Complete)
//  - Replaced mock login with Firebase's email/password authentication.
//  - User profiles are managed in a 'users' collection in Firestore.
//
// STAGE 2 (Current): Migrate Data to Firestore.
//  - Data for leads, invoices, files, and folders is now managed in Firestore.
//  - onSnapshot listeners in DataContext provide real-time updates.
//  - localStorage is only used for non-essential or user-specific UI state.
//
// STAGE 3 (Future): Complete Migration.
//  - All remaining data types (tasks, logs, etc.) will be moved to Firestore.
//  - The `loadAllData` and `saveData` functions for localStorage will be fully deprecated.
// --- END MIGRATION PLAN ---


// --- Data Store Abstraction (localStorage - DEPRECATION PENDING) ---

const getStoredData = <T,>(key: string, fallback: T): T => {
    try {
        const stored = localStorage.getItem(key);
        return stored ? JSON.parse(stored) : fallback;
    } catch (error) {
        console.error(`Error reading ${key} from localStorage`, error);
        return fallback;
    }
};

const setStoredData = <T,>(key: string, data: T): void => {
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
        console.warn(`Error writing ${key} to localStorage:`, error);
        if (error instanceof DOMException && (error.name === 'QuotaExceededError' || error.code === 22)) {
            try {
                // Free space by removing non-essential backup and temporary keys
                Object.keys(localStorage).forEach(k => {
                    if (k.startsWith('backup_') || k.startsWith('wv_admin_logs') || k.startsWith('wv_chat_sessions')) {
                        localStorage.removeItem(k);
                    }
                });

                // Sanitize large objects before storing
                if (key === 'appState' && typeof data === 'object' && data !== null) {
                    const stateObj = data as any;
                    const sanitized = {
                        ...stateObj,
                        systemLogs: Array.isArray(stateObj.systemLogs) ? stateObj.systemLogs.slice(0, 60) : [],
                        dayAdvancementLogs: Array.isArray(stateObj.dayAdvancementLogs) ? stateObj.dayAdvancementLogs.slice(0, 20) : [],
                        notifications: Array.isArray(stateObj.notifications) ? stateObj.notifications.slice(0, 30) : [],
                        inboxEmails: Array.isArray(stateObj.inboxEmails) ? stateObj.inboxEmails.slice(0, 30).map((e: any) => ({ ...e, attachment: undefined, attachments: undefined })) : [],
                        systemEmails: Array.isArray(stateObj.systemEmails) ? stateObj.systemEmails.slice(0, 30).map((e: any) => ({ ...e, attachment: undefined, attachments: undefined })) : [],
                        sentEmails: Array.isArray(stateObj.sentEmails) ? stateObj.sentEmails.slice(0, 30).map((e: any) => ({ ...e, attachment: undefined, attachments: undefined })) : [],
                        clientProgramProfiles: Array.isArray(stateObj.clientProgramProfiles)
                            ? stateObj.clientProgramProfiles.map((p: any) => ({
                                ...p,
                                generatedAttachments: Array.isArray(p.generatedAttachments)
                                    ? p.generatedAttachments.map((a: any) => ({ ...a, content: a.content ? IDB_MARKER : '' }))
                                    : p.generatedAttachments,
                            }))
                            : stateObj.clientProgramProfiles,
                    };
                    localStorage.setItem(key, JSON.stringify(sanitized));
                    console.log(`Successfully recovered and persisted ${key} after pruning storage quota.`);
                }
            } catch (retryError) {
                console.error("Storage quota retry failed:", retryError);
            }
        }
    }
};

// Simulate network delay for a more realistic API feel
const delay = (ms: number = 100) => new Promise(res => setTimeout(res, ms));

// --- Mock API Service ---

const SECURE_FOLDER_ID = 'secure-review-files-folder';

const defaultAppState: AppState = {
  users: [
    { id: 1, empId: 'A001', name: 'Admin Supervisor', username: 'admin', email: 'helpdesk@myampcg.online', password: 'admin', role: 'admin', employmentStatus: 'Active', employmentType: 'Salaried Employee', position: 'Administrator', hasOnboarded: true, w9Completed: true, pin: '1234' },
    { id: 2, empId: 'A002', name: 'Alice Agent', username: 'alice', email: 'helpdesk@myampcg.online', password: 'password', role: 'agent', employmentStatus: 'Active', employmentType: 'Commission Based Employee', position: 'Agent', hasOnboarded: false, w9Completed: false, pin: '1111' },
    { id: 3, empId: 'B001', name: 'Compliance Officer', username: 'compliance', email: 'helpdesk@myampcg.online', password: 'password', role: 'admin', employmentStatus: 'Active', employmentType: 'Salaried Employee', position: 'Compliance Officer', hasOnboarded: true, w9Completed: true, pin: '2024' },
    { id: 4, empId: 'OWN01', name: 'Amp Penn', username: 'ampenn', email: 'helpdesk@myampcg.online', password: 'ampenn', role: 'admin', employmentStatus: 'Active', employmentType: 'Salaried Employee', position: 'Owner', hasOnboarded: true, w9Completed: true, pin: '0000' },
  ],
  // Data below is being migrated to Firestore
  invoices: [], 
  leads: [], 
  managedFiles: getAutoIncludedComplianceFiles(), 
  folders: [
    DESIGNATED_HANDBOOKS_FOLDER,
    { id: 'folder-operations', name: 'AMPCGLLP Operations', parentId: null },
    { id: SECURE_FOLDER_ID, name: 'Secure Review Files', parentId: null },
  ],
  // Data below is still in localStorage
  workLogs: [], callLogs: [], events: [], tasks: [], announcements: [], inboxEmails: [], systemEmails: [], sentEmails: [], trashEmails: [], commissionRequests: [], irReports: [], closeoutRequests: [],
  notifications: [], timeClockEntries: [], dayAdvancementLogs: [], workflowItems: [], emailServiceStatus: 'degraded', cards: LINK_CARDS, systemLogs: [], isPortalLocked: false, lastPayoutRunDate: null, lastBackupDate: null,
  currentSystemDate: new Date().toISOString().split('T')[0],
  emailServiceEndpoint: '/api/email/send',
  sheetsServiceEndpoint: 'https://script.google.com/macros/s/AKfycbz7sfpipmVPJ7u6aDDQrvkGkAVywXax6D7zKBlnJKcXkJ5Or84aJY65UpiBbgNwwp7ubQ/exec',
  intakeFormEndpoint: 'https://form.jotform.com/241818296249164',
  irSheetEmbedUrl: 'https://docs.google.com/spreadsheets/d/1zT6uDvY_am2qvaJfXmScCel8PVyu5XUIdwz9klgyZ60/htmlembed',
  storageEndpoint: 'local',
  advanceDirectiveFormEndpoint: 'https://www.myadvancedirective.life/online-directive-wizard',
  workflowInboxEmbedUrl: 'https://script.google.com/macros/s/AKfycbz7sfpipmVPJ7u6aDDQrvkGkAVywXax6D7zKBlnJKcXkJ5Or84aJY65UpiBbgNwwp7ubQ/exec',
  policyAgreementFormEndpoint: 'https://signcsa.ampcgllp.com',
  emailBccAddress: 'helpdesk@myampcg.online',
  agentGroups: [], signatureRecords: [],
  clientFormTemplates: [
    { id: 'tic_0059_external', name: '0. 0059 TIC External Client Application Link', subject: 'Action Required: Complete Your 0059 Tenant Income Certification (TIC) Application', body: 'Dear {{CLIENT_NAME}},\n\nPlease complete your 0059 Tenant Income Certification (TIC) application online using our external client portal link below:\n\n{{FORM_URL}}\n\nOnce submitted, you will receive an email confirmation and your application will enter our intake review queue ("Submitted New Application"). If you have any questions, please contact helpdesk@myampcg.online.\n\nSincerely,\n{{AGENT_NAME}} (ID: {{AGENT_EMP_ID}})\nAMPCG Client Support & Compliance Team\nhelpdesk@myampcg.online', isEnabled: true },
    { id: 'intake', name: '1. Client Intake Form', subject: 'Invitation to Complete our Client Intake Form', body: 'Dear {{CLIENT_EMAIL}},\n\nPlease complete our {{FORM_NAME}} at your earliest convenience by clicking the link below:\n\n{{FORM_URL}}\n\nWe look forward to hearing from you.', isEnabled: true },
    { id: 'directive', name: '2. Directive Wizard', subject: 'Invitation to Complete our Advance Health Care Directive', body: 'Dear {{CLIENT_EMAIL}},\n\nThis email is an invitation to complete your Advance Health Care Directive using our online wizard.\n\nTo get started, please visit the link below:\nhttps://www.myadvancedirective.life/online-directive-wizard\n\nFor more information about what an Advance Directive is and what you should know before you begin, please refer to this resource:\nhttps://www.myadvancedirective.life/what-you-should-know\n\nSincerely,', isEnabled: true },
    { id: 'policy', name: '3. Policy Agreement Form', subject: 'Action Required: Please Review and Sign Our Policy Agreement', body: 'Dear {{CLIENT_EMAIL}},\n\nPlease review and sign our policy agreement by visiting the link below:\n\n{{FORM_URL}}\n\nBest regards,', isEnabled: true },
    { id: 'notarization', name: '4. Remote Online Notarization', subject: 'Invitation: Remote Online Notarization with AMPCG & Proof®', body: 'Dear {{CLIENT_EMAIL}},\n\nThis is an invitation to begin your Remote Online Notarization (RON) session. To get started, please visit the link below:\n\n{{FORM_URL}}\n\nSincerely,', isEnabled: true },
    { id: 'notarization_invoice', name: '5. Remote Notarization w/ Invoice', subject: 'Action Required: Invoice & Remote Notarization with AMPCG & Proof®', body: 'Dear {{CLIENT_EMAIL}},\n\nThis email contains your invoice for Remote Online Notarization (RON) services and the invitation to begin your session. Please find the invoice attached.\n\nTo begin your notarization session, please visit the link below:\n\n{{FORM_URL}}\n\nSincerely,', isEnabled: true },
    { id: 'invoice_receipt', name: '6. Payment Receipt', subject: 'Your Payment Receipt from AMPCG', body: 'Dear {{CLIENT_EMAIL}},\n\nThank you for your payment. Please find your receipt attached to this email.\n\nBest regards,', isEnabled: true },
    { id: 'lihtc_income_verif', name: '7a. LIHTC Employment & Income Verification Form (Editable PDF)', subject: 'ACTION REQUIRED: Employment & Income Verification Request - {{CLIENT_NAME}}', body: 'Dear Recipient / Employer,\n\nPlease complete and sign the attached editable Employment & Income Verification Form for {{CLIENT_NAME}} (File #: {{CLIENT_FILE_NO}}).\n\nOnce completed, please reply directly or send to helpdesk@myampcg.online for priority HUD/LIHTC compliance filing.\n\nThank you,\n{{AGENT_NAME}} (ID: {{AGENT_EMP_ID}})\nAMPCG LLP Client Support & Compliance Team', isEnabled: true },
    { id: 'lihtc_asset_verif', name: '7b. LIHTC Asset & Bank Balance Verification Form (Editable PDF)', subject: 'ACTION REQUIRED: Asset & Financial Account Verification - {{CLIENT_NAME}}', body: 'Dear Financial Institution / Recipient,\n\nPlease review, complete, and verify the attached Asset & Financial Balance Verification Form for applicant {{CLIENT_NAME}} (File #: {{CLIENT_FILE_NO}}).\n\nReturn the completed verification to helpdesk@myampcg.online.\n\nThank you,\n{{AGENT_NAME}} (ID: {{AGENT_EMP_ID}})\nAMPCG LLP Client Support & Compliance Team', isEnabled: true },
    { id: 'lihtc_zero_income', name: '7c. LIHTC Under $5,000 / Zero Income Certification Affidavit (Editable PDF)', subject: 'ACTION REQUIRED: Zero Income / Under $5,000 Certification Affidavit - {{CLIENT_NAME}}', body: 'Dear {{CLIENT_NAME}},\n\nPlease review, complete, and sign the attached Zero Income / Under $5,000 Asset & Income Certification Affidavit for File #: {{CLIENT_FILE_NO}}.\n\nUpon signing, return to helpdesk@myampcg.online or submit via our secure portal.\n\nBest regards,\n{{AGENT_NAME}} (ID: {{AGENT_EMP_ID}})\nAMPCG LLP Compliance Team', isEnabled: true },
    { id: 'lihtc_student_status', name: '7d. LIHTC Student Status Certification Affidavit (Editable PDF)', subject: 'ACTION REQUIRED: Student Status Verification & Eligibility Affidavit - {{CLIENT_NAME}}', body: 'Dear {{CLIENT_NAME}},\n\nPlease complete and sign the attached Student Status Certification Affidavit regarding your full-time or part-time educational status for File #: {{CLIENT_FILE_NO}}.\n\nReturn completed form to helpdesk@myampcg.online.\n\nBest regards,\n{{AGENT_NAME}} (ID: {{AGENT_EMP_ID}})\nAMPCG LLP Compliance Team', isEnabled: true },
    { id: 'lihtc_inquiry', name: '7e. LIHTC Inquiry Response', subject: 'Regarding your LIHTC Inquiry', body: 'Dear Property Manager,\n\nThank you for your inquiry regarding our LIHTC compliance services. We have received your request and will be in touch shortly to discuss your needs.\n\nBest regards,', isEnabled: true },
    { id: 'hud_proposal_letter', name: '8. HUD Proposal Letter', subject: 'HUD Proposal for Your Review', body: 'Dear Client,\n\nPlease find our HUD proposal attached for your review. We look forward to discussing it with you further.\n\nBest regards,', isEnabled: false },
    { id: 'agency_proof_upload', name: '9. Proof of Agency & Vendor Verification Upload (helpdesk@myampcg.online)', subject: 'Action Required: Proof of Agency & Agency Articles - Vendor Verification Upload', body: 'Dear (Landlord or Manager),\n\nPlease review our Proof of Agency presentation and Agency Articles (State of Texas Filing #805846469 Domestic Nonprofit Corporation Articles of Incorporation, SAM.gov UEI: PQ4WFJBG3KG4, IRS EIN: 33-2945340) and submit your required vendor verification items (W-9, COI, Owner Rep Authorization, Management Agreement) directly using our secure verification upload portal below:\n\n{{FORM_URL}}\n\nAll submitted documents will be attached, uploaded, and automatically dispatched to helpdesk@myampcg.online for priority compliance processing.\n\nIf you have any questions, please contact our helpdesk at http://www.ampcgllp.com/helpdesk or email helpdesk@myampcg.online.\n\nBest regards,\n{{AGENT_NAME}} (ID: {{AGENT_EMP_ID}})\nA.M.P. Consulting Group / WeVerify.Works Compliance Team\nhelpdesk@myampcg.online', isEnabled: true },
    { id: 'landlord_letter', name: '10. Landlord Letter & Program Award Proof (SAM.GOV)', subject: 'Official Notice: Family Self-Sufficiency (FSS) Housing Assistance Program & Agency Participation Proof Packet', body: 'Dear (Landlord or Manager),\n\nRE: FAMILY SELF-SUFFICIENCY (FSS) HOUSING ASSISTANCE PROGRAM & AGENCY PARTICIPATION COMPLIANCE NOTICE\n\nThis official communication details the Family Self-Sufficiency (FSS) Housing Assistance Program administered by our agency, AMPCSG & Community Development Partners.\n\nAGENCY POSITION & RESPONSIBILITY:\nOur agency maintains direct responsibility for qualifying program participants, monitoring, implementation, and continued sufficiency program participation. We administer direct housing stabilization, tenant support, and programmatic subsidy disbursements.\n\nAGENCY PARTICIPATION, SAM.GOV & HUD.GOV COMPLIANCE:\nWe as an agency participate and utilize the SAM.gov System for Award Management along with HUD.gov for compliance and HUD correspondence. Our goal in an already demanding LIHTC affordable industry is to simplify the often difficult tasks, insuring to meet set goals and milestones established for all by implementing obtainable; company wide, collective objectives.... insuring we operate with full training and knowledge of industry standards and expectation; Tenants, Landlords, and their vendors. If at any time during the participation of any FSS Program you may contact our helpdesk at any time by visiting http://www.ampcgllp.com/helpdesk with any questions you may have, or email helpdesk@myampcg.online.\n\nAGENCY REQUIRED PROOFS OF PARTICIPATION & CREDENTIALS:\n• SAM.gov Federal Entity: AMPCSG & COMMUNITY DEVELOPMENT PARTNERS\n• Unique Entity Identifier (UEI): PQ4WFJBG3KG4\n• IRS Employer Identification Number (EIN): 33-2945340\n• Physical Registration Address: 4900 Loop Central Dr, Houston, TX 77081-2210\n• Federal Award Status: Active Entity Assigned (Direct Federal Grants & Awards Eligible)\n• State of Texas Corporate Filing (SOS): #805846469 (Domestic Nonprofit Corporation Articles of Incorporation)\n• HUD.gov & HUD Office of Housing Counseling (OHC): Verified Survey #8550 | HUD Handbook 4050.5 REV-1\n• Section 8 MIS Protocols: Form HUD-52491.3, HUD-52683, HUD-52491.7 Reviews | HOPWA 24 CFR Part 574\n• Sworn Affidavit & Notary Certificate: Lisa Nicole Viser (Texas Notary ID #133045738 | Parcel #114429.000.0006)\n\nENCLOSED VENDOR COMPLIANCE & ONBOARDING PACKET:\n1. IRS Form W-9 (Taxpayer Identification Number & Certification)\n2. Certificate of Liability Insurance (COI) / Acord 25 ($1M GL min naming Additional Insured)\n3. Sworn Affidavit of Owner / Owner\'s Representative Authorization\n4. Form L: PHP Intent to Lease Worksheet & Move-in Payment Voucher (Full Security Deposit + 1st Month\'s Rent)\n5. Housing Assistance Payment (HAP) Program Agreement & Lease Addendum\n6. HUD Client Disclosure Toolkit Acknowledgment (Handbook 7610.1 Rev 5)\n\nDIRECT VERIFICATION & HELPDESK DIRECTORY:\n• Direct Document Verification Endpoint: helpdesk@myampcg.online\n• Landlord Digital Helpdesk & Portal: http://www.ampcgllp.com/helpdesk | Helpdesk.ampcg.online | www.myampcaps.com\n• Administrative & Compliance Review: helpdesk@myampcg.online\n• Billing & General Support: helpdesk@myampcg.online\n• Phone: (800) 813-1994\n\nSincerely,\n{{AGENT_NAME}} (ID: {{AGENT_EMP_ID}})\nAMPCG Compliance Division / WeVerify.Works Compliance Team\nhelpdesk@myampcg.online', isEnabled: true }
],
  infoSpaceContent: '<h1>Welcome to the Supervisor\'s Desk</h1><p>This is a shared space for important updates and information. An administrator can update this content in the Supervisor Panel.</p>',
  notes: '', 
  quickLogs: [], helpdeskTickets: [], lihtcProperties: [], lihtcDocuments: [], activePrograms: [], clientProgramProfiles: [],
  lihtcResourcesEmbedUrl: 'https://sites.google.com/ampcgllp.online/lihtc-resources/home',
  tosSignaturesEmbedUrl: 'https://docs.google.com/spreadsheets/d/1dcafOjVk_5lY30ApZOhIN7O3w2X41nqhULYCIG92m-M/htmlembed',
  linkedGoogleSheetId: '1IWN9IIEU551MfVIxL6EpkfpwTmAzJrlx01jLk9t2LAE',
  linkedGoogleSheetTitle: 'AMP SCCMS — Compliance Review Worksheet',
  customComplianceChecklistItems: [],
  stripeCreditCheckConfig: {
    enabled: true,
    requiredInChecklist: true,
    feeCents: 100,
    minimumPassScore: 580,
    currency: 'usd',
    description: 'Stripe Credit & Financial Screening Verification ($1.00 authorization)',
  },
};

export const api = {
    async loadAllData(): Promise<AppState> {
        await delay();
        const appState = getStoredData<AppState | null>('appState', null);
        if (appState) {
            const users = (appState.users && appState.users.length > 0)
                ? appState.users.map(u => (u.id === 1 || u.username === 'admin') ? { ...u, email: 'helpdesk@myampcg.online' } : u)
                : defaultAppState.users;

            const legacyEmailPattern = /helpdesk@weverify\.works|clientsupport@myampcaps\.com|clientsupport@myadvancedirective\.life|ampcompliancecms@ampcgllp\.com|compliance@ampcgllp\.com|ampenn@ampcgllp\.com|irreport@ampcgllp\.com|reports@ampcgllp\.com|docs@ampcgllp\.online|ampenn@ampnotarynow\.website|alice@ampcg\.com|compliance@ampcg\.com/gi;

            let clientFormTemplates = (appState.clientFormTemplates && appState.clientFormTemplates.length > 0)
                ? appState.clientFormTemplates.map(t => ({
                    ...t,
                    name: t.name.replace(legacyEmailPattern, 'helpdesk@myampcg.online'),
                    subject: t.subject.replace(legacyEmailPattern, 'helpdesk@myampcg.online'),
                    body: t.body.replace(legacyEmailPattern, 'helpdesk@myampcg.online'),
                  }))
                : [...defaultAppState.clientFormTemplates];

            const defaultTicExternalTemplate = defaultAppState.clientFormTemplates.find(t => t.id === 'tic_0059_external');
            const defaultLandlordTemplate = defaultAppState.clientFormTemplates.find(t => t.id === 'landlord_letter');
            const defaultAgencyProofTemplate = defaultAppState.clientFormTemplates.find(t => t.id === 'agency_proof_upload');
            
            clientFormTemplates = clientFormTemplates.map(t => {
                if (t.id === 'landlord_letter' && defaultLandlordTemplate) return defaultLandlordTemplate;
                if (t.id === 'agency_proof_upload' && defaultAgencyProofTemplate) return defaultAgencyProofTemplate;
                return t;
            });

            if (defaultTicExternalTemplate && !clientFormTemplates.some(t => t.id === 'tic_0059_external')) {
                clientFormTemplates.unshift(defaultTicExternalTemplate);
            }
            if (defaultLandlordTemplate && !clientFormTemplates.some(t => t.id === 'landlord_letter')) {
                clientFormTemplates.push(defaultLandlordTemplate);
            }
            if (defaultAgencyProofTemplate && !clientFormTemplates.some(t => t.id === 'agency_proof_upload')) {
                clientFormTemplates.push(defaultAgencyProofTemplate);
            }

            const defaultFiles = getAutoIncludedComplianceFiles();
            const idbManagedFiles = await loadManagedFilesFromIdb();
            const storedManagedFiles = (appState.managedFiles || []).filter((f: ManagedFile) => !defaultFiles.some(df => df.id === f.id));
            const mergedCustomMap = new Map<string, ManagedFile>();
            [...storedManagedFiles, ...idbManagedFiles].forEach((f) => {
                if (f && f.id && !defaultFiles.some(df => df.id === f.id)) {
                    mergedCustomMap.set(f.id, f);
                }
            });
            const combinedFiles = [...defaultFiles, ...Array.from(mergedCustomMap.values())];

            const idbBlobs = await loadAllBlobsFromIdb();
            const rehydratedProfiles = Array.isArray(appState.clientProgramProfiles)
                ? appState.clientProgramProfiles.map((p) => ({
                    ...p,
                    generatedAttachments: Array.isArray(p.generatedAttachments)
                        ? p.generatedAttachments.map((att) => {
                            const blobKey = `att::${p.id}::${att.id}`;
                            if (att.content === IDB_MARKER || !att.content) {
                                const restored = idbBlobs[blobKey] || getMemoryBlob(blobKey) || '';
                                return { ...att, content: restored };
                            }
                            return att;
                        })
                        : p.generatedAttachments,
                }))
                : [];

            const defaultFolders: Folder[] = [
                DESIGNATED_HANDBOOKS_FOLDER,
                { id: 'folder-operations', name: 'AMPCGLLP Operations', parentId: null },
                { id: SECURE_FOLDER_ID, name: 'Secure Review Files', parentId: null },
            ];
            const existingFolders = (appState.folders || []).filter((f: Folder) => !defaultFolders.some(df => df.id === f.id));
            const combinedFolders = [...defaultFolders, ...existingFolders];

            const emailServiceEndpoint =
                !appState.emailServiceEndpoint || appState.emailServiceEndpoint.includes('AKfycbz7sfpipmVPJ7u6aDDQrvkGkAVywXax6D7zKBlnJKcXkJ5Or84aJY65UpiBbgNwwp7ubQ')
                    ? '/api/email/send'
                    : appState.emailServiceEndpoint;

            return {
                ...defaultAppState,
                ...appState,
                linkedGoogleSheetId:
                    (appState.linkedGoogleSheetId || '').trim() ||
                    '1IWN9IIEU551MfVIxL6EpkfpwTmAzJrlx01jLk9t2LAE',
                linkedGoogleSheetTitle:
                    (appState.linkedGoogleSheetTitle || '').trim() ||
                    'AMP SCCMS — Compliance Review Worksheet',
                emailServiceEndpoint,
                users,
                clientFormTemplates,
                clientProgramProfiles: rehydratedProfiles,
                cards: LINK_CARDS,
                leads: [],
                invoices: [],
                managedFiles: combinedFiles,
                folders: combinedFolders,
                stripeCreditCheckConfig: {
                    ...defaultAppState.stripeCreditCheckConfig!,
                    ...(appState.stripeCreditCheckConfig || {}),
                },
            };
        }
        setStoredData('appState', defaultAppState);
        return defaultAppState;
    },

    async saveData(data: AppState): Promise<void> {
        await delay(50);
        const { leads, invoices, managedFiles, folders, ...dataToSave } = data;

        const blobsToPersist: Array<{ key: string; content: string }> = [];
        const compactProfiles = (dataToSave.clientProgramProfiles || []).map((p) => {
            if (!Array.isArray(p.generatedAttachments) || p.generatedAttachments.length === 0) {
                return p;
            }
            const compactAtts = p.generatedAttachments.map((att) => {
                if (att.content && att.content !== IDB_MARKER && att.content.length > 2048) {
                    const blobKey = `att::${p.id}::${att.id}`;
                    setMemoryBlob(blobKey, att.content);
                    blobsToPersist.push({ key: blobKey, content: att.content });
                    return { ...att, content: IDB_MARKER };
                }
                return att;
            });
            return { ...p, generatedAttachments: compactAtts };
        });

        const defaultIds = new Set(getAutoIncludedComplianceFiles().map((df) => df.id));
        const customManagedFiles = (managedFiles || []).filter((f) => f && f.id && !defaultIds.has(f.id));

        if (blobsToPersist.length > 0) {
            saveBlobsToIdb(blobsToPersist).catch((err) => console.warn('IDB blob save warning:', err));
        }
        if (customManagedFiles.length > 0) {
            saveManagedFilesToIdb(customManagedFiles).catch((err) => console.warn('IDB managedFiles save warning:', err));
        }

        setStoredData('appState', {
            ...dataToSave,
            clientProgramProfiles: compactProfiles,
        });
    },

    getAvailableBackups(): string[] {
        return Object.keys(localStorage)
            .filter(key => key.startsWith('backup_'))
            .sort()
            .reverse();
    },

    async validateCredentials(usernameOrEmail: string, password: string): Promise<{ user: User | null; message?: string }> {
        await delay();
        const storedState = getStoredData<AppState | null>('appState', null);
        const users = (storedState?.users && storedState.users.length > 0)
            ? storedState.users.map(u => (u.id === 1 || u.username === 'admin') ? { ...u, email: 'helpdesk@myampcg.online' } : u)
            : defaultAppState.users;
        const loginIdentifier = usernameOrEmail.toLowerCase().trim();
        const user = users.find(u =>
            (u.username.toLowerCase() === loginIdentifier || (u.email && u.email.toLowerCase() === loginIdentifier)) &&
            u.password === password
        );
        if (user) {
            return { user };
        }
        return { user: null, message: 'Invalid username or password.' };
    },

    async completeLogin(user: User): Promise<{ user: User }> {
        await delay();
        sessionStorage.setItem('currentUser', JSON.stringify(user));
        // Ensure any legacy trusted device bypass tokens are purged - 2FA is always required
        try {
            localStorage.removeItem(`device_verified_${user.id}`);
        } catch {
            // ignore storage errors
        }
        return { user };
    },

    isDeviceVerified(_userId?: number): boolean {
        // 2FA is always strictly enforced on every login session per security policy
        return false;
    },

    async login(usernameOrEmail: string, password: string): Promise<{ user: User | null; message?: string }> {
        const { user, message } = await this.validateCredentials(usernameOrEmail, password);
        if (user) {
            await this.completeLogin(user);
            return { user };
        }
        return { user: null, message };
    },

    async getCurrentUser(): Promise<User | null> {
        await delay();
        const storedUser = sessionStorage.getItem('currentUser');
        if (storedUser) {
            try {
                const parsed = JSON.parse(storedUser);
                if (parsed.id === 1 || parsed.username === 'admin') {
                    parsed.email = 'helpdesk@myampcg.online';
                    sessionStorage.setItem('currentUser', JSON.stringify(parsed));
                }
                return parsed;
            } catch {
                return null;
            }
        }
        return null;
    },

    async logout(): Promise<void> {
        await delay();
        sessionStorage.removeItem('currentUser');
    },

    async createInvoiceAndSavePdf(
        invoiceData: Omit<Invoice, 'id' | 'tax' | 'total'>,
        currentInvoices: Invoice[],
        currentFiles: ManagedFile[],
        currentFolders: Folder[],
    ): Promise<{ updatedInvoices: Invoice[], updatedFiles: ManagedFile[], updatedFolders: Folder[], newInvoice: Invoice }> {
        await delay();
        const subtotal = invoiceData.subtotal;
        const tax = subtotal * 0.0625;
        const total = subtotal + tax;

        const newInvoice: Invoice = {
            ...invoiceData,
            id: `INV-${Date.now()}`,
            tax,
            total
        };

        const updatedInvoices = [newInvoice, ...currentInvoices];

        const pdfBase64 = await generateInvoicePdfAsBase64(newInvoice);
        const newFile: ManagedFile = {
            id: `file-inv-${newInvoice.id}`,
            name: `Invoice-${newInvoice.id}.pdf`,
            type: 'application/pdf',
            size: atob(pdfBase64).length,
            content: `data:application/pdf;base64,${pdfBase64}`,
            parentId: null
        };

        let updatedFolders = [...currentFolders];
        let invoicesFolder = updatedFolders.find(f => f.name === 'Invoices' && f.parentId === null);
        if (!invoicesFolder) {
            invoicesFolder = { id: `folder-invoices-${Date.now()}`, name: 'Invoices', parentId: null };
            updatedFolders.push(invoicesFolder);
        }
        newFile.parentId = invoicesFolder.id;
        
        const updatedFiles = [newFile, ...currentFiles];

        return { updatedInvoices, updatedFiles, updatedFolders, newInvoice };
    }
};
