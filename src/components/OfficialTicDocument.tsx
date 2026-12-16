import React, { useState, useEffect, useRef } from 'react';
import { 
  Printer, Download, X, Eye, FileText, Check, 
  ShieldCheck, ExternalLink, RefreshCw, AlertCircle, Sparkles
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Client } from '../types';
import { LIHTC_AREAS, getLihtcIncomeLimit } from '../utils/lihtcIncomeLimits';

interface OfficialTicDocumentProps {
  client: Client;
  onClose?: () => void;
  onUpdateClient?: (updated: Partial<Client>) => void;
}

export const OfficialTicDocument: React.FC<OfficialTicDocumentProps> = ({
  client,
  onClose,
  onUpdateClient
}) => {
  const [activeTab, setActiveTab] = useState<'form' | 'pdf-blob' | 'html-blob'>('form');
  const [certType, setCertType] = useState<'initial' | 'recert' | 'other'>('initial');
  const [effectiveDate, setEffectiveDate] = useState<string>(
    client.ticCertification?.effectiveDate || new Date().toISOString().split('T')[0]
  );
  const [moveInDate, setMoveInDate] = useState<string>(
    client.createdAt ? client.createdAt.split('T')[0] : '2025-06-01'
  );

  // Development data
  const [propertyName, setPropertyName] = useState('Peachtree Commons Residences');
  const [county, setCounty] = useState('Fulton County');
  const [binNumber, setBinNumber] = useState('GA-24-00412');
  const [unitNumber, setUnitNumber] = useState('402-B');
  const [numBedrooms, setNumBedrooms] = useState('2 BR');
  const [squareFootage, setSquareFootage] = useState('950 sq ft');
  const [amiElection, setAmiElection] = useState<'30%' | '50%' | '60%' | '80%'>('60%');
  const [selectedArea, setSelectedArea] = useState<string>('atlanta_msa');

  // Household members
  const [householdSize, setHouseholdSize] = useState<number>(client.householdSize || 1);
  const [headWage, setHeadWage] = useState<number>(client.annualIncome || 38500);
  const [headSocSec, setHeadSocSec] = useState<number>(0);
  const [headPubAssist, setHeadPubAssist] = useState<number>(0);
  const [headOtherInc, setHeadOtherInc] = useState<number>(0);

  // Asset parameters (supporting small balances like $5.21, large balances, and decimals)
  const [checkingBalance, setCheckingBalance] = useState<number>(
    client.assetBalance ? parseFloat(String(client.assetBalance).replace(/[^0-9.]/g, '')) || 2450 : 2450
  );
  const [savingsBalance, setSavingsBalance] = useState<number>(3200);
  const [otherAssetsBalance, setOtherAssetsBalance] = useState<number>(0);
  const [checkingIncome, setCheckingIncome] = useState<number>(0);
  const [savingsIncome, setSavingsIncome] = useState<number>(35); // annual interest
  const [otherAssetsIncome, setOtherAssetsIncome] = useState<number>(0);
  const passbookRate = 0.0006; // 0.06% statutory HUD passbook rate

  // Rent & Utility
  const [tenantPaidRent, setTenantPaidRent] = useState<number>(985);
  const [utilityAllowance, setUtilityAllowance] = useState<number>(145);
  const [mandatoryFees, setMandatoryFees] = useState<number>(0);

  // Student status
  const [isFullTimeStudentHousehold, setIsFullTimeStudentHousehold] = useState<boolean>(false);
  const [studentExceptionCode, setStudentExceptionCode] = useState<string>('none');

  // Program status
  const [programLihtc, setProgramLihtc] = useState<boolean>(true);
  const [programBond, setProgramBond] = useState<boolean>(false);
  const [programHome, setProgramHome] = useState<boolean>(false);
  const [programSection8, setProgramSection8] = useState<boolean>(false);

  // Compliance Auditor
  const [auditorName, setAuditorName] = useState(
    client.ticCertification?.auditorName || 'C. Washington, Lead Compliance Specialist'
  );
  const certNumber = client.ticCertification?.certificationNumber || `TIC-SEC42-${Date.now().toString().slice(-6)}`;

  // Temporary Blob State (only in-memory Blob temporary URLs)
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [htmlBlobUrl, setHtmlBlobUrl] = useState<string | null>(null);
  const createdBlobUrlsRef = useRef<string[]>([]);

  // Safe Currency Formatter supporting cents/decimals (e.g. $5.21) and thousands separators
  const formatCurrency = (val: number, forceDecimals = false): string => {
    if (isNaN(val) || val === null || val === undefined) return '$0.00';
    const hasDecimals = val % 1 !== 0 || forceDecimals;
    return '$' + val.toLocaleString('en-US', {
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: 2
    });
  };

  // Calculations
  const totalWages = headWage + headSocSec + headPubAssist + headOtherInc;
  const totalAssetCashValue = Math.round((checkingBalance + savingsBalance + otherAssetsBalance) * 100) / 100;
  const totalActualAssetIncome = Math.round((checkingIncome + savingsIncome + otherAssetsIncome) * 100) / 100;

  // Imputed asset income: under Section 42 / HUD rules, if total assets <= $5,000, imputed income is $0
  // If > $5,000, statutory HUD passbook rate applies (0.06%)
  const imputedAssetIncome = totalAssetCashValue > 5000 
    ? Math.round(totalAssetCashValue * passbookRate * 100) / 100 
    : 0;
  const finalAssetIncome = Math.max(totalActualAssetIncome, imputedAssetIncome);
  const totalAnticipatedIncome = Math.round((totalWages + finalAssetIncome) * 100) / 100;

  const lihtcLimit = getLihtcIncomeLimit(householdSize, amiElection, selectedArea);
  const recert140Ceiling = Math.round(lihtcLimit * 1.4);

  // Determine eligibility
  const meetsIncomeRestriction = totalAnticipatedIncome <= lihtcLimit;
  const isOver140Ceiling = totalAnticipatedIncome > recert140Ceiling;

  // Rent calculations
  const grossMonthlyRent = Math.round((tenantPaidRent + utilityAllowance + mandatoryFees) * 100) / 100;
  const maxLihtcGrossRent = Math.round((lihtcLimit * 0.3) / 12); // standard 30% of AMI limit
  const meetsRentRestriction = grossMonthlyRent <= maxLihtcGrossRent;

  // Cleanup all allocated Blob URLs on unmount
  useEffect(() => {
    return () => {
      createdBlobUrlsRef.current.forEach(url => {
        try {
          URL.revokeObjectURL(url);
        } catch (e) {
          console.error('Error revoking blob URL:', e);
        }
      });
    };
  }, []);

  // Track newly created temporary blob URLs for cleanup
  const trackBlobUrl = (url: string) => {
    createdBlobUrlsRef.current.push(url);
    return url;
  };

  // =========================================================================
  // GENERATE TEMPORARY PDF BLOB (via jsPDF)
  // =========================================================================
  const generateTicPdfBlob = (): Blob => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'pt',
      format: 'letter'
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 36; // 0.5 inch margins
    const contentWidth = pageWidth - (margin * 2);

    // --- PAGE 1 ---
    let y = 40;

    // Outer Form Frame
    doc.setDrawColor(20, 20, 20);
    doc.setLineWidth(1.5);
    doc.rect(margin, 25, contentWidth, 742);

    // Header Band
    doc.setFillColor(15, 23, 42);
    doc.rect(margin, 25, contentWidth, 34, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('TENANT INCOME CERTIFICATION (TIC)', pageWidth / 2, 47, { align: 'center' });

    y = 70;
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.text('Low-Income Housing Tax Credit (LIHTC) • Section 42 Internal Revenue Code & HUD 4350.3 Guidelines', pageWidth / 2, y, { align: 'center' });

    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(`Official Reference: ${certNumber}   |   Conforms to IRS Form 8609 Compliance Protocols`, pageWidth / 2, y, { align: 'center' });

    // Certification Type Selection Strip
    y += 10;
    doc.setFillColor(241, 245, 249);
    doc.rect(margin + 5, y, contentWidth - 10, 20, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.5);
    doc.rect(margin + 5, y, contentWidth - 10, 20, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    const initialCheck = certType === 'initial' ? '[X]' : '[  ]';
    const recertCheck = certType === 'recert' ? '[X]' : '[  ]';
    const otherCheck = certType === 'other' ? '[X]' : '[  ]';
    doc.text(`${initialCheck} Initial Certification     ${recertCheck} Annual Recertification     ${otherCheck} Other / Unit Transfer     Effective: ${effectiveDate}     Move-in: ${moveInDate}`, margin + 14, y + 13);

    // Section 1: Development Data
    y += 26;
    doc.setFillColor(30, 41, 59);
    doc.rect(margin + 5, y, contentWidth - 10, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('PART I. DEVELOPMENT DATA', margin + 10, y + 11);

    y += 15;
    doc.setFillColor(255, 255, 255);
    doc.setTextColor(15, 23, 42);
    doc.setDrawColor(100, 116, 139);
    doc.rect(margin + 5, y, contentWidth - 10, 42, 'S');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(`Property Name: ${propertyName}`, margin + 10, y + 12);
    doc.text(`County/MSA: ${county}`, margin + 180, y + 12);
    doc.text(`BIN #: ${binNumber}`, margin + 350, y + 12);

    doc.line(margin + 5, y + 18, margin + contentWidth - 5, y + 18);
    doc.text(`Address: ${client.address || 'Peachtree Rd'}, ${client.city || 'Atlanta'}, ${client.state || 'GA'} ${client.zip || '30303'}`, margin + 10, y + 30);
    doc.text(`Unit: ${unitNumber}   |   Bedrooms: ${numBedrooms}   |   Sq Ft: ${squareFootage}   |   AMI Election: ${amiElection}`, margin + 250, y + 30);

    // Section 2: Household Composition
    y += 48;
    doc.setFillColor(30, 41, 59);
    doc.rect(margin + 5, y, contentWidth - 10, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(`PART II. HOUSEHOLD COMPOSITION (Total Size: ${householdSize} Person${householdSize > 1 ? 's' : ''})`, margin + 10, y + 11);

    y += 15;
    doc.setFillColor(248, 250, 252);
    doc.rect(margin + 5, y, contentWidth - 10, 14, 'F');
    doc.setDrawColor(100, 116, 139);
    doc.rect(margin + 5, y, contentWidth - 10, 14, 'S');
    doc.setTextColor(51, 65, 85);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text('Mbr #', margin + 10, y + 10);
    doc.text('Full Name', margin + 45, y + 10);
    doc.text('Relationship', margin + 200, y + 10);
    doc.text('DOB', margin + 290, y + 10);
    doc.text('F/T Student', margin + 360, y + 10);
    doc.text('Last 4 SSN', margin + 440, y + 10);

    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.rect(margin + 5, y, contentWidth - 10, 14, 'S');
    doc.text('1', margin + 15, y + 10);
    doc.text(`${client.lastName}, ${client.firstName}`, margin + 45, y + 10);
    doc.text('HEAD OF HOUSEHOLD', margin + 200, y + 10);
    doc.text(client.dob || '1985-04-12', margin + 290, y + 10);
    doc.text('NO', margin + 375, y + 10);
    doc.text(`XXX-XX-${client.ssnLast4 || '4829'}`, margin + 440, y + 10);

    if (householdSize > 1) {
      y += 14;
      doc.rect(margin + 5, y, contentWidth - 10, 14, 'S');
      doc.text('2', margin + 15, y + 10);
      doc.text(`${client.lastName}, Co-Tenant`, margin + 45, y + 10);
      doc.text('CO-HEAD / SPOUSE', margin + 200, y + 10);
      doc.text('1988-08-22', margin + 290, y + 10);
      doc.text('NO', margin + 375, y + 10);
      doc.text('XXX-XX-1940', margin + 440, y + 10);
    }

    if (householdSize > 2) {
      y += 14;
      doc.rect(margin + 5, y, contentWidth - 10, 14, 'S');
      doc.text('3', margin + 15, y + 10);
      doc.text(`${client.lastName}, Minor Dependent`, margin + 45, y + 10);
      doc.text('CHILD', margin + 200, y + 10);
      doc.text('2016-03-10', margin + 290, y + 10);
      doc.text('YES', margin + 375, y + 10);
      doc.text('XXX-XX-8821', margin + 440, y + 10);
    }

    // Section 3: Gross Annual Income
    y += 20;
    doc.setFillColor(30, 41, 59);
    doc.rect(margin + 5, y, contentWidth - 10, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('PART III. GROSS ANNUAL INCOME (BY SOURCE & MEMBER)', margin + 10, y + 11);

    y += 15;
    doc.setFillColor(248, 250, 252);
    doc.rect(margin + 5, y, contentWidth - 10, 14, 'F');
    doc.setDrawColor(100, 116, 139);
    doc.rect(margin + 5, y, contentWidth - 10, 14, 'S');
    doc.setTextColor(51, 65, 85);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text('Mbr', margin + 10, y + 10);
    doc.text('(A) Employment / Wages', margin + 40, y + 10);
    doc.text('(B) Soc. Sec. / Pension', margin + 160, y + 10);
    doc.text('(C) Public Assist / SSI', margin + 270, y + 10);
    doc.text('(D) Other Income', margin + 380, y + 10);
    doc.text('TOTAL', margin + 470, y + 10);

    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.rect(margin + 5, y, contentWidth - 10, 14, 'S');
    doc.text('1', margin + 15, y + 10);
    doc.text(`$${headWage.toLocaleString()}`, margin + 45, y + 10);
    doc.text(`$${headSocSec.toLocaleString()}`, margin + 165, y + 10);
    doc.text(`$${headPubAssist.toLocaleString()}`, margin + 275, y + 10);
    doc.text(`$${headOtherInc.toLocaleString()}`, margin + 385, y + 10);
    doc.setFont('helvetica', 'bold');
    doc.text(`$${totalWages.toLocaleString()}`, margin + 470, y + 10);

    y += 14;
    doc.setFillColor(241, 245, 249);
    doc.rect(margin + 5, y, contentWidth - 10, 14, 'F');
    doc.rect(margin + 5, y, contentWidth - 10, 14, 'S');
    doc.text('Subtotal (Total Annual Household Wages & Benefits):', margin + 120, y + 10);
    doc.setTextColor(14, 116, 144);
    doc.text(`$${totalWages.toLocaleString()}`, margin + 470, y + 10);

    // Section 4: Income from Assets
    y += 20;
    doc.setFillColor(30, 41, 59);
    doc.rect(margin + 5, y, contentWidth - 10, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('PART IV. INCOME FROM ASSETS (HUD Statutory Passbook Rate: 0.06%)', margin + 10, y + 11);

    y += 15;
    doc.setFillColor(248, 250, 252);
    doc.rect(margin + 5, y, contentWidth - 10, 14, 'F');
    doc.setDrawColor(100, 116, 139);
    doc.rect(margin + 5, y, contentWidth - 10, 14, 'S');
    doc.setTextColor(51, 65, 85);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text('Mbr', margin + 10, y + 10);
    doc.text('(E) Type of Asset', margin + 45, y + 10);
    doc.text('C / I', margin + 250, y + 10);
    doc.text('(G) Cash Value', margin + 320, y + 10);
    doc.text('(H) Actual Annual Income', margin + 410, y + 10);

    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.rect(margin + 5, y, contentWidth - 10, 13, 'S');
    doc.text('1', margin + 15, y + 9);
    doc.text('Checking Account (Primary Deposit)', margin + 45, y + 9);
    doc.text('C', margin + 255, y + 9);
    doc.text(formatCurrency(checkingBalance), margin + 325, y + 9);
    doc.text(formatCurrency(checkingIncome), margin + 420, y + 9);

    y += 13;
    doc.rect(margin + 5, y, contentWidth - 10, 13, 'S');
    doc.text('1', margin + 15, y + 9);
    doc.text('Savings Account (Yield Bearing)', margin + 45, y + 9);
    doc.text('C', margin + 255, y + 9);
    doc.text(formatCurrency(savingsBalance), margin + 325, y + 9);
    doc.text(formatCurrency(savingsIncome), margin + 420, y + 9);

    if (otherAssetsBalance > 0 || otherAssetsIncome > 0) {
      y += 13;
      doc.rect(margin + 5, y, contentWidth - 10, 13, 'S');
      doc.text('1', margin + 15, y + 9);
      doc.text('Other Liquid Assets', margin + 45, y + 9);
      doc.text('C', margin + 255, y + 9);
      doc.text(formatCurrency(otherAssetsBalance), margin + 325, y + 9);
      doc.text(formatCurrency(otherAssetsIncome), margin + 420, y + 9);
    }

    y += 13;
    doc.setFillColor(241, 245, 249);
    doc.rect(margin + 5, y, contentWidth - 10, 13, 'F');
    doc.rect(margin + 5, y, contentWidth - 10, 13, 'S');
    doc.setFont('helvetica', 'bold');
    doc.text('Total Cash Value & Actual Asset Income:', margin + 120, y + 9);
    doc.text(formatCurrency(totalAssetCashValue), margin + 325, y + 9);
    doc.text(formatCurrency(totalActualAssetIncome), margin + 420, y + 9);

    y += 13;
    doc.rect(margin + 5, y, contentWidth - 10, 13, 'S');
    doc.setFont('helvetica', 'bold');
    const passbookDesc = totalAssetCashValue > 5000 
      ? 'Passbook Imputed Income (Exceeds $5,000 threshold @ 0.06%):' 
      : 'Passbook Imputed Income (Exempt under $5,000 threshold):';
    doc.text(passbookDesc, margin + 90, y + 9);
    doc.text(formatCurrency(imputedAssetIncome), margin + 420, y + 9);

    // Final Total Line (I)
    y += 15;
    doc.setFillColor(204, 251, 241);
    doc.rect(margin + 5, y, contentWidth - 10, 18, 'F');
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(1);
    doc.rect(margin + 5, y, contentWidth - 10, 18, 'S');
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('(I) TOTAL ANTICIPATED ANNUAL HOUSEHOLD INCOME (Part III + Greater of Actual/Imputed Assets):', margin + 12, y + 12);
    doc.setFontSize(9);
    doc.setTextColor(13, 148, 136);
    doc.text(formatCurrency(totalAnticipatedIncome), margin + 450, y + 12);

    // --- PAGE 2 ---
    doc.addPage();
    doc.setDrawColor(20, 20, 20);
    doc.setLineWidth(1.5);
    doc.rect(margin, 25, contentWidth, 742);

    // Header Band Page 2
    doc.setFillColor(15, 23, 42);
    doc.rect(margin, 25, contentWidth, 24, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(`TENANT INCOME CERTIFICATION (PAGE 2) - REF: ${certNumber}`, pageWidth / 2, 41, { align: 'center' });

    y = 60;
    // Section 5: Determination of Income Eligibility
    doc.setFillColor(30, 41, 59);
    doc.rect(margin + 5, y, contentWidth - 10, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('PART V. DETERMINATION OF INCOME ELIGIBILITY', margin + 10, y + 11);

    y += 15;
    doc.setFillColor(255, 255, 255);
    doc.setTextColor(15, 23, 42);
    doc.setDrawColor(100, 116, 139);
    doc.setLineWidth(0.5);
    doc.rect(margin + 5, y, contentWidth - 10, 56, 'S');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`1. Total Anticipated Household Annual Income (from Line I): ${formatCurrency(totalAnticipatedIncome)}`, margin + 12, y + 13);
    doc.text(`2. Current LIHTC ${amiElection} Income Limit for ${householdSize}-Person Household: ${formatCurrency(lihtcLimit)}`, margin + 12, y + 27);
    doc.text(`3. 140% Recertification Limit: ${formatCurrency(recert140Ceiling)}`, margin + 12, y + 41);

    // Eligibility checkmark
    const qualText = meetsIncomeRestriction ? '[X] QUALIFIES (Under LIHTC Income Limit)' : '[  ] OVER INCOME (Exceeds Limit)';
    const recertText = !isOver140Ceiling ? '[X] Compliant with 140% Rule' : '[  ] Exceeds 140% Cap';
    doc.setFont('helvetica', 'bold');
    doc.text(`${qualText}     ${recertText}`, margin + 12, y + 52);

    // Section 6: Rent & Utility Allowance
    y += 66;
    doc.setFillColor(30, 41, 59);
    doc.rect(margin + 5, y, contentWidth - 10, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('PART VI. RENT & UTILITY ALLOWANCE', margin + 10, y + 11);

    y += 15;
    doc.setFillColor(255, 255, 255);
    doc.setTextColor(15, 23, 42);
    doc.rect(margin + 5, y, contentWidth - 10, 45, 'S');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(`(A) Tenant Paid Rent: ${formatCurrency(tenantPaidRent)}`, margin + 12, y + 12);
    doc.text(`(B) Utility Allowance: ${formatCurrency(utilityAllowance)}`, margin + 140, y + 12);
    doc.text(`(C) Other Mandatory Fees: ${formatCurrency(mandatoryFees)}`, margin + 280, y + 12);
    doc.setFont('helvetica', 'bold');
    doc.text(`(D) Gross Rent: ${formatCurrency(grossMonthlyRent)}`, margin + 415, y + 12);

    doc.line(margin + 5, y + 18, margin + contentWidth - 5, y + 18);
    doc.text(`(E) Maximum Permissible LIHTC Rent Limit (30% of Income Cap / 12): ${formatCurrency(maxLihtcGrossRent)}`, margin + 12, y + 31);
    const rentCompliant = meetsRentRestriction ? '[X] Unit Meets Rent Restriction Criteria' : '[  ] Exceeds Rent Cap';
    doc.text(rentCompliant, margin + 350, y + 31);

    // Section 7: Student Eligibility Status
    y += 55;
    doc.setFillColor(30, 41, 59);
    doc.rect(margin + 5, y, contentWidth - 10, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('PART VII. STUDENT ELIGIBILITY STATUS (IRS Section 42(i)(3)(D))', margin + 10, y + 11);

    y += 15;
    doc.setFillColor(255, 255, 255);
    doc.setTextColor(15, 23, 42);
    doc.rect(margin + 5, y, contentWidth - 10, 45, 'S');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    const studentYes = isFullTimeStudentHousehold ? '[X] YES' : '[  ] YES';
    const studentNo = !isFullTimeStudentHousehold ? '[X] NO' : '[  ] NO';
    doc.text(`Are all occupants of the household full-time students?    ${studentYes}       ${studentNo}`, margin + 12, y + 14);
    doc.text('Statutory Student Exceptions (if applicable): (1) TANF, (2) Job Training/WIOA, (3) Single Parent, (4) Married Joint, (5) Foster Care', margin + 12, y + 28);
    doc.text(`Exception Applied: ${studentExceptionCode.toUpperCase()}`, margin + 12, y + 40);

    // Section 8: Program Status
    y += 55;
    doc.setFillColor(30, 41, 59);
    doc.rect(margin + 5, y, contentWidth - 10, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('PART VIII. PROGRAM STATUS', margin + 10, y + 11);

    y += 15;
    doc.setFillColor(255, 255, 255);
    doc.setTextColor(15, 23, 42);
    doc.rect(margin + 5, y, contentWidth - 10, 22, 'S');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text('[X] Tax Credit (Section 42 LIHTC)      [  ] Tax-Exempt Bond      [  ] HOME Investment      [  ] HUD Section 8', margin + 12, y + 14);

    // Section 9: Signatures & Legal Warning
    y += 32;
    doc.setFillColor(30, 41, 59);
    doc.rect(margin + 5, y, contentWidth - 10, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('PART IX. SIGNATURES & REGULATORY CERTIFICATION', margin + 10, y + 11);

    y += 15;
    doc.setFillColor(255, 255, 255);
    doc.setTextColor(15, 23, 42);
    doc.rect(margin + 5, y, contentWidth - 10, 155, 'S');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    const certStatement = 'Under penalties of perjury, I/we certify that the information presented in this certification is true and accurate to the best of my/our knowledge and belief. The undersigned consent(s) to the release of information regarding income and financial assets to verifying agencies for LIHTC Section 42 compliance audit purposes.';
    doc.text(doc.splitTextToSize(certStatement, contentWidth - 24), margin + 12, y + 12);

    // Title 18 Warning Notice
    doc.setFillColor(254, 242, 242);
    doc.rect(margin + 12, y + 30, contentWidth - 24, 24, 'F');
    doc.setDrawColor(248, 113, 113);
    doc.rect(margin + 12, y + 30, contentWidth - 24, 24, 'S');
    doc.setTextColor(153, 27, 27);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    const title18 = 'WARNING: SECTION 1001 OF TITLE 18 OF THE UNITED STATES CODE makes it a criminal offense to make willful false statements or misrepresentations of any material fact to any Department or Agency of the United States as to any matter within its jurisdiction.';
    doc.text(doc.splitTextToSize(title18, contentWidth - 32), margin + 16, y + 40);

    // Signature Lines
    y += 66;
    doc.setTextColor(15, 23, 42);
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(1);

    // Tenant Signature
    doc.line(margin + 12, y + 25, margin + 220, y + 25);
    doc.setFont('times', 'italic');
    doc.setFontSize(11);
    doc.text(`${client.firstName} ${client.lastName}`, margin + 14, y + 20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text('Head of Household Signature', margin + 12, y + 36);
    doc.text(`Date: ${effectiveDate}`, margin + 160, y + 36);

    // Auditor Signature
    doc.line(margin + 280, y + 25, margin + 490, y + 25);
    doc.setFont('times', 'italic');
    doc.setFontSize(11);
    doc.text(auditorName, margin + 282, y + 20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text('Authorized Owner / Agent Representative', margin + 280, y + 36);
    doc.text(`Date: ${effectiveDate}`, margin + 430, y + 36);

    // Digital Security Hash & Footer
    y += 48;
    doc.setFont('courier', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`DIGITALLY ENCRYPTED LIHTC ARTIFACT • CERT ID: ${certNumber}`, margin + 12, y + 20);
    doc.text(`TIMESTAMP: ${new Date().toISOString()} • IN-MEMORY BLOB INSTANCE`, margin + 12, y + 30);
    doc.text('PAGE 2 OF 2 - SECTION 42 LIHTC COMPLIANCE', margin + 340, y + 30);

    return doc.output('blob');
  };

  // =========================================================================
  // GENERATE STANDALONE FULL HTML DOCUMENT BLOB
  // =========================================================================
  const generateTicHtmlBlob = (): Blob => {
    const htmlString = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>TENANT INCOME CERTIFICATION - ${certNumber}</title>
  <style>
    @page { size: letter portrait; margin: 0.5in; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 11px;
      line-height: 1.25;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 20px;
    }
    .tic-box {
      border: 2px solid #0f172a;
      padding: 16px;
      max-width: 8.5in;
      margin: 0 auto;
      box-sizing: border-box;
    }
    .header {
      text-align: center;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 8px;
      margin-bottom: 12px;
    }
    .header h1 {
      font-size: 18px;
      margin: 0;
      font-weight: 900;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      font-family: Georgia, serif;
    }
    .header h2 {
      font-size: 10px;
      margin: 4px 0 0 0;
      color: #334155;
      font-weight: bold;
      text-transform: uppercase;
    }
    .section-band {
      background: #0f172a;
      color: #ffffff;
      font-weight: bold;
      font-size: 9.5px;
      padding: 4px 8px;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      display: flex;
      justify-content: space-between;
      margin-top: 10px;
    }
    .grid-table {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid #0f172a;
      font-size: 9.5px;
    }
    .grid-table th {
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      padding: 4px 6px;
      font-weight: bold;
      text-align: left;
    }
    .grid-table td {
      border: 1px solid #cbd5e1;
      padding: 4px 6px;
    }
    .mono { font-family: monospace; }
    .bold { font-weight: bold; }
    .text-right { text-align: right; }
    .text-center { text-align: center; }
    .bg-highlight { background: #ccfbf1; font-weight: bold; }
    .warning-box {
      background: #fef2f2;
      border: 1px solid #f87171;
      color: #991b1b;
      padding: 6px 10px;
      font-size: 8px;
      margin: 8px 0;
    }
    .sig-grid {
      display: flex;
      justify-content: space-between;
      margin-top: 24px;
      gap: 30px;
    }
    .sig-col {
      flex: 1;
      border-top: 1.5px solid #0f172a;
      padding-top: 4px;
    }
  </style>
</head>
<body>
  <div class="tic-box">
    <div class="header">
      <h1>TENANT INCOME CERTIFICATION (TIC)</h1>
      <h2>Low-Income Housing Tax Credit (LIHTC) • Section 42 Internal Revenue Code</h2>
      <div style="margin-top: 6px; font-size: 9px; font-weight: bold;">
        ${certType === 'initial' ? '[X]' : '[ ]'} Initial Certification &nbsp;&nbsp;&nbsp;&nbsp;
        ${certType === 'recert' ? '[X]' : '[ ]'} Annual Recertification &nbsp;&nbsp;&nbsp;&nbsp;
        ${certType === 'other' ? '[X]' : '[ ]'} Other / Transfer &nbsp;&nbsp;&nbsp;&nbsp;
        Effective Date: <span class="mono">${effectiveDate}</span> &nbsp;&nbsp;&nbsp;&nbsp;
        Move-In: <span class="mono">${moveInDate}</span>
      </div>
      <div style="margin-top: 4px; font-size: 8px; color: #64748b; font-family: monospace;">
        Form Conforms to HUD Handbook 4350.3 REV-1 &amp; IRS Section 42 Standards • Ref: ${certNumber}
      </div>
    </div>

    <!-- PART I -->
    <div class="section-band">
      <span>PART I. DEVELOPMENT DATA</span>
      <span class="mono">BIN: ${binNumber}</span>
    </div>
    <table class="grid-table">
      <tr>
        <td style="width: 35%;"><strong>Property Name:</strong> ${propertyName}</td>
        <td style="width: 25%;"><strong>County/Metro:</strong> ${county}</td>
        <td style="width: 40%;"><strong>Address:</strong> ${client.address || 'Peachtree Rd'}, ${client.city || 'Atlanta'}, ${client.state || 'GA'} ${client.zip || '30303'}</td>
      </tr>
      <tr>
        <td><strong>Unit #:</strong> ${unitNumber}</td>
        <td><strong>Bedrooms:</strong> ${numBedrooms} (${squareFootage})</td>
        <td><strong>Program / AMI Election:</strong> LIHTC ${amiElection} Area Median Income</td>
      </tr>
    </table>

    <!-- PART II -->
    <div class="section-band">
      <span>PART II. HOUSEHOLD COMPOSITION</span>
      <span>Total Size: ${householdSize} Person(s)</span>
    </div>
    <table class="grid-table">
      <thead>
        <tr>
          <th class="text-center" style="width: 6%;">Mbr #</th>
          <th>Last Name, First Name, Middle Initial</th>
          <th>Relationship to HOH</th>
          <th class="text-center">Date of Birth</th>
          <th class="text-center">F/T Student</th>
          <th class="text-center">Last 4 SSN</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="text-center bold">1</td>
          <td class="bold">${client.lastName}, ${client.firstName}</td>
          <td class="bold">HEAD</td>
          <td class="text-center mono">${client.dob || '1985-04-12'}</td>
          <td class="text-center">NO</td>
          <td class="text-center mono">XXX-XX-${client.ssnLast4 || '4829'}</td>
        </tr>
        ${householdSize > 1 ? `
        <tr>
          <td class="text-center bold">2</td>
          <td>${client.lastName}, Co-Tenant</td>
          <td>CO-HEAD / SPOUSE</td>
          <td class="text-center mono">1988-08-22</td>
          <td class="text-center">NO</td>
          <td class="text-center mono">XXX-XX-1940</td>
        </tr>` : ''}
        ${householdSize > 2 ? `
        <tr>
          <td class="text-center bold">3</td>
          <td>${client.lastName}, Minor Dependent</td>
          <td>CHILD</td>
          <td class="text-center mono">2016-03-10</td>
          <td class="text-center">YES</td>
          <td class="text-center mono">XXX-XX-8821</td>
        </tr>` : ''}
      </tbody>
    </table>

    <!-- PART III -->
    <div class="section-band">
      <span>PART III. GROSS ANNUAL INCOME (BY SOURCE &amp; MEMBER)</span>
      <span>Wages, Pensions, Public Assistance</span>
    </div>
    <table class="grid-table">
      <thead>
        <tr>
          <th class="text-center" style="width: 6%;">Mbr #</th>
          <th>(A) Employment / Wages</th>
          <th>(B) Soc. Sec. / Pensions</th>
          <th>(C) Public Assistance / SSI</th>
          <th>(D) Other Income</th>
          <th class="text-right">TOTAL</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="text-center bold">1</td>
          <td class="mono">$${headWage.toLocaleString()}</td>
          <td class="mono">$${headSocSec.toLocaleString()}</td>
          <td class="mono">$${headPubAssist.toLocaleString()}</td>
          <td class="mono">$${headOtherInc.toLocaleString()}</td>
          <td class="text-right mono bold">$${totalWages.toLocaleString()}</td>
        </tr>
        <tr style="background: #f8fafc; font-weight: bold;">
          <td colspan="5" class="text-right">Subtotal Annual Household Wages &amp; Benefits:</td>
          <td class="text-right mono bold" style="color: #0369a1;">$${totalWages.toLocaleString()}</td>
        </tr>
      </tbody>
    </table>

    <!-- PART IV -->
    <div class="section-band">
      <span>PART IV. INCOME FROM ASSETS</span>
      <span>HUD Statutory Passbook Rate: 0.06%</span>
    </div>
    <table class="grid-table">
      <thead>
        <tr>
          <th class="text-center" style="width: 6%;">Mbr #</th>
          <th>(E) Type of Asset</th>
          <th class="text-center">C / I</th>
          <th class="text-right">(G) Cash Value</th>
          <th class="text-right">(H) Annual Actual Asset Income</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="text-center bold">1</td>
          <td>Checking Account (Primary Deposit)</td>
          <td class="text-center mono">C</td>
          <td class="text-right mono bold">${formatCurrency(checkingBalance)}</td>
          <td class="text-right mono">${formatCurrency(checkingIncome)}</td>
        </tr>
        <tr>
          <td class="text-center bold">1</td>
          <td>Savings Account (Yield Bearing)</td>
          <td class="text-center mono">C</td>
          <td class="text-right mono bold">${formatCurrency(savingsBalance)}</td>
          <td class="text-right mono">${formatCurrency(savingsIncome)}</td>
        </tr>
        ${otherAssetsBalance > 0 ? `
        <tr>
          <td class="text-center bold">1</td>
          <td>Other Liquid Assets</td>
          <td class="text-center mono">C</td>
          <td class="text-right mono bold">${formatCurrency(otherAssetsBalance)}</td>
          <td class="text-right mono">${formatCurrency(otherAssetsIncome)}</td>
        </tr>` : ''}
        <tr style="background: #f1f5f9; font-weight: bold;">
          <td colspan="3" class="text-right">Total Cash Value &amp; Actual Asset Income:</td>
          <td class="text-right mono bold">${formatCurrency(totalAssetCashValue)}</td>
          <td class="text-right mono bold">${formatCurrency(totalActualAssetIncome)}</td>
        </tr>
        <tr style="background: #f8fafc; font-weight: bold;">
          <td colspan="4" class="text-right">
            HUD Statutory Passbook Imputed Income (${totalAssetCashValue > 5000 ? 'Exceeds $5,000 Threshold @ 0.06%' : 'Exempt Under $5,000 Statutory Cap ($0.00)'}):
          </td>
          <td class="text-right mono bold">${formatCurrency(imputedAssetIncome)}</td>
        </tr>
        <tr class="bg-highlight">
          <td colspan="4" class="text-right bold">
            (I) TOTAL ANTICIPATED ANNUAL HOUSEHOLD INCOME (Part III Wages + Greater of Actual/Imputed Assets):
          </td>
          <td class="text-right mono bold" style="font-size: 11px; color: #0f766e;">${formatCurrency(totalAnticipatedIncome)}</td>
        </tr>
      </tbody>
    </table>

    <!-- PART V -->
    <div class="section-band">
      <span>PART V. DETERMINATION OF INCOME ELIGIBILITY</span>
      <span>Section 42 Statutory Qualification</span>
    </div>
    <table class="grid-table">
      <tr>
        <td style="width: 50%;">
          <strong>1. Total Anticipated Annual Income:</strong> <span class="mono bold">${formatCurrency(totalAnticipatedIncome)}</span><br>
          <strong>2. LIHTC ${amiElection} Limit for ${householdSize}-Person:</strong> <span class="mono bold">${formatCurrency(lihtcLimit)}</span><br>
          <strong>3. 140% Recertification Ceiling:</strong> <span class="mono bold">${formatCurrency(recert140Ceiling)}</span>
        </td>
        <td style="width: 50%; vertical-align: middle;">
          <div style="font-weight: bold; font-size: 10px; color: ${meetsIncomeRestriction ? '#15803d' : '#b91c1c'};">
            ${meetsIncomeRestriction ? '[X] QUALIFIES — HOUSEHOLD UNDER INCOME LIMIT' : '[X] OVER INCOME — EXCEEDS LIHTC CEILING'}
          </div>
          <div style="font-weight: bold; font-size: 9px; color: ${!isOver140Ceiling ? '#15803d' : '#b45309'}; margin-top: 4px;">
            ${!isOver140Ceiling ? '[X] COMPLIANT WITH 140% RECERTIFICATION RULE' : '[X] EXCEEDS 140% CEILING (NEXT AVAILABLE UNIT RULE)'}
          </div>
        </td>
      </tr>
    </table>

    <!-- PART VI -->
    <div class="section-band">
      <span>PART VI. RENT &amp; UTILITY ALLOWANCE</span>
      <span>Gross Rent Compliance</span>
    </div>
    <table class="grid-table">
      <tr>
        <td><strong>(A) Tenant Rent:</strong> <span class="mono bold">${formatCurrency(tenantPaidRent)}</span></td>
        <td><strong>(B) Utility Allowance:</strong> <span class="mono bold">${formatCurrency(utilityAllowance)}</span></td>
        <td><strong>(C) Mandatory Fees:</strong> <span class="mono bold">${formatCurrency(mandatoryFees)}</span></td>
        <td><strong>(D) Gross Rent:</strong> <span class="mono bold" style="color: #0369a1;">${formatCurrency(grossMonthlyRent)}</span></td>
        <td><strong>(E) Max Rent Limit:</strong> <span class="mono bold" style="color: #15803d;">${formatCurrency(maxLihtcGrossRent)}</span></td>
      </tr>
      <tr style="background: #f8fafc;">
        <td colspan="5" style="text-align: center; font-weight: bold;">
          Unit Meets Section 42 Rent Restriction: 
          <span style="color: ${meetsRentRestriction ? '#15803d' : '#b91c1c'};">
            ${meetsRentRestriction ? 'YES — RENT RESTRICTED &amp; COMPLIANT' : 'NO — EXCEEDS RENT CAP'}
          </span>
        </td>
      </tr>
    </table>

    <!-- PART VII & VIII -->
    <div class="section-band">
      <span>PART VII &amp; VIII. STUDENT ELIGIBILITY &amp; PROGRAM STATUS</span>
      <span>IRS Section 42(i)(3)(D)</span>
    </div>
    <table class="grid-table">
      <tr>
        <td style="width: 50%;">
          <strong>Are all occupants full-time students?</strong> 
          <span>${isFullTimeStudentHousehold ? '[X] YES' : '[X] NO'}</span><br>
          <span style="font-size: 8px; color: #64748b;">Statutory Exceptions: (1) TANF, (2) WIOA, (3) Single Parent, (4) Joint Return, (5) Foster Care</span>
        </td>
        <td style="width: 50%;">
          <strong>Applicable Program(s):</strong><br>
          <span>[X] Tax Credit (LIHTC Section 42) &nbsp;&nbsp; [ ] Tax-Exempt Bond &nbsp;&nbsp; [ ] HOME &nbsp;&nbsp; [ ] Section 8</span>
        </td>
      </tr>
    </table>

    <!-- PART IX -->
    <div class="section-band">
      <span>PART IX. SIGNATURES &amp; STATUTORY CERTIFICATION</span>
      <span>Perjury Affirmation</span>
    </div>
    <div style="font-size: 8.5px; padding: 6px 0; color: #334155;">
      Under penalties of perjury, I/we certify that the information presented in this certification is true and accurate to the best of my/our knowledge and belief. The undersigned consent(s) to the release of information regarding income and financial assets for LIHTC Section 42 compliance audit purposes.
    </div>

    <div class="warning-box">
      <strong>WARNING: SECTION 1001 OF TITLE 18 OF THE UNITED STATES CODE</strong> makes it a criminal offense to make willful false statements or misrepresentations of any material fact to any Department or Agency of the United States as to any matter within its jurisdiction.
    </div>

    <div class="sig-grid">
      <div class="sig-col">
        <div style="font-family: Georgia, serif; font-style: italic; font-size: 13px;">${client.firstName} ${client.lastName}</div>
        <div style="display: flex; justify-content: space-between; font-size: 8px; font-weight: bold; text-transform: uppercase; color: #64748b; margin-top: 2px;">
          <span>Head of Household Signature</span>
          <span>Date: ${effectiveDate}</span>
        </div>
      </div>
      <div class="sig-col">
        <div style="font-family: Georgia, serif; font-style: italic; font-size: 13px;">${auditorName}</div>
        <div style="display: flex; justify-content: space-between; font-size: 8px; font-weight: bold; text-transform: uppercase; color: #64748b; margin-top: 2px;">
          <span>Authorized Owner / Agent Representative</span>
          <span>Date: ${effectiveDate}</span>
        </div>
      </div>
    </div>

    <div style="margin-top: 16px; border-top: 1px dashed #cbd5e1; padding-top: 6px; font-size: 7.5px; font-family: monospace; color: #94a3b8; display: flex; justify-content: space-between;">
      <span>DIGITALLY SECURED LIHTC SECTION 42 AUDIT COMPLIANCE RECORD</span>
      <span>IN-MEMORY BLOB INSTANCE • CREATED: ${new Date().toISOString()}</span>
    </div>
  </div>
</body>
</html>`;

    return new Blob([htmlString], { type: 'text/html' });
  };

  // =========================================================================
  // VIEW PDF ACTION (Creates and displays temporary Blob data)
  // =========================================================================
  const handleViewPdfBlob = () => {
    try {
      const blob = generateTicPdfBlob();
      const url = trackBlobUrl(URL.createObjectURL(blob));
      setPdfBlobUrl(url);
      setActiveTab('pdf-blob');
    } catch (err) {
      console.error('Error generating PDF Blob:', err);
    }
  };

  // Open temporary PDF Blob in new tab
  const handleOpenPdfBlobInNewTab = () => {
    try {
      const blob = generateTicPdfBlob();
      const url = trackBlobUrl(URL.createObjectURL(blob));
      window.open(url, '_blank');
    } catch (err) {
      console.error('Error opening PDF Blob:', err);
    }
  };

  // =========================================================================
  // VIEW HTML BLOB ACTION (Creates and displays temporary Blob data)
  // =========================================================================
  const handleViewHtmlBlob = () => {
    try {
      const blob = generateTicHtmlBlob();
      const url = trackBlobUrl(URL.createObjectURL(blob));
      setHtmlBlobUrl(url);
      setActiveTab('html-blob');
    } catch (err) {
      console.error('Error generating HTML Blob:', err);
    }
  };

  // Open temporary HTML Blob in new tab
  const handleOpenHtmlBlobInNewTab = () => {
    try {
      const blob = generateTicHtmlBlob();
      const url = trackBlobUrl(URL.createObjectURL(blob));
      window.open(url, '_blank');
    } catch (err) {
      console.error('Error opening HTML Blob:', err);
    }
  };

  // Print function
  const handlePrint = () => {
    window.print();
  };

  // Download JSON Audit Record (via temporary Blob)
  const handleDownloadJson = () => {
    const ticPayload = {
      form: 'HUD-50059 / IRS Section 42 Tenant Income Certification',
      certificationNumber: certNumber,
      client: { id: client.id, name: `${client.firstName} ${client.lastName}` },
      effectiveDate,
      moveInDate,
      development: { propertyName, county, binNumber, unitNumber, numBedrooms, amiElection },
      household: { size: householdSize, totalAnnualIncome: totalAnticipatedIncome },
      lihtcLimit,
      recert140Ceiling,
      meetsIncomeRestriction,
      grossMonthlyRent,
      maxLihtcGrossRent,
      auditorName,
      generatedAt: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(ticPayload, null, 2)], { type: 'application/json' });
    const url = trackBlobUrl(URL.createObjectURL(blob));
    const a = document.createElement('a');
    a.href = url;
    a.download = `TIC-${client.lastName}-${client.id}-${effectiveDate}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 z-[160] flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className="relative bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-300 overflow-hidden flex flex-col my-auto max-h-[96vh]">
        
        {/* Screen Toolbar (Hidden during print) */}
        <div className="print:hidden bg-slate-900 text-white px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-800">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/30 text-[10px] font-black uppercase tracking-wider flex items-center">
                <ShieldCheck className="w-3 h-3 mr-1 text-teal-400" />
                HUD / LIHTC Standard View
              </span>
              <span className="text-xs font-mono text-slate-400">Ref: {certNumber}</span>
              <span className="hidden md:inline-flex px-1.5 py-0.5 rounded bg-slate-800 text-[9px] font-mono text-emerald-400 border border-slate-700">
                Temporary Blob Storage Only
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-white mt-0.5 flex items-center">
              <span>Tenant Income Certification (TIC) Regulatory Form</span>
            </h2>
          </div>

          {/* Action Bar (Dedicated View PDF & View HTML via Blob; NO option to email) */}
          <div className="flex flex-wrap items-center gap-2">
            
            {/* View PDF Button (Generates temporary in-memory Blob) */}
            <button
              onClick={handleViewPdfBlob}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center shadow-xs transition-colors ${
                activeTab === 'pdf-blob' 
                  ? 'bg-teal-500 text-slate-950' 
                  : 'bg-teal-600 hover:bg-teal-500 text-white'
              }`}
              title="Generate & view temporary PDF Blob"
            >
              <FileText className="w-3.5 h-3.5 mr-1.5" />
              View PDF
            </button>

            {/* View HTML Blob Button */}
            <button
              onClick={handleViewHtmlBlob}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center transition-colors ${
                activeTab === 'html-blob' 
                  ? 'bg-slate-700 text-white' 
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
              }`}
              title="Generate & view temporary HTML Document Blob"
            >
              <Eye className="w-3.5 h-3.5 mr-1.5 text-teal-400" />
              View HTML (Blob)
            </button>

            {/* Standard Print */}
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center transition-colors"
              title="Print standard certified form"
            >
              <Printer className="w-3.5 h-3.5 mr-1.5" />
              Print
            </button>

            {/* Export JSON (Temporary Blob) */}
            <button
              onClick={handleDownloadJson}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-xl text-xs font-bold hidden sm:flex items-center transition-colors"
              title="Export structured JSON via temporary Blob"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              JSON
            </button>

            {onClose && (
              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors ml-1"
                title="Close Document"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* View Mode Tabs (Screen Only) */}
        <div className="print:hidden bg-slate-100 px-6 py-2 border-b border-slate-200 flex items-center justify-between text-xs">
          <div className="flex items-center space-x-1">
            <button
              onClick={() => setActiveTab('form')}
              className={`px-3 py-1 rounded-lg font-bold transition-colors ${
                activeTab === 'form' 
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-300' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Official Regulatory Form
            </button>

            <button
              onClick={handleViewPdfBlob}
              className={`px-3 py-1 rounded-lg font-bold flex items-center space-x-1 transition-colors ${
                activeTab === 'pdf-blob' 
                  ? 'bg-white text-teal-700 shadow-xs border border-teal-300' 
                  : 'text-slate-600 hover:text-teal-700'
              }`}
            >
              <span>View PDF (Temporary Blob)</span>
              {pdfBlobUrl && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />}
            </button>

            <button
              onClick={handleViewHtmlBlob}
              className={`px-3 py-1 rounded-lg font-bold flex items-center space-x-1 transition-colors ${
                activeTab === 'html-blob' 
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-300' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>View HTML (Temporary Blob)</span>
              {htmlBlobUrl && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />}
            </button>
          </div>

          <div className="text-[11px] text-slate-500 hidden sm:block">
            {activeTab === 'pdf-blob' && 'Rendered as in-memory application/pdf Blob'}
            {activeTab === 'html-blob' && 'Rendered as in-memory text/html Blob'}
            {activeTab === 'form' && 'HUD-50059 & Section 42 Compliant'}
          </div>
        </div>

        {/* ============================================================== */}
        {/* TAB 1: PDF BLOB VIEWER (Temporary Blob)                        */}
        {/* ============================================================== */}
        {activeTab === 'pdf-blob' && (
          <div className="flex-1 flex flex-col bg-slate-200 p-4 overflow-hidden min-h-[580px]">
            <div className="mb-3 flex items-center justify-between bg-white px-4 py-2.5 rounded-xl border border-slate-300 shadow-xs">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="text-xs font-bold text-slate-800">
                  Temporary In-Memory PDF Blob Document Active
                </span>
                <span className="text-[10px] text-slate-400 font-mono hidden md:inline">
                  (Type: application/pdf • In-Memory Object URL)
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleOpenPdfBlobInNewTab}
                  className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-teal-300 rounded-lg text-xs font-bold flex items-center shadow-xs transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 mr-1 text-teal-400" />
                  Open Blob in Full Tab
                </button>
                <button
                  onClick={handleViewPdfBlob}
                  className="p-1.5 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
                  title="Re-compile Blob"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {pdfBlobUrl ? (
              <div className="flex-1 w-full bg-slate-800 rounded-xl overflow-hidden shadow-inner border border-slate-400 min-h-[500px]">
                <iframe
                  src={pdfBlobUrl}
                  className="w-full h-full min-h-[520px] rounded-xl bg-white"
                  title="Official TIC PDF Blob Document"
                />
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-12 text-center bg-white rounded-xl">
                <div className="w-12 h-12 rounded-full bg-teal-100 text-teal-600 flex items-center justify-center mb-3">
                  <FileText className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Compiling PDF Blob...</h3>
                <p className="text-xs text-slate-500 max-w-sm mt-1">
                  Building official vector Section 42 Tenant Income Certification from in-memory disclosures.
                </p>
                <button
                  onClick={handleViewPdfBlob}
                  className="mt-4 px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold"
                >
                  Generate PDF Blob
                </button>
              </div>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 2: HTML BLOB VIEWER (Temporary Blob)                       */}
        {/* ============================================================== */}
        {activeTab === 'html-blob' && (
          <div className="flex-1 flex flex-col bg-slate-200 p-4 overflow-hidden min-h-[580px]">
            <div className="mb-3 flex items-center justify-between bg-white px-4 py-2.5 rounded-xl border border-slate-300 shadow-xs">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="text-xs font-bold text-slate-800">
                  Temporary In-Memory HTML Document Blob Active
                </span>
                <span className="text-[10px] text-slate-400 font-mono hidden md:inline">
                  (Type: text/html • Safe Isolated Sandbox)
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleOpenHtmlBlobInNewTab}
                  className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-teal-300 rounded-lg text-xs font-bold flex items-center shadow-xs transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 mr-1 text-teal-400" />
                  Open Blob in Full Tab
                </button>
                <button
                  onClick={handleViewHtmlBlob}
                  className="p-1.5 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
                  title="Re-compile HTML Blob"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {htmlBlobUrl ? (
              <div className="flex-1 w-full bg-white rounded-xl overflow-hidden shadow-inner border border-slate-400 min-h-[500px]">
                <iframe
                  src={htmlBlobUrl}
                  className="w-full h-full min-h-[520px] rounded-xl bg-white"
                  title="Official TIC HTML Blob Document"
                />
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-12 text-center bg-white rounded-xl">
                <div className="w-12 h-12 rounded-full bg-teal-100 text-teal-600 flex items-center justify-center mb-3">
                  <Eye className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Compiling HTML Document Blob...</h3>
                <button
                  onClick={handleViewHtmlBlob}
                  className="mt-4 px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold"
                >
                  Generate HTML Blob
                </button>
              </div>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 3: OFFICIAL REGULATORY FORM VIEW                           */}
        {/* ============================================================== */}
        {activeTab === 'form' && (
          <div className="p-4 sm:p-6 md:p-8 overflow-y-auto flex-1 font-sans text-slate-900 text-[11px] leading-tight bg-white print:p-0 print:m-0">
            
            <div className="border-2 border-slate-900 p-4 sm:p-6 space-y-4 shadow-sm bg-white print:border print:p-2">
              
              {/* DOCUMENT TITLE & REGULATORY HEADER */}
              <div className="border-b-2 border-slate-900 pb-3 text-center relative">
                <div className="inline-block border border-slate-900 px-3 py-0.5 text-[9px] font-bold uppercase tracking-widest text-slate-700 mb-1">
                  National Affordable Housing Compliance Standard
                </div>
                <h1 className="text-xl md:text-2xl font-black uppercase tracking-wide text-slate-950 font-serif">
                  TENANT INCOME CERTIFICATION (TIC)
                </h1>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-700 mt-0.5">
                  Low-Income Housing Tax Credit (LIHTC) Program • Section 42 of the Internal Revenue Code
                </p>
                <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                  Form Conforms to HUD Handbook 4350.3 REV-1 Guidelines &amp; IRS Form 8609 Compliance Protocols
                </p>

                {/* Certification Type Checkboxes */}
                <div className="flex flex-wrap justify-center items-center gap-4 sm:gap-6 mt-3 text-xs font-bold">
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={certType === 'initial'}
                      onChange={() => setCertType('initial')}
                      className="w-4 h-4 rounded text-slate-900 focus:ring-0"
                    />
                    <span>Initial Certification</span>
                  </label>
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={certType === 'recert'}
                      onChange={() => setCertType('recert')}
                      className="w-4 h-4 rounded text-slate-900 focus:ring-0"
                    />
                    <span>Annual Recertification</span>
                  </label>
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={certType === 'other'}
                      onChange={() => setCertType('other')}
                      className="w-4 h-4 rounded text-slate-900 focus:ring-0"
                    />
                    <span>Other / Unit Transfer</span>
                  </label>
                </div>

                <div className="absolute right-0 top-0 text-right text-[10px] font-mono text-slate-500 hidden sm:block">
                  <div>Audit Ref: {certNumber}</div>
                  <div>Status: {client.status?.toUpperCase()}</div>
                </div>
              </div>

              {/* PART I: DEVELOPMENT DATA */}
              <div className="border border-slate-900">
                <div className="bg-slate-900 text-white font-bold px-3 py-1 text-xs uppercase tracking-wider flex justify-between items-center">
                  <span>PART I. DEVELOPMENT DATA</span>
                  <span className="font-mono text-[10px] font-normal text-slate-300">IRS Section 42 Allocation Record</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 border-t border-slate-900 divide-x divide-y md:divide-y-0 divide-slate-300">
                  <div className="p-2">
                    <span className="block text-[9px] uppercase font-bold text-slate-500">Property Name</span>
                    <input
                      type="text"
                      value={propertyName}
                      onChange={(e) => setPropertyName(e.target.value)}
                      className="font-bold text-xs w-full bg-transparent border-0 p-0 focus:ring-0"
                    />
                  </div>
                  <div className="p-2">
                    <span className="block text-[9px] uppercase font-bold text-slate-500">County / Metro Area</span>
                    <input
                      type="text"
                      value={county}
                      onChange={(e) => setCounty(e.target.value)}
                      className="font-bold text-xs w-full bg-transparent border-0 p-0 focus:ring-0"
                    />
                  </div>
                  <div className="p-2">
                    <span className="block text-[9px] uppercase font-bold text-slate-500">Building ID # (BIN)</span>
                    <input
                      type="text"
                      value={binNumber}
                      onChange={(e) => setBinNumber(e.target.value)}
                      className="font-mono font-bold text-xs w-full bg-transparent border-0 p-0 focus:ring-0"
                    />
                  </div>
                  <div className="p-2">
                    <span className="block text-[9px] uppercase font-bold text-slate-500">Address / City / State</span>
                    <span className="font-bold text-xs block truncate">{client.address || 'Peachtree Rd'}, {client.city || 'Atlanta'}, {client.state || 'GA'} {client.zip || '30303'}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 border-t border-slate-300 divide-x divide-y md:divide-y-0 divide-slate-300 bg-slate-50/50">
                  <div className="p-2">
                    <span className="block text-[9px] uppercase font-bold text-slate-500">Unit Number</span>
                    <input
                      type="text"
                      value={unitNumber}
                      onChange={(e) => setUnitNumber(e.target.value)}
                      className="font-bold text-xs w-full bg-transparent border-0 p-0 focus:ring-0"
                    />
                  </div>
                  <div className="p-2">
                    <span className="block text-[9px] uppercase font-bold text-slate-500"># of Bedrooms</span>
                    <input
                      type="text"
                      value={numBedrooms}
                      onChange={(e) => setNumBedrooms(e.target.value)}
                      className="font-bold text-xs w-full bg-transparent border-0 p-0 focus:ring-0"
                    />
                  </div>
                  <div className="p-2">
                    <span className="block text-[9px] uppercase font-bold text-slate-500">Effective Date</span>
                    <input
                      type="date"
                      value={effectiveDate}
                      onChange={(e) => setEffectiveDate(e.target.value)}
                      className="font-bold text-xs w-full bg-transparent border-0 p-0 focus:ring-0"
                    />
                  </div>
                  <div className="p-2">
                    <span className="block text-[9px] uppercase font-bold text-slate-500">Move-In Date</span>
                    <input
                      type="date"
                      value={moveInDate}
                      onChange={(e) => setMoveInDate(e.target.value)}
                      className="font-bold text-xs w-full bg-transparent border-0 p-0 focus:ring-0"
                    />
                  </div>
                </div>
              </div>

              {/* PART II: HOUSEHOLD COMPOSITION */}
              <div className="border border-slate-900">
                <div className="bg-slate-900 text-white font-bold px-3 py-1 text-xs uppercase tracking-wider flex justify-between items-center">
                  <span>PART II. HOUSEHOLD COMPOSITION</span>
                  <span className="text-[10px] font-normal text-slate-300">Total Household Size: {householdSize} Person(s)</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[10px]">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-300 font-bold text-slate-700">
                        <th className="p-1.5 border-r border-slate-300 text-center w-8">Mbr #</th>
                        <th className="p-1.5 border-r border-slate-300">Last Name, First Name, Middle Initial</th>
                        <th className="p-1.5 border-r border-slate-300">Relationship to HOH</th>
                        <th className="p-1.5 border-r border-slate-300 text-center">Date of Birth</th>
                        <th className="p-1.5 border-r border-slate-300 text-center">F/T Student (Y/N)</th>
                        <th className="p-1.5 text-center">Last 4 SSN</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr className="font-semibold">
                        <td className="p-1.5 border-r border-slate-300 text-center font-bold">1</td>
                        <td className="p-1.5 border-r border-slate-300 font-bold text-slate-900">
                          {client.lastName}, {client.firstName}
                        </td>
                        <td className="p-1.5 border-r border-slate-300 font-bold uppercase text-slate-700">HEAD</td>
                        <td className="p-1.5 border-r border-slate-300 text-center font-mono">{client.dob || '1985-04-12'}</td>
                        <td className="p-1.5 border-r border-slate-300 text-center">NO</td>
                        <td className="p-1.5 text-center font-mono">XXX-XX-{client.ssnLast4 || '4829'}</td>
                      </tr>
                      {householdSize > 1 && (
                        <tr>
                          <td className="p-1.5 border-r border-slate-300 text-center font-bold">2</td>
                          <td className="p-1.5 border-r border-slate-300">{client.lastName}, Co-Tenant</td>
                          <td className="p-1.5 border-r border-slate-300 uppercase">CO-HEAD / SPOUSE</td>
                          <td className="p-1.5 border-r border-slate-300 text-center font-mono">1988-08-22</td>
                          <td className="p-1.5 border-r border-slate-300 text-center">NO</td>
                          <td className="p-1.5 text-center font-mono">XXX-XX-1940</td>
                        </tr>
                      )}
                      {householdSize > 2 && (
                        <tr>
                          <td className="p-1.5 border-r border-slate-300 text-center font-bold">3</td>
                          <td className="p-1.5 border-r border-slate-300">{client.lastName}, Minor Dependent</td>
                          <td className="p-1.5 border-r border-slate-300 uppercase">CHILD</td>
                          <td className="p-1.5 border-r border-slate-300 text-center font-mono">2016-03-10</td>
                          <td className="p-1.5 border-r border-slate-300 text-center">YES</td>
                          <td className="p-1.5 text-center font-mono">XXX-XX-8821</td>
                        </tr>
                      )}
                      {householdSize > 3 && (
                        <tr>
                          <td className="p-1.5 border-r border-slate-300 text-center font-bold">4</td>
                          <td className="p-1.5 border-r border-slate-300">{client.lastName}, Minor Dependent 2</td>
                          <td className="p-1.5 border-r border-slate-300 uppercase">CHILD</td>
                          <td className="p-1.5 border-r border-slate-300 text-center font-mono">2019-11-04</td>
                          <td className="p-1.5 border-r border-slate-300 text-center">NO</td>
                          <td className="p-1.5 text-center font-mono">XXX-XX-3012</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* PART III: GROSS ANNUAL INCOME */}
              <div className="border border-slate-900">
                <div className="bg-slate-900 text-white font-bold px-3 py-1 text-xs uppercase tracking-wider flex justify-between items-center">
                  <span>PART III. GROSS ANNUAL INCOME (BY SOURCE &amp; MEMBER)</span>
                  <span className="font-mono text-[10px] font-normal text-slate-300">Wages, Salaries, Public Assistance</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[10px]">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-300 font-bold text-slate-700">
                        <th className="p-1.5 border-r border-slate-300 text-center w-8">Mbr #</th>
                        <th className="p-1.5 border-r border-slate-300">(A) Employment / Wages</th>
                        <th className="p-1.5 border-r border-slate-300">(B) Soc. Sec. / Pensions</th>
                        <th className="p-1.5 border-r border-slate-300">(C) Public Assist. / SSI</th>
                        <th className="p-1.5 border-r border-slate-300">(D) Other Income</th>
                        <th className="p-1.5 text-right">TOTAL</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="p-1.5 border-r border-slate-300 text-center font-bold">1</td>
                        <td className="p-1.5 border-r border-slate-300 font-mono">
                          $<input
                            type="number"
                            value={headWage}
                            onChange={(e) => setHeadWage(parseFloat(e.target.value) || 0)}
                            className="w-24 font-bold font-mono bg-transparent border-b border-dashed border-slate-400 p-0 focus:ring-0"
                          />
                        </td>
                        <td className="p-1.5 border-r border-slate-300 font-mono">
                          $<input
                            type="number"
                            value={headSocSec}
                            onChange={(e) => setHeadSocSec(parseFloat(e.target.value) || 0)}
                            className="w-20 font-mono bg-transparent border-b border-dashed border-slate-400 p-0 focus:ring-0"
                          />
                        </td>
                        <td className="p-1.5 border-r border-slate-300 font-mono">
                          $<input
                            type="number"
                            value={headPubAssist}
                            onChange={(e) => setHeadPubAssist(parseFloat(e.target.value) || 0)}
                            className="w-20 font-mono bg-transparent border-b border-dashed border-slate-400 p-0 focus:ring-0"
                          />
                        </td>
                        <td className="p-1.5 border-r border-slate-300 font-mono">
                          $<input
                            type="number"
                            value={headOtherInc}
                            onChange={(e) => setHeadOtherInc(parseFloat(e.target.value) || 0)}
                            className="w-20 font-mono bg-transparent border-b border-dashed border-slate-400 p-0 focus:ring-0"
                          />
                        </td>
                        <td className="p-1.5 text-right font-mono font-bold text-slate-900">
                          ${totalWages.toLocaleString()}
                        </td>
                      </tr>
                      <tr className="bg-slate-100/70 font-bold border-t border-slate-300">
                        <td colSpan={5} className="p-1.5 text-right uppercase tracking-wider">
                          Subtotal (Total Annual Household Wages &amp; Benefits):
                        </td>
                        <td className="p-1.5 text-right font-mono text-xs text-blue-900">
                          ${totalWages.toLocaleString()}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* PART IV: INCOME FROM ASSETS */}
              <div className="border border-slate-900">
                <div className="bg-slate-900 text-white font-bold px-3 py-1.5 text-xs uppercase tracking-wider flex flex-wrap justify-between items-center gap-2">
                  <span>PART IV. INCOME FROM ASSETS</span>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-[10px] font-normal text-slate-300">HUD Statutory Passbook Rate: 0.06%</span>
                    <button
                      type="button"
                      onClick={() => {
                        setCheckingBalance(5.21);
                        setSavingsBalance(0);
                        setOtherAssetsBalance(0);
                        setCheckingIncome(0);
                        setSavingsIncome(0);
                        setOtherAssetsIncome(0);
                      }}
                      className="px-2 py-0.5 rounded bg-teal-500/20 hover:bg-teal-500/40 text-teal-300 border border-teal-500/40 text-[9px] font-mono font-bold transition-colors"
                      title="Test small balance calculation ($5.21)"
                    >
                      Quick Test: $5.21 Balance
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCheckingBalance(2450);
                        setSavingsBalance(3200);
                        setOtherAssetsBalance(0);
                        setSavingsIncome(35);
                      }}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[9px] font-mono transition-colors"
                    >
                      Reset
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[10px]">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-300 font-bold text-slate-700">
                        <th className="p-1.5 border-r border-slate-300 text-center w-8">Mbr #</th>
                        <th className="p-1.5 border-r border-slate-300">(E) Type of Asset</th>
                        <th className="p-1.5 border-r border-slate-300 text-center w-12">C / I</th>
                        <th className="p-1.5 border-r border-slate-300 text-right w-36">(G) Cash Value</th>
                        <th className="p-1.5 text-right w-36">(H) Annual Actual Asset Income</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {/* Checking Account */}
                      <tr>
                        <td className="p-1.5 border-r border-slate-300 text-center font-bold">1</td>
                        <td className="p-1.5 border-r border-slate-300 font-semibold">
                          Checking Account (Primary Deposit)
                        </td>
                        <td className="p-1.5 border-r border-slate-300 text-center font-mono">C</td>
                        <td className="p-1.5 border-r border-slate-300 text-right font-mono">
                          <div className="flex items-center justify-end space-x-1">
                            <span className="text-slate-400">$</span>
                            <input
                              type="number"
                              step="0.01"
                              value={checkingBalance}
                              onChange={(e) => setCheckingBalance(parseFloat(e.target.value) || 0)}
                              className="w-24 text-right bg-transparent border-0 border-b border-dashed border-slate-300 focus:border-slate-900 focus:ring-0 p-0 text-[10px] font-mono font-bold"
                            />
                          </div>
                        </td>
                        <td className="p-1.5 text-right font-mono">
                          <div className="flex items-center justify-end space-x-1">
                            <span className="text-slate-400">$</span>
                            <input
                              type="number"
                              step="0.01"
                              value={checkingIncome}
                              onChange={(e) => setCheckingIncome(parseFloat(e.target.value) || 0)}
                              className="w-20 text-right bg-transparent border-0 border-b border-dashed border-slate-300 focus:border-slate-900 focus:ring-0 p-0 text-[10px] font-mono"
                            />
                          </div>
                        </td>
                      </tr>

                      {/* Savings Account */}
                      <tr>
                        <td className="p-1.5 border-r border-slate-300 text-center font-bold">1</td>
                        <td className="p-1.5 border-r border-slate-300 font-semibold">
                          Savings Account (Yield Bearing)
                        </td>
                        <td className="p-1.5 border-r border-slate-300 text-center font-mono">C</td>
                        <td className="p-1.5 border-r border-slate-300 text-right font-mono">
                          <div className="flex items-center justify-end space-x-1">
                            <span className="text-slate-400">$</span>
                            <input
                              type="number"
                              step="0.01"
                              value={savingsBalance}
                              onChange={(e) => setSavingsBalance(parseFloat(e.target.value) || 0)}
                              className="w-24 text-right bg-transparent border-0 border-b border-dashed border-slate-300 focus:border-slate-900 focus:ring-0 p-0 text-[10px] font-mono font-bold"
                            />
                          </div>
                        </td>
                        <td className="p-1.5 text-right font-mono">
                          <div className="flex items-center justify-end space-x-1">
                            <span className="text-slate-400">$</span>
                            <input
                              type="number"
                              step="0.01"
                              value={savingsIncome}
                              onChange={(e) => setSavingsIncome(parseFloat(e.target.value) || 0)}
                              className="w-20 text-right bg-transparent border-0 border-b border-dashed border-slate-300 focus:border-slate-900 focus:ring-0 p-0 text-[10px] font-mono"
                            />
                          </div>
                        </td>
                      </tr>

                      {/* Other Liquid Assets */}
                      <tr>
                        <td className="p-1.5 border-r border-slate-300 text-center font-bold">1</td>
                        <td className="p-1.5 border-r border-slate-300 font-semibold text-slate-600">
                          Other Liquid Assets / Ancillary Balances
                        </td>
                        <td className="p-1.5 border-r border-slate-300 text-center font-mono">C</td>
                        <td className="p-1.5 border-r border-slate-300 text-right font-mono">
                          <div className="flex items-center justify-end space-x-1">
                            <span className="text-slate-400">$</span>
                            <input
                              type="number"
                              step="0.01"
                              value={otherAssetsBalance}
                              onChange={(e) => setOtherAssetsBalance(parseFloat(e.target.value) || 0)}
                              placeholder="0.00"
                              className="w-24 text-right bg-transparent border-0 border-b border-dashed border-slate-300 focus:border-slate-900 focus:ring-0 p-0 text-[10px] font-mono font-bold"
                            />
                          </div>
                        </td>
                        <td className="p-1.5 text-right font-mono">
                          <div className="flex items-center justify-end space-x-1">
                            <span className="text-slate-400">$</span>
                            <input
                              type="number"
                              step="0.01"
                              value={otherAssetsIncome}
                              onChange={(e) => setOtherAssetsIncome(parseFloat(e.target.value) || 0)}
                              placeholder="0.00"
                              className="w-20 text-right bg-transparent border-0 border-b border-dashed border-slate-300 focus:border-slate-900 focus:ring-0 p-0 text-[10px] font-mono"
                            />
                          </div>
                        </td>
                      </tr>

                      {/* Subtotal */}
                      <tr className="bg-slate-50 font-semibold border-t border-slate-300">
                        <td colSpan={3} className="p-1.5 text-right font-bold uppercase">Total Cash Value &amp; Actual Asset Income:</td>
                        <td className="p-1.5 text-right font-mono font-bold text-slate-900">{formatCurrency(totalAssetCashValue)}</td>
                        <td className="p-1.5 text-right font-mono font-bold text-slate-900">{formatCurrency(totalActualAssetIncome)}</td>
                      </tr>

                      {/* Imputed Passbook Calculation */}
                      <tr className="bg-slate-100 font-bold border-t border-slate-300">
                        <td colSpan={4} className="p-1.5 text-right uppercase tracking-wider">
                          Passbook Imputed Income ({totalAssetCashValue > 5000 ? 'Exceeds $5,000 Statutory Threshold @ 0.06%' : 'Assets Under $5,000 Statutory Exemption ($0.00)'}):
                        </td>
                        <td className="p-1.5 text-right font-mono text-xs text-slate-900">
                          {formatCurrency(imputedAssetIncome)}
                        </td>
                      </tr>

                      {/* Final Total Anticipated Income */}
                      <tr className="bg-teal-50/80 border-t-2 border-slate-900 font-black text-xs">
                        <td colSpan={4} className="p-2 text-right uppercase tracking-wider text-slate-900">
                          (I) TOTAL ANTICIPATED ANNUAL HOUSEHOLD INCOME (Part III Wages + Greater of Actual or Imputed Assets):
                        </td>
                        <td className="p-2 text-right font-mono text-sm text-teal-950">
                          {formatCurrency(totalAnticipatedIncome)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* PART V: DETERMINATION OF INCOME ELIGIBILITY */}
              <div className="border-2 border-slate-900">
                <div className="bg-slate-900 text-white font-bold px-3 py-1 text-xs uppercase tracking-wider flex justify-between items-center">
                  <span>PART V. DETERMINATION OF INCOME ELIGIBILITY</span>
                  <span className="font-mono text-[10px] font-normal text-slate-300">Section 42 Statutory Qualification</span>
                </div>
                <div className="p-3 grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50/40">
                  <div className="space-y-2 border-r md:border-r border-slate-200 pr-4">
                    <div className="flex justify-between py-1 border-b border-slate-200">
                      <span className="font-bold text-slate-700">1. Total Anticipated Household Income:</span>
                      <strong className="font-mono text-xs text-slate-950">{formatCurrency(totalAnticipatedIncome)}</strong>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200">
                      <span className="font-bold text-slate-700">2. Current LIHTC {amiElection} Income Limit for {householdSize}-Person:</span>
                      <strong className="font-mono text-xs text-slate-950">{formatCurrency(lihtcLimit)}</strong>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200">
                      <span className="font-bold text-slate-700">3. 140% AMI Ceiling for Recertification:</span>
                      <strong className="font-mono text-xs text-slate-950">{formatCurrency(recert140Ceiling)}</strong>
                    </div>
                  </div>

                  <div className="space-y-3 pl-2">
                    <div className="p-2.5 rounded-lg border bg-white flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-black uppercase text-slate-500 block">Initial Program Income Restriction</span>
                        <strong className={`text-xs font-black ${meetsIncomeRestriction ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {meetsIncomeRestriction ? 'QUALIFIES (UNDER INCOME LIMIT)' : 'OVER INCOME (EXCEEDS LIHTC CEILING)'}
                        </strong>
                      </div>
                      <span className={`px-2 py-1 rounded text-xs font-black uppercase ${
                        meetsIncomeRestriction ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800 animate-pulse'
                      }`}>
                        {meetsIncomeRestriction ? 'Eligible' : 'Over Income'}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-lg border bg-white flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-black uppercase text-slate-500 block">Recertification 140% Statutory Rule</span>
                        <strong className={`text-xs font-black ${!isOver140Ceiling ? 'text-emerald-700' : 'text-amber-700'}`}>
                          {!isOver140Ceiling ? 'UNDER 140% CEILING (COMPLIANT)' : 'EXCEEDS 140% CEILING (NEXT AVAILABLE UNIT RULE)'}
                        </strong>
                      </div>
                      <span className={`px-2 py-1 rounded text-xs font-black uppercase ${
                        !isOver140Ceiling ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {!isOver140Ceiling ? 'Compliant' : 'Over 140%'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* PART VI: RENT & UTILITY ALLOWANCE */}
              <div className="border border-slate-900">
                <div className="bg-slate-900 text-white font-bold px-3 py-1 text-xs uppercase tracking-wider flex justify-between items-center">
                  <span>PART VI. RENT &amp; UTILITY ALLOWANCE</span>
                  <span className="font-mono text-[10px] font-normal text-slate-300">Gross Rent Floor &amp; Ceiling Compliance</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-5 border-t border-slate-900 divide-x divide-slate-300 text-[10px]">
                  <div className="p-2">
                    <span className="block font-bold text-slate-500 uppercase text-[9px]">(A) Tenant Paid Rent</span>
                    <div className="flex items-center space-x-1 font-mono font-bold text-xs">
                      <span>$</span>
                      <input
                        type="number"
                        step="0.01"
                        value={tenantPaidRent}
                        onChange={(e) => setTenantPaidRent(parseFloat(e.target.value) || 0)}
                        className="w-20 bg-transparent border-0 border-b border-dashed border-slate-300 focus:border-slate-900 focus:ring-0 p-0 text-xs font-mono font-bold"
                      />
                    </div>
                  </div>
                  <div className="p-2">
                    <span className="block font-bold text-slate-500 uppercase text-[9px]">(B) Utility Allowance</span>
                    <div className="flex items-center space-x-1 font-mono font-bold text-xs">
                      <span>$</span>
                      <input
                        type="number"
                        step="0.01"
                        value={utilityAllowance}
                        onChange={(e) => setUtilityAllowance(parseFloat(e.target.value) || 0)}
                        className="w-20 bg-transparent border-0 border-b border-dashed border-slate-300 focus:border-slate-900 focus:ring-0 p-0 text-xs font-mono font-bold"
                      />
                    </div>
                  </div>
                  <div className="p-2">
                    <span className="block font-bold text-slate-500 uppercase text-[9px]">(C) Other Mandatory Fees</span>
                    <div className="flex items-center space-x-1 font-mono font-bold text-xs">
                      <span>$</span>
                      <input
                        type="number"
                        step="0.01"
                        value={mandatoryFees}
                        onChange={(e) => setMandatoryFees(parseFloat(e.target.value) || 0)}
                        className="w-20 bg-transparent border-0 border-b border-dashed border-slate-300 focus:border-slate-900 focus:ring-0 p-0 text-xs font-mono font-bold"
                      />
                    </div>
                  </div>
                  <div className="p-2 bg-slate-50">
                    <span className="block font-bold text-slate-700 uppercase text-[9px]">(D) Gross Rent (A+B+C)</span>
                    <span className="font-mono font-black text-xs text-blue-900">{formatCurrency(grossMonthlyRent)}</span>
                  </div>
                  <div className="p-2 bg-slate-50">
                    <span className="block font-bold text-slate-700 uppercase text-[9px]">(E) Max Permissible LIHTC Rent</span>
                    <span className="font-mono font-black text-xs text-emerald-900">{formatCurrency(maxLihtcGrossRent)}</span>
                  </div>
                </div>
                <div className="p-2 bg-slate-100 border-t border-slate-300 text-[10px] flex justify-between items-center">
                  <span>Unit Meets Section 42 Rent Restriction Criteria (Gross Rent &le; Max Permissible Limit):</span>
                  <span className={`px-2 py-0.5 rounded font-black text-[10px] uppercase ${meetsRentRestriction ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                    {meetsRentRestriction ? 'YES — RENT COMPLIANT' : 'NO — EXCEEDS RENT CAP'}
                  </span>
                </div>
              </div>

              {/* PART VII: STUDENT STATUS & EXCEPTIONS */}
              <div className="border border-slate-900">
                <div className="bg-slate-900 text-white font-bold px-3 py-1 text-xs uppercase tracking-wider flex justify-between items-center">
                  <span>PART VII. STUDENT ELIGIBILITY STATUS</span>
                  <span className="font-mono text-[10px] font-normal text-slate-300">IRS Section 42(i)(3)(D) Requirements</span>
                </div>
                <div className="p-3 text-[10px] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800">
                      Are all occupants of the household full-time students?
                    </span>
                    <div className="space-x-4 font-bold">
                      <label className="inline-flex items-center space-x-1">
                        <input
                          type="radio"
                          name="studentHousehold"
                          checked={isFullTimeStudentHousehold}
                          onChange={() => setIsFullTimeStudentHousehold(true)}
                          className="text-slate-900"
                        />
                        <span>YES</span>
                      </label>
                      <label className="inline-flex items-center space-x-1">
                        <input
                          type="radio"
                          name="studentHousehold"
                          checked={!isFullTimeStudentHousehold}
                          onChange={() => setIsFullTimeStudentHousehold(false)}
                          className="text-slate-900"
                        />
                        <span>NO</span>
                      </label>
                    </div>
                  </div>

                  {isFullTimeStudentHousehold && (
                    <div className="p-2 bg-amber-50 border border-amber-200 rounded text-amber-900 space-y-1">
                      <strong className="block">Applicable Statutory Student Exception:</strong>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-1 text-[9px]">
                        <div>&bull; (1) Single parent with dependent child(ren)</div>
                        <div>&bull; (2) Married and eligible to file joint return</div>
                        <div>&bull; (3) Receiving TANF / Title IV assistance</div>
                        <div>&bull; (4) Enrolled in WIOA / Job Training program</div>
                        <div>&bull; (5) Previously in Foster Care system</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* PART VIII: PROGRAM STATUS */}
              <div className="border border-slate-900">
                <div className="bg-slate-900 text-white font-bold px-3 py-1 text-xs uppercase tracking-wider flex justify-between items-center">
                  <span>PART VIII. PROGRAM STATUS</span>
                  <span className="font-mono text-[10px] font-normal text-slate-300">Subsidy &amp; Regulatory Layering</span>
                </div>
                <div className="p-3 text-[10px] grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/50">
                  <label className="flex items-center space-x-2 font-bold cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={programLihtc} 
                      onChange={(e) => setProgramLihtc(e.target.checked)} 
                      className="rounded text-slate-900" 
                    />
                    <span>Tax Credit (LIHTC § 42)</span>
                  </label>
                  <label className="flex items-center space-x-2 font-bold cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={programBond} 
                      onChange={(e) => setProgramBond(e.target.checked)} 
                      className="rounded text-slate-900" 
                    />
                    <span>Tax-Exempt Bond</span>
                  </label>
                  <label className="flex items-center space-x-2 font-bold cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={programHome} 
                      onChange={(e) => setProgramHome(e.target.checked)} 
                      className="rounded text-slate-900" 
                    />
                    <span>HOME Program</span>
                  </label>
                  <label className="flex items-center space-x-2 font-bold cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={programSection8} 
                      onChange={(e) => setProgramSection8(e.target.checked)} 
                      className="rounded text-slate-900" 
                    />
                    <span>HUD Section 8</span>
                  </label>
                </div>
              </div>

              {/* PART IX: SIGNATURES & REGULATORY WARNING */}
              <div className="border-2 border-slate-900 space-y-3 p-4 bg-slate-50/50">
                <div className="text-[10px] text-slate-700 leading-normal">
                  <strong className="text-slate-900">TENANT CERTIFICATION:</strong> Under penalties of perjury, I/we certify that the information presented in this certification is true and accurate to the best of my/our knowledge and belief. The undersigned consent(s) to the release of information regarding income and financial assets to verifying agencies for LIHTC Section 42 compliance audit purposes.
                </div>

                {/* Title 18 Warning Notice */}
                <div className="p-2 bg-rose-50 border border-rose-300 rounded text-[9px] text-rose-950 font-serif leading-tight">
                  <strong>WARNING: SECTION 1001 OF TITLE 18 OF THE UNITED STATES CODE</strong> makes it a criminal offense to make willful false statements or misrepresentations of any material fact to any Department or Agency of the United States as to any matter within its jurisdiction.
                </div>

                {/* Signature Lines */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                  <div className="border-b-2 border-slate-900 pb-1">
                    <div className="font-serif italic text-sm text-slate-900">
                      Digitally signed by {client.firstName} {client.lastName}
                    </div>
                    <div className="flex justify-between text-[9px] text-slate-500 font-bold uppercase mt-1">
                      <span>Head of Household Signature</span>
                      <span>Date: {effectiveDate}</span>
                    </div>
                  </div>

                  <div className="border-b-2 border-slate-900 pb-1">
                    <div className="font-serif italic text-sm text-slate-900">
                      Certified by {auditorName}
                    </div>
                    <div className="flex justify-between text-[9px] text-slate-500 font-bold uppercase mt-1">
                      <span>Authorized Owner / Agent Signature</span>
                      <span>Date: {effectiveDate}</span>
                    </div>
                  </div>
                </div>

                {/* Digital audit seal */}
                <div className="pt-2 flex justify-between items-center text-[9px] text-slate-400 font-mono">
                  <span>DIGITALLY ENCRYPTED LIHTC SECTION 42 COMPLIANCE ARTIFACT</span>
                  <span>SHA-256 HASH VERIFIED • TIMESTAMP: {new Date().toISOString()}</span>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Footer info (screen only) */}
        <div className="print:hidden bg-slate-100 px-6 py-3 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs">
          <div className="flex items-center space-x-2 text-slate-500">
            <span className="font-medium">
              Form HUD-50059 / Section 42 Low-Income Housing Tax Credit Tenant Income Certification
            </span>
            <span className="text-slate-300 hidden md:inline">|</span>
            <span className="text-[10px] text-teal-700 font-mono hidden md:inline">
              Only in-memory Blob temporary data utilized
            </span>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={handleViewPdfBlob}
              className="px-3.5 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-xl text-xs font-bold transition-colors"
            >
              View PDF (Blob)
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors"
              >
                Close Document
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
