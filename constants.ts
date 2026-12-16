import { MenuLink, LinkCard } from './types';

export const MENU_LINKS: MenuLink[] = [
  { name: 'Official Website', action: 'toggleOfficialWebsite' },
  { name: 'Training Materials', href: '#' },
  { name: 'Helpdesk Support', action: 'toggleHelpdesk' },
];

export const LINK_CARDS: LinkCard[] = [
    {
        name: 'AMPCAP CMS',
        icon: '📋',
        description: 'Manage active programs and perform client intakes.',
        type: 'programs',
        buttons: [
            { text: 'Manage Programs', action: 'togglePrograms' },
            { text: 'Client Intake', action: 'toggleIntake' }
        ],
    },

    {
        name: 'Supervisor Functions',
        icon: '👑',
        description: 'Access admin tools, manage announcements, and control portal settings.',
        buttons: [
            { text: 'Open Supervisor Panel', action: 'toggleSupervisorPanel' },
            { text: 'Submit Weekly Report', action: 'toggleAgentCloseout' },
            { text: 'Launch AI Assistant', action: 'toggleAiAssistant' },
        ],
    },
    {
        name: 'Agent Functions / HR',
        icon: '👤',
        description: 'Manage your profile, pay, and other HR-related information.',
        type: 'hr',
        buttons: [
            { text: 'My Pay & Commissions', action: 'toggleCommissionPayoutForm', className: 'bg-green-500 text-white hover:bg-green-600' },
            { text: 'View/Display Profile', action: 'toggleProfileModal' },
            { text: 'Payroll Card (Coming Soon)', action: 'noop', disabled: true },
        ],
    },
    {
        name: 'Communications',
        icon: '💬',
        description: 'Corporate email, team messenger, and call management.',
        buttonGroups: [
            {
                title: 'Corporate Email',
                buttons: [
                    { text: '📧 Open AMP Client Support Email', action: 'toggleEmailClient' },
                ]
            },
            {
                title: 'Team Messenger',
                buttons: [
                    { text: 'Live Organization Messenger', action: 'toggleOrgMessenger', className: 'bg-orange-500 text-white hover:bg-orange-600' },
                ]
            },
            {
                title: 'Call Management',
                buttons: [
                    { text: '📞 Open Phone Dialer', action: 'toggleDialer' },
                    { text: 'Open Call Queue', action: 'toggleCallQueue' },
                    { text: 'View Call Logs', action: 'toggleCallLogsReport' },
                ]
            }
        ]
    },
    {
        name: 'Client Management',
        icon: '👥',
        description: 'Manage clients, leads, and new project inquiries.',
        buttonGroups: [
            {
                title: 'Clients',
                buttons: [
                    { text: '📇 Open Client Manager', action: 'toggleClientManager' },
                ]
            },
            {
                title: 'Client CMS',
                buttons: [
                    { text: '👥 Client CMS (Annual)', action: 'toggleClientCms', className: 'bg-indigo-600 text-white shadow-sm' }
                ]
            },
            {
                title: 'Leads',
                buttons: [
                    { text: '📝 Add New Lead', action: 'toggleClientIntakeForm' },
                    { text: '👀 View Leads', action: 'toggleLeads' },
                    { text: '⚙️ Process New Leads', action: 'toggleLeadProcessor' },
                    { text: '🔗 Copy Intake Form Link', action: 'copyIntakeLink' },
                ]
            },
            {
                title: 'Workflows',
                buttons: [
                    { text: '📥 Open Workflow Inbox', action: 'toggleWorkflowInbox' },
                    { text: 'Start Client Onboarding', action: 'noop', disabled: true },
                    { text: 'Schedule Account Review', action: 'noop', disabled: true },
                ]
            }
        ]
    },
    {
        name: 'Productivity & Financials',
        icon: '💰',
        description: 'Log work, manage invoices, and handle client agreements.',
        buttonGroups: [
            {
                title: 'Invoicing',
                buttons: [
                    { text: 'New Client Project Intake', action: 'toggleInvoiceForm' },
                    { text: '📂 Recent Invoices', action: 'toggleInvoiceReport' },
                    { text: '📈 Invoice Spreadsheet Report', action: 'toggleInvoiceReportSpreadsheet' },
                    { text: 'Gross Processing Volume', action: 'toggleGrossProcessingVolume' },
                    { text: 'Generate Sheet Summary', action: 'toggleSheetSummaryGenerator' },
                ]
            },
            {
                title: 'Tasks',
                buttons: [
                    { text: '📋 Open Task Manager', action: 'toggleTaskManager' },
                    { text: '✍️ Log Task/Work', action: 'toggleWorkLog' },
                ]
            }
        ]
    },
    {
        name: 'Tools & Utilities',
        icon: '🛠️',
        description: 'Access various productivity tools and utilities.',
        buttons: [
            { text: '🗓️ Open Calendar', action: 'toggleCalendar' },
            { text: '🧮 Open Calculator', action: 'toggleCalculator' },
            { text: '💰 Income Calculator', action: 'toggleIncomeCalculator' },
            { text: '🛠️ Open Stamp Tool', action: 'toggleStampToolbox' },
            { text: '🎵 Open Radio Player', action: 'toggleRadioPlayer' },
            { text: '⭐ Asset Experience Evaluation', action: 'toggleAssetEvaluation' },
            { text: '🪄 Adv. Directive Wizard', action: 'toggleDirectiveWizard' },
            { text: '📜 Online Directive Wizard', action: 'toggleOnlineDirectiveWizard' },
            { text: '📄 Complete Health Care Directive', action: 'toggleAdvanceDirectiveForm' },
        ],
    },
    {
        name: 'Helpdesk Support',
        icon: '🎟️',
        description: 'Submit and track support tickets for any portal issues.',
        buttons: [
            { text: 'Open Helpdesk', action: 'toggleHelpdesk' },
            { text: 'Helpdesk Admin', action: 'toggleHelpdeskAdmin' },
        ],
    },
    {
        name: 'Reporting Center',
        icon: '📈',
        description: 'Submit, view, and generate all internal and advanced reports.',
        buttonGroups: [
            {
                title: 'Management Reports',
                buttons: [
                    { text: 'Daily Activity Summary', action: 'toggleDailySummary' },
                    { text: 'Generate Custom Report', action: 'toggleGenerateReport' },
                    { text: 'View All Reports', action: 'toggleViewReports' },
                    { text: 'View Signature Report', action: 'toggleSignatureReport' },
                    { text: 'TOS Agreement Signatures', action: 'toggleTosSignaturesReport' },
                ]
            },
            {
                title: 'Misc Reports',
                buttons: [
                    { text: 'Submit New IR Report', action: 'toggleIrReportForm' },
                    { text: 'View IR Reports List', action: 'toggleIrReportSpreadsheet' },
                    { text: 'View Quick Log Report', action: 'toggleQuickLogReport' },
                    { text: 'Compliance Actions Spreadsheet', action: 'toggleComplianceSpreadsheet', className: 'bg-indigo-700 text-white hover:bg-indigo-800 shadow-sm font-semibold' },
                ]
            }
        ]
    },
    {
        name: 'AMP LIHTC Compliance',
        icon: '🏢',
        description: 'Manage Low-Income Housing Tax Credit compliance documents and reports.',
        buttons: [
            { text: 'New Compliance Submission', action: 'toggleLihtcUpload' },
            { text: 'Generate T.I.C', action: 'toggleLihtcTicForm' },
            { text: 'View Generated T.I.C.s', action: 'toggleTicReport' },
            { text: 'View Compliance Reports', action: 'toggleLihtcReports' },
            { text: 'Generate Annual Report', action: 'toggleLihtcAnnualReport' },
            { text: 'Subsidy Compliance Resources', action: 'toggleLihtcResources' },
            { text: 'Send LIHTC Form', action: 'toggleLihtcFormsModal' },
            { text: 'Forms Folder', action: 'noop', disabled: true },
            { text: 'Compliance Policy and Procedure', action: 'noop', disabled: true },
            { text: 'Compliance Admin', action: 'toggleComplianceAdmin' },
            { text: 'Compliance Actions Spreadsheet', action: 'toggleComplianceSpreadsheet', className: 'bg-indigo-700 text-white hover:bg-indigo-800 shadow-sm font-semibold' },
            { text: 'Google Sheets Data Manager', action: 'toggleSheetsDataManager', className: 'bg-emerald-700 text-white hover:bg-emerald-800 shadow-sm font-semibold' },
        ],
    },
    {
        name: 'File Manager',
        icon: '📂',
        description: 'Manage all client and system documents and files.',
    }
];

export const COMMISSIONABLE_ITEMS: { name: string; payout: number }[] = [
  { name: 'Complete Advance Directive Signing', payout: 50.00 },
  { name: 'Online Notarization Item', payout: 5.00 },
  { name: 'Asset Experience Evaluation', payout: 75.00 },
  { name: 'New Contract Agreement', payout: 50.00 },
];

export const CLOSEOUT_CHECKLIST_ITEMS_TEXT: string[] = [
  'All work logs for the week have been submitted.',
  'All new leads for the week have been processed or noted.',
  'Inbox has been cleared and is at zero.',
  'All calls for the week have been logged.',
  'Next week\'s tasks and appointments have been reviewed and confirmed.',
];

export const SCRIPTURES: { text: string; reference: string }[] = [
    { text: "I can do all things through Christ who strengthens me.", reference: "Philippians 4:13" },
    { text: "For I know the plans I have for you,” declares the Lord, “plans to prosper you and not to harm you, plans to give you hope and a a future.", reference: "Jeremiah 29:11" },
    { text: "The Lord is my strength and my shield; in him my heart trusts, and I am helped.", reference: "Psalm 28:7" },
    { text: "Trust in the Lord with all your heart and lean not on your own understanding.", reference: "Proverbs 3:5" },
    { text: "Be strong and courageous. Do not be afraid; do not be discouraged, for the Lord your God will be with you wherever you go.", reference: "Joshua 1:9" },
    { text: "But those who hope in the Lord will renew their strength. They will soar on wings like eagles; they will run and not grow weary, they will walk and not be faint.", reference: "Isaiah 40:31" },
    { text: "Commit to the Lord whatever you do, and he will establish your plans.", reference: "Proverbs 16:3" },
    { text: "The Lord himself goes before you and will be with you; he will never leave you nor forsake you. Do not be afraid; do not be discouraged.", reference: "Deuteronomy 31:8" }
];

const getDayOfYear = (): number => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const diff = (now.getTime() - start.getTime()) + ((start.getTimezoneOffset() - now.getTimezoneOffset()) * 60 * 1000);
    const oneDay = 1000 * 60 * 60 * 24;
    return Math.floor(diff / oneDay);
};

export const getTodaysScripture = (): { text: string; reference: string } => {
    const dayIndex = getDayOfYear();
    return SCRIPTURES[dayIndex % SCRIPTURES.length];
};

export const EMAIL_TEMPLATES: { name: string; subject: string; body: string }[] = [
  {
    name: 'New Client Welcome',
    subject: 'Welcome to AMPCG!',
    body: 'Dear [Client Name],\n\nOn behalf of the entire team at AMPCG, I would like to welcome you. We are thrilled to have you as a client and look forward to working with you.\n\nOur first step will be [First Step]. Please let us know if you have any questions.\n\nBest regards,',
  },
  {
    name: 'Invoice Reminder',
    subject: 'Friendly Reminder: Invoice [Invoice #] is Due Soon',
    body: 'Dear [Client Name],\n\nThis is a friendly reminder that your invoice #[Invoice #] for $[Amount] is due on [Due Date]. You can view and pay your invoice online at our payment portal.\n\nIf you have any questions, please don\'t hesitate to reach out.\n\nThank you,',
  },
  {
    name: 'Meeting Follow-Up',
    subject: 'Following Up on Our Meeting',
    body: 'Dear [Client Name],\n\nIt was great speaking with you today. As we discussed, our next steps are:\n\n- [Action Item 1]\n- [Action Item 2]\n\nI will send over the [Document/Resource] shortly. Please let me know if you have any questions.\n\nBest regards,',
  },
];

// FIX: Added 'Compliance Officer' to the list of user positions to resolve a type error in services/api.ts.
export const USER_POSITIONS = [
  'Owner',
  'Administrator',
  'Agent',
  'Senior Agent',
  'Team Lead',
  'Notary Public',
  'Administrative Assistant',
  'Onboarding Specialist',
  'Compliance Officer',
  'Unassigned',
] as const;