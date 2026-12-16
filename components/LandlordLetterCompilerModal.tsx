import React, { useState, useMemo } from 'react';
const headerLogo = '/header_logo.png';

const foundationLogo = '/ampcgfoundationlogo.png';

interface LandlordLetterCompilerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendEmail: (toEmail: string, clientName: string, subject: string, body: string) => void;
  onOpenAgencyProof?: () => void;
  initialClientName?: string;
  initialClientEmail?: string;
}

export const LandlordLetterCompilerModal: React.FC<LandlordLetterCompilerModalProps> = ({
  isOpen,
  onClose,
  onSendEmail,
  onOpenAgencyProof,
  initialClientName = '',
  initialClientEmail = '',
}) => {
  // Form State
  const [clientName, setClientName] = useState(initialClientName || 'Jane Doe');
  const [clientFileNo, setClientFileNo] = useState(`CF-${Math.floor(100000 + Math.random() * 900000)}`);
  const [landlordName, setLandlordName] = useState('Acme Property Management LLC');
  const [landlordRep, setLandlordRep] = useState('Property Manager / Leasing Office');
  const [landlordEmail, setLandlordEmail] = useState('leasing@propertymanagement.example.com');
  const [propertyAddress, setPropertyAddress] = useState('1234 Prosperity Way, Apt 204, Houston, TX 77002');
  
  // Financial & Subsidy
  const [monthlyRent, setMonthlyRent] = useState('1,450.00');
  const [subsidyAmount, setSubsidyAmount] = useState('1,150.00');
  const [tenantPortion, setTenantPortion] = useState('300.00');
  const [securityDeposit, setSecurityDeposit] = useState('1,450.00');
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split('T')[0]);
  const [programName, setProgramName] = useState('Family Self-Sufficiency (FSS) Housing Assistance Program');
  
  // Case Officer
  const [agentName, setAgentName] = useState('A.M.L. Penn');
  const [agentEmpId, setAgentEmpId] = useState('ADMIN-01');
  const [complianceEmail, setComplianceEmail] = useState('helpdesk@myampcg.online');
  const [specialNotes, setSpecialNotes] = useState('Move-in funds (Full Security Deposit + 1st Month Rent) disbursed directly upon lease execution and return of Form L intent-to-lease worksheet.');

  // Proof Elements Toggles
  const [includeHqsNotice, setIncludeHqsNotice] = useState(true);
  const [includeSamGov, setIncludeSamGov] = useState(true);
  const [includeTexasSos, setIncludeTexasSos] = useState(true);
  const [includeHudOhc, setIncludeHudOhc] = useState(true);
  const [includeNotaryAffidavit, setIncludeNotaryAffidavit] = useState(true);
  const [includeW9, setIncludeW9] = useState(true);
  const [includeCoi, setIncludeCoi] = useState(true);
  const [includeFormL, setIncludeFormL] = useState(true);
  const [includeHapAgreement, setIncludeHapAgreement] = useState(true);
  const [includeHudToolkit, setIncludeHudToolkit] = useState(true);
  const [includeHopwaPacket, setIncludeHopwaPacket] = useState(true);
  const [includeOwnerOnboarding, setIncludeOwnerOnboarding] = useState(true);
  const [includeHelpdeskInfo, setIncludeHelpdeskInfo] = useState(true);

  // Copy Feedback
  const [copied, setCopied] = useState(false);

  // Compile Plain Text Body for Email or Clipboard
  const compiledPlainText = useMemo(() => {
    const lines: string[] = [];
    lines.push('======================================================================');
    lines.push('AMPCSG & COMMUNITY DEVELOPMENT PARTNERS / WEVERIFY.WORKS');
    lines.push('Housing Subsidy Compliance, Program Participation & Verification Division');
    lines.push('4900 Loop Central Dr, Houston, TX 77081-2210 • Phone: (800) 813-1994');
    lines.push('Administrative & Compliance: helpdesk@myampcg.online');
    lines.push('Direct Verification Endpoint: helpdesk@myampcg.online | www.myampcaps.com');
    lines.push('SAM.gov UEI: PQ4WFJBG3KG4 • Texas SOS Filing: #805846469 • IRS EIN: 33-2945340');
    lines.push('======================================================================\n');
    lines.push(`Date: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`);
    lines.push(`To: ${landlordName} - Attn: ${landlordRep}`);
    lines.push(`Property / Unit Address: ${propertyAddress}`);
    lines.push(`Landlord / Management Email: ${landlordEmail}\n`);
    lines.push('SUBJECT: OFFICIAL NOTICE: FAMILY SELF-SUFFICIENCY (FSS) HOUSING ASSISTANCE PROGRAM & AGENCY PARTICIPATION PROOF PACKET\n');
    lines.push('Dear (Landlord or Manager),\n');
    lines.push('This official communication details the Family Self-Sufficiency (FSS) Housing Assistance Program administered by our agency, AMPCSG & Community Development Partners.\n');
    lines.push('AGENCY POSITION & RESPONSIBILITY:\nOur agency maintains direct responsibility for qualifying program participants, monitoring, implementation, and continued sufficiency program participation. We administer direct housing stabilization, tenant support, and programmatic subsidy disbursements.\n');
    lines.push('AGENCY PARTICIPATION, SAM.GOV & HUD.GOV COMPLIANCE:\nWe as an agency participate and utilize the SAM.gov System for Award Management along with HUD.gov for compliance and HUD correspondence. Our goal in an already demanding LIHTC affordable industry is to simplify the often difficult tasks, insuring to meet set goals and milestones established for all by implementing obtainable; company wide, collective objectives.... insuring we operate with full training and knowledge of industry standards and expectation; Tenants, Landlords, and their vendors.\n');
    lines.push('If at any time during the participation of any FSS Program you may contact our helpdesk at any time by visiting http://www.ampcgllp.com/helpdesk (or Helpdesk.ampcg.online) with any questions you may have, or email helpdesk@myampcg.online.\n');
    
    // Section 1: Financial & Subsidy
    lines.push('----------------------------------------------------------------------');
    lines.push('SECTION 1: APPROVED SUBSIDY AWARD & FINANCIAL COVERAGE BREAKDOWN');
    lines.push('----------------------------------------------------------------------');
    lines.push(`• Designated Property / Unit: ${propertyAddress}`);
    lines.push(`• Contract Monthly Rent: $${monthlyRent}`);
    lines.push(`• Approved Program Subsidy (HAP) Share: $${subsidyAmount} / month`);
    lines.push(`• Tenant Responsibility Portion: $${tenantPortion} / month`);
    lines.push(`• Approved Security Deposit Voucher: $${securityDeposit}`);
    lines.push(`• Upfront Move-in Assistance: Program covers Full Security Deposit + 1st Month Rent`);
    lines.push(`• Effective Lease / Move-in Date: ${effectiveDate}`);
    lines.push('• Term Structure: Mandatory 12-Month Lease (Up to 6 Months of Subsidy Assistance, subject to monthly as-needed recertification milestones)\n');

    // Section 2: HQS Notice
    if (includeHqsNotice) {
      lines.push('----------------------------------------------------------------------');
      lines.push('SECTION 2: HOUSING QUALITY STANDARDS (HQS) NOTICE');
      lines.push('----------------------------------------------------------------------');
      lines.push('Please note: For programs such as this, HUD expects Housing Quality Standards (HQS) to be considered. In SOME instances, a Housing Quality Standards (HQS) Inspection may be required prior to or concurrent with tenant occupancy. Properties must satisfy baseline safety, sanitation, and structural habitability requirements (24 CFR § 982.401).\n');
    }

    // Section 3: Federal Credentials
    if (includeSamGov || includeTexasSos) {
      lines.push('----------------------------------------------------------------------');
      lines.push('SECTION 3: SYSTEM FOR AWARD MANAGEMENT (SAM.GOV) & JURISDICTIONAL REGISTRATION');
      lines.push('----------------------------------------------------------------------');
      if (includeSamGov) {
        lines.push('• SAM.gov Federal Entity Name: AMPCSG & COMMUNITY DEVELOPMENT PARTNERS');
        lines.push('• Unique Entity Identifier (UEI): PQ4WFJBG3KG4');
        lines.push('• IRS Employer Identification Number (EIN): 33-2945340');
        lines.push('• Physical Registration Address: 4900 Loop Central Dr, Houston, TX 77081-2210 USA');
        lines.push('• Federal Award Status: Active Entity Assigned (Direct Federal Grants & Awards Eligible)');
      }
      if (includeTexasSos) {
        lines.push('• State of Texas Corporate Filing: Texas Secretary of State #805846469 (Domestic Nonprofit Corporation, Effective Jan 7, 2025, Austin, TX TID: 10306)');
      }
      lines.push('');
    }

    // Section 4: Statutory Authority
    if (includeHudOhc) {
      lines.push('----------------------------------------------------------------------');
      lines.push('SECTION 4: STATUTORY AUTHORITY, HUD OHC & SECTION 8 MIS PROTOCOLS');
      lines.push('----------------------------------------------------------------------');
      lines.push('• HUD Office of Housing Counseling (OHC): Survey Report #8550 (Government Entity Status Confirmed: "Can apply", AFFH Compliant, Certified Staff)');
      lines.push('• Agency CMS & HCS Interface: housing.counseling@hud.gov | helpdesk@myampcg.online');
      lines.push('• Section 8 MIS Protocols: Form HUD-52491.3 (Statewide Increment), Form HUD-52683, Form HUD-52491.7 Reviews');
      lines.push('• Programmatic Alignment: HUD Handbook 4050.5 REV-1 & DSHS HOPWA Guidelines (24 CFR Part 574)');
      lines.push('• Client Counseling & Disclosure: Compliant under HUD Handbook 7610.1 Rev 5\n');
    }

    // Section 5: Sworn Notary Affidavit
    if (includeNotaryAffidavit) {
      lines.push('----------------------------------------------------------------------');
      lines.push('SECTION 5: SWORN AFFIDAVIT OF OWNER / OWNER\'S REPRESENTATIVE AUTHORITY');
      lines.push('----------------------------------------------------------------------');
      lines.push('• Authorized Agent / Affiant: AML Penn ("Affiant")');
      lines.push('• Assessor Parcel Identification: Parcel #114429.000.0006');
      lines.push('• Texas Notary Public Acknowledgement: Lisa Nicole Viser (Texas Notary ID #133045738, Harris County, TX)');
      lines.push('• Notarization Platform: Proof Platform (Electronic Online Notarization, verifiably executed & recorded)\n');
    }

    // Section 6: Vendor Matrix
    const docs: string[] = [];
    if (includeW9) docs.push('1. IRS Form W-9: Signed & dated certification matching Tax ID EIN 33-2945340');
    if (includeCoi) docs.push('2. Certificate of Liability Insurance (COI) / Acord 25: $1,000,000 General Liability minimum naming Property Owner & WeVerify.Works as Additional Insured');
    if (includeNotaryAffidavit) docs.push('3. Sworn Affidavit of Owner / Owner Rep Authorization: Matching Parcel #114429.000.0006');
    if (includeFormL) docs.push('4. Form L (PHP Intent to Lease Worksheet & Move-in Payment Voucher): Move-in cost breakdown & direct disbursement voucher');
    if (includeHapAgreement) docs.push('5. Housing Assistance Payment (HAP) Program Agreement & Lease Addendum: Federal compliance terms & rent schedule');
    if (includeHudToolkit) docs.push('6. HUD Client Disclosure Toolkit Acknowledgment: Compliant under Handbook 7610.1 Rev 5');
    if (includeHopwaPacket) docs.push('7. DSHS HOPWA Program Packet (Forms A-G): Forms A (Income), B (Residency), C (Worksheet), D (Agreement), G (Habitability)');

    if (docs.length > 0) {
      lines.push('----------------------------------------------------------------------');
      lines.push('SECTION 6: OWNER\'S REPRESENTATIVE & VENDOR REQUIREMENTS CHECKLIST MATRIX');
      lines.push('----------------------------------------------------------------------');
      docs.forEach(d => lines.push(`• ${d}`));
      lines.push('Clarification Notice: Modifying the Edit Name Field in the portal modifies ONLY the index name for tracking — it does not alter the legal content of any document.\n');
    }

    // Section 7: Owner Onboarding Steps
    if (includeOwnerOnboarding) {
      lines.push('----------------------------------------------------------------------');
      lines.push('SECTION 7: REQUIRED OWNER ONBOARDING STEPS (IMMEDIATE ACTION)');
      lines.push('----------------------------------------------------------------------');
      lines.push('To expedite disbursement of the Full Security Deposit and 1st Month\'s Rent, please provide:');
      lines.push('1. Copy of the Unsigned Lease Agreement displaying 12-month lease terms and rental rates.');
      lines.push('2. Completed & Signed Form L (PHP Intent to Lease Worksheet & Move-in Voucher).');
      lines.push('3. Completed Landlord W-9 Form & Direct Deposit / ACH Authorization Form.');
      lines.push('4. Proof of Ownership or Legal Management Authority (Recorded Deed, Tax Statement, or Property Management Agreement).\n');
    }

    // Section 8: Helpdesk & Verification Endpoints
    if (includeHelpdeskInfo) {
      lines.push('----------------------------------------------------------------------');
      lines.push('SECTION 8: DEDICATED HELPDESK, VERIFICATION PORTAL & CONTACT DIRECTORY');
      lines.push('----------------------------------------------------------------------');
      lines.push('• Direct Verification Upload Target (Email): helpdesk@myampcg.online');
      lines.push('  (Accepted Formats: PDF, DOC, DOCX, PNG, JPG, XLSX up to 25MB. Files automatically register into our Managed Files & Compliance Workflow Inbox).');
      lines.push('• Shareable Online Document Upload Portal:');
      lines.push('  https://weverify.works/upload-verification?recipient=helpdesk@myampcg.online&agency=AMPCG&ref=WV-AGENCY-PROOF');
      lines.push('• Digital Landlord Helpdesk & Portal: http://www.ampcgllp.com/helpdesk | Helpdesk.ampcg.online | www.myampcaps.com');
      lines.push(`• Administrative & Compliance Division: ${complianceEmail}`);
      lines.push('• Billing & Direct Deposit Inquiries: helpdesk@myampcg.online');
      lines.push('• Agency Toll-Free Hotline: (800) 813-1994\n');
    }

    if (specialNotes.trim()) {
      lines.push('----------------------------------------------------------------------');
      lines.push('SPECIAL DISBURSEMENT INSTRUCTIONS / CASE NOTES:');
      lines.push('----------------------------------------------------------------------');
      lines.push(`${specialNotes}\n`);
    }

    // Section 9: Signatures & Compliance Seal
    lines.push('----------------------------------------------------------------------');
    lines.push('SECTION 9: SIGNATURES & OFFICIAL COMPLIANCE CERTIFICATION');
    lines.push('----------------------------------------------------------------------');
    lines.push('Landlord / Property Representative: _______________________ Date: _________\n');
    lines.push('Compliance Officer:');
    lines.push(`${agentName} (Employee ID: ${agentEmpId})`);
    lines.push('Compliance Division & Housing Operations Specialist');
    lines.push('AMPCSG & Community Development Partners / WeVerify.Works');
    lines.push(`Direct Email: ${complianceEmail} • Phone: (800) 813-1994\n`);
    lines.push('[★ OFFICIAL COMPLIANCE SEAL ★]');
    lines.push('SAM.GOV UEI: PQ4WFJBG3KG4 • TEXAS SOS #805846469 • IRS EIN: 33-2945340');

    return lines.join('\n');
  }, [
    landlordName, landlordRep, landlordEmail, propertyAddress,
    monthlyRent, subsidyAmount, tenantPortion, securityDeposit, effectiveDate, programName,
    agentName, agentEmpId, complianceEmail, specialNotes,
    includeHqsNotice, includeSamGov, includeTexasSos, includeHudOhc, includeNotaryAffidavit,
    includeW9, includeCoi, includeFormL, includeHapAgreement, includeHudToolkit,
    includeHopwaPacket, includeOwnerOnboarding, includeHelpdeskInfo
  ]);

  const emailSubject = 'Official Notice: Family Self-Sufficiency (FSS) Housing Assistance Program & Landlord Compliance Packet';

  const handleCopy = () => {
    navigator.clipboard.writeText(compiledPlainText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.print();
      return;
    }
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Landlord Letter - Family Self-Sufficiency (FSS) Housing Assistance Program</title>
          <style>
            @page { size: letter; margin: 0.5in; }
            body { font-family: 'Times New Roman', serif; color: #0f172a; line-height: 1.45; font-size: 10pt; }
            h1 { font-size: 14pt; margin: 0; text-transform: uppercase; color: #1e1b4b; font-family: Arial, sans-serif; font-weight: 900; }
            h2 { font-size: 10.5pt; margin: 2px 0 0 0; color: #3730a3; font-family: Arial, sans-serif; font-weight: bold; }
            .header-table { width: 100%; border-bottom: 2px solid #1e1b4b; padding-bottom: 8px; margin-bottom: 12px; }
            .meta-box { background: #f8fafc; border: 1px solid #cbd5e1; padding: 8px 10px; margin: 10px 0; border-radius: 4px; }
            .meta-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; font-size: 9.5pt; }
            .badge { display: inline-block; padding: 2px 6px; background: #e0e7ff; color: #1e1b4b; font-weight: bold; border-radius: 3px; font-size: 8.5pt; font-family: Arial, sans-serif; }
            .proof-table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 9pt; }
            .proof-table th, .proof-table td { border: 1px solid #cbd5e1; padding: 4px 6px; text-align: left; }
            .proof-table th { background: #f1f5f9; font-weight: bold; font-family: Arial, sans-serif; }
            .notice-box { background: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #d97706; padding: 6px 10px; font-size: 9pt; margin: 8px 0; }
            .helpdesk-box { background: #eff6ff; border: 1px solid #bfdbfe; border-left: 4px solid #2563eb; padding: 8px 10px; font-size: 9pt; margin: 8px 0; }
            .section-header { font-family: Arial, sans-serif; font-weight: bold; font-size: 9.5pt; color: #1e1b4b; text-transform: uppercase; border-bottom: 1px solid #e2e8f0; padding-bottom: 2px; margin: 10px 0 4px 0; }
            .signature-block { margin-top: 18px; padding-top: 10px; border-top: 1px solid #cbd5e1; font-family: Arial, sans-serif; }
            .seal-stamp { border: 2px dashed #3730a3; padding: 6px 10px; display: inline-block; font-size: 8pt; color: #1e1b4b; text-align: center; }
          </style>
        </head>
        <body>
          <table class="header-table">
            <tr>
              <td style="width: 140px; vertical-align: top; padding-right: 14px;">
                <img src="${foundationLogo}" alt="AMPCG Logo" style="width: 130px; height: auto; display: block;" onerror="this.src='/ampcgfoundationlogo.png'" />
              </td>
              <td style="vertical-align: top;">
                <h1>AMPCSG & COMMUNITY DEVELOPMENT PARTNERS</h1>
                <h2>HOUSING SUBSIDY COMPLIANCE, PARTICIPATION & VERIFICATION DIVISION</h2>
                <div style="font-size: 8.5pt; color: #475569; margin-top: 3px; font-family: Arial, sans-serif;">
                  4900 Loop Central Dr, Houston, TX 77081-2210 • Phone: (800) 813-1994<br/>
                  SAM.gov UEI: <strong>PQ4WFJBG3KG4</strong> • Texas SOS Filing: <strong>#805846469</strong> • IRS EIN: <strong>33-2945340</strong><br/>
                  Admin & Compliance: <strong>${complianceEmail}</strong>
                </div>
              </td>
              <td style="text-align: right; vertical-align: top; font-size: 9pt; font-family: Arial, sans-serif;">
                <div class="badge">OFFICIAL NOTICE OF PROGRAM COMPLIANCE PACKET</div>
                <div style="margin-top: 4px;">Date: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
                <div style="font-family: monospace; font-weight: bold; color: #3730a3;">REF: WV-AGENCY-PROOF</div>
              </td>
            </tr>
          </table>

          <div style="font-size: 9.5pt; margin-bottom: 10px; font-family: Arial, sans-serif;">
            <strong>TO:</strong> ${landlordName} • <strong>ATTN:</strong> ${landlordRep}<br/>
            <strong>PROPERTY:</strong> ${propertyAddress} • <strong>EMAIL:</strong> ${landlordEmail}
          </div>

          <div style="font-weight: bold; font-family: Arial, sans-serif; margin-bottom: 8px; font-size: 10pt; color: #1e1b4b;">
            SUBJECT: OFFICIAL NOTICE: FAMILY SELF-SUFFICIENCY (FSS) HOUSING ASSISTANCE PROGRAM & AGENCY PARTICIPATION PROOF PACKET
          </div>

          <p style="margin: 4px 0 8px 0; font-weight: bold;">
            Dear (Landlord or Manager),
          </p>
          <p style="margin: 4px 0 8px 0; text-align: justify;">
            This official notification details the <strong>Family Self-Sufficiency (FSS) Housing Assistance Program</strong> administered by our agency, AMPCSG & Community Development Partners.
          </p>
          <p style="margin: 4px 0 8px 0; text-align: justify;">
            <strong>Agency Position & Responsibility:</strong> Our agency maintains direct responsibility for qualifying program participants, monitoring, implementation, and continued sufficiency program participation. We administer direct housing stabilization, tenant support, and programmatic subsidy disbursements under federal and state standards.
          </p>
          <p style="margin: 4px 0 8px 0; text-align: justify;">
            <strong>Agency Participation, SAM.gov & HUD.gov Compliance:</strong> We as an agency participate and utilize the SAM.gov System for Award Management along with HUD.gov for compliance and HUD correspondence. Our goal in an already demanding LIHTC affordable industry is to simplify the often difficult tasks, insuring to meet set goals and milestones established for all by implementing obtainable; company wide, collective objectives.... insuring we operate with full training and knowledge of industry standards and expectation; Tenants, Landlords, and their vendors.
          </p>
          <p style="margin: 4px 0 8px 0; text-align: justify;">
            If at any time during the participation of any FSS Program you may contact our helpdesk at any time by visiting <a href="http://www.ampcgllp.com/helpdesk" style="color: #2563eb;">http://www.ampcgllp.com/helpdesk</a> (or Helpdesk.ampcg.online) with any questions you may have, or email <strong>helpdesk@myampcg.online</strong>.
          </p>

          <div class="section-header">1. Approved Subsidy & Financial Coverage Breakdown</div>
          <div class="meta-box">
            <div class="meta-grid">
              <div>Contract Monthly Rent: <strong>$${monthlyRent}</strong></div>
              <div>Approved Program Subsidy: <strong style="color: #15803d;">$${subsidyAmount} / mo</strong></div>
              <div>Tenant Portion: <strong>$${tenantPortion} / mo</strong></div>
              <div>Security Deposit Assistance: <strong style="color: #15803d;">$${securityDeposit}</strong></div>
              <div>1st Month Rent: <strong style="color: #15803d;">Guaranteed by Voucher</strong></div>
              <div>Effective Move-in Date: <strong>${effectiveDate}</strong></div>
            </div>
            <div style="font-size: 8.5pt; color: #475569; margin-top: 4px;">
              * Lease Structure: Mandatory 12-Month Lease Agreement (up to 6 months assistance; ongoing as-needed recertification milestones). Move-in funds (Full Security Deposit + 1st Month Rent) are paid directly upon lease execution and return of Form L.
            </div>
          </div>

          ${includeHqsNotice ? `
            <div class="notice-box">
              <strong>HOUSING QUALITY STANDARDS (HQS) NOTICE:</strong>
              Please note: For programs such as this, HUD expects Housing Quality Standards (HQS) to be considered. In SOME instances, a Housing Quality Standards (HQS) Inspection may be required prior to or concurrent with occupancy. Units must meet baseline safety, sanitation, and habitability guidelines (24 CFR § 982.401).
            </div>
          ` : ''}

          <div class="section-header">2. System for Award Management (SAM.gov) & Legal Agency Registration</div>
          <table class="proof-table">
            <tr>
              <td style="width: 25%; font-weight: bold; background: #f8fafc;">SAM.gov Federal Entity:</td>
              <td>AMPCSG & COMMUNITY DEVELOPMENT PARTNERS (Active / Eligible for Direct Federal Grants & Awards)</td>
            </tr>
            <tr>
              <td style="font-weight: bold; background: #f8fafc;">Unique Entity ID (UEI):</td>
              <td><strong style="font-family: monospace;">PQ4WFJBG3KG4</strong> | IRS Employer Identification Number (EIN): <strong style="font-family: monospace;">33-2945340</strong></td>
            </tr>
            <tr>
              <td style="font-weight: bold; background: #f8fafc;">Texas SOS Corporate Filing:</td>
              <td>#805846469 (Domestic Nonprofit Corporation, Effective Jan 7, 2025, Austin, TX TID: 10306)</td>
            </tr>
            <tr>
              <td style="font-weight: bold; background: #f8fafc;">HUD OHC & Protocols:</td>
              <td>Verified Survey #8550 | Section 8 MIS Protocols (HUD-52491.3, HUD-52683, HUD-52491.7) | HUD Handbook 4050.5 REV-1</td>
            </tr>
            <tr>
              <td style="font-weight: bold; background: #f8fafc;">Sworn Notary Affidavit:</td>
              <td>Lisa Nicole Viser (Texas Notary ID #133045738 | Harris County | Assessor Parcel #114429.000.0006)</td>
            </tr>
          </table>

          <div class="section-header">3. Owner's Representative & Vendor Requirements Checklist Matrix</div>
          <table class="proof-table">
            <thead>
              <tr>
                <th style="width: 25px;">#</th>
                <th>Enclosed Verification Proof Document</th>
                <th>Classification</th>
                <th>Standard & Validation</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>1</td><td>IRS Form W-9 (Taxpayer ID & Certification)</td><td>Mandatory</td><td>EIN 33-2945340 Verification</td></tr>
              <tr><td>2</td><td>Certificate of Liability Insurance (COI) / Acord 25</td><td>Mandatory</td><td>$1,000,000 General Liability Min naming Additional Insured</td></tr>
              <tr><td>3</td><td>Sworn Affidavit of Owner / Owner Rep Authorization</td><td>Mandatory</td><td>Texas Notary ID #133045738 • Parcel #114429.000.0006</td></tr>
              <tr><td>4</td><td>Form L: PHP Intent to Lease Worksheet & Voucher</td><td>Mandatory</td><td>Security Deposit + 1st Month Rent Direct Disbursement</td></tr>
              <tr><td>5</td><td>Housing Assistance Payment (HAP) Lease Addendum</td><td>Standard Addendum</td><td>Federal program participation terms</td></tr>
              <tr><td>6</td><td>HUD Client Disclosure Toolkit Acknowledgment</td><td>Disclosure</td><td>Handbook 7610.1 Rev 5 Fair Housing Disclosure</td></tr>
              <tr><td>7</td><td>DSHS HOPWA Program Intake Packet (Forms A-G)</td><td>Program Intake</td><td>Forms A (Income), B (Residency), C (Worksheet), D (Agreement), G (Habitability)</td></tr>
            </tbody>
          </table>

          <div class="section-header">4. Required Owner Onboarding Action Steps</div>
          <ol style="margin: 4px 0 6px 18px; padding: 0; font-size: 9pt;">
            <li><strong>Submit Unsigned Lease:</strong> Provide a copy of the unsigned lease displaying terms and monthly rent rate.</li>
            <li><strong>Complete Form L Worksheet:</strong> Execute Form L outlining payment breakdown and remittance address.</li>
            <li><strong>Landlord W-9 & Direct Deposit:</strong> Provide landlord/management W-9 and ACH Direct Deposit form for immediate payment.</li>
            <li><strong>Ownership / Management Authority:</strong> Provide recorded deed, property tax receipt, or property management agreement.</li>
          </ol>

          <div class="helpdesk-box">
            <strong>DEDICATED HELPDESK, DOCUMENT UPLOAD & CONTACT DIRECTORY:</strong><br/>
            • <strong>Direct Electronic Verification Endpoint:</strong> <span style="font-family: monospace; font-weight: bold; color: #1e40af;">helpdesk@myampcg.online</span> (PDF, DOCX, PNG up to 25MB automatically routed to Managed Files pipeline)<br/>
            • <strong>Online Upload Portal:</strong> <span style="font-family: monospace; font-size: 8pt;">https://weverify.works/upload-verification?recipient=helpdesk@myampcg.online&agency=AMPCG&ref=WV-AGENCY-PROOF</span><br/>
            • <strong>Digital Helpdesk & Portal:</strong> <a href="http://www.ampcgllp.com/helpdesk" style="color: #2563eb;">http://www.ampcgllp.com/helpdesk</a> | Helpdesk.ampcg.online | www.myampcaps.com<br/>
            • <strong>Compliance Inquiries:</strong> ${complianceEmail} • <strong>Billing & Support:</strong> helpdesk@myampcg.online • <strong>Phone:</strong> (800) 813-1994
          </div>

          ${specialNotes ? `<div style="font-size: 9pt; background: #fffbeb; border: 1px solid #fef3c7; padding: 6px 10px; margin: 6px 0; border-radius: 4px;"><strong>Special Instructions:</strong> ${specialNotes}</div>` : ''}

          <div class="signature-block">
            <table style="width: 100%;">
              <tr>
                <td style="width: 50%; vertical-align: bottom;">
                  <div style="border-bottom: 1px solid #334155; width: 85%; margin-bottom: 4px;"></div>
                  <div style="font-size: 8.5pt; color: #475569;">Landlord / Property Representative Signature & Date</div>
                </td>
                <td style="width: 50%; text-align: right; vertical-align: bottom;">
                  <div style="margin-bottom: 6px;">
                    <img src="${foundationLogo}" alt="AMPCG Logo" style="height: 48px; width: auto; display: inline-block;" onerror="this.src='/ampcgfoundationlogo.png'" />
                  </div>
                  <div style="font-size: 9.5pt; font-weight: bold;">${agentName} (ID: ${agentEmpId})</div>
                  <div style="font-size: 8.5pt; color: #475569;">Compliance Officer & Operations Specialist</div>
                  <div style="font-size: 8.5pt; color: #3730a3; font-weight: bold;">AMPCSG & Community Development Partners / WeVerify.Works</div>
                  <div style="margin-top: 6px;">
                    <span class="seal-stamp">
                      ★ OFFICIAL COMPLIANCE SEAL ★<br/>
                      SAM.GOV UEI: PQ4WFJBG3KG4 • TEXAS SOS #805846469 • EIN: 33-2945340
                    </span>
                  </div>
                </td>
              </tr>
            </table>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 400);
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([compiledPlainText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Landlord_Letter_${clientName.replace(/\s+/g, '_')}_${clientFileNo}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDispatchEmail = () => {
    onSendEmail(landlordEmail, clientName, emailSubject, compiledPlainText);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[6000] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-hidden animate-fade-in">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-7xl max-h-[95vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Modal Top Header */}
        <header className="px-6 py-4 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 border-b border-indigo-500/30 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-3">
            <img 
              src={foundationLogo} 
              alt="AMPCG Logo" 
              className="h-10 w-auto object-contain rounded border border-white/20 bg-white/95 p-1 shadow-md shrink-0" 
              onError={(e) => { e.currentTarget.src = headerLogo; }}
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest bg-indigo-500 text-white px-2 py-0.5 rounded-full shadow-sm">
                  Client Forms • Landlord Letter
                </span>
                <span className="text-[10px] font-mono text-emerald-400 font-bold">
                  SAM.GOV UEI: PQ4WFJBG3KG4
                </span>
              </div>
              <h1 className="text-base sm:text-lg font-black tracking-tight text-white mt-0.5">
                Compile Landlord Award Letter & Proof Packet
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {onOpenAgencyProof && (
              <button
                type="button"
                onClick={onOpenAgencyProof}
                className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-indigo-900/80 hover:bg-indigo-700 text-indigo-200 hover:text-white rounded-xl text-xs font-bold border border-indigo-500/40 transition-all cursor-pointer shadow-sm"
              >
                <span>🛡️ Agency Proof Presentation</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white flex items-center justify-center text-lg font-bold transition-colors cursor-pointer"
            >
              &times;
            </button>
          </div>
        </header>

        {/* Modal Body: Split Config & Live Preview */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Left Column: Form Configuration Controls (5 cols) */}
          <div className="lg:col-span-5 p-5 overflow-y-auto space-y-5 bg-slate-50/70 custom-scrollbar max-h-[calc(95vh-140px)]">
            {/* Section 1: Tenant & Property Information */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <span>👤</span> Tenant & Case Identification
                </h2>
                <span className="text-[10px] font-mono text-indigo-600 font-bold">{clientFileNo}</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Participant / Client Name
                  </label>
                  <input
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Tenant Full Name"
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    File Reference #
                  </label>
                  <input
                    type="text"
                    value={clientFileNo}
                    onChange={(e) => setClientFileNo(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-mono font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Assigned Program
                </label>
                <input
                  type="text"
                  value={programName}
                  onChange={(e) => setProgramName(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>

            {/* Section 2: Landlord & Property Destination */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="border-b border-slate-100 pb-2">
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <span>🏢</span> Landlord & Property Destination
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Property / Entity Name
                  </label>
                  <input
                    type="text"
                    value={landlordName}
                    onChange={(e) => setLandlordName(e.target.value)}
                    placeholder="e.g. Apex Property Management"
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Landlord Contact / Rep
                  </label>
                  <input
                    type="text"
                    value={landlordRep}
                    onChange={(e) => setLandlordRep(e.target.value)}
                    placeholder="e.g. Property Manager"
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Landlord / Leasing Email Address
                </label>
                <input
                  type="email"
                  value={landlordEmail}
                  onChange={(e) => setLandlordEmail(e.target.value)}
                  placeholder="leasing@property.com"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Property Address & Unit Number
                </label>
                <input
                  type="text"
                  value={propertyAddress}
                  onChange={(e) => setPropertyAddress(e.target.value)}
                  placeholder="Street address, Unit #, City, State, ZIP"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>

            {/* Section 3: Financial Award & Subsidy Amounts */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="border-b border-slate-100 pb-2">
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <span>💵</span> Financial Award & Subsidy Commitments
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Monthly Rent ($)
                  </label>
                  <input
                    type="text"
                    value={monthlyRent}
                    onChange={(e) => setMonthlyRent(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-emerald-700 uppercase tracking-wider mb-1">
                    Program Subsidy Share ($)
                  </label>
                  <input
                    type="text"
                    value={subsidyAmount}
                    onChange={(e) => setSubsidyAmount(e.target.value)}
                    className="w-full px-3 py-1.5 border border-emerald-300 bg-emerald-50/40 rounded-lg text-xs font-bold text-emerald-900 focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Tenant Responsibility ($)
                  </label>
                  <input
                    type="text"
                    value={tenantPortion}
                    onChange={(e) => setTenantPortion(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-indigo-700 uppercase tracking-wider mb-1">
                    Security Deposit Assistance ($)
                  </label>
                  <input
                    type="text"
                    value={securityDeposit}
                    onChange={(e) => setSecurityDeposit(e.target.value)}
                    className="w-full px-3 py-1.5 border border-indigo-300 bg-indigo-50/40 rounded-lg text-xs font-bold text-indigo-900 focus:ring-2 focus:ring-indigo-500 outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Effective Move-in Date
                </label>
                <input
                  type="date"
                  value={effectiveDate}
                  onChange={(e) => setEffectiveDate(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>

            {/* Section 4: Attached Verification Proof Packet Checklist */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
              <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <span>🛡️</span> Proof Letters & Compliance Modules
                </h2>
                <span className="text-[9px] font-bold text-indigo-600 uppercase">Agency & Vendor Proof</span>
              </div>

              <div className="space-y-1.5 text-xs">
                <label className="flex items-center gap-2 cursor-pointer p-1.5 hover:bg-slate-50 rounded-lg">
                  <input
                    type="checkbox"
                    checked={includeHqsNotice}
                    onChange={(e) => setIncludeHqsNotice(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-slate-700 text-[11px] font-bold">
                    Housing Quality Standards (HQS) Notice & Inspection Advisory
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer p-1.5 hover:bg-slate-50 rounded-lg">
                  <input
                    type="checkbox"
                    checked={includeSamGov}
                    onChange={(e) => setIncludeSamGov(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-slate-700 text-[11px] font-bold">
                    System for Award Management (SAM.gov) Certification (UEI: PQ4WFJBG3KG4)
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer p-1.5 hover:bg-slate-50 rounded-lg">
                  <input
                    type="checkbox"
                    checked={includeTexasSos}
                    onChange={(e) => setIncludeTexasSos(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-slate-700 text-[11px] font-bold">
                    State of Texas Secretary of State Corporate Filing (#805846469)
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer p-1.5 hover:bg-slate-50 rounded-lg">
                  <input
                    type="checkbox"
                    checked={includeHudOhc}
                    onChange={(e) => setIncludeHudOhc(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-slate-700 text-[11px] font-medium">
                    HUD Office of Housing Counseling (Survey #8550) & Section 8 MIS Reviews
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer p-1.5 hover:bg-slate-50 rounded-lg">
                  <input
                    type="checkbox"
                    checked={includeNotaryAffidavit}
                    onChange={(e) => setIncludeNotaryAffidavit(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-slate-700 text-[11px] font-medium">
                    Sworn Affidavit & Notary Certificate (Lisa Nicole Viser #133045738)
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer p-1.5 hover:bg-slate-50 rounded-lg">
                  <input
                    type="checkbox"
                    checked={includeW9}
                    onChange={(e) => setIncludeW9(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-slate-700 text-[11px] font-medium">
                    IRS Form W-9 Taxpayer ID & Certification (EIN: 33-2945340)
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer p-1.5 hover:bg-slate-50 rounded-lg">
                  <input
                    type="checkbox"
                    checked={includeCoi}
                    onChange={(e) => setIncludeCoi(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-slate-700 text-[11px] font-medium">
                    Certificate of Liability Insurance (COI) / Acord 25 ($1M GL min)
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer p-1.5 hover:bg-slate-50 rounded-lg">
                  <input
                    type="checkbox"
                    checked={includeFormL}
                    onChange={(e) => setIncludeFormL(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-slate-700 text-[11px] font-medium">
                    Form L: PHP Intent to Lease Worksheet & Move-in Voucher
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer p-1.5 hover:bg-slate-50 rounded-lg">
                  <input
                    type="checkbox"
                    checked={includeHapAgreement}
                    onChange={(e) => setIncludeHapAgreement(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-slate-700 text-[11px] font-medium">
                    Housing Assistance Payment (HAP) Lease Addendum
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer p-1.5 hover:bg-slate-50 rounded-lg">
                  <input
                    type="checkbox"
                    checked={includeHudToolkit}
                    onChange={(e) => setIncludeHudToolkit(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-slate-700 text-[11px] font-medium">
                    HUD Client Disclosure Toolkit (Handbook 7610.1 Rev 5)
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer p-1.5 hover:bg-slate-50 rounded-lg">
                  <input
                    type="checkbox"
                    checked={includeHopwaPacket}
                    onChange={(e) => setIncludeHopwaPacket(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-slate-700 text-[11px] font-medium">
                    DSHS HOPWA Program Intake Forms A-G
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer p-1.5 hover:bg-slate-50 rounded-lg">
                  <input
                    type="checkbox"
                    checked={includeOwnerOnboarding}
                    onChange={(e) => setIncludeOwnerOnboarding(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-slate-700 text-[11px] font-medium">
                    Required Owner Onboarding Action Steps
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer p-1.5 hover:bg-slate-50 rounded-lg">
                  <input
                    type="checkbox"
                    checked={includeHelpdeskInfo}
                    onChange={(e) => setIncludeHelpdeskInfo(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-slate-700 text-[11px] font-medium">
                    Verification Helpdesk & Multi-Channel Contact Info
                  </span>
                </label>
              </div>
            </div>

            {/* Section 5: Compliance Officer & Custom Instructions */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="border-b border-slate-100 pb-2">
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <span>✍️</span> Compliance Officer & Custom Notes
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Compliance Officer
                  </label>
                  <input
                    type="text"
                    value={agentName}
                    onChange={(e) => setAgentName(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Compliance Contact Email
                  </label>
                  <input
                    type="email"
                    value={complianceEmail}
                    onChange={(e) => setComplianceEmail(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Special Notes / Disbursement Instructions
                </label>
                <textarea
                  rows={3}
                  value={specialNotes}
                  onChange={(e) => setSpecialNotes(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Right Column: Live Formatted Letter Preview & Action Center (7 cols) */}
          <div className="lg:col-span-7 flex flex-col bg-slate-100/60 max-h-[calc(95vh-140px)]">
            {/* Top Toolbar */}
            <div className="px-5 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-xs font-black uppercase tracking-wider text-slate-800">
                  Live Formatted Document Preview
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                  title="Copy formatted letter text"
                >
                  <span>{copied ? '✅' : '📋'}</span>
                  <span>{copied ? 'Copied!' : 'Copy Text'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                  title="Download letter as text file"
                >
                  <span>📥</span>
                  <span>Download .txt</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95"
                >
                  <span>🖨️</span>
                  <span>Print / PDF</span>
                </button>
              </div>
            </div>

            {/* Scrollable Letter Document Canvas */}
            <div className="flex-1 p-5 overflow-y-auto custom-scrollbar">
              <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8 sm:p-10 max-w-3xl mx-auto font-serif text-slate-900 space-y-6">
                {/* Official Letterhead Header */}
                <div className="border-b-2 border-indigo-900 pb-5 flex flex-col sm:flex-row justify-between items-start gap-4">
                  <div className="flex items-start gap-4">
                    <img 
                      src={foundationLogo} 
                      alt="AMPCG Logo" 
                      className="h-14 sm:h-16 w-auto object-contain rounded border border-slate-200/80 bg-white p-1 shadow-sm shrink-0" 
                      onError={(e) => { e.currentTarget.src = headerLogo; }}
                    />
                    <div>
                      <h1 className="text-xl sm:text-2xl font-black font-sans tracking-tight text-slate-900 uppercase">
                        AMPCSG & COMMUNITY PARTNERS
                      </h1>
                      <p className="text-xs font-sans font-bold text-indigo-900 uppercase tracking-wider mt-1">
                        Housing Subsidy Compliance & Administrative Division
                      </p>
                      <p className="text-[11px] font-sans text-slate-500 mt-1 leading-relaxed">
                        4900 Loop Central Dr, Houston, TX 77081-2210 • Tel: (800) 813-1994<br />
                        Compliance Email: <span className="font-sans font-semibold text-slate-700">{complianceEmail}</span> • Verification: <span className="font-sans font-semibold text-indigo-700">helpdesk@myampcg.online</span>
                      </p>
                    </div>
                  </div>

                  <div className="text-left sm:text-right font-sans shrink-0">
                    <span className="inline-block px-2.5 py-1 bg-indigo-50 text-indigo-900 border border-indigo-200 rounded-lg text-[10px] font-black uppercase tracking-wider shadow-sm">
                      Official Notice of Compliance Packet
                    </span>
                    <p className="text-xs text-slate-600 mt-1.5">
                      {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                    <p className="text-xs font-mono font-bold text-indigo-950 mt-0.5">
                      REF: WV-AGENCY-PROOF
                    </p>
                  </div>
                </div>

                {/* Recipient Block */}
                <div className="text-xs sm:text-sm font-sans space-y-0.5 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200">
                  <p><span className="text-slate-400 font-bold uppercase text-[10px]">Recipient:</span> <strong className="text-slate-900">{landlordName}</strong></p>
                  <p><span className="text-slate-400 font-bold uppercase text-[10px]">Attention:</span> {landlordRep}</p>
                  <p><span className="text-slate-400 font-bold uppercase text-[10px]">Property:</span> {propertyAddress}</p>
                  <p><span className="text-slate-400 font-bold uppercase text-[10px]">Email:</span> <strong className="text-indigo-700">{landlordEmail}</strong></p>
                </div>

                {/* Formal Subject Header */}
                <div className="border-l-4 border-indigo-700 pl-3 py-1 font-sans">
                  <h2 className="text-sm font-black text-slate-900 uppercase tracking-tight">
                    RE: OFFICIAL NOTICE OF FAMILY SELF-SUFFICIENCY (FSS) HOUSING ASSISTANCE PROGRAM & AGENCY PARTICIPATION PROOF PACKET
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Program: <strong>Family Self-Sufficiency (FSS) Housing Assistance Program</strong>
                  </p>
                </div>

                {/* Body Opening */}
                <div className="text-xs sm:text-sm text-slate-800 leading-relaxed space-y-3">
                  <p className="font-bold">Dear (Landlord or Manager),</p>
                  <p className="text-justify">
                    This official communication details the <strong>Family Self-Sufficiency (FSS) Housing Assistance Program</strong> administered by our agency, AMPCSG & Community Development Partners.
                  </p>
                  <p className="text-justify">
                    <strong>Agency Position & Responsibility:</strong> Our agency maintains direct responsibility for qualifying program participants, monitoring, implementation, and continued sufficiency program participation. We administer direct housing stabilization, tenant support, and programmatic subsidy disbursements under federal and state standards.
                  </p>
                  <p className="text-justify">
                    <strong>Agency Participation, SAM.gov & HUD.gov Compliance:</strong> We as an agency participate and utilize the SAM.gov System for Award Management along with HUD.gov for compliance and HUD correspondence. Our goal in an already demanding LIHTC affordable industry is to simplify the often difficult tasks, insuring to meet set goals and milestones established for all by implementing obtainable; company wide, collective objectives.... insuring we operate with full training and knowledge of industry standards and expectation; Tenants, Landlords, and their vendors.
                  </p>
                  <p className="text-justify">
                    If at any time during the participation of any FSS Program you may contact our helpdesk at any time by visiting{' '}
                    <a href="http://www.ampcgllp.com/helpdesk" target="_blank" rel="noopener noreferrer" className="text-indigo-600 underline font-semibold">
                      http://www.ampcgllp.com/helpdesk
                    </a>{' '}
                    (or Helpdesk.ampcg.online) with any questions you may have, or email{' '}
                    <strong className="text-indigo-800">helpdesk@myampcg.online</strong>.
                  </p>
                </div>

                {/* Financial Summary Box */}
                <div className="font-sans bg-gradient-to-br from-indigo-50/70 via-slate-50 to-emerald-50/40 p-4 rounded-2xl border border-indigo-200/80 shadow-sm space-y-2.5">
                  <div className="flex items-center justify-between border-b border-indigo-200/60 pb-1.5">
                    <span className="text-xs font-black uppercase tracking-wider text-indigo-950 flex items-center gap-1.5">
                      <span>💵</span> 1. Approved Subsidy & Financial Coverage Breakdown
                    </span>
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                      Direct Disbursement Active
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Contract Monthly Rent</p>
                      <p className="text-sm font-black text-slate-900 mt-0.5 font-mono">${monthlyRent}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-emerald-700 uppercase">Approved Program Subsidy</p>
                      <p className="text-sm font-black text-emerald-700 mt-0.5 font-mono">${subsidyAmount} / mo</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Tenant Portion</p>
                      <p className="text-sm font-black text-slate-900 mt-0.5 font-mono">${tenantPortion} / mo</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-indigo-800 uppercase">Security Deposit Voucher</p>
                      <p className="text-sm font-black text-indigo-900 mt-0.5 font-mono">${securityDeposit}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase">1st Month Rent</p>
                      <p className="text-xs font-black text-emerald-700 mt-1">Guaranteed by Voucher</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Effective Move-in Date</p>
                      <p className="text-sm font-black text-slate-900 mt-0.5">{effectiveDate}</p>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-600 bg-white/80 p-2.5 rounded-xl border border-indigo-100 mt-2">
                    <strong>Program Structure:</strong> Mandatory 12-Month Lease Agreement (up to 6 months direct subsidy assistance; subject to monthly as-needed recertification milestones). Full Security Deposit and 1st Month Rent are disbursed directly upon lease execution and return of Form L.
                  </div>
                </div>

                {/* HQS Notice Warning Box */}
                {includeHqsNotice && (
                  <div className="font-sans bg-amber-50 border-l-4 border-amber-500 p-3.5 rounded-xl text-xs space-y-1">
                    <div className="flex items-center gap-1.5 font-black text-amber-900 uppercase tracking-wider text-[11px]">
                      <span>⚠️</span> Housing Quality Standards (HQS) Notice & Inspection Advisory
                    </div>
                    <p className="text-amber-800 text-[11px] leading-relaxed">
                      Please note: For programs such as this, HUD expects Housing Quality Standards (HQS) to be considered. In <strong>SOME</strong> instances, a Housing Quality Standards (HQS) Inspection may be required prior to or concurrent with occupancy. Units must meet baseline safety, sanitation, and habitability guidelines (24 CFR § 982.401).
                    </p>
                  </div>
                )}

                {/* Federal & SAM.gov Credentials Highlight Box */}
                {(includeSamGov || includeTexasSos || includeHudOhc || includeNotaryAffidavit) && (
                  <div className="font-sans bg-slate-900 text-slate-100 p-4 rounded-2xl border border-slate-700 shadow-md space-y-2.5">
                    <div className="flex items-center justify-between border-b border-slate-700 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-base">🏛️</span>
                        <h3 className="text-xs font-black uppercase tracking-wider text-white">
                          2. System for Award Management (SAM.gov) & Agency Credentials
                        </h3>
                      </div>
                      <span className="text-[9px] font-black font-mono uppercase bg-emerald-600 text-white px-2 py-0.5 rounded shadow-sm">
                        Active Entity Assigned
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
                      <div>
                        <span className="text-slate-400">Legal Federal Entity:</span>{' '}
                        <strong className="text-white">AMPCSG & COMMUNITY DEVELOPMENT PARTNERS</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Unique Entity ID (UEI):</span>{' '}
                        <strong className="font-mono text-emerald-400 font-black">PQ4WFJBG3KG4</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">IRS Employer ID (EIN):</span>{' '}
                        <strong className="font-mono text-white">33-2945340</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Physical Registration:</span>{' '}
                        <span className="text-white">4900 Loop Central Dr, Houston, TX 77081</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Federal Award Status:</span>{' '}
                        <strong className="text-emerald-300">Direct Federal Grants & Awards Eligible</strong>
                      </div>
                      {includeTexasSos && (
                        <div>
                          <span className="text-slate-400">Texas SOS Corporate Filing:</span>{' '}
                          <strong className="font-mono text-indigo-300">#805846469</strong> (Nonprofit)
                        </div>
                      )}
                      {includeHudOhc && (
                        <div className="sm:col-span-2 text-[11px] text-slate-300 bg-slate-800/80 p-2 rounded-lg border border-slate-700">
                          <strong>HUD OHC Survey #8550 & Section 8 MIS Protocols:</strong> Housing Counseling Agency status confirmed (&quot;Can apply&quot;, AFFH Compliant). Administered under HUD Handbook 4050.5 REV-1, Form HUD-52491.3 Statewide Increment, HUD-52683, and HUD-52491.7 Reviews.
                        </div>
                      )}
                      {includeNotaryAffidavit && (
                        <div className="sm:col-span-2 text-[11px] text-slate-300">
                          <span className="text-slate-400">Sworn Affidavit of Agency:</span>{' '}
                          Recorded with Lisa Nicole Viser (Texas Notary ID #133045738 | Parcel #114429.000.0006)
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Attached Verification Proof Packet */}
                <div className="font-sans space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                      <span>📑</span> 3. Owner&apos;s Representative & Vendor Requirements Checklist Matrix
                    </h3>
                    <span className="text-[9px] font-bold text-slate-500 uppercase">Verification Enclosures</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {includeW9 && (
                      <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2">
                        <span className="text-emerald-600 font-bold text-sm">✓</span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <strong className="text-slate-900 text-[11px]">1. IRS Form W-9 Certification</strong>
                            <span className="text-[9px] bg-indigo-100 text-indigo-800 font-bold px-1.5 py-0.2 rounded">Mandatory</span>
                          </div>
                          <span className="text-[10px] text-slate-500 block mt-0.5">Taxpayer Identification Number & Certification (EIN 33-2945340)</span>
                        </div>
                      </div>
                    )}

                    {includeCoi && (
                      <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2">
                        <span className="text-emerald-600 font-bold text-sm">✓</span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <strong className="text-slate-900 text-[11px]">2. Certificate of Insurance (COI)</strong>
                            <span className="text-[9px] bg-indigo-100 text-indigo-800 font-bold px-1.5 py-0.2 rounded">Mandatory</span>
                          </div>
                          <span className="text-[10px] text-slate-500 block mt-0.5">Acord 25 ($1M General Liability naming Landlord Additional Insured)</span>
                        </div>
                      </div>
                    )}

                    {includeNotaryAffidavit && (
                      <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2">
                        <span className="text-emerald-600 font-bold text-sm">✓</span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <strong className="text-slate-900 text-[11px]">3. Sworn Notary Affidavit</strong>
                            <span className="text-[9px] bg-indigo-100 text-indigo-800 font-bold px-1.5 py-0.2 rounded">Mandatory</span>
                          </div>
                          <span className="text-[10px] text-slate-500 block mt-0.5">Texas Notary ID #133045738 • Assessor Parcel #114429.000.0006</span>
                        </div>
                      </div>
                    )}

                    {includeFormL && (
                      <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2">
                        <span className="text-emerald-600 font-bold text-sm">✓</span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <strong className="text-slate-900 text-[11px]">4. Form L: Intent to Lease Worksheet</strong>
                            <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded">Voucher</span>
                          </div>
                          <span className="text-[10px] text-slate-500 block mt-0.5">Move-in Voucher authorizing Deposit + 1st Month Disbursement</span>
                        </div>
                      </div>
                    )}

                    {includeHapAgreement && (
                      <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2">
                        <span className="text-emerald-600 font-bold text-sm">✓</span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <strong className="text-slate-900 text-[11px]">5. HAP Agreement & Addendum</strong>
                            <span className="text-[9px] bg-slate-200 text-slate-800 font-bold px-1.5 py-0.2 rounded">Standard</span>
                          </div>
                          <span className="text-[10px] text-slate-500 block mt-0.5">Housing Assistance Payment contract terms & policies</span>
                        </div>
                      </div>
                    )}

                    {includeHudToolkit && (
                      <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2">
                        <span className="text-emerald-600 font-bold text-sm">✓</span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <strong className="text-slate-900 text-[11px]">6. HUD Disclosure Toolkit</strong>
                            <span className="text-[9px] bg-slate-200 text-slate-800 font-bold px-1.5 py-0.2 rounded">Disclosure</span>
                          </div>
                          <span className="text-[10px] text-slate-500 block mt-0.5">Handbook 7610.1 Rev 5 & Fair Housing Affirmation</span>
                        </div>
                      </div>
                    )}

                    {includeHopwaPacket && (
                      <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2 sm:col-span-2">
                        <span className="text-emerald-600 font-bold text-sm">✓</span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <strong className="text-slate-900 text-[11px]">7. DSHS HOPWA Program Intake Forms A-G</strong>
                            <span className="text-[9px] bg-blue-100 text-blue-800 font-bold px-1.5 py-0.2 rounded">Program Forms</span>
                          </div>
                          <span className="text-[10px] text-slate-500 block mt-0.5">Forms A (Income), B (Residency), C (Worksheet), D (Agreement), G (Habitability Standards)</span>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400 italic mt-1">
                    * Clarification Notice: Modifying the Edit Name Field in the upload portal modifies only the index name for tracking; it does not alter the legal content of any document.
                  </div>
                </div>

                {/* Section 4: Owner Onboarding Steps */}
                {includeOwnerOnboarding && (
                  <div className="font-sans bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs space-y-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                      <span>📋</span> 4. Required Owner Onboarding Action Steps
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2 bg-white rounded-lg border border-slate-200">
                        <span className="font-bold text-indigo-700">Step 1:</span> Submit Unsigned Lease with 12-month terms & rental rate.
                      </div>
                      <div className="p-2 bg-white rounded-lg border border-slate-200">
                        <span className="font-bold text-indigo-700">Step 2:</span> Complete & execute Form L Intent to Lease Worksheet.
                      </div>
                      <div className="p-2 bg-white rounded-lg border border-slate-200">
                        <span className="font-bold text-indigo-700">Step 3:</span> Provide Landlord W-9 & Direct Deposit / ACH Authorization.
                      </div>
                      <div className="p-2 bg-white rounded-lg border border-slate-200">
                        <span className="font-bold text-indigo-700">Step 4:</span> Provide Ownership Authority (Recorded Deed or Mgmt Agreement).
                      </div>
                    </div>
                  </div>
                )}

                {/* Section 5: Dedicated Helpdesk & Multi-Channel Contact Directory */}
                {includeHelpdeskInfo && (
                  <div className="font-sans bg-blue-50/70 border border-blue-200 rounded-2xl p-4 text-xs space-y-2.5">
                    <div className="flex items-center justify-between border-b border-blue-200/80 pb-1.5">
                      <h3 className="text-xs font-black uppercase tracking-wider text-blue-950 flex items-center gap-1.5">
                        <span>🎧</span> 5. Dedicated Verification Helpdesk & Multi-Channel Directory
                      </h3>
                      <span className="text-[9px] font-mono text-blue-800 font-bold bg-blue-100 px-2 py-0.5 rounded">
                        Secure Pipeline
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                      <div className="bg-white p-2.5 rounded-xl border border-blue-100">
                        <span className="text-slate-500 block text-[10px] font-bold uppercase">Direct Verification Target</span>
                        <strong className="text-blue-700 font-mono text-xs">helpdesk@myampcg.online</strong>
                        <span className="text-[10px] text-slate-500 block mt-0.5">Automated ingestion into Managed Files pipeline</span>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-blue-100">
                        <span className="text-slate-500 block text-[10px] font-bold uppercase">Helpdesk & Landlord Portal</span>
                        <strong className="text-blue-700 text-xs block">http://www.ampcgllp.com/helpdesk</strong>
                        <span className="text-[10px] text-slate-500 block mt-0.5">Helpdesk.ampcg.online • www.myampcaps.com</span>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-blue-100">
                        <span className="text-slate-500 block text-[10px] font-bold uppercase">Administrative & Compliance</span>
                        <strong className="text-slate-800 text-xs">{complianceEmail}</strong>
                        <span className="text-[10px] text-slate-500 block mt-0.5">Case manager & compliance review inquiries</span>
                      </div>
                      <div className="bg-white p-2.5 rounded-xl border border-blue-100">
                        <span className="text-slate-500 block text-[10px] font-bold uppercase">Billing & Direct Deposit Helpline</span>
                        <strong className="text-slate-800 text-xs">helpdesk@myampcg.online</strong>
                        <span className="text-[10px] text-slate-500 block mt-0.5">ACH disbursements • Tel: (800) 813-1994</span>
                      </div>
                    </div>

                    <div className="bg-white p-2 rounded-xl border border-blue-100 text-[10px] text-slate-600 font-mono break-all">
                      <span className="font-bold text-blue-900">Upload URL:</span> https://weverify.works/upload-verification?recipient=helpdesk@myampcg.online&agency=AMPCG&ref=WV-AGENCY-PROOF
                    </div>
                  </div>
                )}

                {/* Special Instructions Note */}
                {specialNotes.trim() && (
                  <div className="font-sans text-xs p-3 bg-amber-50/90 border border-amber-200 rounded-xl text-amber-900 leading-relaxed">
                    <strong className="font-bold uppercase text-[10px] tracking-wider text-amber-800 block mb-0.5">
                      Special Disbursement Note:
                    </strong>
                    {specialNotes}
                  </div>
                )}

                {/* Signature Block & Official Seal */}
                <div className="font-sans pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <div className="space-y-4">
                    <div>
                      <div className="border-b border-slate-400 w-4/5 pb-1"></div>
                      <p className="text-[11px] text-slate-500 mt-1">Landlord / Property Representative Signature & Date</p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:items-end text-left sm:text-right">
                    <img 
                      src={foundationLogo} 
                      alt="AMPCG Logo" 
                      className="h-12 w-auto object-contain mb-2 sm:ml-auto" 
                      onError={(e) => { e.currentTarget.src = headerLogo; }} 
                    />
                    <p className="text-xs text-slate-500 italic">Respectfully Submitted,</p>
                    <p className="text-sm font-black text-slate-900 mt-0.5">
                      {agentName} <span className="text-xs font-mono font-normal text-slate-500">({agentEmpId})</span>
                    </p>
                    <p className="text-xs text-slate-600">Compliance Officer & Housing Operations Specialist</p>
                    <p className="text-xs text-slate-600">AMPCSG & Community Development Partners / WeVerify.Works</p>
                    <p className="text-xs font-semibold text-indigo-700 mt-0.5">{complianceEmail}</p>

                    <div className="p-3 bg-indigo-50/70 border-2 border-dashed border-indigo-400 rounded-xl text-center text-[10px] text-indigo-950 font-sans shadow-sm mt-3 w-full sm:w-auto">
                      <div className="font-black tracking-wider uppercase text-indigo-900">★ Official Compliance Stamp ★</div>
                      <div className="font-mono font-bold mt-0.5">SAM.GOV UEI: PQ4WFJBG3KG4</div>
                      <div className="text-[9px] text-slate-500">TX SOS #805846469 • EIN: 33-2945340</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Action Footer Bar */}
            <footer className="p-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-bold text-slate-700">Recipient Email:</span>
                <span className="font-mono text-indigo-600 font-semibold">{landlordEmail}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDispatchEmail}
                  className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-indigo-600/30 active:scale-95 flex items-center gap-2 cursor-pointer"
                >
                  <span>📧</span>
                  <span>Dispatch Letter to Landlord</span>
                </button>
              </div>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LandlordLetterCompilerModal;
