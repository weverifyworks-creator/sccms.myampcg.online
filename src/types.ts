export type PostStatus = 'draft' | 'published';

export interface Post {
  id: string;
  title: string;
  content: string;
  status: PostStatus;
  lastModified: number;
}

export type ComplianceStatus = 'Compliant' | 'In Review' | 'Non-Compliant' | 'Pending';

export type ComplianceDocStatus = 'verified' | 'submitted' | 'pending' | 'missing' | 'rejected' | 'expired';

export interface RequiredDocument {
  id: string;
  type: 'TIC' | 'W-9' | 'INCOME_VERIF' | 'GOV_ID' | 'LEASE' | 'OTHER';
  name: string;
  status: ComplianceDocStatus;
  uploadedAt?: string;
  verifiedAt?: string;
  expiresAt?: string;
  notes?: string;
  fileSize?: string;
}

export interface VerificationResult {
  verifiedAt: string;
  status: 'passed' | 'failed' | 'flagged';
  details: string;
  referenceId: string;
}

export interface Client {
  id: string;
  firstName: string;
  lastName: string;
  ssnLast4: string;
  dob: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  householdSize: number;
  annualIncome: number;
  status: 'pending' | 'approved' | 'needs_review' | 'denied' | 'over income' | 'over_income';
  createdAt: string;
  program?: string;
  programs?: string[];
  unitNumber?: string;
  samVerification?: VerificationResult;
  hudVerification?: VerificationResult;
  // Regulatory document tracking (TIC, W-9, etc.)
  ticStatus: ComplianceDocStatus;
  w9Status: ComplianceDocStatus;
  documents?: RequiredDocument[];
  complianceNotes?: string;
  ticCertification?: TicCertificationData;
  generatedChecklistItems?: any[];
  submittedToComplianceAt?: string;
  complianceSubmissionNotes?: string;
  participationStatus?: 'Active' | 'Pending Review' | 'In Grace Period' | 'Terminated' | 'Recertification Due';
  participationRate?: number;
}

export interface TicCertificationData {
  certifiedAt: string;
  effectiveDate: string;
  householdSize: number;
  totalAnnualIncome: number;
  lihtcIncomeLimit: number;
  amiLevel: string; // e.g. "50% AMI", "60% AMI"
  isOverIncome: boolean;
  variance: number;
  comparisonRule: 'income_less_than_limit' | 'income_exceeds_limit';
  fileReviewCompleted: boolean;
  programs?: string[];
  fileReviewItems: {
    id: string;
    label: string;
    category: string;
    passed: boolean;
    required: boolean;
    notes?: string;
    generatedDate?: string;
    isGenerated?: boolean;
    fileBlobUrl?: string;
  }[];
  programStatus: 'over income' | 'approved' | 'needs_review' | 'denied';
  auditorName: string;
  certificationNumber: string;
}

export interface SubsidyDocument {
  id: string;
  name: string;
  status: 'Approved' | 'Submitted' | 'Missing' | 'Rejected';
  uploadedAt?: string;
}

export interface SubsidyActivity {
  id: string;
  date: string;
  action: string;
  actor: string;
}

export interface Subsidy {
  id: string;
  name: string;
  recipient: string;
  amount: number;
  awardedDate: string;
  deadline: string;
  status: ComplianceStatus;
  riskLevel: 'Low' | 'Medium' | 'High';
  documents: SubsidyDocument[];
  recentActivity: SubsidyActivity[];
  ticStatus?: ComplianceDocStatus;
  w9Status?: ComplianceDocStatus;
}

export interface SAMEntity {
  name: string;
  uei?: string;
  status: string;
  exclusionStatus?: string;
  classification?: string;
  activationDate?: string;
  expirationDate?: string;
  address?: {
    city?: string;
    stateOrProvinceCode?: string;
    zipCode?: string;
  };
}

export interface DocumentStats {
  total: number;
  verified: number;
  submitted: number;
  pending: number;
  missing: number;
  rejected: number;
  complianceRate: number;
}

export interface ComplianceReadinessMetrics {
  overallScore: number;
  readinessTier: 'Audit-Ready' | 'Moderate Readiness' | 'Action Required';
  tierColor: 'emerald' | 'amber' | 'rose';
  ticStats: DocumentStats;
  w9Stats: DocumentStats;
  totalClients: number;
  fullyCompliantCount: number;
  actionRequiredCount: number;
}

