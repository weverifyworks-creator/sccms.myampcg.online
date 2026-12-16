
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
  type?: 'hr' | 'programs';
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
  persistentNotes?: string;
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
    signatureDataUrl?: string;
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

export interface EmailAttachment {
  filename: string;
  content: string;
  mimeType: string;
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
  folder?: 'inbox' | 'system' | 'sent' | 'trash';
  category?: string;
  attachment?: EmailAttachment;
  attachments?: EmailAttachment[];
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
    signatureDataUrl?: string;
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
  uploadDate?: string;
  signatureDate?: string;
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

export interface IntakeApprovalData {
  clientId: string;
  clientName: string;
  clientFileNumber: string;
  email: string;
  programId: string;
  programName?: string;
  profileId: string;
  householdSize: number;
  annualIncome: number;
  totalAssets: number;
  moveInDate: string;
  applicationFileId?: string;
  ticFileId?: string;
  consentFileId?: string;
  incomeFileId?: string;
  documents?: {
    applicationId?: string;
    ticId?: string;
    consentId?: string;
    incomeId?: string;
  };
  submittedBy?: string;
  submissionTimestamp: string;
}

export interface OutgoingVerificationData {
  clientName: string;
  clientFileNumber?: string;
  docType: string;
  docTitle: string;
  recipientName: string;
  recipientEmail: string;
  fileId?: string;
  trackerId?: string;
  profileId?: string;
  sendingDate: string;
  receiptDate?: string;
  completionDate?: string;
  returnDate?: string;
  lifecycleStage: '1. Sent / Dispatched' | '2. Receipt Acknowledged' | '3. Completed by Recipient' | '4. Returned & Verified';
  submitterName?: string;
  notes?: string;
}

export interface WorkflowItem {
  id: string;
  type: 'Directive' | 'Client Onboarding' | 'Account Review' | 'Email Submission' | 'Imported Task' | 'Follow Up' | 'Helpdesk Ticket' | 'Intake Approval' | 'Outgoing Verification';
  title: string;
  submissionDate: string; // ISO String
  status: 'New' | 'Claimed' | 'Completed';
  claimedBy?: number; // User ID
  claimedByName?: string;
  notes: WorkflowNote[];
  formData: DirectiveWorkflowData | ClientOnboardingData | AccountReviewData | EmailSubmissionData | ImportedTaskData | FollowUpData | HelpdeskTicketData | IntakeApprovalData | OutgoingVerificationData;
  // FIX: Added optional groupId to associate workflow item with an agent group.
  groupId?: string;
}

// FIX: Added SearchResultItem interface to be shared across the application.
export interface SearchResultItem {
  id: string | number;
  type: 'lead' | 'invoice' | 'workflow' | 'file' | 'folder' | 'task' | 'user' | 'clientProfile' | 'activeProgram';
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
  id: 'intake' | 'directive' | 'policy' | 'notarization' | 'notarization_invoice' | 'invoice_receipt' | 'lihtc_inquiry' | 'lihtc_initial' | 'lihtc_interim' | 'lihtc_annual' | 'hud_proposal_letter' | 'agency_proof_upload' | 'tic_0059_external' | string;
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
  clientEmail?: string;
  clientFileNumber?: string;
  source?: 'staff' | 'helpdesk.myampcg.online' | 'myampcg.online';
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
    author: string; // 'You' or 'Support Staff' or client name
    message: string;
    timestamp: string; // ISO String
  }[];
}

export interface ClientHelpdeskInquiry {
  id: string;
  inquiryNumber: string;
  name: string;
  email: string;
  fileNumber?: string;
  category: HelpdeskCategory;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  subject: string;
  message: string;
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  source: 'helpdesk.myampcg.online' | 'myampcg.online';
  submittedAt: string;
  lastUpdatedAt: string;
  attachment?: {
    name: string;
    mimeType: string;
    size: number;
    content: string;
  };
  updates: {
    author: string;
    role: 'client' | 'staff';
    message: string;
    timestamp: string;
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

export interface ComplianceMarginChecklistItem {
  id: string;
  label: string;
  checked: boolean;
  comment?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface ComplianceMarginDocNote {
  checked: boolean;
  note: string;
  updatedAt?: string;
  updatedBy?: string;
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
  signatureDataUrl?: string;
  correctionNotes?: string;
  correctionItems?: CorrectionItem[];
  correctionVersion?: number;
  submittedByUserId?: number;
  // FIX: Add missing 'submittedByUserName' property to resolve type error in App.tsx.
  submittedByUserName?: string;
  unitId?: string;
  unitNumber?: string;
  lastName?: string;
  certificationType?: CertificationType;
  formData?: LihtcTicFormData;
  data?: { clientFileNumber?: string; [key: string]: any };
  complianceReviewMarginChecklist?: ComplianceMarginChecklistItem[];
  complianceReviewDocumentNotes?: Record<string, ComplianceMarginDocNote>;
  complianceReviewNotes?: string;
  submittedToCompliance?: boolean;
  submittedToComplianceAt?: string;
  submittedToComplianceBy?: string;
  needsClientSignature?: boolean;
  complianceReviewedAt?: string;
  complianceReviewedBy?: string;
}

export interface TicHouseholdMember {
  id: string;
  // Part II
  lastName: string;
  firstName: string;
  relationship: string;
  dob: string; // YYYY-MM-DD
  email?: string;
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
    clientFileNumber?: string;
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
    tenantSignatureUrl?: string;
    spouseSignatureUrl?: string;
    otherAdultSignatureUrl?: string;
    ownerSignatureUrl?: string;
    authorizedRepName?: string;

    // External Housing Application Packet Metadata
    applicationType?: 'Initial Certification ** New M/I' | 'Recertification' | 'Report a Change' | string;
    overIncomeComment?: string;
    paymentStandardMonthly?: number;
    paymentStandardAnnual?: number;
    lepInfo?: {
      needsOtherLanguage: 'Yes' | 'No' | '';
      preferredLanguage?: string;
      legalNameMatchesSsc?: 'Yes' | 'No' | '';
      usedOtherNamesOrSsn?: 'Yes' | 'No' | '';
      otherNamesExplanation?: string;
      currentAddress?: string;
      aptNo?: string;
      city?: string;
      state?: string;
      zip?: string;
      homePhone?: string;
      workPhone?: string;
      cellPhone?: string;
    };
    emergencyContact?: {
      name?: string;
      relationship?: string;
      address?: string;
      city?: string;
      state?: string;
      zip?: string;
      phone?: string;
      email?: string;
    };
    householdQuestions?: {
      fullTimeStudentOver18?: 'Yes' | 'No' | '';
      studentSchoolName?: string;
      spouseTemporarilyAbsent?: 'Yes' | 'No' | '';
      absentSpouseWhere?: string;
      absentSpouseReturnDate?: string;
      absentSpouseHasIncome?: 'Yes' | 'No' | '';
      needsSpecialAccommodation?: 'Yes' | 'No' | '';
      specialAccommodationDetails?: string;
      needsLiveInAide?: 'Yes' | 'No' | '';
    };
    expensesAndHistory?: {
      previousYearTaxIncome?: string;
      outsideBillAssistance?: 'Yes' | 'No' | '';
      outsideBillDetails?: string;
      pendingBenefits?: 'Yes' | 'No' | '';
      pendingBenefitsDetails?: string;
      medicalExpensesAnnual?: number;
      attendantCareExpenses?: string;
      childCareMonthly?: number;
      childCareProvider?: string;
      previousHousingAssistance?: 'Yes' | 'No' | '';
      previousHousingDetails?: string;
      evictedOrAskedToMove?: 'Yes' | 'No' | '';
      currentLandlordName?: string;
      currentLandlordContact?: string;
      currentLandlordEmail?: string;
      previousLandlordName?: string;
      previousLandlordContact?: string;
      previousLandlordEmail?: string;
      personalReference1?: string;
      personalReference2?: string;
      vehicles?: string;
      hasPet?: 'Yes' | 'No' | '';
      petDescription?: string;
    };
    agreements?: {
      criminalHistoryAck?: boolean;
      criminalLegalName?: string;
      criminalDob?: string;
      criminalMaidenNames?: string;
      criminalSignatureUrl?: string;
      eligibilityRequirementsAck?: boolean;
      texasHearingRightsAck?: boolean;
      reasonableAccommodationsAck?: boolean;
      accuracyCertificationAck?: boolean;
      spousePrintedName?: string;
      otherAdultPrintedName?: string;
    };
    zeroIncomeAffidavit?: {
      required: boolean;
      declaredZeroIncome: boolean;
      printName: string;
      ssnLastFour: string;
      date: string;
      signatureUrl?: string;
      soleSupportName?: string;
      soleSupportSignatureUrl?: string;
      soleSupportDate?: string;
    };
    submitterInfo?: SubmitterInfo;
    employmentInfo?: EmploymentDisclosureInfo;
    tosAgreement?: TosAgreementInfo;
    certificationChecklist?: CertificationChecklistItem[];
    documentSignatures?: Record<string, string>;
    documentSignatureDates?: Record<string, string>;
    email?: string;
    needsClientSignature?: boolean;
    creditCheck?: CreditCheckRecord;

    incomeWorksheets?: IncomeWorksheetData[];
}

export interface SubmitterInfo {
    submittedByType: 'Applicant (Self)' | 'Authorized Preparer / Caseworker' | 'Other Representative';
    submitterName: string;
    submitterRole?: string;
    submitterOrganization?: string;
    submitterEmail?: string;
    submitterPhone?: string;
}

export interface EmploymentDisclosureInfo {
    employmentSelection: 'employed' | 'self_employed' | 'both' | 'not_employed';
    isCurrentlyEmployed: boolean;
    isSelfEmployed: boolean;
    employerName?: string;
    employerAddress?: string;
    employerPhone?: string;
    employerEmail?: string;
    jobTitle?: string;
    startDate?: string;
    payFrequency?: string;
    estimatedGrossAnnual?: number;
    businessName?: string;
    businessType?: string;
    businessStartDate?: string;
    businessAddress?: string;
    estimatedNetAnnual?: number;
    businessDescription?: string;
}

export interface TosAgreementInfo {
    accepted: boolean;
    url: string;
    acceptedAt?: string;
    signedName?: string;
}

export interface CustomComplianceChecklistTemplate {
    id: string;
    key: string;
    title: string;
    category: string;
    description?: string;
    required: boolean;
    createdAt: string;
    createdBy: string;
}

export interface CertificationChecklistItem {
    order: number;
    key: string;
    title: string;
    category: string;
    included: boolean;
    required: boolean;
    status: 'Included' | 'Not Applicable' | 'Pending';
    filename?: string;
    isCustom?: boolean;
    description?: string;
}

export interface GeneratedAttachmentDoc {
    id: string;
    order: number;
    key: string;
    title: string;
    filename: string;
    mimeType: 'application/pdf' | string;
    size: number;
    content: string;
    isCombinedPacket?: boolean;
    uploadDate?: string;
    signatureDate?: string;
    uploadedByClient?: boolean;
}

export interface StripeCreditCheckConfig {
    enabled: boolean;
    requiredInChecklist: boolean;
    feeCents: number;
    minimumPassScore: number;
    currency: 'usd';
    description: string;
}

export interface CreditCheckRecord {
    id: string;
    applicantName: string;
    applicantEmail: string;
    status: 'passed' | 'review_required' | 'pending' | 'failed';
    provider: 'stripe';
    stripeSessionId?: string;
    stripePaymentIntentId?: string;
    stripeCustomerId?: string;
    stripeMode: 'live' | 'test_mode_unconfigured';
    feeCents: number;
    currency: string;
    scoreBand?: string;
    estimatedScore?: number;
    riskLevel: 'Low' | 'Moderate' | 'Elevated';
    last4?: string;
    brand?: string;
    authorizedAt: string;
    verifiedAt?: string;
    notes?: string;
}

// FIX: Added AppState interface to be shared across the application.
export interface AppState {
    activePrograms: ActiveProgram[];
    clientProgramProfiles: ClientProgramProfile[];
    clientCmsRecords?: ClientCmsRecord[];
    complianceBin?: ComplianceBinItem[];
    users: User[];
    workLogs: WorkLog[];
    invoices: Invoice[];
    leads: Lead[];
    callLogs: CallLog[];
    events: CalendarEvent[];
    tasks: Task[];
    announcements: Announcement[];
    inboxEmails: Email[];
    systemEmails?: Email[];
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
    customComplianceChecklistItems?: CustomComplianceChecklistTemplate[];
    stripeCreditCheckConfig?: StripeCreditCheckConfig;
    linkedGoogleSheetId?: string;
    linkedGoogleSheetTitle?: string;
}

export interface ActiveProgram {
    id: string;
    name: string;
    awardAmount: string;
    contactPerson: string;
    requirements: string;
    samGovLink: string;
    hudGovLink: string;
    exchangeLink: string;
    hasCustomApp: boolean;
    customAppUrl: string;
    isVendor: boolean;
}

export type ParticipationStatus =
    | 'Submitted New Application'
    | 'Application Review'
    | 'Cancelled'
    | 'Submitted *New Application*'
    | '*Application Review*'
    | 'Eligible'
    | 'Not Eligible'
    | 'Removed'
    | 'Pending/Applied'
    | 'Compliance Review'
    | 'Approved'
    | 'Corrections Requested'
    | 'Denied';

export type ClientProfileStatus = 'Active' | 'Inactive' | 'Pending';

export interface VerificationTracker {
    id: string;
    docType: 'income_verif' | 'asset_verif' | 'zero_income_affidavit' | 'student_status_affidavit' | 'app' | 'consent' | 'tic' | string;
    docTitle: string;
    recipientName: string;
    recipientEmail: string;
    dateSent: string;
    dateReceived?: string;
    status: 'Sent / Out for Verification' | 'Received & Verified' | 'Pending Review' | 'No Recipient Details Available' | 'Completed / Executed Affidavit';
    fileId?: string;
    notes?: string;
}

export interface ClientProgramProfile {
    id: string;
    clientFileNumber: string;
    clientId: string; 
    clientName: string;
    email?: string;
    phone?: string;
    programId: string;
    programName?: string;
    status: ParticipationStatus;
    profileStatus?: ClientProfileStatus;
    certificationDate?: string;
    certificationExpirationDate?: string;
    certificationType?: 'Annual' | 'Interim' | 'Change' | 'As Needed' | string;
    notes?: string;
    signatureDataUrl?: string;
    allFormsSigned?: boolean;
    needsClientSignature?: boolean;
    submittedViaExternalLink?: boolean;
    submittedAt?: string;
    submittedToCompliance?: boolean;
    submittedToComplianceAt?: string;
    submittedToComplianceBy?: string;
    reviewedByAgentName?: string;
    reviewedByAgentEmpId?: string;
    reviewedByAgentEmail?: string;
    reviewStartedAt?: string;
    cancelledAt?: string;
    cancelledByAgentName?: string;
    cancelledByAgentEmpId?: string;
    cancelledByAgentEmail?: string;
    cancellationReason?: string;
    documents: {
        app: boolean;
        tic: boolean;
        qualificationDocs: boolean;
        consentToRelease: boolean;
        programGuidelines: boolean;
        acceptanceOfProgramRules?: boolean;
        creditCheckVerification?: boolean;
        allDocsSignedByClient?: boolean;
        customChecklistDocs?: Record<string, { checked: boolean; fileId?: string; required?: boolean; title?: string }>;
        
        applicationId?: string;
        ticId?: string;
        consentId?: string;
        qualificationDocsId?: string;
        programGuidelinesId?: string;
        acceptanceOfProgramRulesId?: string;
        creditCheckVerificationId?: string;
        incomeId?: string;
        agencyReferralId?: string;
        otherDocumentIds?: string[];
    };
    ticData?: any; 
    creditCheck?: CreditCheckRecord;
    verificationTrackers?: VerificationTracker[];
    submitterInfo?: SubmitterInfo;
    employmentInfo?: EmploymentDisclosureInfo;
    tosAgreement?: TosAgreementInfo;
    certificationChecklist?: CertificationChecklistItem[];
    customChecklistItems?: CustomComplianceChecklistTemplate[];
    generatedAttachments?: GeneratedAttachmentDoc[];
    combinedPacketFileId?: string;
    documentSignatures?: Record<string, string>;
    documentSignatureDates?: Record<string, string>;
    complianceReviewMarginChecklist?: ComplianceMarginChecklistItem[];
    complianceReviewDocumentNotes?: Record<string, ComplianceMarginDocNote>;
    complianceReviewNotes?: string;
    complianceReviewedAt?: string;
    complianceReviewedBy?: string;
    complianceCorrectionItems?: CorrectionItem[];
    complianceCorrectionNotes?: string;
    portalAccessEnabled?: boolean;
    portalPasswordSet?: boolean;
    portalLastLoginAt?: string;
}


export interface ClientDocument {
    id: string;
    type: string;
    status: 'Pending' | 'Approved' | 'Rejected' | string;
    uploadDate: string;
    fileUrl?: string;
    fileName?: string;
}

export interface ClientCmsRecord {
    id: string;
    clientId: number;
    status: string;
    programParticipationType: string;
    annualCertificationDate: string;
    notes: string;
    documents: ClientDocument[];
}

export interface ComplianceBinItem {
    id: string;
    clientName: string;
    submissionDate: string;
    status: string;
    packetData: any;
}
