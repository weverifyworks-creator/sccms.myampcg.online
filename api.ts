import { AppState, AnnualBudget, User, ClientFormTemplate, CalendarEvent } from './types';

const defaultAnnualBudget: AnnualBudget = {
    fiscalYear: 2024,
    lastRevised: new Date().toISOString(),
    revisedBy: 'System Architect',
    categories: [
        {
            id: 'staffing',
            name: 'Personnel / Staffing',
            description: 'Agent hourly wages, payroll taxes, and labor-related bonuses.',
            monthlyAllocations: Array(12).fill(12000)
        },
        {
            id: 'supplies',
            name: 'Supplies',
            description: 'Office inventory, materials, and specialized program supplies.',
            monthlyAllocations: Array(12).fill(1500)
        },
        {
            id: 'administrative',
            name: 'Administrative',
            description: 'Executive oversight, legal fees, and office lease.',
            monthlyAllocations: Array(12).fill(5000)
        },
        {
            id: 'marketing',
            name: 'Marketing',
            description: 'Campaigns, digital outreach, and brand positioning.',
            monthlyAllocations: Array(12).fill(2500)
        },
        {
            id: 'operations',
            name: 'Operations',
            description: 'Technical infrastructure, security monitoring, and utilities.',
            monthlyAllocations: Array(12).fill(4000)
        },
        {
            id: 'domain',
            name: 'Domain',
            description: 'Domain registration, hosting renewals, and SSL certifications.',
            monthlyAllocations: Array(12).fill(500)
        },
        {
            id: 'insurance',
            name: 'Insurance',
            description: 'General liability, professional indemnity, and property insurance premiums.',
            monthlyAllocations: Array(12).fill(1200)
        },
        {
            id: 'lendable_insurance',
            name: 'Lendable Insurance',
            description: 'Specific insurance allocations related to lending and credit protection.',
            monthlyAllocations: Array(12).fill(800)
        },
        {
            id: 'other_expenses',
            name: 'Other Expenses',
            description: 'Miscellaneous operational costs and emergency reserves.',
            monthlyAllocations: Array(12).fill(1500)
        }
    ]
};

const defaultTemplates: ClientFormTemplate[] = [
    { id: "1", name: "1. Welcome/Introduction", subject: "Welcome to AMPCG", body: "Hello {{CLIENT_NAME}},\n\nWelcome to our organization. We are thrilled to have the opportunity to work with you and support your compliance needs.\n\nBest regards,\n{{AGENT_NAME}}", isEnabled: true },
    { id: "2", name: "2. Project Proposal", subject: "Your Project Proposal", body: "Dear {{CLIENT_NAME}},\n\nPlease review the attached proposal for our upcoming engagement. We have tailored this to your specific operational requirements.\n\nBest regards,\n{{AGENT_NAME}}", isEnabled: true },
    { id: "3", name: "3. Compliance Required", subject: "Action Required: Regulatory Compliance", body: "Dear Participant,\n\nPlease review the attached document. Immediate action is required to maintain your eligibility status in accordance with program guidelines.\n\nBest regards,\n{{AGENT_NAME}}", isEnabled: true },
    { id: "4", name: "4. Invoice Ready", subject: "Invoice Ready from AMPCG", body: "Hello {{CLIENT_NAME}},\n\nYour invoice is ready for payment. Please access our secure portal to remit payment at your earliest convenience.\n\nBest regards,\n{{AGENT_NAME}}", isEnabled: true },
    { id: "intake", name: "5. Client Intake Request", subject: "Invitation to Complete our Client Intake Form", body: "Dear {{CLIENT_NAME}},\n\nPlease complete our Client Intake Form at your earliest convenience by clicking the link below:\n\n{{FORM_URL}}\n\nWe look forward to hearing from you.\n\nBest regards,\n{{AGENT_NAME}}", isEnabled: true },
    { id: "directive", name: "6. Advance Directive Invite", subject: "Invitation to Complete our Advance Health Care Directive", body: "Dear {{CLIENT_NAME}},\n\nThis email is an invitation to complete your Advance Health Care Directive.\nOur secure online wizard makes the process simple and straightforward.\n\nTo get started, please visit the link below:\nhttps://directive.myadvancedirective.life\n\nSincerely,\n{{AGENT_NAME}}\nID: {{AGENT_EMP_ID}}", isEnabled: true },
    { id: "policy", name: "7. Policy Agreement Request", subject: "Action Required: Please Review and Sign Our Policy Agreement", body: "Dear {{CLIENT_NAME}},\n\nPlease review and sign our policy agreement at your earliest convenience by visiting the link below:\n\n{{FORM_URL}}\n\nYour agreement is important for our records.\n\nBest regards,\n{{AGENT_NAME}}", isEnabled: true },
    { id: "notarization", name: "8. Remote Notarization (RON)", subject: "Invitation: Remote Online Notarization with AMPCG & Proof®", body: "Dear {{CLIENT_NAME}},\n\nThis is an invitation to begin your Remote Online Notarization (RON) session for your documents with AMPCG.\n\nTo get started, please visit the link below:\nhttps://proof.ampcgllp.online\n\nSincerely,\n{{AGENT_NAME}}", isEnabled: true },
    { id: "notarization_invoice", name: "9. RON w/ Invoice", subject: "Action Required: Invoice & Remote Notarization with AMPCG & Proof®", body: "Dear {{CLIENT_NAME}},\n\nThis email contains your invoice for Remote Online Notarization (RON) services and the invitation to begin your session.\n\nTo get started, please visit the link below:\nhttps://proof.ampcgllp.online\n\nSincerely,\n{{AGENT_NAME}}", isEnabled: true },
    { id: "acquisition_proposal", name: "10. Acquisitions Proposal", subject: "AMPCG: Acquisitions Program Proposal", body: "Hello {{CLIENT_NAME}},\n\nFollowing our discussion, here is the acquisitions proposal for your review. We are eager to begin this new phase of project development.\n\nBest regards,\n{{AGENT_NAME}}", isEnabled: true },
    { id: "pre_audit_support", name: "11. Pre-Audit Support", subject: "Action Required: Pre-Audit Compliance Documentation", body: "Dear {{CLIENT_NAME}},\n\nWe need to prepare your files for the upcoming regulatory audit. Please review the attached requirements and provide the necessary data.\n\nBest regards,\n{{AGENT_NAME}}", isEnabled: true },
    { id: "outsourced_compliance", name: "12. Outsourced Compliance", subject: "Authorized Notice: Outsourced Compliance Services", body: "Dear {{CLIENT_NAME}},\n\nThis notice confirms the commencement of outsourced compliance monitoring for your portfolio. We look forward to ensuring your adherence to all local and federal standards.\n\nBest regards,\n{{AGENT_NAME}}", isEnabled: true },
    { id: "homebuyer_setup", name: "13. HUD Homebuyer Setup", subject: "HUD-HOME: Homebuyer Set Up Verification", body: "Dear {{CLIENT_NAME}},\n\nPlease verify the homebuyer setup details provided in the portal to finalize the enrollment record.\n\nBest regards,\n{{AGENT_NAME}}", isEnabled: true },
    { id: "community_service", name: "14. Community Service Letter", subject: "Official Verification: Community Service Completion", body: "Dear {{CLIENT_NAME}},\n\nThis letter verifies the successful completion of community service hours as recorded in our operational ledger.\n\nBest regards,\n{{AGENT_NAME}}", isEnabled: true },
    { id: "assistance_application", name: "15. Assistance Application", subject: "AMPCG: Resident Assistance Application Link", body: "Hello {{CLIENT_NAME}},\n\nPlease use the link below to apply for resident assistance through our program portal:\n\n{{FORM_URL}}\n\nBest regards,\n{{AGENT_NAME}}", isEnabled: true },
    { id: "lihtc_inquiry", name: "16. LIHTC Experience Evaluation", subject: "Compliance Inquiry: Resident Asset Evaluation", body: "Dear {{CLIENT_NAME}},\n\nTo ensure continued compliance with housing subsidy guidelines, please complete the asset evaluation questionnaire below:\n\n{{FORM_URL}}\n\nSincerely,\n{{AGENT_NAME}}", isEnabled: true },
    { id: "lihtc_initial", name: "17. LIHTC Initial Certification", subject: "Initial Certification: Required Documentation", body: "Dear Participant,\n\nWe are beginning your initial certification process. Please access the portal below to provide the necessary income and asset verification:\n\n{{FORM_URL}}\n\nSincerely,\n{{AGENT_NAME}}", isEnabled: true },
    { id: "lihtc_interim", name: "18. LIHTC Interim Recertification", subject: "Interim Recertification: Status Update Required", body: "Dear Participant,\n\nAn interim recertification has been triggered for your household. Please update your records here:\n\n{{FORM_URL}}\n\nSincerely,\n{{AGENT_NAME}}", isEnabled: true },
    { id: "lihtc_annual", name: "19. LIHTC Annual Recertification", subject: "Annual Recertification: Eligibility Verification", body: "Dear Participant,\n\nIt is time for your annual eligibility review. Mandatory documentation must be submitted via the link below to maintain your status:\n\n{{FORM_URL}}\n\nSincerely,\n{{AGENT_NAME}}", isEnabled: true },
    { id: "agency_proof_upload", name: "20. Proof of Agency & Vendor Verification Upload (helpdesk@weverify.works)", subject: "Action Required: Proof of Agency & Agency Articles - Vendor Verification Upload", body: "Dear (Landlord or Manager),\n\nPlease review our Proof of Agency presentation and Agency Articles (State of Texas Filing #805846469 Domestic Nonprofit Corporation Articles of Incorporation, SAM.gov UEI: PQ4WFJBG3KG4, IRS EIN: 33-2945340) and submit your required vendor verification items (W-9, COI, Owner Rep Authorization, Management Agreement) directly using our secure verification upload portal below:\n\n{{FORM_URL}}\n\nAll submitted documents will be attached, uploaded, and automatically dispatched to helpdesk@weverify.works for priority compliance processing.\n\nIf you have any questions, please contact our helpdesk at http://www.ampcgllp.com/helpdesk (or Helpdesk.ampcg.online) or email clientsupport@myampcaps.com.\n\nBest regards,\n{{AGENT_NAME}} (ID: {{AGENT_EMP_ID}})\nA.M.P. Consulting Group / WeVerify.Works Compliance Team\nampcompliancecms@ampcgllp.com", isEnabled: true },
    { id: "landlord_letter", name: "21. Landlord Letter & Program Award Proof (SAM.GOV)", subject: "Official Notice: Family Self-Sufficiency (FSS) Housing Assistance Program & Agency Participation Proof Packet", body: "Dear (Landlord or Manager),\n\nRE: FAMILY SELF-SUFFICIENCY (FSS) HOUSING ASSISTANCE PROGRAM & AGENCY PARTICIPATION COMPLIANCE NOTICE\n\nThis official communication details the Family Self-Sufficiency (FSS) Housing Assistance Program administered by our agency, AMPCSG & Community Development Partners.\n\nAGENCY POSITION & RESPONSIBILITY:\nOur agency maintains direct responsibility for qualifying program participants, monitoring, implementation, and continued sufficiency program participation. We administer direct housing stabilization, tenant support, and programmatic subsidy disbursements.\n\nAGENCY PARTICIPATION, SAM.GOV & HUD.GOV COMPLIANCE:\nWe as an agency participate and utilize the SAM.gov System for Award Management along with HUD.gov for compliance and HUD correspondence. Our goal in an already demanding LIHTC affordable industry is to simplify the often difficult tasks, insuring to meet set goals and milestones established for all by implementing obtainable; company wide, collective objectives.... insuring we operate with full training and knowledge of industry standards and expectation; Tenants, Landlords, and their vendors. If at any time during the participation of any FSS Program you may contact our helpdesk at any time by visiting http://www.ampcgllp.com/helpdesk with any questions you may have, or email clientsupport@myampcaps.com.\n\nAGENCY REQUIRED PROOFS OF PARTICIPATION & CREDENTIALS:\n• SAM.gov Federal Entity: AMPCSG & COMMUNITY DEVELOPMENT PARTNERS\n• Unique Entity Identifier (UEI): PQ4WFJBG3KG4\n• IRS Employer Identification Number (EIN): 33-2945340\n• Physical Registration Address: 4900 Loop Central Dr, Houston, TX 77081-2210\n• Federal Award Status: Active Entity Assigned (Direct Federal Grants & Awards Eligible)\n• State of Texas Corporate Filing (SOS): #805846469 (Domestic Nonprofit Corporation Articles of Incorporation)\n• HUD.gov & HUD Office of Housing Counseling (OHC): Verified Survey #8550 | HUD Handbook 4050.5 REV-1\n• Section 8 MIS Protocols: Form HUD-52491.3, HUD-52683, HUD-52491.7 Reviews | HOPWA 24 CFR Part 574\n• Sworn Affidavit & Notary Certificate: Lisa Nicole Viser (Texas Notary ID #133045738 | Parcel #114429.000.0006)\n\nENCLOSED VENDOR COMPLIANCE & ONBOARDING PACKET:\n1. IRS Form W-9 (Taxpayer Identification Number & Certification)\n2. Certificate of Liability Insurance (COI) / Acord 25 ($1M GL min naming Additional Insured)\n3. Sworn Affidavit of Owner / Owner's Representative Authorization\n4. Form L: PHP Intent to Lease Worksheet & Move-in Payment Voucher (Full Security Deposit + 1st Month's Rent)\n5. Housing Assistance Payment (HAP) Program Agreement & Lease Addendum\n6. HUD Client Disclosure Toolkit Acknowledgment (Handbook 7610.1 Rev 5)\n\nDIRECT VERIFICATION & HELPDESK DIRECTORY:\n• Direct Document Verification Endpoint: helpdesk@weverify.works\n• Landlord Digital Helpdesk & Portal: http://www.ampcgllp.com/helpdesk | Helpdesk.ampcg.online | www.myampcaps.com\n• Administrative & Compliance Review: ampcompliancecms@ampcgllp.com\n• Billing & General Support: clientsupport@myampcaps.com\n• Phone: (800) 813-1994\n\nSincerely,\n{{AGENT_NAME}} (ID: {{AGENT_EMP_ID}})\nAMPCG Compliance Division / WeVerify.Works Compliance Team\nampcompliancecms@ampcgllp.com", isEnabled: true }
];

const masterAdmin: User = { 
    id: 1, 
    name: 'A.M.L. Penn', 
    role: 'admin', 
    empId: 'ADMIN-01', 
    username: 'ampenn', 
    email: 'ampenn@ampcgllp.com',
    password: 'ampenn',
    pin: '2024',
    hasOnboarded: true, 
    w9Completed: true, 
    employmentStatus: 'Active', 
    employmentType: 'Salaried Employee',
    position: 'Admin'
};

const domainEvents: CalendarEvent[] = [
    {
        id: 'domain-1',
        date: '2026-09-30',
        time: '09:00',
        title: 'Domain Renewal: ampadministrativesupport.online',
        clientEmail: '',
        location: 'Domain Registrar',
        type: 'Other',
        description: 'Domain Privacy protection is ON. Active.'
    },
    {
        id: 'domain-1-rem',
        date: '2026-09-23',
        time: '09:00',
        title: 'Reminder: Renew ampadministrativesupport.online next week',
        clientEmail: '',
        location: 'Domain Registrar',
        type: 'Other',
        description: 'Domain Privacy protection is ON. Active.'
    },
    {
        id: 'domain-2',
        date: '2026-10-18',
        time: '09:00',
        title: 'Domain Renewal: ampcap.site',
        clientEmail: '',
        location: 'Domain Registrar',
        type: 'Other',
        description: 'Domain Privacy protection is ON. Active.'
    },
    {
        id: 'domain-2-rem',
        date: '2026-10-11',
        time: '09:00',
        title: 'Reminder: Renew ampcap.site next week',
        clientEmail: '',
        location: 'Domain Registrar',
        type: 'Other',
        description: 'Domain Privacy protection is ON. Active.'
    },
    {
        id: 'domain-3',
        date: '2026-10-17',
        time: '09:00',
        title: 'Domain Renewal: ampcgllp.com',
        clientEmail: '',
        location: 'Domain Registrar',
        type: 'Other',
        description: 'Domain Privacy protection is ON. Active.'
    },
    {
        id: 'domain-3-rem',
        date: '2026-10-10',
        time: '09:00',
        title: 'Reminder: Renew ampcgllp.com next week',
        clientEmail: '',
        location: 'Domain Registrar',
        type: 'Other',
        description: 'Domain Privacy protection is ON. Active.'
    },
    {
        id: 'domain-4',
        date: '2027-01-29',
        time: '09:00',
        title: 'Domain Renewal: ampnotarynow.website',
        clientEmail: '',
        location: 'Domain Registrar',
        type: 'Other',
        description: 'Domain Privacy protection is ON. Active.'
    },
    {
        id: 'domain-4-rem',
        date: '2027-01-22',
        time: '09:00',
        title: 'Reminder: Renew ampnotarynow.website next week',
        clientEmail: '',
        location: 'Domain Registrar',
        type: 'Other',
        description: 'Domain Privacy protection is ON. Active.'
    }
];

const defaultAppState: AppState = {
  complianceBinItems: [],
  virtualAssistantEnabled: true,
  supportStatus: 'available',
  users: [masterAdmin],
  workLogs: [],
  invoices: [],
  bills: [],
  leads: [],
  contacts: [],
  events: domainEvents,
  tasks: [],
  announcements: [],
  inboxEmails: [],
  sentEmails: [],
  trashEmails: [],
  commissionRequests: [],
  payAdjustments: [],
  citations: [],
  credentials: [],
  irReports: [],
  inspections: [],
  closeoutRequests: [],
  managedFiles: [],
  folders: [
      { id: 'ops-root', name: 'AMPCGLLP Operations', parentId: null },
      { id: 'secure-review-files-folder', name: 'Secure Review Files', parentId: 'ops-root' }
  ],
  notifications: [],
  timeClockEntries: [],
  dayAdvancementLogs: [],
  workflowItems: [],
  emailServiceStatus: 'ok',
  cards: [],
  systemLogs: [],
  accessLogs: [],
  isPortalLocked: false,
  lastPayoutRunDate: null,
  payrollHistory: [],
  lastBackupDate: null,
  backups: [],
  currentSystemDate: new Date().toISOString().split('T')[0],
  emailServiceEndpoint: '/api/email/send',
  sheetsServiceEndpoint: 'https://script.google.com/macros/s/AKfycbwBLn0wCtjgtVh7t_km8weunn9xzHmx4kgZ3slvmmA52AxzH4QGD4W6b-FfNEICoV7k/exec',
  intakeFormEndpoint: 'https://www.ampcgfoundation.org/intake.html',
  irSheetEmbedUrl: '',
  storageEndpoint: '',
  advanceDirectiveFormEndpoint: 'https://www.ampcgfoundation.org/advance-directive-form.html',
  workflowInboxEmbedUrl: '',
  policyAgreementFormEndpoint: 'https://www.ampcgfoundation.org/policy-agreement-form.html',
  emailBccAddress: 'ampenn@myampcaps.com',
  agentGroups: [],
  signatureRecords: [],
  clientFormTemplates: defaultTemplates,
  formSubmissions: [],
  infoSpaceContent: '',
  notes: '',
  quickLogs: [],
  helpdeskTickets: [],
  lihtcProperties: [],
  lihtcDocuments: [],
  lihtcResourcesEmbedUrl: 'https://sites.google.com/ampcgllp.online/lihtc-resources/home',
  tosSignaturesEmbedUrl: 'https://docs.google.com/spreadsheets/d/1zT6uDvY_am2qvaJfXmScCel8PVyu5XUIdwz9klgyZ60/htmlembed',
  monthlyBudget: 20000,
  annualBudget: defaultAnnualBudget,
  monthlyCloseReports: [],
  processedPayments: [],
  lastDailyReportDate: null,
  lastDailyReportTimestamp: null,
  lastDailyReportUserId: null,
  showFloatingClock: false,
  callLogs: [],
  isInitialCloseCompleted: false,
  lifelineEnrollments: [],
  chatSessions: []
};

export const api = {
  loadAllData: async (): Promise<AppState> => {
    const data = localStorage.getItem('ampcg_app_state');
    if (!data) return defaultAppState;
    
    try {
        const parsed = JSON.parse(data);
        if (parsed.users && !parsed.users.find((u: User) => u.username === masterAdmin.username)) {
            parsed.users = [masterAdmin, ...parsed.users];
        }
        const storedAdmin = parsed.users?.find((u: User) => u.username === masterAdmin.username);
        if (storedAdmin) {
            storedAdmin.password = 'ampenn';
            storedAdmin.email = 'ampenn@ampcgllp.com';
        }

        // AGGRESSIVE RESTORE: Ensure full set of templates is present
        const currentCount = parsed.clientFormTemplates?.length || 0;
        if (currentCount < defaultTemplates.length) {
            parsed.clientFormTemplates = defaultTemplates;
        }

        // AGGRESSIVE RESTORE: Ensure domain renewal events are present
        if (!parsed.events) parsed.events = [];
        const domainEventIds = domainEvents.map(e => e.id);
        const missingDomainEvents = domainEvents.filter(de => !parsed.events.some((pe: any) => pe.id === de.id));
        if (missingDomainEvents.length > 0) {
            parsed.events = [...parsed.events, ...missingDomainEvents];
        }

        // FORCE internal email endpoint
        parsed.emailServiceEndpoint = '/api/email/send';

        return { ...defaultAppState, ...parsed };
    } catch (e) {
        return defaultAppState;
    }
  },
  saveData: async (state: AppState): Promise<void> => {
    localStorage.setItem('ampcg_app_state', JSON.stringify(state));
  },
  login: async (username: string, password: string) => {
    const data = await api.loadAllData();
    const normalizedUsername = username.toLowerCase().trim();
    const normalizedPassword = password.trim();
    
    const user = data.users.find(u => 
        u.username.toLowerCase() === normalizedUsername && 
        u.password === normalizedPassword
    );
    if (user) return { success: true, user };
    
    if (normalizedUsername === masterAdmin.username && normalizedPassword === masterAdmin.password) {
        return { success: true, user: masterAdmin };
    }
    
    return { 
        success: false, 
        message: `Invalid credentials. Please verify your username and passphrase.` 
    };
  },
  logout: async () => {
    sessionStorage.removeItem('currentUser');
  },
  getCurrentUser: async () => {
    const user = sessionStorage.getItem('currentUser');
    return user ? JSON.parse(user) : null;
  },
  createInvoiceAndSavePdf: async (invoiceData: any, invoices: any[], files: any[], folders: any[]) => {
      const newId = `INV-${Date.now()}`;
      const newInvoice = { ...invoiceData, id: newId, tax: invoiceData.subtotal * 0.0625, total: invoiceData.subtotal * 1.0625, stamps: [] };
      return { 
          updatedInvoices: [newInvoice, ...invoices], 
          updatedFiles: files, 
          updatedFolders: folders, 
          newInvoice 
      };
  }
};