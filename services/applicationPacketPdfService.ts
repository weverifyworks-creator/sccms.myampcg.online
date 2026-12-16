import { PDFDocument, PDFFont, PDFImage, PDFPage, rgb, StandardFonts } from 'pdf-lib';
import {
  CertificationChecklistItem,
  ClientProgramProfile,
  CreditCheckRecord,
  CustomComplianceChecklistTemplate,
  EmploymentDisclosureInfo,
  GeneratedAttachmentDoc,
  LihtcTicFormData,
  ManagedFile,
  StripeCreditCheckConfig,
  SubmitterInfo,
  TicHouseholdMember,
  TosAgreementInfo,
} from '../types';
import { generateConsentPdfBytes, generateMotionPdfBytes } from './consentPdfService';

export interface PacketBuildInput {
  fileNumber?: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  programId: string;
  programName: string;
  applicationType: string;
  applicationStatus?: string;
  approvedAt?: string;
  approvedBy?: string;
  submittedAt?: string;
  ticData: LihtcTicFormData;
  submitterInfo: SubmitterInfo;
  employmentInfo: EmploymentDisclosureInfo;
  tosAgreement: TosAgreementInfo;
  isZeroIncomeRequired: boolean;
  needsClientSignature?: boolean;
  documentSignatures?: Record<string, string>;
  documentSignatureDates?: Record<string, string>;
  authorizedRepName?: string;
  customChecklistItems?: CustomComplianceChecklistTemplate[];
  creditCheck?: CreditCheckRecord;
  creditCheckConfig?: StripeCreditCheckConfig;
}

function resolveDocSignature(input: PacketBuildInput, docKey: string): string | undefined {
  return (
    input.documentSignatures?.[docKey] ||
    input.ticData.documentSignatures?.[docKey] ||
    input.ticData.tenantSignatureUrl ||
    undefined
  );
}

function resolveDocDate(input: PacketBuildInput, docKey: string): string {
  return (
    input.documentSignatureDates?.[docKey] ||
    input.ticData.documentSignatureDates?.[docKey] ||
    input.ticData.effectiveDate ||
    input.ticData.tenantSignatureDates?.[0] ||
    new Date().toLocaleDateString('en-US')
  );
}

export interface CompiledApplicationPacketResult {
  combinedDoc: GeneratedAttachmentDoc;
  individualDocs: GeneratedAttachmentDoc[];
  checklistItems: CertificationChecklistItem[];
}

const PAGE_W = 612;
const PAGE_H = 792;
const MARGIN = 44;
const CONTENT_W = PAGE_W - MARGIN * 2;

const NAVY = rgb(0.06, 0.09, 0.17);
const SLATE_DARK = rgb(0.18, 0.24, 0.33);
const SLATE_MUTED = rgb(0.4, 0.46, 0.54);
const BORDER_COLOR = rgb(0.82, 0.86, 0.91);
const BG_LIGHT = rgb(0.96, 0.97, 0.99);
const BLUE_ACCENT = rgb(0.11, 0.36, 0.78);
const TEAL_HEADER = rgb(0.05, 0.29, 0.33);
const INDIGO_HEADER = rgb(0.19, 0.18, 0.51);
const EMERALD_HEADER = rgb(0.04, 0.31, 0.22);
const PURPLE_ACCENT = rgb(0.32, 0.21, 0.62);
const GREEN_TEXT = rgb(0.07, 0.45, 0.24);
const GREEN_BG = rgb(0.93, 0.99, 0.95);
const AMBER_TEXT = rgb(0.65, 0.33, 0.05);
const AMBER_BG = rgb(1, 0.97, 0.91);
const ROSE_TEXT = rgb(0.7, 0.12, 0.19);
const ROSE_BG = rgb(0.99, 0.94, 0.95);

/**
 * WinAnsi safe text sanitizer so pdf-lib never throws on curly quotes, em-dashes, or symbols.
 */
function safeText(input: unknown): string {
  if (input === null || input === undefined) return '';
  return String(input)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E\r\n]/g, '');
}

function wrapText(text: string, maxWidth: number, font: PDFFont, fontSize: number): string[] {
  const cleaned = safeText(text).replace(/\r?\n/g, ' ').trim();
  if (!cleaned) return [''];
  const words = cleaned.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // Handle exceptionally long single token
      if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (font.widthOfTextAtSize(chunk + ch, fontSize) <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function uint8ToDataUrl(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return `data:application/pdf;base64,${btoa(binary)}`;
}

async function embedSignatureImage(
  pdfDoc: PDFDocument,
  page: PDFPage,
  dataUrl: string | undefined,
  x: number,
  y: number,
  maxWidth: number,
  maxHeight: number
): Promise<boolean> {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return false;
  try {
    const base64 = dataUrl.split(',')[1];
    if (!base64) return false;
    const raw = atob(base64);
    const imgBytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) imgBytes[i] = raw.charCodeAt(i);
    const img = dataUrl.includes('image/png')
      ? await pdfDoc.embedPng(imgBytes)
      : await pdfDoc.embedJpg(imgBytes);
    const dims = img.scaleToFit(maxWidth, maxHeight);
    page.drawImage(img, { x, y, width: dims.width, height: dims.height });
    return true;
  } catch {
    return false;
  }
}

let cachedStillLogoBytesPromise: Promise<Uint8Array | null> | null = null;
async function loadStillLogoBytes(): Promise<Uint8Array | null> {
  if (typeof fetch === 'undefined') return null;
  if (!cachedStillLogoBytesPromise) {
    cachedStillLogoBytesPromise = (async () => {
      for (const path of ['/ampcgfoundationlogo.png', '/header_logo.png', '/amp_compliance_cms_logo.png']) {
        try {
          const res = await fetch(path);
          if (!res.ok) continue;
          const buf = await res.arrayBuffer();
          if (buf.byteLength > 200) {
            return new Uint8Array(buf);
          }
        } catch {
          // try next fallback path
        }
      }
      return null;
    })();
  }
  return cachedStillLogoBytesPromise;
}

class DocWriter {
  pdfDoc!: PDFDocument;
  page!: PDFPage;
  font!: PDFFont;
  bold!: PDFFont;
  italic!: PDFFont;
  logoImage: PDFImage | null = null;
  y: number = PAGE_H - 44;
  headerTitle: string;
  fileNo: string;
  headerColor = NAVY;
  subHeaderLabel = 'AMPCG HOUSING COMPLIANCE & CERTIFICATION PORTAL';

  constructor(
    headerTitle: string,
    fileNo: string,
    options?: { headerColor?: ReturnType<typeof rgb>; subHeaderLabel?: string }
  ) {
    this.headerTitle = safeText(headerTitle);
    this.fileNo = safeText(fileNo || 'PENDING');
    if (options?.headerColor) this.headerColor = options.headerColor;
    if (options?.subHeaderLabel) this.subHeaderLabel = safeText(options.subHeaderLabel);
  }

  async init() {
    this.pdfDoc = await PDFDocument.create();
    this.font = await this.pdfDoc.embedFont(StandardFonts.Helvetica);
    this.bold = await this.pdfDoc.embedFont(StandardFonts.HelveticaBold);
    this.italic = await this.pdfDoc.embedFont(StandardFonts.HelveticaOblique);
    try {
      const logoBytes = await loadStillLogoBytes();
      if (logoBytes) {
        this.logoImage = await this.pdfDoc.embedPng(logoBytes);
      }
    } catch {
      this.logoImage = null;
    }
    this.addPage(true);
  }

  addPage(isFirst = false) {
    this.page = this.pdfDoc.addPage([PAGE_W, PAGE_H]);
    if (isFirst) {
      this.page.drawRectangle({ x: 0, y: PAGE_H - 68, width: PAGE_W, height: 68, color: this.headerColor });
      let textStartX = MARGIN;
      if (this.logoImage) {
        const boxW = 84;
        const boxH = 48;
        const boxX = MARGIN;
        const boxY = PAGE_H - 58;
        this.page.drawRectangle({
          x: boxX,
          y: boxY,
          width: boxW,
          height: boxH,
          color: rgb(1, 1, 1),
          borderColor: BORDER_COLOR,
          borderWidth: 0.6,
        });
        const dims = this.logoImage.scaleToFit(boxW - 6, boxH - 6);
        this.page.drawImage(this.logoImage, {
          x: boxX + (boxW - dims.width) / 2,
          y: boxY + (boxH - dims.height) / 2,
          width: dims.width,
          height: dims.height,
        });
        textStartX = MARGIN + boxW + 10;
      }

      const maxTitleWidth = PAGE_W - MARGIN - 122 - textStartX;
      let titleSize = 13.5;
      while (titleSize > 9.5 && this.bold.widthOfTextAtSize(this.headerTitle, titleSize) > maxTitleWidth) {
        titleSize -= 0.5;
      }
      const subLines = wrapText(this.subHeaderLabel, maxTitleWidth, this.bold, 8.2);
      this.page.drawText(subLines[0] || this.subHeaderLabel, {
        x: textStartX,
        y: PAGE_H - 25,
        size: 8.2,
        font: this.bold,
        color: rgb(0.58, 0.78, 0.98),
      });
      this.page.drawText(this.headerTitle, {
        x: textStartX,
        y: PAGE_H - 46,
        size: titleSize,
        font: this.bold,
        color: rgb(1, 1, 1),
      });
      this.page.drawText(`FILE #: ${this.fileNo}`, {
        x: PAGE_W - MARGIN - 115,
        y: PAGE_H - 28,
        size: 9,
        font: this.bold,
        color: rgb(1, 1, 1),
      });
      this.page.drawText(`DATE: ${new Date().toLocaleDateString('en-US')}`, {
        x: PAGE_W - MARGIN - 115,
        y: PAGE_H - 44,
        size: 8.5,
        font: this.font,
        color: rgb(0.85, 0.9, 0.96),
      });
      this.y = PAGE_H - 88;
    } else {
      this.page.drawRectangle({ x: 0, y: PAGE_H - 36, width: PAGE_W, height: 36, color: BG_LIGHT });
      this.page.drawLine({
        start: { x: MARGIN, y: PAGE_H - 36 },
        end: { x: PAGE_W - MARGIN, y: PAGE_H - 36 },
        thickness: 0.75,
        color: BORDER_COLOR,
      });
      let contTextX = MARGIN;
      if (this.logoImage) {
        const miniW = 42;
        const miniH = 24;
        const miniX = MARGIN;
        const miniY = PAGE_H - 30;
        this.page.drawRectangle({
          x: miniX,
          y: miniY,
          width: miniW,
          height: miniH,
          color: rgb(1, 1, 1),
          borderColor: BORDER_COLOR,
          borderWidth: 0.4,
        });
        const dims = this.logoImage.scaleToFit(miniW - 4, miniH - 4);
        this.page.drawImage(this.logoImage, {
          x: miniX + (miniW - dims.width) / 2,
          y: miniY + (miniH - dims.height) / 2,
          width: dims.width,
          height: dims.height,
        });
        contTextX = MARGIN + miniW + 8;
      }
      this.page.drawText(`${this.headerTitle} (Continued)`, {
        x: contTextX,
        y: PAGE_H - 23,
        size: 9,
        font: this.bold,
        color: NAVY,
      });
      this.page.drawText(`FILE #: ${this.fileNo}`, {
        x: PAGE_W - MARGIN - 105,
        y: PAGE_H - 23,
        size: 8.5,
        font: this.font,
        color: SLATE_MUTED,
      });
      this.y = PAGE_H - 54;
    }
  }

  ensureSpace(needed: number) {
    if (this.y - needed < 54) {
      this.addPage(false);
    }
  }

  sectionHeading(title: string) {
    this.ensureSpace(28);
    this.y -= 6;
    this.page.drawRectangle({
      x: MARGIN,
      y: this.y - 4,
      width: CONTENT_W,
      height: 18,
      color: BG_LIGHT,
      borderColor: BORDER_COLOR,
      borderWidth: 0.6,
    });
    this.page.drawText(safeText(title).toUpperCase(), {
      x: MARGIN + 8,
      y: this.y + 1,
      size: 9,
      font: this.bold,
      color: BLUE_ACCENT,
    });
    this.y -= 20;
  }

  paragraph(text: string, size = 9, color = SLATE_DARK, fontOverride?: PDFFont) {
    const f = fontOverride || this.font;
    const lines = wrapText(text, CONTENT_W, f, size);
    const lineHeight = size + 3.5;
    this.ensureSpace(lines.length * lineHeight + 4);
    for (const line of lines) {
      this.page.drawText(line, { x: MARGIN, y: this.y, size, font: f, color });
      this.y -= lineHeight;
    }
    this.y -= 3;
  }

  keyValueRow(pairs: { label: string; value: string }[]) {
    const colCount = pairs.length;
    const colW = CONTENT_W / colCount;
    const rowH = 26;
    this.ensureSpace(rowH + 4);
    pairs.forEach((p, idx) => {
      const x = MARGIN + idx * colW;
      this.page.drawText(safeText(p.label).toUpperCase(), {
        x: x + 2,
        y: this.y,
        size: 7.2,
        font: this.bold,
        color: SLATE_MUTED,
      });
      const val = safeText(p.value || '-');
      const valLines = wrapText(val, colW - 10, this.bold, 9);
      this.page.drawText(valLines[0] || '-', {
        x: x + 2,
        y: this.y - 11,
        size: 9,
        font: this.bold,
        color: NAVY,
      });
    });
    this.page.drawLine({
      start: { x: MARGIN, y: this.y - 18 },
      end: { x: PAGE_W - MARGIN, y: this.y - 18 },
      thickness: 0.4,
      color: BORDER_COLOR,
    });
    this.y -= 26;
  }

  async signatureBlock(label: string, sigUrl: string | undefined, printedName: string, dateStr: string) {
    this.ensureSpace(64);
    const boxY = this.y - 36;
    this.page.drawRectangle({
      x: MARGIN,
      y: boxY,
      width: 260,
      height: 36,
      color: rgb(1, 1, 1),
      borderColor: BORDER_COLOR,
      borderWidth: 0.75,
    });
    await embedSignatureImage(this.pdfDoc, this.page, sigUrl, MARGIN + 6, boxY + 3, 240, 30);
    this.page.drawText(safeText(label), {
      x: MARGIN,
      y: boxY - 11,
      size: 8,
      font: this.bold,
      color: SLATE_MUTED,
    });
    this.page.drawText(`Printed: ${safeText(printedName || '-')}`, {
      x: MARGIN + 275,
      y: boxY + 20,
      size: 8.5,
      font: this.bold,
      color: NAVY,
    });
    this.page.drawText(`Date Signed: ${safeText(dateStr || new Date().toLocaleDateString())}`, {
      x: MARGIN + 275,
      y: boxY + 6,
      size: 8.5,
      font: this.font,
      color: SLATE_DARK,
    });
    this.y = boxY - 22;
  }

  addPageFooters(docLabel: string) {
    const pages = this.pdfDoc.getPages();
    pages.forEach((p, idx) => {
      p.drawLine({
        start: { x: MARGIN, y: 34 },
        end: { x: PAGE_W - MARGIN, y: 34 },
        thickness: 0.5,
        color: BORDER_COLOR,
      });
      p.drawText(`${safeText(docLabel)} | File #${this.fileNo} | AMPCG Compliance`, {
        x: MARGIN,
        y: 22,
        size: 7.5,
        font: this.font,
        color: SLATE_MUTED,
      });
      p.drawText(`Page ${idx + 1} of ${pages.length}`, {
        x: PAGE_W - MARGIN - 55,
        y: 22,
        size: 7.5,
        font: this.bold,
        color: SLATE_MUTED,
      });
    });
  }

  async saveBytes(): Promise<Uint8Array> {
    return this.pdfDoc.save();
  }
}

export function buildCertificationChecklistItems(input: PacketBuildInput): CertificationChecklistItem[] {
  const fileNo = safeText(input.fileNumber || 'PENDING').replace(/[^A-Za-z0-9_-]/g, '');
  const employed = Boolean(input.employmentInfo?.isCurrentlyEmployed);
  const selfEmployed = Boolean(input.employmentInfo?.isSelfEmployed);
  const zeroIncome = Boolean(input.isZeroIncomeRequired);
  const needsClientSig = Boolean(input.needsClientSignature || input.ticData?.needsClientSignature);

  const items: CertificationChecklistItem[] = [
    {
      order: 1,
      key: 'cover_checklist',
      title: 'Client Certification Checklist (Cover Page)',
      category: 'Cover Summary',
      included: true,
      required: true,
      status: 'Included',
      filename: `01_Client_Certification_Checklist_${fileNo}.pdf`,
    },
    {
      order: 2,
      key: 'tic_0059',
      title: 'Generated Tenant Income Certification (Form 0059 TIC)',
      category: 'Income Certification',
      included: true,
      required: true,
      status: 'Included',
      filename: `02_Generated_Tenant_Income_Cert_0059_${fileNo}.pdf`,
    },
    {
      order: 3,
      key: 'application_pdf',
      title: 'Generated Housing & Intake Application PDF (APP / L-30)',
      category: 'Application',
      included: true,
      required: true,
      status: 'Included',
      filename: `03_Generated_Application_${fileNo}.pdf`,
    },
    {
      order: 4,
      key: 'student_status_pdf',
      title: 'Generated Student Status Certification PDF',
      category: 'Eligibility',
      included: true,
      required: true,
      status: 'Included',
      filename: `04_Student_Status_Certification_${fileNo}.pdf`,
    },
    {
      order: 5,
      key: 'consent_to_release',
      title: 'Authorization & Consent to Release Information (L-30 / HUD-9887)',
      category: 'Release & Privacy',
      included: true,
      required: true,
      status: 'Included',
      filename: `05_Consent_To_Release_Info_${fileNo}.pdf`,
    },
    {
      order: 6,
      key: 'program_guidelines',
      title: 'Program Guidelines, Fair Housing & Terms of Service (TOS.ampcg.online)',
      category: 'Program Agreements',
      included: true,
      required: true,
      status: 'Included',
      filename: `06_Program_Guidelines_TOS_${fileNo}.pdf`,
    },
    {
      order: 7,
      key: 'acceptance_of_program_rules',
      title: 'Acceptance of Program Rules (Signed Participant Agreement)',
      category: 'Program Rules',
      included: true,
      required: true,
      status: 'Included',
      filename: `07_Acceptance_Of_Program_Rules_${fileNo}.pdf`,
    },
    {
      order: 8,
      key: 'employment_verification',
      title: 'Affordable Housing Employment Verification Form',
      category: 'Employment Verification',
      included: employed,
      required: employed,
      status: employed ? 'Included' : 'Not Applicable',
      filename: `08_Affordable_Housing_Employment_Verification_${fileNo}.pdf`,
    },
    {
      order: 9,
      key: 'self_employment_affidavit',
      title: 'Self-Employment Income & Expense Affidavit',
      category: 'Self-Employment',
      included: selfEmployed,
      required: selfEmployed,
      status: selfEmployed ? 'Included' : 'Not Applicable',
      filename: `09_Self_Employment_Affidavit_${fileNo}.pdf`,
    },
    {
      order: 10,
      key: 'zero_income_affidavit',
      title: 'Zero Income & Sole Support Affidavit',
      category: 'Income Affidavit',
      included: zeroIncome,
      required: zeroIncome,
      status: zeroIncome ? 'Included' : 'Not Applicable',
      filename: `10_Zero_Income_Affidavit_${fileNo}.pdf`,
    },
    {
      order: 11,
      key: 'credit_check_verification',
      title: 'Credit Check & Financial Screening Verification (Stripe)',
      category: 'Credit Screening',
      included: input.creditCheckConfig?.enabled !== false,
      required: input.creditCheckConfig?.enabled !== false && Boolean(input.creditCheckConfig?.requiredInChecklist ?? true),
      status:
        input.creditCheckConfig?.enabled === false
          ? 'Not Applicable'
          : input.creditCheck?.status === 'passed' || input.creditCheck?.status === 'review_required'
          ? 'Included'
          : 'Included',
      filename: `11_Stripe_Credit_Check_Verification_${fileNo}.pdf`,
      description: 'Stripe credit & financial screening authorization and verification record.',
    },
  ];

  const customList = Array.isArray(input.customChecklistItems) ? input.customChecklistItems : [];
  let nextOrder = items.length + 1;
  const seenKeys = new Set(items.map((i) => i.key));
  for (const custom of customList) {
    if (!custom || !custom.title?.trim()) continue;
    const rawKey = (custom.key || `custom_${custom.id || nextOrder}`).replace(/[^A-Za-z0-9_-]/g, '_');
    if (seenKeys.has(rawKey)) continue;
    seenKeys.add(rawKey);
    const padOrder = String(nextOrder).padStart(2, '0');
    const cleanTitleSlug = safeText(custom.title).replace(/[^A-Za-z0-9]+/g, '_').slice(0, 36);
    items.push({
      order: nextOrder,
      key: rawKey,
      title: custom.title.trim(),
      category: custom.category?.trim() || 'Admin Requirement',
      included: true,
      required: Boolean(custom.required),
      status: 'Included',
      filename: `${padOrder}_${cleanTitleSlug || rawKey}_${fileNo}.pdf`,
      isCustom: true,
      description: custom.description,
    });
    nextOrder += 1;
  }

  items.push({
    order: nextOrder,
    key: 'all_docs_signed_by_client',
    title: 'All required documents signed by client',
    category: 'Signature Certification',
    included: true,
    required: true,
    status: needsClientSig ? 'Pending' : 'Included',
    filename: '',
  });

  return items;
}

function formatAddress(tic: LihtcTicFormData): string {
  const lep = tic.lepInfo || { needsOtherLanguage: '' };
  const parts = [
    lep.currentAddress || tic.address,
    lep.aptNo ? `Apt ${lep.aptNo}` : '',
    lep.city,
    lep.state,
    lep.zip,
  ]
    .map((p) => (p || '').trim())
    .filter(Boolean);
  return parts.join(', ') || 'On File / Pending';
}

function computeTotals(tic: LihtcTicFormData) {
  const annualIncome = (tic.incomes || []).reduce(
    (sum, i) =>
      sum +
      Number(i.employmentWages || 0) +
      Number(i.socSecurityPensions || 0) +
      Number(i.publicAssistance || 0) +
      Number(i.otherIncome || 0),
    0
  );
  const totalAssets =
    (tic.assets || []).reduce((sum, a) => sum + Number(a.cashValue || 0), 0) +
    Number(tic.totalNonNecessaryPersonalProperty || 0);
  return { annualIncome, totalAssets };
}

export async function generateChecklistCoverPdfBytes(
  input: PacketBuildInput,
  checklist: CertificationChecklistItem[]
): Promise<Uint8Array> {
  const fileNo = input.fileNumber || 'PENDING';
  const w = new DocWriter('CLIENT CERTIFICATION CHECKLIST — COVER PAGE', fileNo);
  await w.init();

  const { annualIncome, totalAssets } = computeTotals(input.ticData);
  const fullAddr = formatAddress(input.ticData);
  const submittedStr = input.submittedAt
    ? new Date(input.submittedAt).toLocaleString('en-US')
    : new Date().toLocaleString('en-US');
  const normCoverStatus = String(input.applicationStatus || '').toLowerCase();
  const isCoverApproved = normCoverStatus === 'approved' || normCoverStatus === 'compliance approved';

  if (isCoverApproved) {
    const approvedDateStr = input.approvedAt
      ? new Date(input.approvedAt).toLocaleString('en-US')
      : new Date().toLocaleString('en-US');
    const approvedByStr = safeText(input.approvedBy || input.authorizedRepName || 'Compliance Supervisor');
    w.ensureSpace(50);
    const stampH = 42;
    const stampY = w.y - stampH + 8;
    // Outer green double-bordered stamp banner on Certification Checklist Cover Page
    w.page.drawRectangle({
      x: MARGIN,
      y: stampY,
      width: CONTENT_W,
      height: stampH,
      color: GREEN_BG,
      borderColor: rgb(0.08, 0.52, 0.25),
      borderWidth: 2,
    });
    w.page.drawRectangle({
      x: MARGIN + 3,
      y: stampY + 3,
      width: CONTENT_W - 6,
      height: stampH - 6,
      borderColor: rgb(0.08, 0.52, 0.25),
      borderWidth: 0.75,
    });
    // Left "APPROVED" stamp seal box
    w.page.drawRectangle({
      x: MARGIN + 10,
      y: stampY + 7,
      width: 158,
      height: stampH - 14,
      color: rgb(0.08, 0.52, 0.25),
    });
    w.page.drawText('COMPLIANCE APPROVED', {
      x: MARGIN + 18,
      y: stampY + 17,
      size: 11,
      font: w.bold,
      color: rgb(1, 1, 1),
    });
    w.page.drawText('OFFICIAL CERTIFICATION STAMP — AMPCG COMPLIANCE DEPARTMENT', {
      x: MARGIN + 178,
      y: stampY + 25,
      size: 8.5,
      font: w.bold,
      color: rgb(0.07, 0.45, 0.24),
    });
    w.page.drawText(`Approved By: ${approvedByStr}  |  Approval Date: ${safeText(approvedDateStr)}`, {
      x: MARGIN + 178,
      y: stampY + 12,
      size: 8,
      font: w.font,
      color: SLATE_DARK,
    });
    w.y = stampY - 12;
  }

  w.sectionHeading('1. Certification / Application / Change Summary');
  w.keyValueRow([
    { label: 'Certification / Action Type', value: input.applicationType || input.ticData.certificationOption || 'Initial Certification' },
    { label: 'Current Application Status', value: input.applicationStatus || 'Pending Review' },
    { label: 'Program Name', value: input.programName || '0059 Tenant Income Certification' },
  ]);
  w.keyValueRow([
    { label: 'Development / Property', value: input.ticData.propertyName || 'Pending' },
    { label: 'Unit # / Bedrooms', value: `${input.ticData.unitNumber || 'TBD'} / ${input.ticData.bedrooms || '-'} BR` },
    { label: 'Effective / Move-In Date', value: input.ticData.effectiveDate || input.ticData.moveInDate || '-' },
  ]);

  w.sectionHeading('2. Applicant & Household Details');
  w.keyValueRow([
    { label: 'Head of Household', value: input.applicantName },
    { label: 'Applicant Email', value: input.applicantEmail },
    { label: 'Primary Phone', value: input.applicantPhone || input.ticData.lepInfo?.homePhone || '-' },
  ]);
  w.keyValueRow([
    { label: 'Current Physical Address', value: fullAddr },
  ]);
  w.keyValueRow([
    { label: 'Household Size', value: `${input.ticData.householdMembers?.length || 1} Member(s)` },
    { label: 'Reported Annual Income', value: `$${annualIncome.toLocaleString()}` },
    { label: 'Total Household Assets', value: `$${totalAssets.toLocaleString()}` },
  ]);

  const empSummary =
    input.employmentInfo?.employmentSelection === 'both'
      ? 'Employed & Self-Employed'
      : input.employmentInfo?.isCurrentlyEmployed
      ? 'Currently Employed (W-2 / Wage)'
      : input.employmentInfo?.isSelfEmployed
      ? 'Self-Employed / Business Owner'
      : 'Not Currently Employed';

  w.keyValueRow([
    { label: 'Employment Status', value: empSummary },
    { label: 'All Full-Time Students?', value: input.ticData.areAllFullTimeStudents || 'No' },
    { label: 'Zero Income Affidavit?', value: input.isZeroIncomeRequired ? 'Yes (Required)' : 'No' },
  ]);

  w.sectionHeading('3. Submitter & Authorized Preparer Information');
  w.keyValueRow([
    { label: 'Submitted By', value: input.submitterInfo?.submittedByType || 'Applicant (Self)' },
    { label: 'Submitter Name', value: input.submitterInfo?.submitterName || input.applicantName },
    { label: 'Role / Title', value: input.submitterInfo?.submitterRole || 'Head of Household' },
  ]);
  w.keyValueRow([
    { label: 'Submitter Email', value: input.submitterInfo?.submitterEmail || input.applicantEmail },
    { label: 'Submitter Phone', value: input.submitterInfo?.submitterPhone || input.applicantPhone || '-' },
    { label: 'Organization / Agency', value: input.submitterInfo?.submitterOrganization || 'Direct Client Submission' },
  ]);
  w.keyValueRow([
    { label: 'Submission Timestamp', value: submittedStr },
    { label: 'Terms of Service (TOS.ampcg.online)', value: input.tosAgreement?.accepted ? `ACCEPTED (${input.tosAgreement.acceptedAt ? new Date(input.tosAgreement.acceptedAt).toLocaleDateString() : 'Signed'})` : 'Pending Acceptance' },
  ]);

  w.sectionHeading('4. Packet Document Checklist & Compilation Order');
  w.ensureSpace(24);
  w.page.drawRectangle({ x: MARGIN, y: w.y - 4, width: CONTENT_W, height: 18, color: NAVY });
  w.page.drawText('#', { x: MARGIN + 8, y: w.y + 1, size: 8, font: w.bold, color: rgb(1, 1, 1) });
  w.page.drawText('Document Title', { x: MARGIN + 30, y: w.y + 1, size: 8, font: w.bold, color: rgb(1, 1, 1) });
  w.page.drawText('Category', { x: MARGIN + 335, y: w.y + 1, size: 8, font: w.bold, color: rgb(1, 1, 1) });
  w.page.drawText('Packet Status', { x: MARGIN + 440, y: w.y + 1, size: 8, font: w.bold, color: rgb(1, 1, 1) });
  w.y -= 20;

  for (const item of checklist) {
    w.ensureSpace(22);
    const isSigCertItem = item.key === 'all_docs_signed_by_client';
    const needsSigForRow = isSigCertItem && Boolean(input.needsClientSignature || input.ticData?.needsClientSignature);
    const hasDocSig = Boolean(input.documentSignatures?.[item.key] || input.ticData.documentSignatures?.[item.key]);
    const rowBg = needsSigForRow ? AMBER_BG : item.included ? GREEN_BG : BG_LIGHT;
    const statusColor = needsSigForRow ? AMBER_TEXT : item.included ? GREEN_TEXT : SLATE_MUTED;
    w.page.drawRectangle({
      x: MARGIN,
      y: w.y - 4,
      width: CONTENT_W,
      height: 18,
      color: rowBg,
      borderColor: BORDER_COLOR,
      borderWidth: 0.4,
    });
    w.page.drawText(String(item.order), { x: MARGIN + 8, y: w.y + 1, size: 8.5, font: w.bold, color: NAVY });
    const reqTag = item.isCustom ? (item.required ? ' [REQ]' : ' [OPT]') : '';
    const titleTrunc = safeText(`${item.title}${reqTag}`);
    const displayTitle = titleTrunc.length > 56 ? `${titleTrunc.slice(0, 53)}...` : titleTrunc;
    w.page.drawText(displayTitle, { x: MARGIN + 30, y: w.y + 1, size: 8, font: w.bold, color: NAVY });
    const catTrunc = safeText(item.category);
    w.page.drawText(catTrunc.length > 19 ? `${catTrunc.slice(0, 17)}..` : catTrunc, { x: MARGIN + 335, y: w.y + 1, size: 7.8, font: w.font, color: SLATE_DARK });
    const statusLabel = isSigCertItem
      ? needsSigForRow
        ? 'NEEDS SIGNATURES'
        : 'CLIENT SIGNED'
      : item.included
      ? hasDocSig
        ? 'SIGNED / INCLUDED'
        : item.isCustom && !item.required
        ? 'OPTIONAL'
        : 'INCLUDED'
      : safeText(item.status).toUpperCase();
    w.page.drawText(statusLabel, {
      x: MARGIN + 432,
      y: w.y + 1,
      size: 7.4,
      font: w.bold,
      color: statusColor,
    });
    w.y -= 20;
  }

  w.y -= 6;
  w.ensureSpace(44);
  w.page.drawRectangle({
    x: MARGIN,
    y: w.y - 34,
    width: CONTENT_W,
    height: 36,
    color: input.tosAgreement?.accepted ? GREEN_BG : AMBER_BG,
    borderColor: input.tosAgreement?.accepted ? rgb(0.2, 0.7, 0.4) : rgb(0.85, 0.55, 0.15),
    borderWidth: 1,
  });
  w.page.drawText(
    input.tosAgreement?.accepted
      ? 'TERMS OF SERVICE & ESIGN CERTIFICATION VERIFIED: https://TOS.ampcg.online'
      : 'TERMS OF SERVICE: https://TOS.ampcg.online (Awaiting Electronic Acceptance)',
    {
      x: MARGIN + 10,
      y: w.y - 12,
      size: 8.5,
      font: w.bold,
      color: input.tosAgreement?.accepted ? GREEN_TEXT : AMBER_TEXT,
    }
  );
  w.page.drawText(
    `Compiled Packet Sequence: All ${checklist.filter((c) => c.included).length} applicable documents follow in numbered checklist order. Direct inquiries: helpdesk@myampcg.online`,
    {
      x: MARGIN + 10,
      y: w.y - 25,
      size: 7.8,
      font: w.font,
      color: SLATE_DARK,
    }
  );
  w.y -= 44;

  w.sectionHeading('5. Client Certification Checklist Acknowledgement Signature');
  await w.signatureBlock(
    'Client Certification Checklist Signature',
    resolveDocSignature(input, 'cover_checklist'),
    input.applicantName,
    resolveDocDate(input, 'cover_checklist')
  );

  if (isCoverApproved) {
    const approvedDateStr = input.approvedAt
      ? new Date(input.approvedAt).toLocaleDateString('en-US')
      : new Date().toLocaleDateString('en-US');
    const approvedByStr = safeText(input.approvedBy || input.authorizedRepName || 'Compliance Supervisor');
    w.ensureSpace(58);
    const sealW = 220;
    const sealH = 48;
    const sealX = PAGE_W - MARGIN - sealW;
    const sealY = w.y - sealH + 4;
    w.page.drawRectangle({
      x: sealX,
      y: sealY,
      width: sealW,
      height: sealH,
      color: GREEN_BG,
      borderColor: rgb(0.08, 0.52, 0.25),
      borderWidth: 2,
    });
    w.page.drawRectangle({
      x: sealX + 3,
      y: sealY + 3,
      width: sealW - 6,
      height: sealH - 6,
      borderColor: rgb(0.08, 0.52, 0.25),
      borderWidth: 0.75,
    });
    w.page.drawText('APPROVED — COMPLIANCE DEPT', {
      x: sealX + 14,
      y: sealY + 30,
      size: 11,
      font: w.bold,
      color: rgb(0.07, 0.45, 0.24),
    });
    w.page.drawText(`Verified By: ${approvedByStr}`, {
      x: sealX + 14,
      y: sealY + 18,
      size: 7.5,
      font: w.bold,
      color: SLATE_DARK,
    });
    w.page.drawText(`Date Stamped: ${safeText(approvedDateStr)} | File #${fileNo}`, {
      x: sealX + 14,
      y: sealY + 8,
      size: 7.5,
      font: w.font,
      color: SLATE_DARK,
    });
    w.y = sealY - 12;
  }

  w.addPageFooters('Client Certification Checklist');
  return w.saveBytes();
}

async function generateTic0059PdfBytes(input: PacketBuildInput): Promise<Uint8Array> {
  const fileNo = input.fileNumber || 'PENDING';
  const w = new DocWriter('FORM 0059 — TENANT INCOME CERTIFICATION (T.I.C.)', fileNo);
  w.pdfDoc = await PDFDocument.create();
  w.font = await w.pdfDoc.embedFont(StandardFonts.Helvetica);
  w.bold = await w.pdfDoc.embedFont(StandardFonts.HelveticaBold);
  w.italic = await w.pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  try {
    const logoBytes = await loadStillLogoBytes();
    if (logoBytes) {
      w.logoImage = await w.pdfDoc.embedPng(logoBytes);
    }
  } catch {
    w.logoImage = null;
  }

  const tic = input.ticData;
  const members = Array.isArray(tic.householdMembers) ? tic.householdMembers : [];
  const incomes = Array.isArray(tic.incomes) ? tic.incomes : [];
  const assets = Array.isArray(tic.assets) ? tic.assets : [];

  const totalE = incomes.reduce(
    (s, inc) =>
      s +
      Number(inc.employmentWages || 0) +
      Number(inc.socSecurityPensions || 0) +
      Number(inc.publicAssistance || 0) +
      Number(inc.otherIncome || 0),
    0
  );
  const totalM = assets.reduce((s, a) => s + Number(a.cashValue || 0) * Number(a.ai || 0), 0);
  const totalCashAssets = assets.reduce((s, a) => s + Number(a.cashValue || 0), 0);
  const personalPropL = Number(tic.totalNonNecessaryPersonalProperty || 0);
  const netFamilyAssetsN = totalCashAssets + personalPropL;
  const imputedIncomeO = netFamilyAssetsN > 5000 ? netFamilyAssetsN * 0.0006 : 0;
  const totalP = totalM + imputedIncomeO;
  const totalQ = totalE + totalP;
  const currentLimit = Number(tic.currentIncomeLimit || tic.paymentStandardAnnual || 0);
  const exceedsLimit = Boolean(tic.isOverIncome || (currentLimit > 0 && totalQ > currentLimit));
  const grossRent = Number(tic.tenantPaidRent || 0) + Number(tic.utilityAllowance || 0) + Number(tic.otherFees || 0);
  const todayStr = new Date().toLocaleDateString('en-US');

  const moneyFmt = (n: number | undefined | null) =>
    n !== undefined && n !== null
      ? `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : '$0.00';

  const calcAge = (dob?: string) => {
    if (!dob) return '';
    const d = new Date(dob);
    if (Number.isNaN(d.getTime())) return '';
    const diff = Date.now() - d.getTime();
    return String(Math.max(0, Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000))));
  };

  const BLACK = rgb(0.08, 0.1, 0.14);
  const FORM_GRAY = rgb(0.92, 0.94, 0.97);
  const DATA_BLUE = rgb(0.04, 0.14, 0.45);
  const CELL_BORDER = rgb(0.22, 0.26, 0.32);

  const drawPartHeader = (pg: PDFPage, yTop: number, title: string): number => {
    const h = 15;
    pg.drawRectangle({
      x: MARGIN,
      y: yTop - h,
      width: CONTENT_W,
      height: h,
      color: FORM_GRAY,
      borderColor: BLACK,
      borderWidth: 0.9,
    });
    const tw = w.bold.widthOfTextAtSize(safeText(title), 8);
    pg.drawText(safeText(title), {
      x: MARGIN + (CONTENT_W - tw) / 2,
      y: yTop - 10.5,
      size: 8,
      font: w.bold,
      color: BLACK,
    });
    return yTop - h;
  };

  const drawBoxRow = (
    pg: PDFPage,
    yTop: number,
    rowH: number,
    cells: { label: string; value: string; width: number; alignRight?: boolean }[]
  ): number => {
    let curX = MARGIN;
    for (const c of cells) {
      pg.drawRectangle({
        x: curX,
        y: yTop - rowH,
        width: c.width,
        height: rowH,
        color: rgb(1, 1, 1),
        borderColor: CELL_BORDER,
        borderWidth: 0.75,
      });
      pg.drawText(safeText(c.label), {
        x: curX + 4,
        y: yTop - 8,
        size: 6,
        font: w.bold,
        color: BLACK,
      });
      const valStr = safeText(c.value || '');
      const valLines = wrapText(valStr, c.width - 8, w.bold, 8.2);
      const displayVal = valLines[0] || '';
      const valX = c.alignRight
        ? curX + c.width - 5 - w.bold.widthOfTextAtSize(displayVal, 8.2)
        : curX + 4;
      pg.drawText(displayVal, {
        x: Math.max(curX + 3, valX),
        y: yTop - rowH + 4.5,
        size: 8.2,
        font: w.bold,
        color: DATA_BLUE,
      });
      curX += c.width;
    }
    return yTop - rowH;
  };

  const drawTableCells = (
    pg: PDFPage,
    yTop: number,
    rowH: number,
    cols: { text: string; width: number; align?: 'left' | 'center' | 'right'; isHeader?: boolean; bg?: ReturnType<typeof rgb>; textColor?: ReturnType<typeof rgb>; fontSize?: number }[]
  ): number => {
    let curX = MARGIN;
    for (const col of cols) {
      pg.drawRectangle({
        x: curX,
        y: yTop - rowH,
        width: col.width,
        height: rowH,
        color: col.bg || (col.isHeader ? FORM_GRAY : rgb(1, 1, 1)),
        borderColor: CELL_BORDER,
        borderWidth: 0.65,
      });
      const fSize = col.fontSize || (col.isHeader ? 6.5 : 7.8);
      const fObj = col.isHeader ? w.bold : w.bold;
      const lines = wrapText(col.text || '', col.width - 6, fObj, fSize);
      const txt = lines[0] || '';
      const tw = fObj.widthOfTextAtSize(txt, fSize);
      let tx = curX + 3;
      if (col.align === 'center') tx = curX + (col.width - tw) / 2;
      else if (col.align === 'right') tx = curX + col.width - tw - 4;
      pg.drawText(txt, {
        x: Math.max(curX + 2, tx),
        y: yTop - rowH + (rowH - fSize) / 2 + 1,
        size: fSize,
        font: fObj,
        color: col.textColor || (col.isHeader ? BLACK : DATA_BLUE),
      });
      curX += col.width;
    }
    return yTop - rowH;
  };

  // ==================== PAGE 1 OF 2 ====================
  const p1 = w.pdfDoc.addPage([PAGE_W, PAGE_H]);
  w.page = p1;
  let y = PAGE_H - 32;

  // Top Form 0059 HUD Header Box
  const hdrH = 54;
  p1.drawRectangle({
    x: MARGIN,
    y: y - hdrH,
    width: CONTENT_W,
    height: hdrH,
    color: rgb(1, 1, 1),
    borderColor: BLACK,
    borderWidth: 1.2,
  });

  if (w.logoImage) {
    const logoBoxW = 78;
    const logoBoxH = 44;
    const lx = MARGIN + 6;
    const ly = y - hdrH + 5;
    p1.drawRectangle({ x: lx, y: ly, width: logoBoxW, height: logoBoxH, color: rgb(1, 1, 1) });
    const dims = w.logoImage.scaleToFit(logoBoxW - 4, logoBoxH - 4);
    p1.drawImage(w.logoImage, {
      x: lx + (logoBoxW - dims.width) / 2,
      y: ly + (logoBoxH - dims.height) / 2,
      width: dims.width,
      height: dims.height,
    });
  }

  const titleCenterX = MARGIN + 92;
  const centerZoneW = CONTENT_W - 210;
  const mainTitle = 'TENANT INCOME CERTIFICATION';
  p1.drawText(mainTitle, {
    x: titleCenterX + (centerZoneW - w.bold.widthOfTextAtSize(mainTitle, 11.5)) / 2,
    y: y - 19,
    size: 11.5,
    font: w.bold,
    color: BLACK,
  });
  const sub1 = 'U.S. Department of Housing and Urban Development - Office of Housing';
  p1.drawText(sub1, {
    x: titleCenterX + (centerZoneW - w.font.widthOfTextAtSize(sub1, 7.6)) / 2,
    y: y - 31,
    size: 7.6,
    font: w.font,
    color: SLATE_DARK,
  });
  const sub2 = 'Form HUD 0059  |  Income & Eligibility Certification';
  p1.drawText(sub2, {
    x: titleCenterX + (centerZoneW - w.bold.widthOfTextAtSize(sub2, 7.5)) / 2,
    y: y - 43,
    size: 7.5,
    font: w.bold,
    color: BLUE_ACCENT,
  });

  p1.drawLine({
    start: { x: PAGE_W - MARGIN - 116, y },
    end: { x: PAGE_W - MARGIN - 116, y: y - hdrH },
    thickness: 0.75,
    color: BLACK,
  });
  p1.drawText('OMB No. 2502-0204', { x: PAGE_W - MARGIN - 110, y: y - 15, size: 7.5, font: w.bold, color: BLACK });
  p1.drawText('(exp. 11/30/2026)', { x: PAGE_W - MARGIN - 110, y: y - 25, size: 6.8, font: w.font, color: SLATE_MUTED });
  p1.drawText(`FILE #: ${safeText(fileNo)}`, { x: PAGE_W - MARGIN - 110, y: y - 37, size: 7.3, font: w.bold, color: DATA_BLUE });
  p1.drawText(`DATE: ${todayStr}`, { x: PAGE_W - MARGIN - 110, y: y - 47, size: 7, font: w.font, color: SLATE_DARK });
  y -= hdrH + 5;

  // Certification Banner
  const certOpt = safeText(tic.certificationOption || input.applicationType || 'Initial Certification');
  const isInitial = certOpt.toLowerCase().includes('initial');
  const isRecert = certOpt.toLowerCase().includes('recert') || certOpt.toLowerCase().includes('annual');
  const isOther = !isInitial && !isRecert;

  p1.drawRectangle({
    x: MARGIN,
    y: y - 24,
    width: CONTENT_W,
    height: 24,
    color: BG_LIGHT,
    borderColor: BLACK,
    borderWidth: 0.85,
  });
  p1.drawText(
    `${isInitial ? '[X]' : '[ ]'} Initial Certification    ${isRecert ? '[X]' : '[ ]'} Recertification (Annual)    ${isOther ? '[X]' : '[ ]'} Other: ${isOther ? safeText(tic.otherTransferUnit || certOpt) : '________'}`,
    { x: MARGIN + 8, y: y - 15, size: 7.6, font: w.bold, color: BLACK }
  );
  p1.drawText(
    `Effective Date: ${safeText(tic.effectiveDate || '-')}   |   Move-In Date: ${safeText(tic.moveInDate || '-')}`,
    { x: PAGE_W - MARGIN - 195, y: y - 15, size: 7.6, font: w.bold, color: DATA_BLUE }
  );
  y -= 29;

  // PART I: DEVELOPMENT DATA
  y = drawPartHeader(p1, y, 'PART I. DEVELOPMENT DATA');
  y = drawBoxRow(p1, y, 22, [
    { label: 'A. Property Name', value: tic.propertyName || input.programName || '-', width: 174 },
    { label: 'B. County', value: tic.county || '-', width: 110 },
    { label: 'C. BIN #', value: tic.bin || '-', width: 120 },
    { label: 'D. CMTS #', value: tic.cmts || '-', width: 120 },
  ]);
  y = drawBoxRow(p1, y, 22, [
    { label: 'E. Unit #', value: tic.unitNumber || 'TBD', width: 96 },
    { label: 'F. # Bedrooms', value: String(tic.bedrooms || '-'), width: 90 },
    { label: 'G. Property Address', value: tic.address || formatAddress(tic), width: 338 },
  ]);
  y -= 6;

  // PART II: HOUSEHOLD COMPOSITION
  y = drawPartHeader(p1, y, 'PART II. HOUSEHOLD COMPOSITION');
  y = drawTableCells(p1, y, 17, [
    { text: '#', width: 22, align: 'center', isHeader: true },
    { text: 'LAST NAME, FIRST NAME, M.I.', width: 168, align: 'left', isHeader: true },
    { text: 'RELATIONSHIP', width: 68, align: 'center', isHeader: true },
    { text: 'DATE OF BIRTH', width: 66, align: 'center', isHeader: true },
    { text: 'AGE', width: 28, align: 'center', isHeader: true },
    { text: 'STUDENT (FT/PT/NA)', width: 56, align: 'center', isHeader: true },
    { text: 'SSN / ALIEN REG.', width: 72, align: 'center', isHeader: true },
    { text: 'DISABLED', width: 44, align: 'center', isHeader: true },
  ]);

  const part2Rows = Math.max(7, members.length);
  for (let i = 0; i < Math.min(7, part2Rows); i++) {
    const m = members[i];
    const fullName = m ? `${m.lastName || ''}${m.lastName && m.firstName ? ', ' : ''}${m.firstName || ''}`.trim() : '';
    const disVal = m?.disabled === '1' ? 'Yes' : m?.disabled === '2' ? 'No' : m?.disabled || '';
    y = drawTableCells(p1, y, 14, [
      { text: m ? String(i + 1) : String(i + 1), width: 22, align: 'center', textColor: SLATE_MUTED },
      { text: fullName, width: 168, align: 'left' },
      { text: m?.relationship || '', width: 68, align: 'center' },
      { text: m?.dob || '', width: 66, align: 'center' },
      { text: calcAge(m?.dob), width: 28, align: 'center' },
      { text: m?.studentStatus || '', width: 56, align: 'center' },
      { text: m?.ssnLastFour ? `***-**-${m.ssnLastFour}` : '', width: 72, align: 'center' },
      { text: disVal, width: 44, align: 'center' },
    ]);
  }
  y -= 6;

  // PART III: GROSS ANNUAL INCOME
  y = drawPartHeader(p1, y, 'PART III. GROSS ANNUAL INCOME (USE ANNUAL AMOUNTS)');
  y = drawTableCells(p1, y, 17, [
    { text: '#', width: 24, align: 'center', isHeader: true },
    { text: '(A) Employment / Wages', width: 100, align: 'center', isHeader: true },
    { text: '(B) Soc. Security / Pensions', width: 100, align: 'center', isHeader: true },
    { text: '(C) Public Assistance', width: 100, align: 'center', isHeader: true },
    { text: '(D) Other Income', width: 100, align: 'center', isHeader: true },
    { text: '(E) Total Gross Income', width: 100, align: 'center', isHeader: true },
  ]);

  for (let i = 0; i < 6; i++) {
    const m = members[i];
    const inc = m ? incomes.find((x) => x.memberId === m.id) || incomes[i] : incomes[i];
    const rowTot = inc
      ? Number(inc.employmentWages || 0) +
        Number(inc.socSecurityPensions || 0) +
        Number(inc.publicAssistance || 0) +
        Number(inc.otherIncome || 0)
      : 0;
    const hasRow = Boolean(m || inc);
    y = drawTableCells(p1, y, 14, [
      { text: hasRow ? String(i + 1) : '', width: 24, align: 'center', textColor: SLATE_MUTED },
      { text: hasRow ? moneyFmt(inc?.employmentWages || 0) : '', width: 100, align: 'right' },
      { text: hasRow ? moneyFmt(inc?.socSecurityPensions || 0) : '', width: 100, align: 'right' },
      { text: hasRow ? moneyFmt(inc?.publicAssistance || 0) : '', width: 100, align: 'right' },
      { text: hasRow ? moneyFmt(inc?.otherIncome || 0) : '', width: 100, align: 'right' },
      { text: hasRow ? moneyFmt(rowTot) : '', width: 100, align: 'right' },
    ]);
  }
  y = drawTableCells(p1, y, 16, [
    { text: 'TOTAL GROSS ANNUAL INCOME (E)', width: 424, align: 'right', isHeader: true, bg: FORM_GRAY },
    { text: moneyFmt(totalE), width: 100, align: 'right', bg: BG_LIGHT, textColor: DATA_BLUE, fontSize: 8.2 },
  ]);
  y -= 6;

  // PART IV: INCOME FROM ASSETS
  y = drawPartHeader(p1, y, 'PART IV. INCOME FROM ASSETS');
  y = drawTableCells(p1, y, 17, [
    { text: '#', width: 24, align: 'center', isHeader: true },
    { text: '(F) Type of Asset', width: 166, align: 'left', isHeader: true },
    { text: '(G) C/D', width: 42, align: 'center', isHeader: true },
    { text: '(H) N/R', width: 42, align: 'center', isHeader: true },
    { text: '(I) Cash Value of Asset', width: 86, align: 'center', isHeader: true },
    { text: '(J) A/I %', width: 58, align: 'center', isHeader: true },
    { text: '(K) Annual Asset Income', width: 106, align: 'center', isHeader: true },
  ]);

  for (let i = 0; i < 5; i++) {
    const asset = assets[i];
    const mIdx = asset ? members.findIndex((m) => m.id === asset.memberId) : -1;
    const annualInc = asset ? Number(asset.cashValue || 0) * Number(asset.ai || 0) : 0;
    y = drawTableCells(p1, y, 14, [
      { text: asset ? String(mIdx >= 0 ? mIdx + 1 : i + 1) : '', width: 24, align: 'center', textColor: SLATE_MUTED },
      { text: asset?.type || '', width: 166, align: 'left' },
      { text: asset?.cd || '', width: 42, align: 'center' },
      { text: asset?.nr || '', width: 42, align: 'center' },
      { text: asset ? moneyFmt(asset.cashValue) : '', width: 86, align: 'right' },
      { text: asset && asset.ai ? `${(Number(asset.ai) * 100).toFixed(2)}%` : '', width: 58, align: 'right' },
      { text: asset ? moneyFmt(annualInc) : '', width: 106, align: 'right' },
    ]);
  }
  y = drawTableCells(p1, y, 16, [
    { text: 'TOTAL ANNUAL ASSET INCOME (M)', width: 418, align: 'right', isHeader: true, bg: FORM_GRAY },
    { text: moneyFmt(totalM), width: 106, align: 'right', bg: BG_LIGHT, textColor: DATA_BLUE, fontSize: 8.2 },
  ]);
  y = drawBoxRow(p1, y, 22, [
    { label: '(L) Total Personal Property', value: moneyFmt(personalPropL), width: 131, alignRight: true },
    { label: '(N) Net Family Assets', value: moneyFmt(netFamilyAssetsN), width: 131, alignRight: true },
    { label: '(O) Imputed Asset Income', value: moneyFmt(imputedIncomeO), width: 131, alignRight: true },
    { label: '(P) Total Income from Assets', value: moneyFmt(totalP), width: 131, alignRight: true },
  ]);

  // ==================== PAGE 2 OF 2 ====================
  const p2 = w.pdfDoc.addPage([PAGE_W, PAGE_H]);
  w.page = p2;
  y = PAGE_H - 32;

  p2.drawRectangle({
    x: MARGIN,
    y: y - 42,
    width: CONTENT_W,
    height: 42,
    color: BG_LIGHT,
    borderColor: BLACK,
    borderWidth: 1,
  });
  let p2TitleX = MARGIN + 8;
  if (w.logoImage) {
    const lw = 64;
    const lh = 34;
    const ly = y - 38;
    p2.drawRectangle({ x: MARGIN + 6, y: ly, width: lw, height: lh, color: rgb(1, 1, 1), borderColor: BORDER_COLOR, borderWidth: 0.4 });
    const dims = w.logoImage.scaleToFit(lw - 4, lh - 4);
    p2.drawImage(w.logoImage, {
      x: MARGIN + 6 + (lw - dims.width) / 2,
      y: ly + (lh - dims.height) / 2,
      width: dims.width,
      height: dims.height,
    });
    p2TitleX = MARGIN + 6 + lw + 10;
  }
  p2.drawText('TENANT INCOME CERTIFICATION — FORM HUD 0059 (OMB No. 2502-0204)', {
    x: p2TitleX,
    y: y - 17,
    size: 9.8,
    font: w.bold,
    color: BLACK,
  });
  p2.drawText(`Property: ${safeText(tic.propertyName || '-')}   |   Unit #: ${safeText(tic.unitNumber || 'TBD')}   |   File #: ${safeText(fileNo)}`, {
    x: p2TitleX,
    y: y - 31,
    size: 7.8,
    font: w.font,
    color: DATA_BLUE,
  });
  y -= 50;

  // PART V: SUMMARY OF INCOME AND ASSETS
  y = drawPartHeader(p2, y, 'PART V. SUMMARY OF INCOME AND ASSETS');
  y = drawBoxRow(p2, y, 24, [
    { label: '(E) Total Gross Annual Income', value: moneyFmt(totalE), width: 174, alignRight: true },
    { label: '(P) Total Income from Assets', value: moneyFmt(totalP), width: 174, alignRight: true },
    { label: '(Q) TOTAL ANNUAL HOUSEHOLD INCOME (E + P)', value: moneyFmt(totalQ), width: 176, alignRight: true },
  ]);
  y -= 8;

  // PART VI: DETERMINATION OF PROGRAM ELIGIBILITY
  y = drawPartHeader(p2, y, 'PART VI. DETERMINATION OF PROGRAM ELIGIBILITY');
  y = drawBoxRow(p2, y, 26, [
    { label: 'Total Annual Household Income (Q)', value: moneyFmt(totalQ), width: 150, alignRight: true },
    { label: 'Current Income Limit', value: currentLimit > 0 ? moneyFmt(currentLimit) : 'Per HUD / LIHTC Schedule', width: 140, alignRight: currentLimit > 0 },
    {
      label: 'Household Eligibility Status',
      value: `${!exceedsLimit ? '[X]' : '[ ]'} Meets Limit    ${exceedsLimit ? '[X]' : '[ ]'} Exceeds Limit`,
      width: 234,
    },
  ]);
  y = drawBoxRow(p2, y, 22, [
    { label: 'Assigned Assistance / LIHTC Program', value: input.programName || tic.propertyName || 'HUD / LIHTC Housing Program', width: 320 },
    { label: 'Household Size', value: `${members.length || 1} Person(s)`, width: 100 },
    { label: 'Eligibility Result', value: exceedsLimit ? 'OVER LIMIT / REVIEW' : 'ELIGIBLE', width: 104 },
  ]);
  y -= 8;

  // PART VII: RENT CALCULATION
  y = drawPartHeader(p2, y, 'PART VII. RENT CALCULATION');
  y = drawBoxRow(p2, y, 22, [
    { label: 'Tenant Paid Rent', value: moneyFmt(tic.tenantPaidRent || 0), width: 131, alignRight: true },
    { label: 'Utility Allowance', value: moneyFmt(tic.utilityAllowance || 0), width: 131, alignRight: true },
    { label: 'Rental Assistance / Subsidy', value: moneyFmt(tic.rentalAssistance || 0), width: 131, alignRight: true },
    { label: 'Other Monthly Fees', value: moneyFmt(tic.otherFees || 0), width: 131, alignRight: true },
  ]);
  y = drawBoxRow(p2, y, 22, [
    { label: 'GROSS RENT FOR UNIT (Rent + Utility + Other)', value: moneyFmt(grossRent), width: 200, alignRight: true },
    { label: 'Applicable Rent Limit', value: tic.applicableRentLimit ? moneyFmt(tic.applicableRentLimit) : '$0.00', width: 130, alignRight: true },
    { label: 'Federal Assistance (Yes/No & Program Type)', value: `${tic.isFederalAssistance || 'No'}${tic.federalAssistanceType ? ` (${tic.federalAssistanceType})` : ''}`, width: 194 },
  ]);
  y -= 8;

  // PART VIII: STUDENT STATUS VERIFICATION
  const allFt = tic.areAllFullTimeStudents === 'Yes';
  y = drawPartHeader(p2, y, 'PART VIII. STUDENT STATUS VERIFICATION');
  y = drawBoxRow(p2, y, 24, [
    {
      label: 'Are all occupants full-time students?',
      value: `${allFt ? '[X]' : '[ ]'} Yes    ${!allFt ? '[X]' : '[ ]'} No`,
      width: 210,
    },
    {
      label: 'Exception Code (1-5) if Yes',
      value: allFt ? (tic.studentExplanationCode || 'Pending') : 'N/A',
      width: 150,
    },
    {
      label: 'Supporting Student Doc Attached?',
      value: tic.studentExplanationDocAttached ? 'Yes (Attached)' : allFt ? 'Pending' : 'N/A',
      width: 164,
    },
  ]);
  y -= 8;

  // PART IX: HOUSEHOLD CERTIFICATION & SIGNATURES
  y = drawPartHeader(p2, y, 'PART IX. HOUSEHOLD CERTIFICATION & SIGNATURES');
  const certText =
    'The information on this form will be used to determine maximum income eligibility. I/we have provided for each person(s) set forth in Part II acceptable verification of current anticipated annual income. I/we agree to notify the landlord/agency immediately upon any changes in household composition or income. Under penalties of perjury (Title 18, U.S.C. Section 1001), I/we certify that the information presented in this Tenant Income Certification is true and accurate to the best of my/our knowledge and belief.';
  const certLines = wrapText(certText, CONTENT_W - 14, w.font, 7.6);
  const certBoxH = certLines.length * 10 + 10;
  p2.drawRectangle({
    x: MARGIN,
    y: y - certBoxH,
    width: CONTENT_W,
    height: certBoxH,
    color: rgb(1, 1, 1),
    borderColor: CELL_BORDER,
    borderWidth: 0.75,
  });
  certLines.forEach((line, idx) => {
    p2.drawText(line, {
      x: MARGIN + 7,
      y: y - 11 - idx * 10,
      size: 7.6,
      font: w.font,
      color: BLACK,
    });
  });
  y -= certBoxH + 10;

  w.y = y;
  const ownerRepPrinted =
    input.authorizedRepName ||
    tic.authorizedRepName ||
    'Authorized Representative - AMPCG Community Development Partners';
  await w.signatureBlock(
    'Signature of Owner / Authorized Representative - AMPCG Community Development Partners',
    tic.ownerSignatureUrl,
    ownerRepPrinted,
    tic.ownerSignatureDate || todayStr
  );
  await w.signatureBlock(
    'Signature of Head of Household (Tenant)',
    resolveDocSignature(input, 'tic_0059'),
    input.applicantName,
    resolveDocDate(input, 'tic_0059')
  );
  if (tic.spouseSignatureUrl || members.length > 1) {
    const secondAdult = members[1];
    const secondName = secondAdult
      ? `${secondAdult.firstName || ''} ${secondAdult.lastName || ''}`.trim()
      : tic.agreements?.spousePrintedName || 'Co-Head / Adult Household Member';
    await w.signatureBlock(
      'Signature of Spouse / Co-Head / Adult Member',
      tic.spouseSignatureUrl,
      secondName || 'Co-Head / Adult Member',
      tic.tenantSignatureDates?.[0] || todayStr
    );
  }

  w.addPageFooters('HUD Form 0059 Tenant Income Certification (OMB 2502-0204)');
  return w.saveBytes();
}

async function generateApplicationPdfBytes(input: PacketBuildInput): Promise<Uint8Array> {
  const fileNo = input.fileNumber || 'PENDING';
  const w = new DocWriter('HOUSING & INTAKE APPLICATION (FORM APP / L-30)', fileNo);
  await w.init();

  const tic = input.ticData;
  const lep = tic.lepInfo || { needsOtherLanguage: '' };
  const emg = tic.emergencyContact || {};
  const q = tic.householdQuestions || {};
  const exp = tic.expensesAndHistory || {};
  const agr = tic.agreements || {};

  w.sectionHeading('1. Applicant Contact, LEP & Address Details');
  w.keyValueRow([
    { label: 'Applicant Full Name', value: input.applicantName },
    { label: 'Email Address', value: input.applicantEmail },
    { label: 'Phone Number', value: input.applicantPhone || lep.homePhone || '-' },
  ]);
  w.keyValueRow([
    { label: 'Physical / Mailing Address', value: formatAddress(tic) },
  ]);
  w.keyValueRow([
    { label: 'LEP Other Language Needed?', value: `${lep.needsOtherLanguage || 'No'}${lep.preferredLanguage ? ` (${lep.preferredLanguage})` : ''}` },
    { label: 'Name Matches Social Security Card?', value: lep.legalNameMatchesSsc || '-' },
    { label: 'Used Other Names / SSN?', value: `${lep.usedOtherNamesOrSsn || 'No'}${lep.otherNamesExplanation ? ` (${lep.otherNamesExplanation})` : ''}` },
  ]);

  w.sectionHeading('2. Emergency Contact');
  w.keyValueRow([
    { label: 'Contact Name', value: emg.name || 'Not Provided' },
    { label: 'Relationship', value: emg.relationship || '-' },
    { label: 'Phone / Email', value: `${emg.phone || '-'} / ${emg.email || '-'}` },
  ]);
  w.keyValueRow([
    { label: 'Emergency Contact Address', value: [emg.address, emg.city, emg.state, emg.zip].filter(Boolean).join(', ') || '-' },
  ]);

  w.sectionHeading('3. Household Eligibility & Accommodation Disclosures');
  w.keyValueRow([
    { label: 'Full-Time Student (18+)?', value: `${q.fullTimeStudentOver18 || 'No'}${q.studentSchoolName ? ` - ${q.studentSchoolName}` : ''}` },
    { label: 'Spouse Temporarily Absent?', value: `${q.spouseTemporarilyAbsent || 'No'}${q.absentSpouseWhere ? ` (${q.absentSpouseWhere})` : ''}` },
    { label: 'Special Accommodation / Aide?', value: `Accom: ${q.needsSpecialAccommodation || 'No'} / Aide: ${q.needsLiveInAide || 'No'}` },
  ]);

  w.sectionHeading('4. Expenses, Benefits & Rental History');
  w.keyValueRow([
    { label: 'Prior Year Tax Income', value: exp.previousYearTaxIncome || '-' },
    { label: 'Outside Bill Assistance?', value: `${exp.outsideBillAssistance || '-'}${exp.outsideBillDetails ? ` (${exp.outsideBillDetails})` : ''}` },
    { label: 'Pending Benefits?', value: `${exp.pendingBenefits || '-'}${exp.pendingBenefitsDetails ? ` (${exp.pendingBenefitsDetails})` : ''}` },
  ]);
  w.keyValueRow([
    { label: 'Annual Medical Expenses', value: `$${Number(exp.medicalExpensesAnnual || 0).toLocaleString()}` },
    { label: 'Monthly Child Care', value: `$${Number(exp.childCareMonthly || 0).toLocaleString()}${exp.childCareProvider ? ` (${exp.childCareProvider})` : ''}` },
    { label: 'Prior Housing Assistance / Eviction?', value: `Asst: ${exp.previousHousingAssistance || '-'} / Evicted: ${exp.evictedOrAskedToMove || '-'}` },
  ]);
  w.keyValueRow([
    { label: 'Current Landlord', value: `${exp.currentLandlordName || '-'} (${exp.currentLandlordContact || '-'})` },
    { label: 'Previous Landlord', value: `${exp.previousLandlordName || '-'} (${exp.previousLandlordContact || '-'})` },
  ]);
  w.keyValueRow([
    { label: 'Vehicles / Pets', value: `${exp.vehicles || 'None'} | Pet: ${exp.hasPet || 'No'}${exp.petDescription ? ` (${exp.petDescription})` : ''}` },
  ]);

  w.sectionHeading('5. Program Agreements, Criminal Auth & Terms of Service');
  w.paragraph(
    `Reasonable Accommodations (ADA) Notice: ${agr.reasonableAccommodationsAck ? 'ACKNOWLEDGED' : 'Pending'} | Eligibility & Hearing Rights Notice (TX Prop Code 92.3515): ${agr.eligibilityRequirementsAck ? 'ACKNOWLEDGED' : 'Pending'} | Criminal Background Check Auth (PL 104-120 Sec 9(b)): ${agr.criminalHistoryAck ? 'AUTHORIZED' : 'Pending'} | Terms of Service (${input.tosAgreement?.url || 'https://TOS.ampcg.online'}): ${input.tosAgreement?.accepted ? 'AGREED & ACCEPTED' : 'Pending'}`,
    8.5
  );
  w.keyValueRow([
    { label: 'Criminal Auth Legal Name', value: agr.criminalLegalName || input.applicantName },
    { label: 'Other / Maiden Names', value: agr.criminalMaidenNames || 'N/A' },
    { label: 'Date of Birth', value: agr.criminalDob || tic.householdMembers?.[0]?.dob || '-' },
  ]);

  await w.signatureBlock(
    'Criminal History Authorization Signature',
    agr.criminalSignatureUrl || resolveDocSignature(input, 'application_pdf'),
    agr.criminalLegalName || input.applicantName,
    resolveDocDate(input, 'application_pdf')
  );
  await w.signatureBlock(
    'Primary Applicant Application & TOS E-Signature',
    resolveDocSignature(input, 'application_pdf'),
    input.applicantName,
    resolveDocDate(input, 'application_pdf')
  );

  w.addPageFooters('Housing & Intake Application (Form APP)');
  return w.saveBytes();
}

async function generateStudentStatusPdfBytes(input: PacketBuildInput): Promise<Uint8Array> {
  const fileNo = input.fileNumber || 'PENDING';
  const w = new DocWriter('STUDENT STATUS VERIFICATION & AFFIDAVIT', fileNo, {
    headerColor: PURPLE_ACCENT,
    subHeaderLabel: 'IRS SECTION 42 / HUD HOUSEHOLD STUDENT ELIGIBILITY CERTIFICATION',
  });
  await w.init();

  const tic = input.ticData;
  const q = tic.householdQuestions || {};
  const members = tic.householdMembers || [];

  w.sectionHeading('1. Household Student Eligibility Determination');
  w.keyValueRow([
    { label: 'Applicant / Head of Household', value: input.applicantName },
    { label: 'Property / Unit', value: `${tic.propertyName || '-'} / Unit ${tic.unitNumber || '-'}` },
    { label: 'Certification Date', value: tic.effectiveDate || '-' },
  ]);
  w.keyValueRow([
    { label: 'Are ALL Members Full-Time Students?', value: tic.areAllFullTimeStudents || 'No' },
    { label: 'Any Full-Time Student Age 18+?', value: q.fullTimeStudentOver18 || 'No' },
    { label: 'School / Institution Name', value: q.studentSchoolName || 'N/A' },
  ]);

  const codeLabels: { code: string; desc: string }[] = [
    { code: '1', desc: 'Code 1: Receiving TANF assistance (Title IV of Social Security Act)' },
    { code: '2', desc: 'Code 2: Enrolled in job training program (JTPA / WIOA or similar)' },
    { code: '3', desc: 'Code 3: Married and filing (or entitled to file) a joint federal tax return' },
    { code: '4', desc: 'Code 4: Single parent and children not claimed as dependents by another' },
    { code: '5', desc: 'Code 5: Previously under foster care supervision (ages 18-24)' },
  ];

  w.sectionHeading('2. Member-by-Member Student Enrollment Status');
  for (const m of members) {
    const stDesc =
      m.studentStatus === 'FT'
        ? 'Full-Time Student (FT)'
        : m.studentStatus === 'PT'
        ? 'Part-Time Student (PT)'
        : 'Not a Student (NA)';
    w.keyValueRow([
      { label: 'Household Member', value: `${m.firstName} ${m.lastName}`.trim() || 'Member' },
      { label: 'Relationship / DOB', value: `${m.relationship || 'HEAD'} / ${m.dob || '-'}` },
      { label: 'Declared Student Status', value: stDesc },
    ]);
  }

  w.sectionHeading('3. LIHTC Full-Time Student Rule Exception Schedule (26 U.S.C. Sec 42)');
  for (const item of codeLabels) {
    const selected = tic.areAllFullTimeStudents === 'Yes' && tic.studentExplanationCode === item.code;
    w.ensureSpace(20);
    w.page.drawRectangle({
      x: MARGIN,
      y: w.y - 3,
      width: CONTENT_W,
      height: 16,
      color: selected ? GREEN_BG : BG_LIGHT,
      borderColor: BORDER_COLOR,
      borderWidth: 0.4,
    });
    w.page.drawText(selected ? '[X]' : '[  ]', {
      x: MARGIN + 8,
      y: w.y + 1,
      size: 8.2,
      font: w.bold,
      color: selected ? GREEN_TEXT : SLATE_MUTED,
    });
    w.page.drawText(safeText(item.desc), { x: MARGIN + 34, y: w.y + 1, size: 8.2, font: selected ? w.bold : w.font, color: NAVY });
    w.y -= 18;
  }

  w.sectionHeading('4. Sworn Student Status Certification');
  w.paragraph(
    'Under penalty of perjury (24 CFR / IRS Section 42 LIHTC Student Rule), I/we certify that the student status disclosures above for every household member are complete and accurate. I understand that any change in household student status must be reported to management within 14 calendar days.',
    9
  );
  await w.signatureBlock(
    'Applicant / Head of Household Signature (Student Status)',
    resolveDocSignature(input, 'student_status_pdf'),
    input.applicantName,
    resolveDocDate(input, 'student_status_pdf')
  );

  w.addPageFooters('Student Status Certification');
  return w.saveBytes();
}

async function generateEmploymentVerificationPdfBytes(
  input: PacketBuildInput,
  recipientOverride?: { name?: string; email?: string }
): Promise<Uint8Array> {
  const fileNo = input.fileNumber || 'PENDING';
  const w = new DocWriter('AFFORDABLE HOUSING EMPLOYMENT VERIFICATION FORM', fileNo, {
    headerColor: BLUE_ACCENT,
    subHeaderLabel: 'EMPLOYER WAGE & EMPLOYMENT VERIFICATION (EV-300 / HUD 4350.3)',
  });
  await w.init();

  const emp = input.employmentInfo;
  const tic = input.ticData;
  const wages = (tic.incomes || []).reduce((s, i) => s + Number(i.employmentWages || 0), 0);

  w.sectionHeading('Section A — Applicant Authorization to Release Employment Information');
  w.keyValueRow([
    { label: 'Employee / Applicant Name', value: input.applicantName },
    { label: 'Email / Phone', value: `${input.applicantEmail} | ${input.applicantPhone || '-'}` },
    { label: 'Property / Unit', value: `${tic.propertyName || '-'} / #${tic.unitNumber || '-'}` },
  ]);
  w.paragraph(
    'I hereby authorize my employer / human resources department to release and verify my employment status, wage rate, hours worked, overtime/bonus pay, and anticipated gross annual earnings to AMPCG Housing Compliance for Affordable Housing (HUD / LIHTC) eligibility determination.',
    8.8
  );
  await w.signatureBlock(
    'Applicant Release E-Signature (Employment Verification)',
    resolveDocSignature(input, 'employment_verification'),
    input.applicantName,
    resolveDocDate(input, 'employment_verification')
  );

  w.sectionHeading('Section B — Employer Contact & Applicant-Reported Employment Details');
  w.keyValueRow([
    { label: 'Employer / Company Name', value: recipientOverride?.name || emp.employerName || 'To Be Verified' },
    { label: 'Employer Phone', value: emp.employerPhone || 'Pending' },
    { label: 'Employer / HR Email', value: recipientOverride?.email || emp.employerEmail || 'Pending' },
  ]);
  w.keyValueRow([
    { label: 'Employer Address', value: emp.employerAddress || 'Pending' },
  ]);
  w.keyValueRow([
    { label: 'Position / Job Title', value: emp.jobTitle || 'Employed' },
    { label: 'Hire Date / Pay Frequency', value: `${emp.startDate || '-'} / ${emp.payFrequency || 'Bi-Weekly / Hourly'}` },
    { label: 'Reported Annual Wages', value: `$${Number(emp.estimatedGrossAnnual || wages || 0).toLocaleString()}` },
  ]);

  w.sectionHeading('Section C — To Be Completed by Employer / HR Representative');
  w.keyValueRow([
    { label: 'Current Employment Status', value: '[  ] Active Full-Time   [  ] Active Part-Time   [  ] Seasonal   [  ] Terminated' },
  ]);
  w.keyValueRow([
    { label: 'Base Pay Rate & Frequency', value: '$__________ per [  ] Hr  [  ] Wk  [  ] Mo' },
    { label: 'Average Hours / Week', value: '__________ hrs/wk' },
    { label: 'Anticipated Annual Gross', value: '$____________________' },
  ]);
  w.keyValueRow([
    { label: 'Overtime / Bonus / Tips (Annual)', value: '$____________________' },
    { label: 'Date Employment Began', value: '____ / ____ / ________' },
  ]);
  w.paragraph(
    'Employer Certification: I certify that the above employment and wage information is true and accurate according to payroll records. Return completed form to helpdesk@myampcg.online.',
    8.5
  );
  w.keyValueRow([
    { label: 'Employer Representative Signature & Title', value: '________________________________________' },
    { label: 'Date Completed', value: '____ / ____ / ________' },
  ]);

  w.addPageFooters('Affordable Housing Employment Verification');
  return w.saveBytes();
}

async function generateSelfEmploymentAffidavitPdfBytes(input: PacketBuildInput): Promise<Uint8Array> {
  const fileNo = input.fileNumber || 'PENDING';
  const w = new DocWriter('SELF-EMPLOYMENT INCOME & BUSINESS AFFIDAVIT', fileNo);
  await w.init();

  const emp = input.employmentInfo;
  const tic = input.ticData;

  w.sectionHeading('1. Self-Employed Business & Trade Details');
  w.keyValueRow([
    { label: 'Applicant / Business Owner', value: input.applicantName },
    { label: 'Business / DBA Name', value: emp.businessName || `${input.applicantName} (Sole Proprietor)` },
    { label: 'Business Start Date', value: emp.businessStartDate || '-' },
  ]);
  w.keyValueRow([
    { label: 'Type of Business / Trade', value: emp.businessType || 'Independent Contractor / Self-Employed' },
    { label: 'Business Address', value: emp.businessAddress || formatAddress(tic) },
  ]);
  w.keyValueRow([
    { label: 'Estimated Annual Net Income', value: `$${Number(emp.estimatedNetAnnual || 0).toLocaleString()}` },
    { label: 'Property / File Reference', value: `${tic.propertyName || '-'} / File #${fileNo}` },
  ]);
  if (emp.businessDescription) {
    w.paragraph(`Business Operations Summary: ${emp.businessDescription}`, 8.8);
  }

  w.sectionHeading('2. Anticipated 12-Month Net Self-Employment Income Statement (24 CFR 5.609)');
  w.paragraph(
    'I/We certify that the estimated annual net self-employment income stated above represents gross business revenue anticipated over the next 12 months minus ordinary and necessary business expenses allowed by HUD / IRS Schedule C guidelines (excluding depreciation or personal draws).',
    9
  );
  w.paragraph(
    'PENALTY FOR FALSE STATEMENTS (Title 18 U.S.C. Section 1001): Under penalties of perjury, I swear and affirm that this Self-Employment Affidavit is complete, true, and accurate, and I agree to furnish tax returns, profit-and-loss statements, or receipts upon request.',
    8.8,
    SLATE_DARK,
    w.bold
  );

  await w.signatureBlock(
    'Self-Employed Applicant E-Signature',
    resolveDocSignature(input, 'self_employment_affidavit'),
    input.applicantName,
    resolveDocDate(input, 'self_employment_affidavit')
  );

  w.addPageFooters('Self-Employment Affidavit');
  return w.saveBytes();
}

async function generateZeroIncomeAffidavitPdfBytes(input: PacketBuildInput): Promise<Uint8Array> {
  const fileNo = input.fileNumber || 'PENDING';
  const w = new DocWriter('TDHCA / HUD ZERO INCOME & UNDER $5,000 AFFIDAVIT', fileNo, {
    headerColor: SLATE_DARK,
    subHeaderLabel: 'SWORN NON-INCOME & HOUSEHOLD SUPPORT AFFIDAVIT (18 U.S.C. SEC 1001)',
  });
  await w.init();

  const z = input.ticData.zeroIncomeAffidavit;
  const tic = input.ticData;

  w.sectionHeading('1. Applicant & Certification Reference');
  w.keyValueRow([
    { label: 'Printed Full Name', value: z?.printName || input.applicantName },
    { label: 'SSN Last 4 Digits', value: z?.ssnLastFour ? `***-**-${z.ssnLastFour}` : 'On File' },
    { label: 'Affidavit Date', value: z?.date || tic.effectiveDate || new Date().toLocaleDateString('en-US') },
  ]);
  w.keyValueRow([
    { label: 'Property / Program', value: `${tic.propertyName || input.programName || 'Housing Assistance'} / Unit ${tic.unitNumber || 'TBD'}` },
    { label: 'Declared Annual Income', value: '$0.00 (Zero Reportable Income)' },
  ]);

  w.sectionHeading('2. Sworn Income Source Elimination Checklist');
  const incomeSources = [
    'Wages, Salaries, Tips, Overtime, Commissions & Bonuses',
    'Net Income from Self-Employment, Gig Work or Business Operations',
    'Social Security (SSI / SSDI), Pensions, Annuities or Retirement Pay',
    'Unemployment Benefits, Workers Compensation or Severance Pay',
    'TANF, Cash Public Assistance, Alimony or Child Support',
    'Regular Recurring Cash/Bill Support from Family or Outside Sources',
  ];
  for (const src of incomeSources) {
    w.ensureSpace(20);
    w.page.drawRectangle({ x: MARGIN, y: w.y - 3, width: CONTENT_W, height: 16, color: BG_LIGHT, borderColor: BORDER_COLOR, borderWidth: 0.4 });
    w.page.drawText('[X] $0 / NONE', { x: MARGIN + 8, y: w.y + 1, size: 7.8, font: w.bold, color: GREEN_TEXT });
    w.page.drawText(safeText(src), { x: MARGIN + 85, y: w.y + 1, size: 8.3, font: w.font, color: NAVY });
    w.y -= 18;
  }

  w.sectionHeading('3. Sworn Non-Income & Living Expenses Declaration');
  w.paragraph(
    'I hereby declare under penalties of perjury under 18 U.S.C. Section 1001 and Texas Penal Code Section 37.10 that I do not currently receive any countable income from the sources listed above. Any basic living needs (food, utilities, housing) are met exclusively via non-cash assistance (SNAP, Medicaid, Housing Subsidy) or documented sole-support assistance.',
    8.8
  );
  w.paragraph(
    'Mandatory Change Reporting Obligation: I agree to notify AMPCG Housing Compliance in writing within ten (10) business days if my household begins receiving wages, benefits, or regular financial support.',
    8.5,
    SLATE_DARK,
    w.bold
  );
  await w.signatureBlock(
    'Zero Income Affidavit E-Signature',
    resolveDocSignature(input, 'zero_income_affidavit') || z?.signatureUrl,
    z?.printName || input.applicantName,
    resolveDocDate(input, 'zero_income_affidavit') || z?.date || ''
  );

  if (z?.soleSupportName || z?.soleSupportSignatureUrl) {
    w.sectionHeading('4. Statement of Sole Support (Third-Party Contributor)');
    w.keyValueRow([
      { label: 'Sole Support Contributor Name', value: z?.soleSupportName || '-' },
      { label: 'Contribution Date', value: z?.soleSupportDate || '-' },
    ]);
    await w.signatureBlock(
      'Sole Support Contributor Signature',
      z?.soleSupportSignatureUrl,
      z?.soleSupportName || 'Sole Support Signer',
      z?.soleSupportDate || ''
    );
  }

  w.addPageFooters('TDHCA / HUD Zero Income Affidavit');
  return w.saveBytes();
}

export async function generateAssetVerificationPdfBytes(
  input: PacketBuildInput,
  recipientOverride?: { name?: string; email?: string }
): Promise<Uint8Array> {
  const fileNo = input.fileNumber || 'PENDING';
  const w = new DocWriter('ASSET & FINANCIAL INSTITUTION VERIFICATION FORM', fileNo, {
    headerColor: EMERALD_HEADER,
    subHeaderLabel: 'HUD 4350.3 REV-1 & HOTMA ASSET VERIFICATION DISPATCH RECORD',
  });
  await w.init();

  const tic = input.ticData;
  const { totalAssets } = computeTotals(tic);
  const imputedIncome = totalAssets > 5000 ? totalAssets * 0.0006 : 0;
  const bankName = recipientOverride?.name || 'Primary Bank / Financial Institution';
  const bankEmail = recipientOverride?.email || 'Pending Financial Institution Email';

  w.sectionHeading('Section A — Applicant Authorization to Release Financial Records');
  w.keyValueRow([
    { label: 'Account Holder / Applicant', value: input.applicantName },
    { label: 'Email / Phone', value: `${input.applicantEmail} | ${input.applicantPhone || '-'}` },
    { label: 'Property / Unit', value: `${tic.propertyName || '-'} / #${tic.unitNumber || '-'}` },
  ]);
  w.paragraph(
    'I hereby authorize the financial institution identified below to verify and release checking, savings, CD, money market, and retirement account balances and 6-month average balances / annual interest yield to AMPCG Housing Compliance for HUD / LIHTC eligibility certification.',
    8.7
  );
  await w.signatureBlock(
    'Applicant Financial Release E-Signature',
    tic.tenantSignatureUrl,
    input.applicantName,
    tic.effectiveDate || ''
  );

  w.sectionHeading('Section B — Institution Contact & Applicant-Reported Asset Schedule');
  w.keyValueRow([
    { label: 'Verifying Institution', value: bankName },
    { label: 'Institution Email / Contact', value: bankEmail },
    { label: 'Total Reported Assets', value: `$${totalAssets.toLocaleString()}` },
  ]);
  if ((tic.assets || []).length > 0) {
    for (const a of tic.assets) {
      w.keyValueRow([
        { label: 'Reported Asset Type', value: a.type || 'Bank Account' },
        { label: 'C/D & N/R', value: `${a.cd || '-'} / ${a.nr || '-'}` },
        { label: 'Cash Value', value: `$${Number(a.cashValue || 0).toLocaleString()}` },
        { label: 'Est. Annual Yield', value: `$${Number(a.ai || 0).toLocaleString()}` },
      ]);
    }
  } else {
    w.keyValueRow([
      { label: 'Asset Account Schedule', value: 'Checking / Savings / Liquid Assets Verification Requested' },
      { label: 'Imputed Passbook Income (0.06%)', value: `$${imputedIncome.toFixed(2)}/yr` },
    ]);
  }

  w.sectionHeading('Section C — To Be Completed by Financial Institution Officer');
  w.keyValueRow([
    { label: 'Account Type(s) Held', value: '[  ] Checking   [  ] Savings   [  ] CD   [  ] Money Market / IRA' },
    { label: 'Account Last 4 Digits', value: '____ ____ ____ ____' },
  ]);
  w.keyValueRow([
    { label: 'Current Verified Balance', value: '$____________________' },
    { label: '6-Month Average Balance', value: '$____________________' },
    { label: 'Current APY / Interest', value: '________% ($________/yr)' },
  ]);
  w.paragraph(
    'Institution Certification: I certify that the balances and interest figures entered above reflect official bank records as of the verification date. Return completed & stamped form to helpdesk@myampcg.online.',
    8.5
  );
  w.keyValueRow([
    { label: 'Bank Representative Signature & Stamp', value: '________________________________________' },
    { label: 'Date Verified', value: '____ / ____ / ________' },
  ]);

  w.addPageFooters('Asset & Financial Institution Verification');
  return w.saveBytes();
}

export async function generateQualificationDocsPdfBytes(
  input: PacketBuildInput,
  reviewerName?: string
): Promise<Uint8Array> {
  const fileNo = input.fileNumber || 'PENDING';
  const w = new DocWriter('QUALIFICATION DOCS & ELIGIBILITY DETERMINATION PACKET', fileNo, {
    headerColor: TEAL_HEADER,
    subHeaderLabel: 'AMPCG AGENCY REFERRAL, INCOME QUALIFICATION & COMPLIANCE AUDIT SHEET',
  });
  await w.init();

  const tic = input.ticData;
  const { annualIncome, totalAssets } = computeTotals(tic);
  const imputedAssetIncome = totalAssets > 5000 ? totalAssets * 0.0006 : 0;
  const certifiedTotalIncome = annualIncome + imputedAssetIncome;
  const incomeLimit = Number(tic.currentIncomeLimit || tic.paymentStandardAnnual || 0);
  const isOver = Boolean(tic.isOverIncome || (incomeLimit > 0 && certifiedTotalIncome > incomeLimit));
  const todayStr = new Date().toLocaleDateString('en-US');

  w.sectionHeading('1. Program Referral & Application Summary');
  w.keyValueRow([
    { label: 'Applicant / Head of Household', value: input.applicantName },
    { label: 'Assigned Program', value: input.programName || 'HUD / LIHTC Housing Assistance' },
    { label: 'Certification Action', value: input.applicationType || tic.certificationOption || 'Initial Certification' },
  ]);
  w.keyValueRow([
    { label: 'Referring Submitter / Agency', value: input.submitterInfo?.submitterOrganization || input.submitterInfo?.submitterName || 'AMPCG Intake Referral' },
    { label: 'Submitter Role / Email', value: `${input.submitterInfo?.submitterRole || 'Caseworker'} (${input.submitterInfo?.submitterEmail || input.applicantEmail})` },
    {
      label: 'Owner / Authorized Representative',
      value: reviewerName
        ? (reviewerName.includes('AMPCG Community Development Partners')
            ? reviewerName
            : `${reviewerName} - AMPCG Community Development Partners`)
        : (input.authorizedRepName || 'AMPCG Community Development Partners'),
    },
  ]);
  w.keyValueRow([
    { label: 'Property / Unit', value: `${tic.propertyName || 'Pending Assignment'} / Unit ${tic.unitNumber || 'TBD'}` },
    { label: 'Household Size', value: `${tic.householdMembers?.length || 1} Person(s)` },
    { label: 'Determination Date', value: todayStr },
  ]);

  w.sectionHeading('2. Certified Income & Asset Qualification Worksheet');
  w.ensureSpace(90);
  const rows: { item: string; basis: string; amount: string }[] = [
    { item: 'Total Employment Wages & Salaries', basis: 'Paystubs / W-2 / EV-300', amount: `$${(tic.incomes || []).reduce((s, i) => s + Number(i.employmentWages || 0), 0).toLocaleString()}` },
    { item: 'Social Security, Pensions & Benefits', basis: 'Award Letters / Benefit Stmt', amount: `$${(tic.incomes || []).reduce((s, i) => s + Number(i.socSecurityPensions || 0) + Number(i.publicAssistance || 0), 0).toLocaleString()}` },
    { item: 'Other & Self-Employment Income', basis: 'Affidavit / Tax Returns', amount: `$${(tic.incomes || []).reduce((s, i) => s + Number(i.otherIncome || 0), 0).toLocaleString()}` },
    { item: 'Household Cash Assets & Imputed Income', basis: `$${totalAssets.toLocaleString()} Assets (0.06% Passbook)`, amount: `$${imputedAssetIncome.toFixed(2)}` },
    { item: 'FINAL CERTIFIED HOUSEHOLD ANNUAL INCOME', basis: incomeLimit > 0 ? `Compared vs Limit $${incomeLimit.toLocaleString()}` : 'Per Applicable HUD / LIHTC Limit', amount: `$${certifiedTotalIncome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
  ];

  w.page.drawRectangle({ x: MARGIN, y: w.y - 4, width: CONTENT_W, height: 17, color: TEAL_HEADER });
  w.page.drawText('Qualification Line Item', { x: MARGIN + 8, y: w.y + 1, size: 8, font: w.bold, color: rgb(1, 1, 1) });
  w.page.drawText('Verification Basis', { x: MARGIN + 235, y: w.y + 1, size: 8, font: w.bold, color: rgb(1, 1, 1) });
  w.page.drawText('Certified Amount', { x: MARGIN + 430, y: w.y + 1, size: 8, font: w.bold, color: rgb(1, 1, 1) });
  w.y -= 19;

  rows.forEach((r, idx) => {
    const isTotal = idx === rows.length - 1;
    w.ensureSpace(20);
    w.page.drawRectangle({
      x: MARGIN,
      y: w.y - 4,
      width: CONTENT_W,
      height: 18,
      color: isTotal ? GREEN_BG : BG_LIGHT,
      borderColor: BORDER_COLOR,
      borderWidth: 0.4,
    });
    w.page.drawText(safeText(r.item), { x: MARGIN + 8, y: w.y + 1, size: 8.2, font: isTotal ? w.bold : w.font, color: NAVY });
    w.page.drawText(safeText(r.basis), { x: MARGIN + 235, y: w.y + 1, size: 7.8, font: w.font, color: SLATE_DARK });
    w.page.drawText(safeText(r.amount), { x: MARGIN + 430, y: w.y + 1, size: 8.5, font: w.bold, color: isTotal ? GREEN_TEXT : NAVY });
    w.y -= 19;
  });

  w.y -= 6;
  w.ensureSpace(44);
  w.page.drawRectangle({
    x: MARGIN,
    y: w.y - 34,
    width: CONTENT_W,
    height: 36,
    color: isOver ? ROSE_BG : GREEN_BG,
    borderColor: isOver ? ROSE_TEXT : GREEN_TEXT,
    borderWidth: 1,
  });
  w.page.drawText(
    isOver
      ? 'ELIGIBILITY DETERMINATION: INCOME LIMIT REVIEW / EXCEPTION REQUIRED'
      : 'ELIGIBILITY DETERMINATION: INCOME QUALIFIED & ELIGIBLE FOR ASSISTANCE',
    { x: MARGIN + 10, y: w.y - 12, size: 9, font: w.bold, color: isOver ? ROSE_TEXT : GREEN_TEXT }
  );
  w.page.drawText(
    `Employment Status: ${input.employmentInfo?.isCurrentlyEmployed ? 'Wage Employed' : input.employmentInfo?.isSelfEmployed ? 'Self-Employed' : 'Non-Wage / Zero Income'} | Student Rule: ${tic.areAllFullTimeStudents === 'Yes' ? `Exception Code ${tic.studentExplanationCode || 'Pending'}` : 'Compliant'} | TOS: ${input.tosAgreement?.accepted ? 'Verified' : 'Standard'}`,
    { x: MARGIN + 10, y: w.y - 25, size: 7.8, font: w.font, color: SLATE_DARK }
  );
  w.y -= 44;

  w.sectionHeading('3. Applicant & Compliance Verifier Certification');
  w.paragraph(
    'This Qualification & Agency Referral Packet certifies that income, assets, household composition, and student eligibility criteria were evaluated in accordance with HUD Handbook 4350.3 REV-1 and IRS Section 42 guidelines.',
    8.5
  );
  await w.signatureBlock(
    'Applicant Acknowledgement Signature',
    resolveDocSignature(input, 'qualificationDocs') || tic.tenantSignatureUrl,
    input.applicantName,
    tic.effectiveDate || todayStr
  );

  w.addPageFooters('Qualification Docs & Eligibility Determination');
  return w.saveBytes();
}

export async function generateProgramGuidelinesPdfBytes(input: PacketBuildInput): Promise<Uint8Array> {
  const fileNo = input.fileNumber || 'PENDING';
  const w = new DocWriter('PROGRAM GUIDELINES, TENANT RIGHTS & RESPONSIBILITIES', fileNo, {
    headerColor: INDIGO_HEADER,
    subHeaderLabel: 'AMPCG PARTICIPANT COMPLIANCE MANUAL & TOS.AMPCG.ONLINE ATTESTATION',
  });
  await w.init();

  const tic = input.ticData;
  const todayStr = new Date().toLocaleDateString('en-US');

  w.sectionHeading('1. Participant Enrollment & Agreement Identification');
  w.keyValueRow([
    { label: 'Participant / Head of Household', value: input.applicantName },
    { label: 'Email / Phone', value: `${input.applicantEmail} | ${input.applicantPhone || '-'}` },
    { label: 'Program Name', value: input.programName || 'HUD / LIHTC Housing Assistance' },
  ]);
  w.keyValueRow([
    { label: 'Unit / Physical Address', value: `${tic.propertyName || 'Program Unit'} - ${formatAddress(tic)}` },
    { label: 'Effective / Agreement Date', value: tic.effectiveDate || todayStr },
  ]);

  w.sectionHeading('2. Official Program Rules & Participant Responsibilities');
  const rules = [
    '1. Mandatory 14-Day Change Reporting: Participants must report increases/decreases in household income exceeding 10%, additions/removals of household members, and changes in full-time student status within 14 calendar days.',
    '2. Annual & Interim Recertification Compliance: All adult household members must cooperate with third-party verifications (EV-300, IBV-410, bank statements, and tax transcripts) during annual and interim reviews.',
    '3. Fair Housing, Equal Opportunity & VAWA Protections: AMPCG administers all housing programs without discrimination based on race, color, religion, sex, disability, familial status, national origin, or protected VAWA status.',
    '4. Reasonable Accommodations (ADA) & LEP Language Access: Applicants with disabilities may request reasonable accommodations at any stage, and free language interpretation services are provided upon request.',
    '5. Occupancy Standards, Inspections & Texas Property Code 92.3515: Units must meet HUD NSPIRE / HQS habitability standards, and applicants hold documented appeal and hearing rights for eligibility determinations.',
    '6. Electronic Records & Terms of Service (https://TOS.ampcg.online): Electronic signatures, portal submissions, and digital audit logs carry full legal effect under the ESIGN Act (15 U.S.C. Sec 7001) and Texas UETA.',
  ];
  for (const r of rules) {
    w.paragraph(r, 8.6, SLATE_DARK);
  }

  w.sectionHeading('3. Signed Participant Guidelines Acknowledgment Checklist');
  const acks = [
    'I have received, read, and agree to follow the Program Guidelines & Occupancy Rules.',
    'I understand my rights under Fair Housing, VAWA, ADA, LEP Access, and TX Prop Code 92.3515.',
    'I accept the Terms of Service published at https://TOS.ampcg.online and digital notification policies.',
    'I certify that providing false or incomplete information is punishable under 18 U.S.C. Sec 1001.',
  ];
  for (const ack of acks) {
    w.ensureSpace(20);
    w.page.drawRectangle({ x: MARGIN, y: w.y - 3, width: CONTENT_W, height: 16, color: GREEN_BG, borderColor: BORDER_COLOR, borderWidth: 0.4 });
    w.page.drawText('[X] AGREED', { x: MARGIN + 8, y: w.y + 1, size: 7.8, font: w.bold, color: GREEN_TEXT });
    w.page.drawText(safeText(ack), { x: MARGIN + 72, y: w.y + 1, size: 8.2, font: w.font, color: NAVY });
    w.y -= 18;
  }

  w.y -= 6;
  w.sectionHeading('4. Participant Electronic Execution & Compliance Seal');
  await w.signatureBlock(
    'Participant Guidelines & TOS E-Signature',
    resolveDocSignature(input, 'program_guidelines'),
    input.applicantName,
    resolveDocDate(input, 'program_guidelines')
  );

  w.addPageFooters('Program Guidelines & Participant Agreement');
  return w.saveBytes();
}

export async function generateAcceptanceOfProgramRulesPdfBytes(input: PacketBuildInput): Promise<Uint8Array> {
  const fileNo = input.fileNumber || 'PENDING';
  const w = new DocWriter('ACCEPTANCE OF PROGRAM RULES & OCCUPANCY OBLIGATIONS', fileNo, {
    headerColor: EMERALD_HEADER,
    subHeaderLabel: 'AMPCG MANDATORY HOUSING COMPLIANCE & PARTICIPANT CONDUCT AGREEMENT',
  });
  await w.init();

  const tic = input.ticData;
  const todayStr = new Date().toLocaleDateString('en-US');

  w.sectionHeading('1. Applicant / Household & Program Identification');
  w.keyValueRow([
    { label: 'Applicant / Head of Household', value: input.applicantName },
    { label: 'Client File #', value: fileNo },
    { label: 'Email / Phone', value: `${input.applicantEmail} | ${input.applicantPhone || '-'}` },
  ]);
  w.keyValueRow([
    { label: 'Program / Subsidy Assignment', value: input.programName || 'HUD / LIHTC Housing Assistance' },
    { label: 'Development / Unit', value: `${tic.propertyName || 'Program Unit'} - Unit ${tic.unitNumber || 'TBD'}` },
    { label: 'Effective Date', value: tic.effectiveDate || todayStr },
  ]);
  w.keyValueRow([
    { label: 'Physical Address', value: formatAddress(tic) },
  ]);

  w.sectionHeading('2. Mandatory Program Rules & Terms of Ongoing Eligibility');
  const rulesClauses = [
    'Rule 1 - Truthful & Complete Disclosure: All statements regarding household income, assets, full-time student status, household members, and employment submitted for initial or annual certification must be truthful, complete, and supported by verifiable documentation.',
    'Rule 2 - Prompt 14-Day Change Reporting: Household members must notify AMPCG Compliance Desk (helpdesk@myampcg.online) within 14 calendar days of any change in household size, marital/student status, employment, benefits, or monthly income.',
    'Rule 3 - Lease & Occupancy Compliance: Only approved household members listed on the executed Tenant Income Certification (Form 0059) may reside in the assisted unit. Unauthorized subleasing, unapproved occupants, or commercial use is strictly prohibited.',
    'Rule 4 - Annual Recertification & Inspection Cooperation: Residents must complete annual and interim recertifications on schedule, sign required third-party verification authorizations (L-30 / HUD-9887), and allow scheduled HQS/NSPIRE habitability inspections.',
    'Rule 5 - Drug-Free & Safe Community Conduct: Household members and guests shall abide by federal, state, and local laws and lease conduct provisions safeguarding peaceful enjoyment and resident safety.',
    'Rule 6 - Fraud & Program Termination Penalties: Under 18 U.S.C. Sec 1001 and 24 CFR Part 5, providing false statements, concealing income, or violating program rules may result in termination of housing assistance, recapture of subsidy, or civil/criminal enforcement.',
    'Rule 7 - Grievance, Appeal & Fair Housing Rights: Participants retain the right to written notice of adverse action, informal hearing/appeal under Texas Property Code 92.3515 and HUD Handbook 4350.3, VAWA protections, and ADA reasonable accommodations.',
  ];
  for (const clause of rulesClauses) {
    w.paragraph(clause, 8.5, SLATE_DARK);
  }

  w.sectionHeading('3. Formal Participant Acceptance of Program Rules');
  const confirmations = [
    'I have read (or had read to me) and understand every Program Rule listed above.',
    'I formally accept and agree to comply with all AMPCG, HUD, and LIHTC Program Rules as a condition of eligibility.',
    'I acknowledge my obligation to report household, income, and student status changes within 14 days.',
    'I accept electronic notices and Terms of Service at https://TOS.ampcg.online (helpdesk@myampcg.online).',
  ];
  for (const ack of confirmations) {
    w.ensureSpace(20);
    w.page.drawRectangle({
      x: MARGIN,
      y: w.y - 3,
      width: CONTENT_W,
      height: 16,
      color: GREEN_BG,
      borderColor: BORDER_COLOR,
      borderWidth: 0.4,
    });
    w.page.drawText('[X] ACCEPTED', { x: MARGIN + 8, y: w.y + 1, size: 7.6, font: w.bold, color: GREEN_TEXT });
    w.page.drawText(safeText(ack), { x: MARGIN + 78, y: w.y + 1, size: 8.1, font: w.font, color: NAVY });
    w.y -= 18;
  }

  w.y -= 6;
  w.sectionHeading('4. Signed Acceptance & Attestation');
  await w.signatureBlock(
    'Applicant Acceptance of Program Rules Signature',
    resolveDocSignature(input, 'acceptance_of_program_rules') || resolveDocSignature(input, 'acceptanceOfProgramRules'),
    input.applicantName,
    resolveDocDate(input, 'acceptance_of_program_rules')
  );

  w.addPageFooters('Acceptance of Program Rules');
  return w.saveBytes();
}

export async function generateCustomChecklistItemPdfBytes(
  item: CertificationChecklistItem,
  input: PacketBuildInput
): Promise<Uint8Array> {
  const fileNo = input.fileNumber || 'PENDING';
  const w = new DocWriter(`COMPLIANCE CHECKLIST ITEM #${item.order}: ${safeText(item.title).toUpperCase()}`, fileNo, {
    headerColor: PURPLE_ACCENT,
    subHeaderLabel: 'AMPCG COMPLIANCE ADMIN SUPPLEMENTAL REQUIREMENT & VERIFICATION RECORD',
  });
  await w.init();

  const tic = input.ticData;
  const todayStr = new Date().toLocaleDateString('en-US');

  w.sectionHeading('1. Supplemental Checklist Requirement Overview');
  w.keyValueRow([
    { label: 'Checklist Item Title', value: item.title },
    { label: 'Category', value: item.category || 'Compliance Admin Requirement' },
    { label: 'Requirement Classification', value: item.required ? 'REQUIRED DOCUMENT (Mandatory)' : 'OPTIONAL / SUPPLEMENTAL' },
  ]);
  w.keyValueRow([
    { label: 'Applicant / Head of Household', value: input.applicantName },
    { label: 'Client File #', value: fileNo },
    { label: 'Program / Unit', value: `${input.programName || 'Housing Program'} · Unit ${tic.unitNumber || 'TBD'}` },
  ]);
  w.keyValueRow([
    { label: 'Applicant Email / Phone', value: `${input.applicantEmail} | ${input.applicantPhone || '-'}` },
    { label: 'Effective Date', value: tic.effectiveDate || todayStr },
  ]);

  w.sectionHeading('2. Compliance Admin Instructions & Verification Notes');
  w.paragraph(
    item.description?.trim()
      ? item.description
      : `This supplemental compliance checklist document ("${item.title}") was established by the AMPCG Compliance Administration Department to verify household eligibility, residency, or supporting program documentation.`,
    8.8,
    SLATE_DARK
  );

  w.ensureSpace(44);
  w.page.drawRectangle({
    x: MARGIN,
    y: w.y - 34,
    width: CONTENT_W,
    height: 36,
    color: item.required ? AMBER_BG : BG_LIGHT,
    borderColor: item.required ? rgb(0.85, 0.55, 0.15) : BORDER_COLOR,
    borderWidth: 0.8,
  });
  w.page.drawText(
    item.required
      ? '[REQUIRED] This checklist document must be completed, verified, and attached prior to Compliance Approval.'
      : '[OPTIONAL / SUPPLEMENTAL] This item is tracked for supplemental file completeness.',
    {
      x: MARGIN + 10,
      y: w.y - 12,
      size: 8.2,
      font: w.bold,
      color: item.required ? AMBER_TEXT : SLATE_DARK,
    }
  );
  w.page.drawText(
    `Direct supporting verification scans or third-party uploads to helpdesk@myampcg.online (File #${fileNo}).`,
    {
      x: MARGIN + 10,
      y: w.y - 25,
      size: 7.8,
      font: w.font,
      color: SLATE_DARK,
    }
  );
  w.y -= 44;

  w.sectionHeading('3. Applicant / Compliance Verification Signature');
  await w.signatureBlock(
    `Verification Signature (${item.title})`,
    resolveDocSignature(input, item.key),
    input.applicantName,
    resolveDocDate(input, item.key)
  );

  w.addPageFooters(safeText(item.title));
  return w.saveBytes();
}

export async function generateCreditCheckPdfBytes(input: PacketBuildInput): Promise<Uint8Array> {
  const fileNo = safeText(input.fileNumber || 'PENDING');
  const w = new DocWriter('CREDIT CHECK & FINANCIAL SCREENING VERIFICATION', fileNo, {
    headerColor: NAVY,
    subHeaderLabel: `STRIPE PAYMENT-VERIFIED SCREENING AUTHORIZATION · FILE #${fileNo}`,
  });
  await w.init();
  const tic = input.ticData;
  const cc = input.creditCheck || tic.creditCheck;
  const todayStr = new Date().toLocaleDateString('en-US');

  w.sectionHeading('1. Applicant & Program Screening Details');
  w.keyValueRow([
    { label: 'Applicant / Head of Household', value: input.applicantName },
    { label: 'Client File #', value: fileNo },
    { label: 'Program / Unit', value: `${input.programName || 'Housing Program'} · Unit ${tic.unitNumber || 'TBD'}` },
  ]);
  w.keyValueRow([
    { label: 'Applicant Email', value: input.applicantEmail },
    { label: 'Applicant Phone', value: input.applicantPhone || '-' },
    { label: 'Effective Date', value: tic.effectiveDate || todayStr },
  ]);

  w.sectionHeading('2. Stripe Credit Check Verification Record');
  const statusLabel = cc
    ? cc.status === 'passed'
      ? 'PASSED / VERIFIED'
      : cc.status === 'review_required'
      ? 'REVIEW REQUIRED'
      : cc.status.toUpperCase()
    : 'AUTHORIZATION PENDING / SIGNED';
  const feeLabel = cc?.feeCents ? `$${(cc.feeCents / 100).toFixed(2)} USD` : '$1.00 USD';
  const modeLabel = cc?.stripeMode === 'live' ? 'Live Stripe API Verified' : 'Sandbox / Pre-Verification Record';

  w.keyValueRow([
    { label: 'Screening Status', value: statusLabel },
    { label: 'Score Band / Standing', value: cc?.scoreBand || 'Pending Screening Completion' },
    { label: 'Risk Tier', value: cc?.riskLevel || 'Pending' },
  ]);
  w.keyValueRow([
    { label: 'Stripe Reference ID', value: cc?.stripePaymentIntentId || cc?.stripeSessionId || 'Pending Execution' },
    { label: 'Stripe Customer ID', value: cc?.stripeCustomerId || 'N/A' },
    { label: 'Verification Mode / Fee', value: `${modeLabel} (${feeLabel})` },
  ]);
  w.keyValueRow([
    { label: 'Authorized Timestamp', value: cc?.authorizedAt ? new Date(cc.authorizedAt).toLocaleString() : todayStr },
    { label: 'Verified Timestamp', value: cc?.verifiedAt ? new Date(cc.verifiedAt).toLocaleString() : 'Pending' },
  ]);

  w.sectionHeading('3. Fair Credit Reporting Act (FCRA) & Tenant Screening Disclosure');
  w.paragraph(
    'By executing this authorization and completing the Stripe screening verification, the applicant authorizes AMPCG Community Development Partners and its compliance administrators to verify identity, financial standing, and rental suitability criteria in accordance with Fair Housing regulations, HUD Handbook 4350.3, and the Fair Credit Reporting Act (15 U.S.C. §1681 et seq.).',
    8.5,
    SLATE_DARK
  );

  w.sectionHeading('4. Applicant Authorization Signature');
  await w.signatureBlock(
    'Applicant Credit Check & Screening Authorization Signature',
    resolveDocSignature(input, 'credit_check_verification'),
    input.applicantName,
    resolveDocDate(input, 'credit_check_verification')
  );

  w.addPageFooters('Credit Check & Financial Screening Verification (Stripe)');
  return w.saveBytes();
}

export function buildPacketInputFromProfile(
  profile: ClientProgramProfile,
  programName: string,
  reviewerName?: string,
  extraCustomItems?: CustomComplianceChecklistTemplate[]
): PacketBuildInput {
  const tic = (profile.ticData || {}) as Partial<LihtcTicFormData> & {
    householdSize?: number;
    annualIncome?: number;
    totalAssets?: number;
  };
  const nameParts = (profile.clientName || 'Applicant').trim().split(/\s+/);
  const firstName = nameParts[0] || 'Applicant';
  const lastName = nameParts.slice(1).join(' ') || '';

  const fallbackMembers: TicHouseholdMember[] =
    Array.isArray(tic.householdMembers) && tic.householdMembers.length > 0
      ? tic.householdMembers
      : [
          {
            id: 'hm-1',
            firstName,
            lastName,
            relationship: 'HEAD',
            dob: '',
            studentStatus: 'NA',
            ssnLastFour: '',
            sex: '',
            ethnicity: '',
            race: [],
            disabled: '2',
          },
        ];

  const fallbackAnnualIncome = Number(tic.annualIncome || 0);
  const fallbackIncomes =
    Array.isArray(tic.incomes) && tic.incomes.length > 0
      ? tic.incomes
      : [
          {
            memberId: fallbackMembers[0].id || 'hm-1',
            memberNumber: 1,
            employmentWages: fallbackAnnualIncome,
            socSecurityPensions: 0,
            publicAssistance: 0,
            otherIncome: 0,
          },
        ];

  const totalAssetsVal = Number(tic.totalAssets || 0);
  const fallbackAssets =
    Array.isArray(tic.assets) && tic.assets.length > 0
      ? tic.assets
      : totalAssetsVal > 0
      ? [
          {
            id: 'asset-1',
            memberId: fallbackMembers[0].id || 'hm-1',
            type: 'Checking / Savings Account',
            cd: 'C' as const,
            nr: 'N' as const,
            cashValue: totalAssetsVal,
            ai: 0,
          },
        ]
      : [];

  const empInfo: EmploymentDisclosureInfo = profile.employmentInfo ||
    tic.employmentInfo || {
      employmentSelection: fallbackAnnualIncome > 0 ? 'employed' : 'not_employed',
      isCurrentlyEmployed: fallbackAnnualIncome > 0,
      isSelfEmployed: false,
      estimatedGrossAnnual: fallbackAnnualIncome,
    };

  const submitterInfo: SubmitterInfo = profile.submitterInfo ||
    tic.submitterInfo || {
      submittedByType: 'Applicant (Self)',
      submitterName: reviewerName ? `${profile.clientName} (Prepared w/ ${reviewerName})` : profile.clientName,
      submitterRole: 'Head of Household',
      submitterEmail: profile.email || '',
      submitterPhone: profile.phone || '',
      submitterOrganization: programName,
    };

  const tosAgreement: TosAgreementInfo = profile.tosAgreement ||
    tic.tosAgreement || {
      accepted: Boolean(profile.allFormsSigned || profile.signatureDataUrl || tic.tenantSignatureUrl),
      url: 'https://TOS.ampcg.online',
      acceptedAt: profile.certificationDate || new Date().toISOString(),
      signedName: profile.clientName,
    };

  const rawRep =
    reviewerName ||
    tic.authorizedRepName ||
    profile.reviewedByAgentName ||
    profile.submittedToComplianceBy ||
    '';
  const formattedAuthorizedRep = rawRep
    ? (rawRep.includes('AMPCG Community Development Partners')
        ? rawRep
        : `${rawRep} - AMPCG Community Development Partners`)
    : 'Authorized Agent - AMPCG Community Development Partners';

  const mergedTic: LihtcTicFormData = {
    certificationOption: tic.certificationOption || 'Initial Certification',
    otherTransferUnit: tic.otherTransferUnit || '',
    effectiveDate: tic.effectiveDate || profile.certificationDate || new Date().toISOString().split('T')[0],
    moveInDate: tic.moveInDate || profile.certificationDate || '',
    propertyId: tic.propertyId || profile.programId || '',
    propertyName: tic.propertyName || programName || 'AMPCG Housing Program',
    county: tic.county || '',
    bin: tic.bin || '',
    cmts: tic.cmts || '',
    unitNumber: tic.unitNumber || 'TBD',
    bedrooms: tic.bedrooms || '1',
    address: tic.address || tic.lepInfo?.currentAddress || 'On File',
    householdMembers: fallbackMembers,
    incomes: fallbackIncomes,
    assets: fallbackAssets,
    totalNonNecessaryPersonalProperty: Number(tic.totalNonNecessaryPersonalProperty || 0),
    currentIncomeLimit: Number(tic.currentIncomeLimit || tic.paymentStandardAnnual || 0),
    programSelections: tic.programSelections || {},
    isOverIncome: Boolean(tic.isOverIncome),
    tenantPaidRent: Number(tic.tenantPaidRent || 0),
    utilityAllowance: Number(tic.utilityAllowance || 0),
    rentalAssistance: Number(tic.rentalAssistance || 0),
    otherFees: Number(tic.otherFees || 0),
    applicableRentLimit: Number(tic.applicableRentLimit || 0),
    isFederalAssistance: tic.isFederalAssistance || 'No',
    federalAssistanceType: tic.federalAssistanceType || '',
    otherFederalAssistance: tic.otherFederalAssistance || '',
    areAllFullTimeStudents: tic.areAllFullTimeStudents || 'No',
    studentExplanationCode: tic.studentExplanationCode || '',
    studentExplanationDocAttached: Boolean(tic.studentExplanationDocAttached),
    doNotWishToFurnishDemographics: Boolean(tic.doNotWishToFurnishDemographics),
    tenantSignatureDates: tic.tenantSignatureDates || [profile.certificationDate || new Date().toLocaleDateString('en-US')],
    ownerSignatureDate: tic.ownerSignatureDate || new Date().toLocaleDateString('en-US'),
    tenantSignatureUrl: tic.tenantSignatureUrl || profile.signatureDataUrl,
    spouseSignatureUrl: tic.spouseSignatureUrl,
    otherAdultSignatureUrl: tic.otherAdultSignatureUrl,
    ownerSignatureUrl: tic.ownerSignatureUrl,
    authorizedRepName: formattedAuthorizedRep,
    lepInfo: tic.lepInfo,
    emergencyContact: tic.emergencyContact,
    householdQuestions: tic.householdQuestions,
    expensesAndHistory: tic.expensesAndHistory,
    agreements: tic.agreements,
    zeroIncomeAffidavit: tic.zeroIncomeAffidavit,
    paymentStandardAnnual: tic.paymentStandardAnnual,
    paymentStandardMonthly: tic.paymentStandardMonthly,
  };

  const mergedCustomItems: CustomComplianceChecklistTemplate[] = [];
  const seenCustomKeys = new Set<string>();
  for (const item of [...(extraCustomItems || []), ...(profile.customChecklistItems || [])]) {
    if (!item || !item.key || seenCustomKeys.has(item.key)) continue;
    seenCustomKeys.add(item.key);
    mergedCustomItems.push(item);
  }

  return {
    fileNumber: profile.clientFileNumber,
    applicantName: profile.clientName || 'Applicant',
    applicantEmail: profile.email || 'No email provided',
    applicantPhone: profile.phone || tic.lepInfo?.homePhone || tic.lepInfo?.cellPhone || '',
    programId: profile.programId,
    programName: programName || profile.programName || 'HUD / LIHTC Program',
    applicationType: profile.certificationType || tic.certificationOption || 'Initial Certification',
    applicationStatus:
      profile.status === 'Approved'
        ? 'Compliance Approved'
        : profile.status === 'Corrections Requested'
        ? 'Reviewed Needs Corrections'
        : profile.status === 'Denied'
        ? 'Compliance Reviewed Denied'
        : profile.status || 'Pending Review',
    approvedAt: profile.complianceReviewedAt,
    approvedBy: profile.complianceReviewedBy,
    submittedAt: profile.submittedAt || profile.certificationDate,
    ticData: mergedTic,
    submitterInfo,
    employmentInfo: empInfo,
    tosAgreement,
    isZeroIncomeRequired: Boolean(
      tic.zeroIncomeAffidavit?.required || (fallbackAnnualIncome === 0 && !empInfo.isCurrentlyEmployed && !empInfo.isSelfEmployed)
    ),
    needsClientSignature: Boolean(profile.needsClientSignature || tic.needsClientSignature),
    documentSignatures: tic.documentSignatures || profile.documentSignatures,
    documentSignatureDates: tic.documentSignatureDates || profile.documentSignatureDates,
    authorizedRepName: formattedAuthorizedRep,
    customChecklistItems: mergedCustomItems,
    creditCheck: profile.creditCheck || tic.creditCheck,
  };
}

export async function generateChecklistDocumentDataUrl(
  profile: ClientProgramProfile,
  docKey: string,
  programName: string,
  options?: {
    recipientName?: string;
    recipientEmail?: string;
    reviewerName?: string;
    customChecklistItems?: CustomComplianceChecklistTemplate[];
    customChecklistItem?: CustomComplianceChecklistTemplate;
  }
): Promise<{ filename: string; content: string; size: number; docTitle: string }> {
  const combinedCustomItems = [
    ...(options?.customChecklistItems || []),
    ...(options?.customChecklistItem ? [options.customChecklistItem] : []),
  ];
  const input = buildPacketInputFromProfile(profile, programName, options?.reviewerName, combinedCustomItems);
  const fileNo = safeText(profile.clientFileNumber || 'FILE').replace(/[^A-Za-z0-9_-]/g, '');
  const cleanClient = safeText(profile.clientName || 'Client').replace(/[^A-Za-z0-9]+/g, '_');

  let bytes: Uint8Array;
  let filename = `${fileNo}_${docKey}_${cleanClient}.pdf`;
  let docTitle = 'Certification Document';

  switch (docKey) {
    case 'app': {
      bytes = await generateApplicationPdfBytes(input);
      filename = `${fileNo}_Application_L30_${cleanClient}.pdf`;
      docTitle = 'Application (Pre-filled L-30)';
      break;
    }
    case 'tic': {
      bytes = await generateTic0059PdfBytes(input);
      filename = `${fileNo}_TIC_Form_0059_${cleanClient}.pdf`;
      docTitle = 'T.I.C (Tenant Income Certification)';
      break;
    }
    case 'qualificationDocs': {
      bytes = await generateQualificationDocsPdfBytes(input, options?.reviewerName);
      filename = `${fileNo}_Qualification_Docs_Referral_${cleanClient}.pdf`;
      docTitle = 'Qualification Docs & Referral';
      break;
    }
    case 'consentToRelease':
    case 'consent': {
      const address = formatAddress(input.ticData);
      const ssnLast4 = input.ticData.householdMembers?.[0]?.ssnLastFour;
      bytes = await generateConsentPdfBytes(
        profile.clientName || 'Client Applicant',
        address === 'On File / Pending' ? 'Address Not Provided' : address,
        profile.signatureDataUrl || input.ticData.tenantSignatureUrl || '',
        undefined,
        Boolean(
          profile.documents?.app &&
            profile.documents?.tic &&
            profile.documents?.qualificationDocs &&
            profile.documents?.consentToRelease &&
            profile.documents?.programGuidelines
        ),
        profile.certificationDate || new Date().toLocaleDateString('en-US'),
        {
          fileNumber: profile.clientFileNumber,
          phone: profile.phone,
          ssnLastFour: ssnLast4,
        }
      );
      filename = `${fileNo}_Consent_To_Release_L30_${cleanClient}.pdf`;
      docTitle = 'Consent To Release (Signed)';
      break;
    }
    case 'programGuidelines': {
      bytes = await generateProgramGuidelinesPdfBytes(input);
      filename = `${fileNo}_Program_Guidelines_Signed_${cleanClient}.pdf`;
      docTitle = 'Program Guidelines (Signed)';
      break;
    }
    case 'acceptanceOfProgramRules':
    case 'acceptance_of_program_rules': {
      bytes = await generateAcceptanceOfProgramRulesPdfBytes(input);
      filename = `${fileNo}_Acceptance_Of_Program_Rules_Signed_${cleanClient}.pdf`;
      docTitle = 'Acceptance of Program Rules (Signed)';
      break;
    }
    case 'creditCheckVerification':
    case 'credit_check_verification': {
      bytes = await generateCreditCheckPdfBytes(input);
      filename = `${fileNo}_Stripe_Credit_Check_Verification_${cleanClient}.pdf`;
      docTitle = 'Credit Check & Financial Screening (Stripe)';
      break;
    }
    case 'income_verif': {
      bytes = await generateEmploymentVerificationPdfBytes(input, {
        name: options?.recipientName || input.employmentInfo?.employerName,
        email: options?.recipientEmail || input.employmentInfo?.employerEmail,
      });
      filename = `${fileNo}_Employment_Income_Verification_${cleanClient}.pdf`;
      docTitle = 'Employment & Gross Income Verification Form';
      break;
    }
    case 'asset_verif': {
      bytes = await generateAssetVerificationPdfBytes(input, {
        name: options?.recipientName,
        email: options?.recipientEmail,
      });
      filename = `${fileNo}_Asset_Bank_Verification_${cleanClient}.pdf`;
      docTitle = 'Asset & Bank Balance Verification Form';
      break;
    }
    case 'zero_income_affidavit': {
      bytes = await generateZeroIncomeAffidavitPdfBytes(input);
      filename = `${fileNo}_TDHCA_Zero_Income_Affidavit_${cleanClient}.pdf`;
      docTitle = 'TDHCA Zero Income Affidavit';
      break;
    }
    case 'self_employment_affidavit': {
      bytes = await generateSelfEmploymentAffidavitPdfBytes(input);
      filename = `${fileNo}_Self_Employment_Affidavit_${cleanClient}.pdf`;
      docTitle = 'Self-Employment Income Affidavit';
      break;
    }
    case 'student_status_affidavit': {
      bytes = await generateStudentStatusPdfBytes(input);
      filename = `${fileNo}_Student_Status_Certification_${cleanClient}.pdf`;
      docTitle = 'Student Status Certification Affidavit';
      break;
    }
    case 'motion':
    case 'legal_motion': {
      const pName = profile.clientName ? profile.clientName.split(' ').pop() || 'Applicant' : 'Applicant';
      bytes = await generateMotionPdfBytes(
        pName,
        'Respondent',
        profile.clientFileNumber || '202638033',
        'Harris County District Court',
        'civil',
        'CUSTOM MOTION...',
        profile.signatureDataUrl || input.ticData.tenantSignatureUrl || '',
        undefined,
        profile.certificationDate || new Date().toLocaleDateString('en-US')
      );
      filename = `${fileNo}_Legal_Motion_Request_Oral_Hearing_${cleanClient}.pdf`;
      docTitle = 'Legal Motion / Request for Oral Hearing';
      break;
    }
    case 'cover_checklist': {
      const checklist = buildCertificationChecklistItems(input);
      bytes = await generateChecklistCoverPdfBytes(input, checklist);
      filename = `${fileNo}_Client_Certification_Checklist_${cleanClient}.pdf`;
      docTitle = 'Client Certification Checklist';
      break;
    }
    default: {
      const checklist = buildCertificationChecklistItems(input);
      const customMatch =
        checklist.find((c) => c.key === docKey) ||
        (options?.customChecklistItem
          ? {
              order: checklist.length,
              key: docKey,
              title: options.customChecklistItem.title,
              category: options.customChecklistItem.category,
              description: options.customChecklistItem.description,
              included: true,
              required: options.customChecklistItem.required,
              status: 'Included' as const,
              isCustom: true,
            }
          : undefined);
      if (customMatch && (customMatch.isCustom || docKey.startsWith('custom_'))) {
        bytes = await generateCustomChecklistItemPdfBytes(customMatch, input);
        const safeTitle = safeText(customMatch.title).replace(/[^A-Za-z0-9]+/g, '_').slice(0, 40);
        filename = `${fileNo}_${safeTitle || docKey}_${cleanClient}.pdf`;
        docTitle = customMatch.title;
      } else {
        bytes = await generateChecklistCoverPdfBytes(input, checklist);
        filename = `${fileNo}_Client_Certification_Checklist_${cleanClient}.pdf`;
        docTitle = 'Client Certification Checklist';
      }
      break;
    }
  }

  return {
    filename,
    content: uint8ToDataUrl(bytes),
    size: bytes.length,
    docTitle,
  };
}

async function generateConsentReleaseDocBytes(input: PacketBuildInput): Promise<Uint8Array> {
  const address = formatAddress(input.ticData);
  const ssnLast4 = input.ticData.householdMembers?.[0]?.ssnLastFour;
  return generateConsentPdfBytes(
    input.applicantName || 'Applicant',
    address === 'On File / Pending' ? 'Address Not Provided' : address,
    resolveDocSignature(input, 'consent_to_release') || '',
    undefined,
    Boolean(input.tosAgreement?.accepted),
    resolveDocDate(input, 'consent_to_release'),
    {
      fileNumber: input.fileNumber,
      phone: input.applicantPhone,
      ssnLastFour: ssnLast4,
    }
  );
}

export interface SignatureRequiredPdfDocument {
  key: string;
  aliasKeys: string[];
  order: number;
  title: string;
  filename: string;
  category: string;
  signatureRole: string;
  required: boolean;
  isSigned: boolean;
  signatureDate?: string;
  fileId?: string;
  content?: string;
  size?: number;
}

export function buildSignatureRequiredPdfDocuments(params: {
  profile?: Partial<ClientProgramProfile> | null;
  clientName?: string;
  clientEmail?: string;
  clientAddress?: string;
  clientFileNumber?: string;
  programName?: string;
  householdSize?: string | number;
  annualIncome?: string | number;
  totalAssets?: string | number;
  ticData?: Partial<LihtcTicFormData> | null;
  generatedAttachments?: GeneratedAttachmentDoc[];
  managedFiles?: ManagedFile[];
  customChecklistItems?: CustomComplianceChecklistTemplate[];
}): SignatureRequiredPdfDocument[] {
  const baseProfile = params.profile || {};
  const mergedTic: Partial<LihtcTicFormData> & {
    householdSize?: number;
    annualIncome?: number;
    totalAssets?: number;
  } = {
    ...((baseProfile.ticData || {}) as Partial<LihtcTicFormData>),
    ...(params.ticData || {}),
  };

  if (!mergedTic.address && params.clientAddress) {
    mergedTic.address = params.clientAddress;
  }
  if (mergedTic.householdSize === undefined && params.householdSize !== undefined) {
    mergedTic.householdSize = Number(params.householdSize) || 1;
  }
  if (mergedTic.annualIncome === undefined && params.annualIncome !== undefined) {
    mergedTic.annualIncome = Number(params.annualIncome) || 0;
  }
  if (mergedTic.totalAssets === undefined && params.totalAssets !== undefined) {
    mergedTic.totalAssets = Number(params.totalAssets) || 0;
  }

  const resolvedFileNo =
    baseProfile.clientFileNumber ||
    (mergedTic as any).clientFileNumber ||
    params.clientFileNumber ||
    'PENDING';

  const syntheticProfile: ClientProgramProfile = {
    id: baseProfile.id || 'draft-signature-profile',
    clientFileNumber: resolvedFileNo,
    clientId: baseProfile.clientId || 'draft-client',
    clientName: baseProfile.clientName || params.clientName || 'Applicant',
    email: baseProfile.email || params.clientEmail || '',
    phone: baseProfile.phone || mergedTic.lepInfo?.homePhone || mergedTic.lepInfo?.cellPhone || '',
    programId: baseProfile.programId || mergedTic.propertyId || '',
    programName: baseProfile.programName || params.programName || 'HUD / LIHTC Housing Assistance',
    status: baseProfile.status || 'Pending/Applied',
    profileStatus: baseProfile.profileStatus || 'Pending',
    certificationDate: baseProfile.certificationDate || mergedTic.effectiveDate,
    signatureDataUrl: baseProfile.signatureDataUrl || mergedTic.tenantSignatureUrl,
    allFormsSigned: baseProfile.allFormsSigned,
    needsClientSignature: baseProfile.needsClientSignature ?? mergedTic.needsClientSignature,
    documents: baseProfile.documents || {
      app: false,
      tic: false,
      qualificationDocs: false,
      consentToRelease: false,
      programGuidelines: false,
      acceptanceOfProgramRules: false,
    },
    ticData: mergedTic,
    verificationTrackers: baseProfile.verificationTrackers,
    submitterInfo: baseProfile.submitterInfo || mergedTic.submitterInfo,
    employmentInfo: baseProfile.employmentInfo || mergedTic.employmentInfo,
    tosAgreement: baseProfile.tosAgreement || mergedTic.tosAgreement,
    certificationChecklist: baseProfile.certificationChecklist || mergedTic.certificationChecklist,
    customChecklistItems: baseProfile.customChecklistItems,
    generatedAttachments: params.generatedAttachments || baseProfile.generatedAttachments,
    documentSignatures: baseProfile.documentSignatures || mergedTic.documentSignatures,
    documentSignatureDates: baseProfile.documentSignatureDates || mergedTic.documentSignatureDates,
  };

  const packetInput = buildPacketInputFromProfile(
    syntheticProfile,
    syntheticProfile.programName || 'HUD / LIHTC Housing Assistance',
    undefined,
    params.customChecklistItems
  );
  const checklist = buildCertificationChecklistItems(packetInput);
  const fileNoSlug = safeText(resolvedFileNo || 'PENDING').replace(/[^A-Za-z0-9_-]/g, '') || 'PENDING';
  const attachments = (params.generatedAttachments || baseProfile.generatedAttachments || []).filter(Boolean);
  const files = params.managedFiles || [];
  const trackers = baseProfile.verificationTrackers || [];
  const docSignatures: Record<string, string> = {
    ...(baseProfile.documentSignatures || {}),
    ...(mergedTic.documentSignatures || {}),
  };
  const docSignatureDates: Record<string, string> = {
    ...(baseProfile.documentSignatureDates || {}),
    ...(mergedTic.documentSignatureDates || {}),
  };

  const needsSigGlobal = Boolean(
    syntheticProfile.needsClientSignature ||
      (!syntheticProfile.allFormsSigned && !syntheticProfile.signatureDataUrl && !mergedTic.tenantSignatureUrl)
  );
  const globalSignedFallback = Boolean(
    !needsSigGlobal &&
      (syntheticProfile.allFormsSigned || syntheticProfile.signatureDataUrl || mergedTic.tenantSignatureUrl)
  );

  const findAttachmentOrManaged = (aliases: string[], docIdField?: keyof ClientProgramProfile['documents']) => {
    const lowerAliases = aliases.map((a) => a.toLowerCase());
    if (docIdField) {
      const explicitId = syntheticProfile.documents?.[docIdField];
      if (typeof explicitId === 'string' && explicitId) {
        const mf = files.find((f) => f.id === explicitId && Boolean(f.content?.trim()));
        if (mf) {
          return {
            fileId: mf.id,
            filename: mf.name,
            content: mf.content,
            size: mf.size,
            signatureDate: mf.signatureDate,
          };
        }
        const att = attachments.find((a) => a.id === explicitId && Boolean(a.content?.trim()));
        if (att) {
          return {
            fileId: att.id,
            filename: att.filename,
            content: att.content,
            size: att.size,
            signatureDate: att.signatureDate,
          };
        }
      }
    }

    const attMatch = attachments.find((a) => {
      if (a.isCombinedPacket || a.key === 'combined_packet' || a.key === 'cover_checklist') return false;
      const k = (a.key || '').toLowerCase();
      return lowerAliases.some((al) => k === al || k.includes(al));
    });
    if (attMatch) {
      return {
        fileId: attMatch.id,
        filename: attMatch.filename,
        content: attMatch.content,
        size: attMatch.size,
        signatureDate: attMatch.signatureDate,
      };
    }

    return undefined;
  };

  const resolveSignatureStatus = (aliases: string[], existingSigDate?: string) => {
    const matchedSigKey = aliases.find((k) => Boolean(docSignatures[k]));
    const hasExplicitSig = Boolean(matchedSigKey);
    const isSigned = hasExplicitSig || globalSignedFallback;
    const matchedDateKey = aliases.find((k) => Boolean(docSignatureDates[k]));
    const signatureDate = isSigned
      ? (matchedDateKey ? docSignatureDates[matchedDateKey] : undefined) ||
        existingSigDate ||
        syntheticProfile.certificationDate ||
        new Date().toLocaleDateString('en-US')
      : undefined;
    return { isSigned, signatureDate };
  };

  interface DocSpec {
    key: string;
    aliasKeys: string[];
    title: string;
    defaultFilename: string;
    category: string;
    signatureRole: string;
    docIdField?: keyof ClientProgramProfile['documents'];
    alwaysInclude?: boolean;
    required: boolean;
  }

  const coreSpecs: DocSpec[] = [
    {
      key: 'tic_0059',
      aliasKeys: ['tic_0059', 'tic'],
      title: 'Tenant Income Certification (HUD Form 0059 TIC)',
      defaultFilename: `02_Generated_Tenant_Income_Cert_0059_${fileNoSlug}.pdf`,
      category: 'Income Certification',
      signatureRole: 'Head of Household / Tenant Certification Signature',
      docIdField: 'ticId',
      alwaysInclude: true,
      required: true,
    },
    {
      key: 'application_pdf',
      aliasKeys: ['application_pdf', 'app'],
      title: 'Housing & Intake Application PDF (Form APP / L-30)',
      defaultFilename: `03_Generated_Application_${fileNoSlug}.pdf`,
      category: 'Application',
      signatureRole: 'Criminal History Authorization & Applicant Signature',
      docIdField: 'applicationId',
      alwaysInclude: true,
      required: true,
    },
    {
      key: 'consent_to_release',
      aliasKeys: ['consent_to_release', 'consentToRelease', 'consent'],
      title: 'Authorization & Consent to Release Information (L-30 / HUD-9887)',
      defaultFilename: `05_Consent_To_Release_Info_${fileNoSlug}.pdf`,
      category: 'Release & Privacy',
      signatureRole: 'Applicant Authorization & Release Signature',
      docIdField: 'consentId',
      alwaysInclude: true,
      required: true,
    },
    {
      key: 'student_status_pdf',
      aliasKeys: ['student_status_pdf', 'student_status_affidavit'],
      title: 'Student Status Verification & Affidavit',
      defaultFilename: `04_Student_Status_Certification_${fileNoSlug}.pdf`,
      category: 'Eligibility',
      signatureRole: 'Applicant Sworn Student Status Signature',
      alwaysInclude: true,
      required: true,
    },
    {
      key: 'program_guidelines',
      aliasKeys: ['program_guidelines', 'programGuidelines'],
      title: 'Program Guidelines, Fair Housing & Terms of Service',
      defaultFilename: `06_Program_Guidelines_TOS_${fileNoSlug}.pdf`,
      category: 'Program Agreements',
      signatureRole: 'Participant Guidelines & TOS E-Signature',
      docIdField: 'programGuidelinesId',
      alwaysInclude: true,
      required: true,
    },
    {
      key: 'acceptance_of_program_rules',
      aliasKeys: ['acceptance_of_program_rules', 'acceptanceOfProgramRules'],
      title: 'Acceptance of Program Rules & Occupancy Obligations',
      defaultFilename: `07_Acceptance_Of_Program_Rules_${fileNoSlug}.pdf`,
      category: 'Program Rules',
      signatureRole: 'Applicant Program Rules Acceptance Signature',
      docIdField: 'acceptanceOfProgramRulesId',
      alwaysInclude: true,
      required: true,
    },
    {
      key: 'credit_check_verification',
      aliasKeys: ['credit_check_verification', 'creditCheckVerification'],
      title: 'Credit Check & Financial Screening Verification (Stripe)',
      defaultFilename: `11_Stripe_Credit_Check_Verification_${fileNoSlug}.pdf`,
      category: 'Credit Screening',
      signatureRole: 'Applicant Credit Check Authorization Signature',
      docIdField: 'creditCheckVerificationId',
      alwaysInclude: true,
      required: true,
    },
    {
      key: 'qualificationDocs',
      aliasKeys: ['qualificationDocs', 'qualification_docs'],
      title: 'Qualification Docs & Agency Referral Packet',
      defaultFilename: `Qualification_Docs_Referral_${fileNoSlug}.pdf`,
      category: 'Eligibility & Verification',
      signatureRole: 'Applicant Acknowledgement Signature',
      docIdField: 'qualificationDocsId',
      alwaysInclude: true,
      required: true,
    },
    {
      key: 'employment_verification',
      aliasKeys: ['employment_verification', 'income_verif'],
      title: 'Affordable Housing Employment Verification Form (EV-300)',
      defaultFilename: `08_Affordable_Housing_Employment_Verification_${fileNoSlug}.pdf`,
      category: 'Employment Verification',
      signatureRole: 'Applicant Employment Release E-Signature',
      required: true,
    },
    {
      key: 'self_employment_affidavit',
      aliasKeys: ['self_employment_affidavit'],
      title: 'Self-Employment Income & Expense Affidavit',
      defaultFilename: `09_Self_Employment_Affidavit_${fileNoSlug}.pdf`,
      category: 'Self-Employment',
      signatureRole: 'Self-Employed Applicant Sworn Signature',
      required: true,
    },
    {
      key: 'zero_income_affidavit',
      aliasKeys: ['zero_income_affidavit'],
      title: 'TDHCA / HUD Zero Income & Sole Support Affidavit',
      defaultFilename: `10_Zero_Income_Affidavit_${fileNoSlug}.pdf`,
      category: 'Income Affidavit',
      signatureRole: 'Zero Income Affidavit Sworn Signature',
      required: true,
    },
    {
      key: 'asset_verif',
      aliasKeys: ['asset_verif'],
      title: 'Asset & Financial Institution Verification Form',
      defaultFilename: `Asset_Bank_Verification_${fileNoSlug}.pdf`,
      category: 'Asset Verification',
      signatureRole: 'Applicant Financial Release E-Signature',
      required: true,
    },
  ];

  const results: SignatureRequiredPdfDocument[] = [];
  const usedKeys = new Set<string>();
  const usedFileIds = new Set<string>();

  for (const spec of coreSpecs) {
    const checklistMatch = checklist.find((c) => spec.aliasKeys.includes(c.key) || c.key === spec.key);
    const attached = findAttachmentOrManaged(spec.aliasKeys, spec.docIdField);
    const trackerMatch = trackers.find((t) => spec.aliasKeys.includes(t.docType));
    const trackerFile =
      !attached && trackerMatch?.fileId
        ? files.find((f) => f.id === trackerMatch.fileId && Boolean(f.content?.trim()))
        : undefined;

    const shouldInclude =
      Boolean(spec.alwaysInclude) ||
      Boolean(checklistMatch?.included) ||
      Boolean(attached) ||
      Boolean(trackerMatch);

    if (!shouldInclude) continue;

    const matchedContent = attached?.content || trackerFile?.content;
    const matchedFileId = attached?.fileId || trackerFile?.id;
    const matchedFilename = attached?.filename || trackerFile?.name || checklistMatch?.filename || spec.defaultFilename;
    const matchedSigDate = attached?.signatureDate || trackerFile?.signatureDate;
    const sigState = resolveSignatureStatus(spec.aliasKeys, matchedSigDate);

    spec.aliasKeys.forEach((k) => usedKeys.add(k.toLowerCase()));
    if (matchedFileId) usedFileIds.add(matchedFileId);

    results.push({
      key: spec.key,
      aliasKeys: spec.aliasKeys,
      order: results.length + 1,
      title: spec.title,
      filename: matchedFilename,
      category: spec.category,
      signatureRole: spec.signatureRole,
      required: spec.required,
      isSigned: sigState.isSigned,
      signatureDate: sigState.signatureDate,
      fileId: matchedFileId,
      content: matchedContent,
      size: attached?.size || trackerFile?.size,
    });
  }

  for (const cItem of checklist) {
    if (!cItem.isCustom) continue;
    const attached = findAttachmentOrManaged([cItem.key]);
    const customEntryId = syntheticProfile.documents?.customChecklistDocs?.[cItem.key]?.fileId;
    const customManaged = !attached && customEntryId ? files.find((f) => f.id === customEntryId) : undefined;
    const sigState = resolveSignatureStatus([cItem.key], attached?.signatureDate || customManaged?.signatureDate);

    usedKeys.add(cItem.key.toLowerCase());
    const fId = attached?.fileId || customManaged?.id;
    if (fId) usedFileIds.add(fId);

    results.push({
      key: cItem.key,
      aliasKeys: [cItem.key],
      order: results.length + 1,
      title: cItem.title,
      filename: attached?.filename || customManaged?.name || cItem.filename || `${cItem.key}_${fileNoSlug}.pdf`,
      category: cItem.category || 'Admin Requirement',
      signatureRole: `Verification Signature (${cItem.title})`,
      required: cItem.required,
      isSigned: sigState.isSigned,
      signatureDate: sigState.signatureDate,
      fileId: fId,
      content: attached?.content || customManaged?.content,
      size: attached?.size || customManaged?.size,
    });
  }

  for (const att of attachments) {
    if (att.isCombinedPacket || att.key === 'combined_packet' || att.key === 'cover_checklist') continue;
    const lowerKey = (att.key || '').toLowerCase();
    if ((lowerKey && usedKeys.has(lowerKey)) || (att.id && usedFileIds.has(att.id))) continue;
    const sigState = resolveSignatureStatus([att.key || att.id], att.signatureDate);
    results.push({
      key: att.key || att.id,
      aliasKeys: [att.key || att.id],
      order: results.length + 1,
      title: att.title || att.filename,
      filename: att.filename,
      category: 'Attached Packet PDF',
      signatureRole: 'Applicant Document Acknowledgement Signature',
      required: true,
      isSigned: sigState.isSigned,
      signatureDate: sigState.signatureDate,
      fileId: att.id,
      content: att.content,
      size: att.size,
    });
  }

  return results;
}

export async function generateChecklistDocumentPreviewBytes(
  key: string,
  input: PacketBuildInput,
  checklist?: CertificationChecklistItem[]
): Promise<Uint8Array> {
  const resolvedChecklist = checklist || buildCertificationChecklistItems(input);
  switch (key) {
    case 'cover_checklist':
      return generateChecklistCoverPdfBytes(input, resolvedChecklist);
    case 'tic_0059':
    case 'tic':
      return generateTic0059PdfBytes(input);
    case 'application_pdf':
    case 'app':
      return generateApplicationPdfBytes(input);
    case 'student_status_pdf':
    case 'student_status_affidavit':
      return generateStudentStatusPdfBytes(input);
    case 'consent_to_release':
    case 'consentToRelease':
    case 'consent':
      return generateConsentReleaseDocBytes(input);
    case 'program_guidelines':
    case 'programGuidelines':
      return generateProgramGuidelinesPdfBytes(input);
    case 'acceptance_of_program_rules':
    case 'acceptanceOfProgramRules':
      return generateAcceptanceOfProgramRulesPdfBytes(input);
    case 'credit_check_verification':
    case 'creditCheckVerification':
      return generateCreditCheckPdfBytes(input);
    case 'qualificationDocs':
    case 'qualification_docs':
      return generateQualificationDocsPdfBytes(input, input.authorizedRepName);
    case 'employment_verification':
    case 'income_verif':
      return generateEmploymentVerificationPdfBytes(input);
    case 'self_employment_affidavit':
      return generateSelfEmploymentAffidavitPdfBytes(input);
    case 'zero_income_affidavit':
      return generateZeroIncomeAffidavitPdfBytes(input);
    case 'asset_verif':
      return generateAssetVerificationPdfBytes(input);
    default: {
      const customItem = resolvedChecklist.find((item) => item.key === key && item.isCustom);
      if (customItem) {
        return generateCustomChecklistItemPdfBytes(customItem, input);
      }
      return generateChecklistCoverPdfBytes(input, resolvedChecklist);
    }
  }
}

async function mergePdfByteArrays(pdfByteArrays: Uint8Array[]): Promise<Uint8Array> {
  const merged = await PDFDocument.create();
  for (const bytes of pdfByteArrays) {
    const src = await PDFDocument.load(bytes);
    const indices = src.getPageIndices();
    const copied = await merged.copyPages(src, indices);
    copied.forEach((p) => merged.addPage(p));
  }
  return merged.save();
}

/**
 * Generates all applicable certification PDFs in checklist order and compiles them
 * into one combined PDF ready to attach to the external submission & Staff Attachments view.
 */
export async function compileApplicationPacket(
  input: PacketBuildInput
): Promise<CompiledApplicationPacketResult> {
  const fileNo = safeText(input.fileNumber || 'PENDING').replace(/[^A-Za-z0-9_-]/g, '');
  const checklistItems = buildCertificationChecklistItems(input);
  const uploadDate = new Date().toLocaleDateString('en-US');
  const signatureDate = input.ticData.effectiveDate || uploadDate;

  const docEntries: { item: CertificationChecklistItem; bytes: Uint8Array }[] = [];

  for (const item of checklistItems) {
    if (!item.included || item.key === 'all_docs_signed_by_client') continue;
    const bytes = await generateChecklistDocumentPreviewBytes(item.key, input, checklistItems);
    docEntries.push({ item, bytes });
  }

  const combinedBytes = await mergePdfByteArrays(docEntries.map((d) => d.bytes));
  const combinedFilename = `Combined_Certification_Packet_${fileNo}.pdf`;
  const combinedDoc: GeneratedAttachmentDoc = {
    id: `pkt-combined-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    order: 0,
    key: 'combined_packet',
    title: 'Combined Certification Packet (All Checklist Documents)',
    filename: combinedFilename,
    mimeType: 'application/pdf',
    size: combinedBytes.length,
    content: uint8ToDataUrl(combinedBytes),
    isCombinedPacket: true,
    uploadDate,
    signatureDate,
  };

  const individualDocs: GeneratedAttachmentDoc[] = docEntries.map(({ item, bytes }) => ({
    id: `pkt-${item.key}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    order: item.order,
    key: item.key,
    title: item.title,
    filename: item.filename || `${item.order}_${item.key}_${fileNo}.pdf`,
    mimeType: 'application/pdf',
    size: bytes.length,
    content: uint8ToDataUrl(bytes),
    isCombinedPacket: false,
    uploadDate,
    signatureDate: resolveDocDate(input, item.key),
  }));

  return {
    combinedDoc,
    individualDocs,
    checklistItems,
  };
}
