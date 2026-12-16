
import { USER_POSITIONS } from './constants';

export interface MenuLink {
  name: string;
  href?: string;
  action?: string;
}

export interface ButtonLink {
  text: string;
  action:string;
  url?: string;
  className?: string;
  disabled?: boolean;
}

export interface ButtonGroup {
  title: string;
  buttons: ButtonLink[];
  hasSearch?: boolean;
}

export interface LinkCard {
  name: string;
  description: string;
  buttons?: ButtonLink[];
  buttonGroups?: ButtonGroup[];
  type?: 'hr';
  icon?: string;
}

export interface Message {
  sender: 'user' | 'ai';
  text: string;
}

export interface Invoice {
  id: string;
  client: string;
  email: string;
  subtotal: number;
  tax: number;
  total: number;
  status: 'Paid' | 'Pending' | 'Overdue';
  date: string;
  description: string;
  stamps?: Stamp[];
}

export interface WorkLog {
  id: number;
  task: string;
  time: string;
  timestamp: string; // ISO String
}

export interface Directive {
    id: string;
    principalName: string;
    fileName:string;
    timestamp: Date;
}

// FIX: Added LeadHistoryEntry interface to type the history objects on a Lead.
export interface LeadHistoryEntry {
  timestamp: string; // ISO String
  status: 'New' | 'Contacted' | 'Archived' | 'Prospect';
  notes: string;
}

export interface Lead {
  id: string;
  submissionDate: string; // ISO String
  status: 'New' | 'Contacted' | 'Archived' | 'Prospect';
  fullName: string;
  companyName?: string;
  email: string;
  phone?: string;
  businessDescription: string;
  productsServices: string;
  targetAudience: string;
  competitors?: string;
  currentUrl?: string;
  websiteGoals: string[];
  marketingGoals: string[];
  budget: string;
  deadline?: string;
  additionalInfo?: string;
  notes?: string;
  // FIX: Added optional history property to align with data structure in App.tsx.
  history?: LeadHistoryEntry[];
  // FIX: Added optional groupId to associate lead with an agent group.
  groupId?: string;
}

export interface CallQueueEntry {
  id: number;
  callerName: string;
  callerNumber: string;
  callReason: string;
  startTime: Date;
}

export interface CallLog {
  callerName: string;
  callerNumber: string;
  callReason: string;
  duration: string;
  notes: string;
  timestamp: string; // ISO String
}

export interface CalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM (24-hour)
  title: string;
}

export interface Announcement {
  id: number;
  title: string;
  content: string;
  timestamp: string; // ISO String
  type?: 'standard' | 'urgent';
  link?: string;
  linkText?: string;
}

export interface Email {
  id: string;
  from: string;
  to: string;
  senderId?: number;
  recipientId?: number;
  subject: string;
  body: string;
  htmlBody?: string;
  timestamp: string; // ISO String
  read?: boolean;
}

export interface W9Data {
  name: string;
  businessName: string;
  taxClassification: 'Individual' | 'C Corp' | 'S Corp' | 'Partnership' | 'Trust/Estate' | 'LLC';
  llcTaxClass: string;
  exemptPayeeCode: string;
  address: string;
  cityStateZip: string;
  ssn: string;
  ein: string;
  signature: string; // base64 data URL
  date: string;
}

export type UserPosition = typeof USER_POSITIONS[number];

export interface User {
  id: number;
  empId: string;
  name: string;
  username: string;
  password: string;
  role: 'admin' | 'agent';
  email?: string;
  phone?: string;
  profilePhoto?: string;
  hasOnboarded?: boolean;
  w9Completed?: boolean;
  w9Data?: W9Data;
  employmentStatus: 'Active' | 'Inactive' | 'Suspended';
  employmentType: 'Commission Based Employee' | 'Contract Employee' | 'Salaried Employee';
  position?: UserPosition;
  closeoutPending?: boolean;
  hireDate?: string;
  notes?: string;
  pin?: string;
  // FIX: Added optional groupId to associate user with an agent group.
  groupId?: string;
}

export interface Task {
  id: string;
  userId: number;
  clientEmail?: string;
  title: string;
  description?: string;
  dueDate: string; // YYYY-MM-DD
  priority: 'Low' | 'Medium' | 'High';
  status: 'To-Do' | 'In Progress' | 'Completed';
  createdAt: string;
}

export interface CommissionRequest {
  id: string;
  userId: number;
  agentName: string;
  item: string;
  amount: number;
  clientName: string;
  serviceDate: string; // YYYY-MM-DD
  status: 'Pending' | 'Approved' | 'Rejected' | 'Paid';
  requestDate: string;
  decisionDate?: string;
}

export interface Stamp {
  id: string;
  type: 'Received' | 'Accepted' | 'Denied' | 'File' | 'Paid' | 'Payment Due';
  date: string;
  x: number; // Percentage from left
  y: number; // Percentage from top
}

export interface CloseoutChecklistItem {
  id: number;
  text: string;
  isComplete: boolean;
}

export interface CloseoutRequest {
  id: string;
  userId: number;
  agentName: string;
  requestDate: string;
  status: 'Pending' | 'Completed';
  checklist: CloseoutChecklistItem[];
  agentNotes: string;
  agentInitials: string;
  supervisorNotes?: string;
  supervisorInitials?: string;
  completionDate?: string;
}

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
}

export interface ManagedFile {
  id: string;
  name: string;
  type: string;
  size: number;
  content: string; // base64 data URL
  parentId: string | null;
  stamps?: Stamp[];
  isPublic?: boolean;
}

export interface IRReport {
  id: string;
  reportDate: string;
  incidentDate: string;
  subject: string;
  details: string;
  submittedBy: string; // User's name
  attachment?: {
    name: string;
    content: string; // base64 data URL
  };
}

export interface SystemLogEntry {
  id: string;
  timestamp: string;
  origin: string; // User's name or 'System'
  category: string;
  details: string;
}

export interface Notification {
  id: string;
  text: string;
  timestamp: string; // ISO String
  read: boolean;
  type: 'info' | 'warning' | 'success';
  link?: {
    action: string;
    text: string;
  };
  userId?: number;
}

export interface TimeClockEntry {
  id: string;
  userId: number;
  date: string; // YYYY-MM-DD
  timeIn: string; // ISO String
  timeOut: string | null; // ISO String
}

export interface DayAdvancementLog {
  id: string;
  timestamp: string; // ISO string
  adminName: string;
  previousDate: string; // YYYY-MM-DD
  newDate: string; // YYYY-MM-DD
  overrideReason?: string;
  groupId?: string;
  groupName?: string;
}

export interface DirectiveClientInfo {
  name: string;
  email: string;
  phone?: string;
}

export interface DirectiveData {
  id: string;
  clientInfo: DirectiveClientInfo;
  completionDate: string;
  selections: {
    healthcareAgent: {
      primary: { name: string; relation: string; };
      alternate: { name: string; relation: string; };
    };
    lifeSustainingTreatment: {
      endStageCondition: 'Prolong life' | 'Do not prolong life';
      persistentVegetativeState: 'Prolong life' | 'Do not prolong life';
    };
    reliefFromPain: string;
    otherWishes: string;
  };
}

export interface AdvanceDirectiveFormData {
  name: string;
  principalEmail: string;
  address: string;
  primaryAgentName: string;
  primaryAgentAddress: string;
  primaryAgentHomePhone: string;
  primaryAgentOtherPhone: string;
  firstAltName: string;
  firstAltAddress: string;
  firstAltHomePhone: string;
  firstAltOtherPhone: string;
  secondAltName: string;
  secondAltAddress: string;
  secondAltHomePhone: string;
  secondAltOtherPhone: string;
  agentAuthority: string;
  hipaaAuth: string;
  agentLimits: string;
  nomineeName: string;
  nomineeAddress: string;
  nomineeHomePhone: string;
  nomineeOtherPhone: string;
  terminalLifeSupport: string;
  terminalNutrition: string;
  unconsciousLifeSupport: string;
  unconsciousNutrition: string;
  painRelief: string;
  otherWishes: string;
  organDonation: string;
  finalArrangements: string;
  finalArrangementsText: string;
  physicianName: string;
  clinicName: string;
  physicianAddress: string;
}

export interface DirectiveWorkflowData {
    name: string;
    principalEmail: string;
    address: string;
    primaryAgentName: string;
    primaryAgentAddress: string;
    terminalLifeSupport: string;
    terminalNutrition: string;
    organDonation: string;
    finalArrangements: string;
    finalArrangementsText: string;
}

export interface ClientOnboardingData {
    clientName: string;
    clientEmail: string;
    companyName?: string;
    onboardingStage: 'Initial Contact' | 'Data Collection' | 'Contract Signing' | 'Completed';
    assignedAgent: string;
}

export interface AccountReviewData {
    clientName: string;
    reviewDate: string; // YYYY-MM-DD
    lastReviewDate?: string; // YYYY-MM-DD
    discussionPoints: string[];
    actionItems: string;
}

export interface EmailSubmissionData {
    sender: string;
    subject: string;
    body: string;
    attachments: ManagedFile[];
}

export interface ImportedTaskData {
    fileStatus: string;
    timestamp: string;
    emailAddress: string;
    agentRepNumber: string;
    locationSite: string;
    commentsNotes: string;
    attachments: string;
    column8: string;
}

export interface FollowUpData {
    clientName: string;
    clientEmail: string;
    communicationDetails: string;
    reason: string;
}

export interface WorkflowNote {
  timestamp: string; // ISO String
  authorName: string;
  note: string;
}

// FIX: Added AgentGroup interface for user grouping functionality.
export interface AgentGroup {
  id: string;
  name: string;
  systemDate: string; // YYYY-MM-DD
}

export type HelpdeskCategory = 'Billing' | 'General' | 'IT' | 'Agent Support' | 'Client Support' | 'HR';

export interface HelpdeskTicketData {
    ticketId: string;
    subject: string;
    category: HelpdeskCategory;
    priority: 'Low' | 'Medium' | 'High' | 'Urgent';
    description: string;
    submittedBy: string; // user name
}

export interface WorkflowItem {
  id: string;
  type: 'Directive' | 'Client Onboarding' | 'Account Review' | 'Email Submission' | 'Imported Task' | 'Follow Up' | 'Helpdesk Ticket';
  title: string;
  submissionDate: string; // ISO String
  status: 'New' | 'Claimed' | 'Completed';
  claimedBy?: number; // User ID
  claimedByName?: string;
  notes: WorkflowNote[];
  formData: DirectiveWorkflowData | ClientOnboardingData | AccountReviewData | EmailSubmissionData | ImportedTaskData | FollowUpData | HelpdeskTicketData;
  // FIX: Added optional groupId to associate workflow item with an agent group.
  groupId?: string;
}

// FIX: Added SearchResultItem interface to be shared across the application.
export interface SearchResultItem {
  id: string | number;
  type: 'lead' | 'invoice' | 'workflow' | 'file' | 'folder' | 'task' | 'user';
  title: string;
  description: string;
  item: any; // The original object
}

export interface SignatureRecord {
  id: string;
  policyName: string;
  clientName: string;
  clientEmail: string;
  signature: string; // base64 data URL
  timestamp: string; // ISO String
}

export interface ClientFormTemplate {
  id: 'intake' | 'directive' | 'policy' | 'notarization' | 'notarization_invoice' | 'invoice_receipt' | 'lihtc_inquiry' | 'lihtc_initial' | 'lihtc_interim' | 'lihtc_annual' | 'hud_proposal_letter';
  name: string;
  subject: string;
  body: string;
  isEnabled: boolean;
}

export interface QuickLogData {
    timestamp: string;
    userName: string;
    userId: string;
    systemDate: string;
    currentView: string;
    note: string;
    userAgent: string;
    openTasksCount: number;
    timeInView: string;
}

export interface QuickLogEntry extends QuickLogData {
  id: string;
}

export type CallState = 'idle' | 'dialing' | 'ringing' | 'incoming' | 'connected';

export interface ActiveCall {
  number: string;
  name?: string;
  direction: 'inbound' | 'outbound';
  startTime?: number; // timestamp when call connects
}

export interface HelpdeskTicket {
  id: string; // e.g., HD-12345
  userId: number;
  userName: string;
  subject: string;
  category: HelpdeskCategory;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  description: string;
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  submittedDate: string; // ISO String
  lastUpdatedDate: string; // ISO String
  attachment?: {
    name: string;
    content: string; // base64 data URL
  };
  updates: {
    author: string; // 'You' or 'Support Staff'
    message: string;
    timestamp: string; // ISO String
  }[];
}

export interface LihtcProperty {
  id: string;
  name: string;
  address: string;
}

// FIX: Added 'Other' to CertificationType to align with TIC form options.
export type CertificationType = 'Initial' | 'Annual Recertification' | 'Interim Change' | 'Correction' | 'Other' | '';

export type LihtcDocumentStatus = 'Pending Review' | 'Approved' | 'Awaiting Corrections' | 'Denied';

export interface CorrectionItem {
  id: string;
  text: string;
  isComplete: boolean;
}

export interface LihtcDocument {
  id: string;
  propertyId: string;
  fileId: string; // Corresponds to a ManagedFile. Can be empty for notes.
  documentType: 'TIC' | 'Lease' | 'Initial Certification' | 'Interim Certification' | 'Annual Certification' | 'Inspection' | 'File Correction' | 'Note to File' | 'Other';
  effectiveDate: string; // YYYY-MM-DD
  uploadDate: string; // ISO String
  status: LihtcDocumentStatus;
  notes?: string;
  correctionNotes?: string;
  correctionItems?: CorrectionItem[];
  correctionVersion?: number;
  submittedByUserId?: number;
  // FIX: Add missing 'submittedByUserName' property to resolve type error in App.tsx.
  submittedByUserName?: string;
  unitId?: string;
  lastName?: string;
  certificationType?: CertificationType;
  formData?: LihtcTicFormData;
}

export interface TicHouseholdMember {
  id: string;
  // Part II
  lastName: string;
  firstName: string;
  relationship: string;
  dob: string; // YYYY-MM-DD
  studentStatus: 'FT' | 'PT' | 'NA';
  ssnLastFour: string;
  // Part IX
  sex: 'M' | 'F' | '';
  ethnicity: '1' | '2' | '3' | ''; // 1: Hispanic, 2: Not Hispanic, 3: No response
  race: string[]; // Using codes 1, 2, 3, 4a, 4b...
  disabled: '1' | '2' | '3' | ''; // 1: Yes, 2: No, 3: No response
}

export interface TicIncome {
    memberId: string; // links to TicHouseholdMember.id
    employmentWages: number;
    socSecurityPensions: number;
    publicAssistance: number;
    otherIncome: number;
}

export interface TicAsset {
    id: string; // unique asset id
    memberId: string; // links to TicHouseholdMember.id
    type: string; // (F) Type of Asset
    cd: 'C' | 'D' | ''; // (G) C/D
    nr: 'N' | 'R' | ''; // (H) N/R
    cashValue: number; // (I) Cash Value of Asset
    ai: number; // (J) A/I (as percentage, e.g., 0.02 for 2%)
    // K is calculated, not stored
}

export interface IncomeWorksheetSource {
  id: string;
  source: string;
  amount: number;
  frequency: 'Weekly' | 'Bi-Weekly' | 'Semi-Monthly' | 'Monthly' | 'Annually' | 'Hourly';
  hoursPerWeek?: number;
}

export interface IncomeWorksheetData {
  memberId: string;
  memberName: string;
  incomeSources: IncomeWorksheetSource[];
  totalAnnualIncome: number;
  createdAt: string; // ISO string
}

export interface LihtcTicFormData {
    // Header
    certificationOption: 'Initial Certification' | 'Recertification' | 'Other' | '';
    otherTransferUnit: string;
    effectiveDate: string; // YYYY-MM-DD
    moveInDate: string; // YYYY-MM-DD

    // Part I - DEVELOPMENT DATA
    propertyId: string; // Linked to LihtcProperty
    propertyName: string;
    county: string;
    bin: string;
    cmts: string;
    unitNumber: string;
    bedrooms: string;
    address: string; // From LihtcProperty
    
    // Part II. HOUSEHOLD COMPOSITION
    householdMembers: TicHouseholdMember[];
    
    // Part III. GROSS ANNUAL INCOME (USE ANNUAL AMOUNTS)
    incomes: TicIncome[];
    
    // Part IV. INCOME FROM ASSETS
    assets: TicAsset[];
    totalNonNecessaryPersonalProperty: number; // (L)

    // Part VI. DETERMINATION OF PROGRAM ELIGIBILITY (Page 2)
    currentIncomeLimit: number;
    programSelections: { [program: string]: { [percentage: string]: boolean | undefined } | undefined };
    isOverIncome: boolean;

    // Part VII. RENT (Page 2)
    tenantPaidRent: number;
    utilityAllowance: number;
    rentalAssistance: number;
    otherFees: number;
    applicableRentLimit: number;
    isFederalAssistance: 'Yes' | 'No' | '';
    federalAssistanceType: string;
    otherFederalAssistance: string;

    // Part VIII. STUDENT STATUS VERIFICATION (Page 2)
    areAllFullTimeStudents: 'Yes' | 'No' | '';
    studentExplanationCode: '1' | '2' | '3' | '4' | '5' | '';
    studentExplanationDocAttached: boolean;
    
    // Part IX. HOUSEHOLD DEMOGRAPHICS (Page 3)
    doNotWishToFurnishDemographics: boolean;
    
    // Signatures
    tenantSignatureDates: string[];
    ownerSignatureDate: string;

    incomeWorksheets?: IncomeWorksheetData[];
}

// FIX: Added AppState interface to be shared across the application.
export interface AppState {
    users: User[];
    workLogs: WorkLog[];
    invoices: Invoice[];
    leads: Lead[];
    callLogs: CallLog[];
    events: CalendarEvent[];
    tasks: Task[];
    announcements: Announcement[];
    inboxEmails: Email[];
    sentEmails: Email[];
    trashEmails: Email[];
    commissionRequests: CommissionRequest[];
    irReports: IRReport[];
    closeoutRequests: CloseoutRequest[];
    managedFiles: ManagedFile[];
    folders: Folder[];
    notifications: Notification[];
    timeClockEntries: TimeClockEntry[];
    dayAdvancementLogs: DayAdvancementLog[];
    workflowItems: WorkflowItem[];
    emailServiceStatus: 'ok' | 'degraded' | 'error';
    cards: LinkCard[];
    systemLogs: SystemLogEntry[];
    isPortalLocked: boolean;
    lastPayoutRunDate: string | null;
    lastBackupDate: string | null;
    currentSystemDate: string; // YYYY-MM-DD
    emailServiceEndpoint: string;
    sheetsServiceEndpoint: string;
    intakeFormEndpoint: string;
    irSheetEmbedUrl: string;
    storageEndpoint: string;
    advanceDirectiveFormEndpoint: string;
    workflowInboxEmbedUrl: string;
    policyAgreementFormEndpoint: string;
    emailBccAddress: string;
    // FIX: Added agentGroups to the global application state.
    agentGroups: AgentGroup[];
    signatureRecords: SignatureRecord[];
    clientFormTemplates: ClientFormTemplate[];
    infoSpaceContent: string;
    notes: string; // Re-added for persistent notes module
    quickLogs: QuickLogEntry[];
    helpdeskTickets: HelpdeskTicket[];
    lihtcProperties: LihtcProperty[];
    lihtcDocuments: LihtcDocument[];
    lihtcResourcesEmbedUrl: string;
    tosSignaturesEmbedUrl: string;
}
