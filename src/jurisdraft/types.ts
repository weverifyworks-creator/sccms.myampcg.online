
export type DraftingMode = 'MOTION' | 'BUSINESS';

export interface CaseDetails {
  courtName: string;
  caseNumber: string;
  plaintiff: string;
  defendant: string;
  jurisdiction: string;
}

export interface MotionRequest {
  motionType: string;
  designation: string;
  legalBasis: string;
  facts: string;
  requestedRelief: string;
  includeResearch: boolean;
  affidavitResponse: string;
  notaryType: 'None' | 'Acknowledgement' | 'Jurat' | 'Self Certification';
  attachedDocuments?: Array<{
    base64Data: string;
    mimeType: string;
    name: string;
  }>;
}

export interface BusinessFormationRequest {
  entityType: string;
  companyName: string;
  formationState: string;
  registeredAgent: string;
  businessPurpose: string;
  managementType: string;
  shareDetails?: string;
  directors?: string;
  includeResearch: boolean;
}

export interface DraftedMotion {
  id: string;
  timestamp: number;
  content: string;
  type: string;
  designation?: string;
  notaryType?: 'None' | 'Acknowledgement' | 'Jurat' | 'Self Certification';
  sources?: Array<{
    web: {
      uri: string;
      title: string;
    }
  }>;
}
