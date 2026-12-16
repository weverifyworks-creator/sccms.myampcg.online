import { jsPDF } from 'jspdf';
import { Folder, ManagedFile } from '../types';

export const HANDBOOKS_FOLDER_ID = 'folder-handbooks-policies-manuals';

export const DESIGNATED_HANDBOOKS_FOLDER: Folder = {
  id: HANDBOOKS_FOLDER_ID,
  name: 'Handbooks, Policies & Manuals',
  parentId: null,
};

/**
 * Utility to generate a formatted PDF data URI using jsPDF
 */
function createPdfDocument(title: string, sections: { heading?: string; paragraphs: string[] }[]): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  let y = 22;

  // Header Banner
  doc.setFillColor(30, 41, 59); // Slate 800
  doc.rect(0, 0, pageWidth, 12, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('AMPCG COMPLIANCE MANAGEMENT SYSTEM • OFFICIAL DOCUMENTATION', margin, 8);

  // Document Title
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  const splitTitle = doc.splitTextToSize(title, contentWidth);
  doc.text(splitTitle, margin, y);
  y += splitTitle.length * 7 + 4;

  // Metadata Subtitle
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(`Official Reference Document • Version: 11.46 • Published: ${new Date().toLocaleDateString()} • ampcg.online/slm`, margin, y);
  y += 6;

  // Divider line
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  // Render Sections
  sections.forEach((section) => {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }

    if (section.heading) {
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 58, 138); // Blue 900
      doc.text(section.heading, margin, y);
      y += 6;
    }

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);

    section.paragraphs.forEach((p) => {
      const lines = doc.splitTextToSize(p, contentWidth);
      if (y + lines.length * 4.5 > 275) {
        doc.addPage();
        y = 20;
      }
      doc.text(lines, margin, y);
      y += lines.length * 4.5 + 3.5;
    });

    y += 3;
  });

  // Footer on current page
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text('Confidential & Proprietary • AMPCG Foundation of Companies & WeVerify.Works Compliance Division', margin, 287);

  return doc.output('datauristring');
}

/**
 * Returns the default array of auto-included compliance documents
 */
export function getAutoIncludedComplianceFiles(): ManagedFile[] {
  // 1. WeVerify.Works Authentication & Verification Protocol (from video)
  const weVerifyPdfUri = createPdfDocument(
    'WeVerify.Works - Authentication & Verification Protocol Guide',
    [
      {
        heading: '1. Overview & Operational Scope',
        paragraphs: [
          'WeVerify.Works provides certified identity verification, income qualification, and employment validation for federal housing subsidy programs, LIHTC compliance initiatives, and credit-based funding projects.',
          'All authorized caseworkers, property managers, and compliance reviewers must strictly follow the three-step verification workflow described below.',
        ],
      },
      {
        heading: '2. Step-by-Step Verification Workflow',
        paragraphs: [
          'Step 1: Account Registration & Agency Credentials',
          'Visit weverify.works to establish and verify your agency account credentials. Complete two-factor authentication and verify your assigned supervisor code.',
          'Step 2: Submit Applicant Details & Select Verification Type',
          'Access the secure submission module to input applicant biographical information. Select the appropriate verification package:',
          '  • Employment Verification (EV-300): Current employer confirmation, paystubs, YTD earnings.',
          '  • Income & Benefit Verification (IBV-410): Social Security, TANF, child support, pension records.',
          '  • Complete Info Verification Report (IVR-800): Comprehensive cross-match with HUD 4350.3 standards.',
          '  • Zero-Income / Under $5,000 Asset Sworn Affidavit: Required for unbanked or no-income households.',
          'Step 3: Receive Certified Verification Report via Email & Dashboard',
          'Upon processing completion, receive the digitally sealed verification certificate directly to your authorized email address and synchronized in the AMPCG CMS dashboard.',
        ],
      },
      {
        heading: '3. Technical Support & Helpdesk Contacts',
        paragraphs: [
          'For technical inquiries, applicant escalation, or credential resets:',
          '• Helpdesk Portal: https://helpdesk.weverify.works',
          '• Support Email: helpdesk@myampcg.online',
          '• Central Administrative Helpdesk: http://www.ampcgllp.com/helpdesk',
          '• Telephone Assistance: (800) 813-1994',
        ],
      },
    ]
  );

  // 2. AMPCG Employee & Agent Operating Handbook
  const handbookPdfUri = createPdfDocument(
    'AMPCG Employee & Agent Operating Handbook',
    [
      {
        heading: '1. Mission, Ethics & Standards of Conduct',
        paragraphs: [
          'Advancing through Empowerment & Community Growth. AMPCG Foundation of Companies is committed to delivering transparent, dignified, and compliant housing assistance and administrative management services.',
          'All agents and staff are held to the highest standard of fiduciary responsibility, privacy protection, and ethical professionalism in dealing with participants and client files.',
        ],
      },
      {
        heading: '2. Agent Daily Operations & Accountability',
        paragraphs: [
          '• Time Clock & Shift Tracking: Agents must clock in and clock out utilizing the integrated Time Clock Widget on every operational shift.',
          '• Daily Work Log Documentation: Every client interaction, phone consultation, or application submission must be logged with accurate notes and timestamps.',
          '• W-9 & Contractor Information: All independent contractors must maintain up-to-date W-9 documentation and commission routing information in the portal.',
        ],
      },
      {
        heading: '3. Data Security & Mandatory Auto-Timeout',
        paragraphs: [
          '• 15-Minute Inactivity Auto-Lock: In accordance with regulatory security policies, terminals automatically lock after 15 minutes of inactivity. Agents must acknowledge privacy terms upon unlocking.',
          '• Two-Factor Authentication (2FA): Mandatory on all login sessions. Session bypass and device skipping are strictly prohibited.',
          '• Software Licensing Validation: Software is licensed under the Enterprise SLM framework. Verify status at ampcg.online/slm.',
        ],
      },
    ]
  );

  // 3. HUD Handbook 4350.3 REV-1 & LIHTC Compliance Manual
  const lihtcPdfUri = createPdfDocument(
    'HUD Handbook 4350.3 REV-1 & LIHTC Compliance Manual',
    [
      {
        heading: '1. Purpose & Regulatory Foundation',
        paragraphs: [
          'This manual outlines occupancy requirements of subsidized multifamily housing programs under Section 42 of the Internal Revenue Code and HUD Handbook 4350.3 REV-1.',
          'Covers Tenant Income Certification (TIC) execution, annual recertification standards, and compliance audits.',
        ],
      },
      {
        heading: '2. HOTMA Regulatory Guidelines & Asset Thresholds',
        paragraphs: [
          '• Asset Threshold: When total household cash value of assets is $50,000 or less, tenant self-certification is permitted on Form HUD-52683 / TIC.',
          '• Passbook Savings Rate: For total household assets exceeding $50,000, impute asset income utilizing the current published HUD passbook savings rate.',
          '• Interim Recertification Threshold: Mandatory when a household experiences an adjusted income increase or decrease exceeding 10%.',
        ],
      },
      {
        heading: '3. Student Status & Household Eligibility Exemptions',
        paragraphs: [
          'Full-time student households are ineligible unless meeting statutory exceptions: married filing joint return, single parent with dependent children, receiving TANF, enrolled in JTPA/WIOA, or formerly in foster care.',
        ],
      },
    ]
  );

  // 4. SAM.gov Federal Entity & FSS Program Participation Manual
  const samGovPdfUri = createPdfDocument(
    'SAM.gov Federal Entity & FSS Housing Assistance Program Manual',
    [
      {
        heading: '1. Federal Registration & Corporate Credentials',
        paragraphs: [
          '• Legal Business Name: AMPCSG & COMMUNITY DEVELOPMENT PARTNERS',
          '• Unique Entity Identifier (UEI): PQ4WFJBG3KG4',
          '• Taxpayer Identification (IRS EIN): 33-2945340',
          '• State of Texas Corporate Filing: #805846469 (Domestic Nonprofit Corporation)',
          '• Principal Address: 4900 Loop Central Dr, Houston, TX 77081-2210',
          '• SAM.gov Status: Active Entity Assigned • Direct Federal Grants & Awards Eligible',
        ],
      },
      {
        heading: '2. Housing Assistance Payment (HAP) Program Execution',
        paragraphs: [
          'Covers Standard Operating Procedures for Section 8 Family Self-Sufficiency (FSS) escrow tracking, Form HUD-52491.3 execution, and landlord payment disbursements.',
          'HUD Office of Housing Counseling (OHC) compliance verified under Survey #8550.',
        ],
      },
    ]
  );

  // 5. Remote Online Notarization (RON) & CSA Policy Agreement
  const ronPdfUri = createPdfDocument(
    'Remote Online Notarization (RON) & CSA Policy Agreement',
    [
      {
        heading: '1. Notarial Commission & Credential Verification',
        paragraphs: [
          'Governs remote online notarization performed via Proof® (formerly Notarize) and state-approved audio-visual platforms.',
          '• Commission Jurisdiction: State of Texas Notary Public (Commission ID #133045738).',
          '• Mandatory Credential Analysis: All signers must undergo dynamic knowledge-based authentication (KBA) and biometric credential analysis.',
        ],
      },
      {
        heading: '2. Electronic Signatures & Document Stamping',
        paragraphs: [
          'Digital notarial seals applied through the portal adhere to the Uniform Electronic Transactions Act (UETA) and Electronic Signatures in Global and National Commerce Act (E-SIGN).',
          'All stamped PDF records are retained in the tamper-evident archive with full audit trail metadata.',
        ],
      },
    ]
  );

  // 6. Data Privacy & Sensitive Content Security Protocol
  const privacyPdfUri = createPdfDocument(
    'Data Privacy, Confidentiality & Sensitive Content Security Protocol',
    [
      {
        heading: '1. Legal & Regulatory Privacy Mandate',
        paragraphs: [
          'All records stored within the AMPCG Administrative & Compliance Portal—including social security numbers, birth dates, tax returns, tenant certifications, and financial affidavits—are strictly confidential under the Privacy Act of 1974 (5 U.S.C. 552a) and Fair Housing Act regulations.',
        ],
      },
      {
        heading: '2. Authorized Participant Verification Standard',
        paragraphs: [
          'Access is restricted exclusively to authorized personnel who have completed background vetting and acknowledged privacy obligations.',
          'Upon unlocking any terminal, the operator must confirm their authorized status. Unauthorized access or data exfiltration will result in immediate termination and civil/criminal referral under 18 U.S.C. § 1030.',
        ],
      },
      {
        heading: '3. Inactivity Timeout & Licensing Validation',
        paragraphs: [
          'Active sessions automatically lock after 15 minutes of inactivity.',
          'Software license integrity is continually monitored under Enterprise SLM Protocol. Validations may be verified at ampcg.online/slm.',
        ],
      },
    ]
  );

  return [
    {
      id: 'doc-weverify-verification-guide',
      name: 'WeVerify.Works - Authentication & Verification Guide.pdf',
      type: 'application/pdf',
      size: 14250,
      content: weVerifyPdfUri,
      parentId: HANDBOOKS_FOLDER_ID,
      isPublic: true,
    },
    {
      id: 'doc-ampcg-agent-handbook',
      name: 'AMPCG Employee & Agent Operating Handbook.pdf',
      type: 'application/pdf',
      size: 15800,
      content: handbookPdfUri,
      parentId: HANDBOOKS_FOLDER_ID,
      isPublic: false,
    },
    {
      id: 'doc-hud-4350-lihtc-manual',
      name: 'HUD Handbook 4350.3 REV-1 & LIHTC Compliance Manual.pdf',
      type: 'application/pdf',
      size: 17200,
      content: lihtcPdfUri,
      parentId: HANDBOOKS_FOLDER_ID,
      isPublic: false,
    },
    {
      id: 'doc-samgov-fss-manual',
      name: 'SAM.gov Federal Entity & FSS Program Participation Manual.pdf',
      type: 'application/pdf',
      size: 16400,
      content: samGovPdfUri,
      parentId: HANDBOOKS_FOLDER_ID,
      isPublic: false,
    },
    {
      id: 'doc-ron-csa-manual',
      name: 'Remote Online Notarization (RON) & CSA Policy Agreement.pdf',
      type: 'application/pdf',
      size: 15100,
      content: ronPdfUri,
      parentId: HANDBOOKS_FOLDER_ID,
      isPublic: false,
    },
    {
      id: 'doc-privacy-security-protocol',
      name: 'Privacy, Confidentiality & Sensitive Content Security Protocol.pdf',
      type: 'application/pdf',
      size: 14900,
      content: privacyPdfUri,
      parentId: HANDBOOKS_FOLDER_ID,
      isPublic: false,
    },
  ];
}
