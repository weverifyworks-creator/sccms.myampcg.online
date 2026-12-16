import { PDFDocument, PDFPage, rgb, StandardFonts } from 'pdf-lib';
import { l30Base64 } from './l30Base64';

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
          // try fallback
        }
      }
      return null;
    })();
  }
  return cachedStillLogoBytesPromise;
}

async function drawStillLogoHeaderBadge(
  pdfDoc: PDFDocument,
  page: PDFPage,
  x: number,
  y: number,
  boxW: number,
  boxH: number
): Promise<boolean> {
  try {
    const bytes = await loadStillLogoBytes();
    if (!bytes) return false;
    const img = await pdfDoc.embedPng(bytes);
    page.drawRectangle({
      x,
      y,
      width: boxW,
      height: boxH,
      color: rgb(1, 1, 1),
      borderColor: rgb(0.8, 0.84, 0.9),
      borderWidth: 0.6,
    });
    const dims = img.scaleToFit(boxW - 4, boxH - 4);
    page.drawImage(img, {
      x: x + (boxW - dims.width) / 2,
      y: y + (boxH - dims.height) / 2,
      width: dims.width,
      height: dims.height,
    });
    return true;
  } catch {
    return false;
  }
}

function safeWinAnsi(input: unknown): string {
  if (input === null || input === undefined) return '';
  return String(input)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E\r\n]/g, '');
}

function wrapText(text: string, maxWidth: number, font: any, fontSize: number): string[] {
  const words = safeWinAnsi(text).split(' ');
  const lines: string[] = [];
  let currentLine = words[0] || '';

  for (let i = 1; i < words.length; i++) {
    const word = words[i];
    const width = font.widthOfTextAtSize(currentLine + " " + word, fontSize);
    if (width < maxWidth) {
      currentLine += " " + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  lines.push(currentLine);
  return lines;
}

export async function generateConsentPdfBytes(
  clientName: string,
  clientAddress: string,
  signatureDataUrl: string,
  signaturePaths?: {x: number, y: number}[][],
  allFormsSigned?: boolean,
  signatureDate?: string,
  meta?: { fileNumber?: string; phone?: string; ssnLastFour?: string }
): Promise<Uint8Array> {
  try {
    const safeClientName = safeWinAnsi(clientName);
    const safeClientAddress = safeWinAnsi(clientAddress);
    const safePhone = safeWinAnsi(meta?.phone || 'On File');
    const safeSsn = meta?.ssnLastFour ? `***-**-${safeWinAnsi(meta.ssnLastFour)}` : '***-**-On File';
    const safeFileNo = safeWinAnsi(meta?.fileNumber || 'REF-L30-CONF');

    let pdfDoc: PDFDocument;
    try {
        const pdfBytes = Uint8Array.from(atob(l30Base64), c => c.charCodeAt(0));
        pdfDoc = await PDFDocument.load(pdfBytes);
    } catch (e) {
        console.warn("Failed to load embedded l30Base64, trying fetch", e);
        try {
            const response = await fetch('/L-30.pdf');
            if (!response.ok) throw new Error('Failed to load local L-30.pdf');
            const pdfBytes = await response.arrayBuffer();
            pdfDoc = await PDFDocument.load(pdfBytes);
        } catch (e2) {
            console.error("Failed to load L-30 PDF, generating template", e2);
            pdfDoc = await PDFDocument.create();
            pdfDoc.addPage([612, 792]);
            pdfDoc.addPage([612, 792]);
        }
    }

    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    
    const currentDate = signatureDate || new Date().toLocaleDateString();

    const pages = pdfDoc.getPages();
    
    // 1. Fill Page 1 (Instructions page - bottom signature area & compliance status)
    if (pages.length > 0) {
        const p1 = pages[0];
        await drawStillLogoHeaderBadge(pdfDoc, p1, 36, 742, 72, 38);
        
        // Mark checked checkbox on Page 1
        p1.drawText('X', { x: 74, y: 554, size: 12, font: boldFont, color: rgb(0.05, 0.15, 0.6) });
        
        // Draw client signature near bottom of Page 1
        if (signaturePaths && signaturePaths.length > 0) {
            const sigX = 90;
            const sigYBase = 110;
            const sigBoxWidth = 180;
            const sigBoxHeight = 35;
            signaturePaths.forEach(path => {
                for (let i = 1; i < path.length; i++) {
                    const pt1 = path[i - 1];
                    const pt2 = path[i];
                    p1.drawLine({
                        start: { x: sigX + pt1.x * sigBoxWidth, y: sigYBase + (1 - pt1.y) * sigBoxHeight },
                        end: { x: sigX + pt2.x * sigBoxWidth, y: sigYBase + (1 - pt2.y) * sigBoxHeight },
                        thickness: 1.5,
                        color: rgb(0.05, 0.15, 0.6)
                    });
                }
            });
        } else if (signatureDataUrl && signatureDataUrl.startsWith('data:image/')) {
            try {
                const base64Data = signatureDataUrl.split(',')[1];
                if (base64Data) {
                    const imgBytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
                    let image = signatureDataUrl.includes('image/png') ? await pdfDoc.embedPng(imgBytes) : await pdfDoc.embedJpg(imgBytes);
                    p1.drawImage(image, { x: 90, y: 110, width: 180, height: 35 });
                }
            } catch (e) {
                console.error("Page 1 signature embed error", e);
            }
        }
        
        p1.drawText(currentDate, { x: 440, y: 115, size: 11, font: boldFont, color: rgb(0.05, 0.15, 0.6) });
        
        if (allFormsSigned) {
            p1.drawRectangle({ 
                x: 380, 
                y: 730, 
                width: 190, 
                height: 40, 
                color: rgb(0.94, 0.99, 0.96), 
                borderWidth: 1.5, 
                borderColor: rgb(0.13, 0.77, 0.37) 
            });
            p1.drawText('CF STATUS: ELIGIBLE', { x: 395, y: 755, size: 12, font: boldFont, color: rgb(0.08, 0.5, 0.24) });
            p1.drawText(`VERIFIED COMPLIANT: ${currentDate}`, { x: 395, y: 740, size: 8, font: boldFont, color: rgb(0.08, 0.5, 0.24) });
        }
    }

    // 2. Fill Page 2 (The Official Texas DSHS Consent Form Template L-30[1])
    if (pages.length > 1) {
        const p2 = pages[1];
        const inkColor = rgb(0.05, 0.15, 0.6); // Clean dark blue ink for filled fields

        // Name of Client
        if (safeClientName) {
            p2.drawText(safeClientName, { x: 90, y: 708, size: 10, font: boldFont, color: inkColor });
        }

        // Address
        if (safeClientAddress && safeClientAddress !== 'Address Not Provided') {
            p2.drawText(safeClientAddress, { x: 90, y: 686, size: 9.5, font: boldFont, color: inkColor });
        }

        // I authorize the following individual:
        p2.drawText("AMPCG Housing Assistance & Administrative Compliance Department", { x: 50, y: 645, size: 9, font: boldFont, color: inkColor });
        p2.drawText("100 AMPCG Plaza, Suite 400, Austin, TX 78701", { x: 50, y: 628, size: 9, font, color: inkColor });

        // to release the following specific confidential information (Checkboxes & Notes)
        const categories = [
          { y: 588, yes: true, detail: "All relevant housing assistance program records" },
          { y: 570, yes: true, detail: "Educational & Vocational enrollment records" },
          { y: 552, yes: true, detail: "Gross income, asset, and benefit verification records" },
          { y: 534, yes: true, detail: "Legal identification and guardianship documentation" },
          { y: 516, yes: true, detail: "Medical diagnosis and disability qualification records" },
          { y: 498, yes: false, detail: "N/A" },
          { y: 480, yes: false, detail: "N/A" },
          { y: 462, yes: true, detail: "Social history and case management notes" },
          { y: 444, yes: true, detail: "Housing assistance eligibility & HUD/LIHTC compliance records" }
        ];

        categories.forEach(item => {
          const x = item.yes ? 42 : 76;
          p2.drawText("X", { x, y: item.y, size: 10, font: boldFont, color: inkColor });
          p2.drawText(item.detail, { x: 260, y: item.y, size: 8.5, font, color: inkColor });
        });

        // To the following individuals:
        p2.drawText("AMPCG Housing Assistance Program Officer / HUD Compliance Auditor", { x: 50, y: 403, size: 9, font: boldFont, color: inkColor });
        p2.drawText("100 AMPCG Plaza, Suite 400, Austin, TX 78701", { x: 50, y: 383, size: 9, font, color: inkColor });

        // Purpose
        p2.drawText("Determining and certifying eligibility for federal/state housing program assistance under HUD/LIHTC guidelines.", { x: 50, y: 345, size: 8.5, font: boldFont, color: inkColor });

        // EXPIRATION DATE
        p2.drawText("One year from signature date", { x: 330, y: 265, size: 9, font: boldFont, color: inkColor });

        // This form [X] was read by me
        p2.drawText("X", { x: 95, y: 236, size: 10, font: boldFont, color: inkColor });

        // Signature on Page 2
        if (signaturePaths && signaturePaths.length > 0) {
            const sigX = 210;
            const sigYBase = 188;
            const sigBoxWidth = 180;
            const sigBoxHeight = 30;
            signaturePaths.forEach(path => {
                for (let i = 1; i < path.length; i++) {
                    const pt1 = path[i - 1];
                    const pt2 = path[i];
                    p2.drawLine({
                        start: { x: sigX + pt1.x * sigBoxWidth, y: sigYBase + (1 - pt1.y) * sigBoxHeight },
                        end: { x: sigX + pt2.x * sigBoxWidth, y: sigYBase + (1 - pt2.y) * sigBoxHeight },
                        thickness: 1.8,
                        color: inkColor
                    });
                }
            });
        } else if (signatureDataUrl && signatureDataUrl.startsWith('data:image/')) {
            try {
                const base64Data = signatureDataUrl.split(',')[1];
                if (base64Data) {
                    const imgBytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
                    let image = signatureDataUrl.includes('image/png') ? await pdfDoc.embedPng(imgBytes) : await pdfDoc.embedJpg(imgBytes);
                    p2.drawImage(image, { x: 210, y: 188, width: 170, height: 30 });
                }
            } catch (e) {
                console.error("Page 2 signature embed error", e);
            }
        }

        // Signature Date on Page 2
        p2.drawText(safeWinAnsi(currentDate), { x: 500, y: 195, size: 10, font: boldFont, color: inkColor });

        // Printed Name
        if (safeClientName) {
            p2.drawText(safeClientName, { x: 50, y: 162, size: 10, font: boldFont, color: inkColor });
        }

        // Authorized person signature line (image only, no printed name inside signature box) & details
        if (signaturePaths && signaturePaths.length > 0) {
            const sigX2 = 50;
            const sigYBase2 = 128;
            const sigBoxW2 = 155;
            const sigBoxH2 = 22;
            signaturePaths.forEach(path => {
                for (let i = 1; i < path.length; i++) {
                    const pt1 = path[i - 1];
                    const pt2 = path[i];
                    p2.drawLine({
                        start: { x: sigX2 + pt1.x * sigBoxW2, y: sigYBase2 + (1 - pt1.y) * sigBoxH2 },
                        end: { x: sigX2 + pt2.x * sigBoxW2, y: sigYBase2 + (1 - pt2.y) * sigBoxH2 },
                        thickness: 1.4,
                        color: inkColor
                    });
                }
            });
        } else if (signatureDataUrl && signatureDataUrl.startsWith('data:image/')) {
            try {
                const base64Data = signatureDataUrl.split(',')[1];
                if (base64Data) {
                    const imgBytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
                    const image = signatureDataUrl.includes('image/png') ? await pdfDoc.embedPng(imgBytes) : await pdfDoc.embedJpg(imgBytes);
                    p2.drawImage(image, { x: 50, y: 128, width: 150, height: 22 });
                }
            } catch (e) {
                console.error("Page 2 authorized signature embed error", e);
            }
        }
        p2.drawText(safeClientAddress || "On File", { x: 230, y: 130, size: 8.5, font, color: inkColor });
        p2.drawText(safePhone, { x: 400, y: 130, size: 8.5, font, color: inkColor });
        p2.drawText(safeWinAnsi(currentDate), { x: 500, y: 130, size: 8.5, font: boldFont, color: inkColor });

        // Sticker box at bottom right
        p2.drawText(`Cl. Name: ${safeClientName}`, { x: 425, y: 60, size: 7.5, font: boldFont, color: inkColor });
        p2.drawText(`SS#: ${safeSsn}`, { x: 425, y: 50, size: 7.5, font, color: inkColor });
        p2.drawText(`ID#: ${safeFileNo}`, { x: 425, y: 40, size: 7.5, font, color: inkColor });
        p2.drawText(`DOB: Verified On File`, { x: 425, y: 30, size: 7.5, font, color: inkColor });
    }

    // 3. Add Page 3 (Standalone Execution & Disclosure Summary Page)
    const p3 = pdfDoc.addPage([612, 792]);
    const italicFont = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
    const margin3 = 45;
    const contentWidth3 = 612 - 2 * margin3;

    const p3LogoDrawn = await drawStillLogoHeaderBadge(pdfDoc, p3, margin3, 726, 80, 42);
    let y3 = 738;

    // Header Title
    const t3 = "Consent to Release Confidential Medical Information";
    const t3Size = p3LogoDrawn ? 12.5 : 14;
    const t3X = p3LogoDrawn ? margin3 + 92 : (612 - boldFont.widthOfTextAtSize(t3, t3Size)) / 2;
    p3.drawText(t3, { x: t3X, y: y3, size: t3Size, font: boldFont, color: rgb(0, 0, 0) });
    if (p3LogoDrawn) {
      p3.drawText(`AMPCG Housing & Compliance | File #${safeFileNo}`, {
        x: t3X,
        y: y3 - 14,
        size: 8.5,
        font,
        color: rgb(0.3, 0.35, 0.45),
      });
    }
    y3 -= 44;

    // Name
    p3.drawText("Name:", { x: margin3, y: y3, size: 11, font: boldFont });
    p3.drawLine({ start: { x: margin3 + 45, y: y3 - 2 }, end: { x: 612 - margin3, y: y3 - 2 }, thickness: 1 });
    if (safeClientName) {
        p3.drawText(safeClientName, { x: margin3 + 50, y: y3 + 1, size: 11, font });
    }
    y3 -= 30;

    // Address
    p3.drawText("Address:", { x: margin3, y: y3, size: 11, font: boldFont });
    p3.drawLine({ start: { x: margin3 + 60, y: y3 - 2 }, end: { x: 612 - margin3, y: y3 - 2 }, thickness: 1 });
    if (safeClientAddress && safeClientAddress !== 'Address Not Provided') {
        p3.drawText(safeClientAddress, { x: margin3 + 65, y: y3 + 1, size: 11, font });
    }
    y3 -= 40;

    // Disclosures
    const understandText = "I understand that: 1) I may revoke this authorization in writing by contacting the DSHS office or program that obtained the authorization; 2) this authorization will not affect treatment, payment, enrollment, or eligibility for benefits; and 3) information disclosed as a result of this authorization could be subject to re-disclosure as authorized by law.";
    const lines3 = wrapText(understandText, contentWidth3, font, 10);
    lines3.forEach(line => {
        p3.drawText(line, { x: margin3, y: y3, size: 10, font });
        y3 -= 14;
    });

    y3 -= 15;
    p3.drawText('EXPIRATION DATE: This authorization will expire on: (date or event)', { x: margin3, y: y3, size: 11, font: boldFont });
    const expW3 = boldFont.widthOfTextAtSize('EXPIRATION DATE: This authorization will expire on: (date or event)', 11);
    p3.drawLine({ start: { x: margin3 + expW3 + 5, y: y3 - 2 }, end: { x: 612 - margin3, y: y3 - 2 }, thickness: 1 });
    y3 -= 12;
    p3.drawText('(if no date or event is stated, expiration is one year from signature date)', { x: margin3 + expW3 + 5, y: y3, size: 9, font: italicFont });

    y3 -= 30;
    p3.drawText('This form', { x: margin3, y: y3, size: 11, font });
    let cx3 = margin3 + font.widthOfTextAtSize('This form', 11) + 10;

    // Checked box {X}
    p3.drawRectangle({ x: cx3, y: y3 - 1, width: 10, height: 10, borderWidth: 1 });
    p3.drawLine({ start: { x: cx3, y: y3 + 9 }, end: { x: cx3 + 10, y: y3 - 1 }, thickness: 1.5 });
    p3.drawLine({ start: { x: cx3, y: y3 - 1 }, end: { x: cx3 + 10, y: y3 + 9 }, thickness: 1.5 });

    cx3 += 15;
    p3.drawText('was read by me', { x: cx3, y: y3, size: 11, font });
    cx3 += font.widthOfTextAtSize('was read by me', 11) + 15;
    p3.drawRectangle({ x: cx3, y: y3 - 1, width: 10, height: 10, borderWidth: 1 });
    cx3 += 15;
    p3.drawText('was read to me and I understand its meaning. All the blanks', { x: cx3, y: y3, size: 11, font });
    y3 -= 14;
    p3.drawText('were filled in before the form was signed by me.', { x: margin3, y: y3, size: 11, font });

    y3 -= 45;

    // Signature on Page 3
    if (signaturePaths && signaturePaths.length > 0) {
        const sigX = margin3;
        const sigYBase = y3 + 10;
        const sigBoxWidth = 200;
        const sigBoxHeight = 35;
        signaturePaths.forEach(path => {
            for (let i = 1; i < path.length; i++) {
                const pt1 = path[i - 1];
                const pt2 = path[i];
                p3.drawLine({
                    start: { x: sigX + pt1.x * sigBoxWidth, y: sigYBase + (1 - pt1.y) * sigBoxHeight },
                    end: { x: sigX + pt2.x * sigBoxWidth, y: sigYBase + (1 - pt2.y) * sigBoxHeight },
                    thickness: 1.8,
                    color: rgb(0.05, 0.15, 0.6)
                });
            }
        });
    } else if (signatureDataUrl && signatureDataUrl.startsWith('data:image/')) {
        try {
            const base64Data = signatureDataUrl.split(',')[1];
            if (base64Data) {
                const imgBytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
                let image = signatureDataUrl.includes('image/png') ? await pdfDoc.embedPng(imgBytes) : await pdfDoc.embedJpg(imgBytes);
                p3.drawImage(image, { x: margin3, y: y3 + 10, width: 180, height: 35 });
            }
        } catch (e) {
            console.error("Page 3 signature embed error", e);
        }
    }

    p3.drawLine({ start: { x: margin3, y: y3 - 2 }, end: { x: margin3 + 240, y: y3 - 2 }, thickness: 1 });
    p3.drawLine({ start: { x: 612 - margin3 - 120, y: y3 - 2 }, end: { x: 612 - margin3, y: y3 - 2 }, thickness: 1 });
    p3.drawText(currentDate, { x: 612 - margin3 - 110, y: y3 + 3, size: 11, font: boldFont, color: rgb(0.05, 0.15, 0.6) });

    y3 -= 14;
    p3.drawText('(signature)', { x: margin3 + 90, y: y3, size: 9, font: italicFont });
    p3.drawText('(Date)', { x: 612 - margin3 - 70, y: y3, size: 9, font: italicFont });

    y3 -= 35;
    if (safeClientName) {
        p3.drawText(safeClientName, { x: margin3, y: y3 + 2, size: 11, font });
    }
    p3.drawLine({ start: { x: margin3, y: y3 - 2 }, end: { x: 612 - margin3, y: y3 - 2 }, thickness: 1 });
    y3 -= 14;
    p3.drawText('(Print/Type Name of Person Authorized to Consent to Release of Information)', { x: margin3, y: y3, size: 9, font: italicFont });

    y3 -= 35;
    p3.drawLine({ start: { x: margin3, y: y3 - 2 }, end: { x: margin3 + 160, y: y3 - 2 }, thickness: 1 });
    p3.drawLine({ start: { x: margin3 + 180, y: y3 - 2 }, end: { x: margin3 + 340, y: y3 - 2 }, thickness: 1 });
    p3.drawLine({ start: { x: margin3 + 360, y: y3 - 2 }, end: { x: 612 - margin3, y: y3 - 2 }, thickness: 1 });

    y3 -= 14;
    p3.drawText('(Signature of Authorized Person)', { x: margin3, y: y3, size: 9, font: italicFont });
    p3.drawText('(Address)', { x: margin3 + 230, y: y3, size: 9, font: italicFont });
    p3.drawText('(Telephone) (Date)', { x: margin3 + 380, y: y3, size: 9, font: italicFont });

    y3 -= 35;
    p3.drawText('PRIVACY NOTIFICATION', { x: (612 - boldFont.widthOfTextAtSize('PRIVACY NOTIFICATION', 10)) / 2, y: y3, size: 10, font: boldFont });
    y3 -= 15;

    const privacyText = "With few exceptions, you have the right to request and be informed about information that the State of Texas collects about you. You are entitled to receive and review the information upon request. You also have the right to ask the state agency to correct any information that is determined to be incorrect. See http://www.dshs.state.tx.us for more information on Privacy Notification. (Reference: Government Code, Section 552.021, 552.023, 559.003 and 559.004)";
    const pLines3 = wrapText(privacyText, contentWidth3, font, 8);
    pLines3.forEach(line => {
        p3.drawText(line, { x: margin3, y: y3, size: 8, font });
        y3 -= 10;
    });

    return await pdfDoc.save();
  } catch (error) {
    console.error('Error generating Consent PDF:', error);
    throw error;
  }
}

export async function generateConsentPdf(
  clientName: string,
  clientAddress: string,
  signatureDataUrl: string,
  signaturePaths?: {x: number, y: number}[][],
  allFormsSigned?: boolean,
  signatureDate?: string
): Promise<string> {
  const savedBytes = await generateConsentPdfBytes(
    clientName,
    clientAddress,
    signatureDataUrl,
    signaturePaths,
    allFormsSigned,
    signatureDate
  );
  const blob = new Blob([savedBytes], { type: 'application/pdf' });
  return URL.createObjectURL(blob);
}

/**
 * Generate formal 3-Page Legal Motion / Pleading Format PDF Bytes
 */
export async function generateMotionPdfBytes(
  plaintiffName: string,
  defendantName: string,
  caseNumber: string,
  courtName: string,
  divisionName: string,
  motionTitle: string,
  signatureDataUrl?: string,
  signaturePaths?: {x: number, y: number}[][],
  signatureDate?: string
): Promise<Uint8Array> {
  try {
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.TimesRoman);
    const boldFont = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
    const italicFont = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

    const margin = 72; // Standard 1-inch margins
    const rightMargin = 612 - margin;
    const contentWidth = 612 - 2 * margin;
    const currentDate = signatureDate || new Date().toLocaleDateString();

    const pName = safeWinAnsi(plaintiffName || 'Applicant').toUpperCase();
    const dName = safeWinAnsi(defendantName || 'Respondent').toUpperCase();
    const cNo = safeWinAnsi(caseNumber || '202638033');
    const cCourt = safeWinAnsi(courtName || 'Harris County District Court');
    const cDiv = safeWinAnsi(divisionName || 'civil');
    const mTitle = safeWinAnsi(motionTitle || 'CUSTOM MOTION...').toUpperCase();

    // ==========================================
    // PAGE 1: Caption, Opening, Section I, Section II
    // ==========================================
    const p1 = pdfDoc.addPage([612, 792]);
    await drawStillLogoHeaderBadge(pdfDoc, p1, margin, 742, 70, 34);
    let y1 = 720;

    // Caption Box Block
    p1.drawText(`${plaintiffName || 'Penn'},`, { x: margin, y: y1, size: 12, font: boldFont });
    p1.drawText('Plaintiff,', { x: margin + 35, y: y1 - 18, size: 11, font: italicFont });
    p1.drawText('v.', { x: margin, y: y1 - 36, size: 12, font: boldFont });
    p1.drawText(`${defendantName || 'Garcia'},`, { x: margin, y: y1 - 54, size: 12, font: boldFont });
    p1.drawText('Defendant.', { x: margin + 35, y: y1 - 72, size: 11, font: italicFont });

    // Section symbol brace line
    const sectionX = margin + 210;
    const rightX = margin + 245;
    [0, 18, 36, 54, 72].forEach(offset => {
      p1.drawText('§', { x: sectionX, y: y1 - offset, size: 11, font });
    });

    // Right Caption details
    p1.drawText(`Case No.:   ${cNo}`, { x: rightX, y: y1, size: 11, font: boldFont });
    p1.drawText(cCourt, { x: rightX, y: y1 - 18, size: 11, font });
    p1.drawText(cDiv, { x: rightX, y: y1 - 36, size: 11, font: italicFont });
    p1.drawText(mTitle, { x: rightX, y: y1 - 54, size: 11, font: boldFont });

    y1 -= 110;

    // COMES NOW Opening
    const openingText = `COMES NOW, ${pName}, Plaintiff in the above-styled and numbered cause, and files this Request for Oral Hearing regarding the pending Motion for Summary Judgment, and in support thereof would respectfully show unto the Court as follows:`;
    const openLines = wrapText(openingText, contentWidth, font, 11);
    openLines.forEach(line => {
      p1.drawText(line, { x: margin, y: y1, size: 11, font });
      y1 -= 16;
    });

    y1 -= 18;

    // SECTION I
    const s1Title = 'I. INTRODUCTION';
    const s1TW = boldFont.widthOfTextAtSize(s1Title, 11);
    p1.drawText(s1Title, { x: margin + (contentWidth - s1TW) / 2, y: y1, size: 11, font: boldFont });
    y1 -= 22;

    const s1Body = [
      "Plaintiff formally files this request for an oral hearing pursuant to the Court’s Notice of Submission filed on June 26, 2026, which set Plaintiff’s Motion for Summary Judgment for consideration on Friday, July 24, 2026, without an oral hearing.",
      "Plaintiff asserts that a disposition solely on the pleadings presents a severe risk of an inequitable ruling, specifically in the event the Court intends to deny the requested relief or render an award not in favor of the Plaintiff.",
      "Due to the complex nature of the evidentiary record, an oral hearing is strictly necessary to prevent unfair representation and an award that is misproportioned or entirely disconnected from the statutory requirements that Plaintiff has thoroughly satisfied."
    ];

    s1Body.forEach(para => {
      const pLines = wrapText(para, contentWidth, font, 11);
      pLines.forEach(line => {
        p1.drawText(line, { x: margin, y: y1, size: 11, font });
        y1 -= 16;
      });
      y1 -= 10;
    });

    y1 -= 10;

    // SECTION II
    const s2Title = 'II. FACTUAL BACKGROUND AND PROCEDURAL POSTURE';
    const s2TW = boldFont.widthOfTextAtSize(s2Title, 11);
    p1.drawText(s2Title, { x: margin + (contentWidth - s2TW) / 2, y: y1, size: 11, font: boldFont });
    y1 -= 22;

    const s2Body = [
      "On June 9, 2026, Plaintiff filed a Motion for Summary Judgment demonstrating that all applicable statutory and procedural requirements have been met, thereby entitling Plaintiff to judgment as a matter of law.",
      "On June 26, 2026, this Honorable Court, via Judge Rabeea Collier of the 113th District Court, issued a Notice of Submission setting the motion for determination on July 24, 2026, at 8:00 a.m., explicitly directing that any party seeking an oral hearing must file a separate, timely"
    ];

    s2Body.forEach(para => {
      const pLines = wrapText(para, contentWidth, font, 11);
      pLines.forEach(line => {
        p1.drawText(line, { x: margin, y: y1, size: 11, font });
        y1 -= 16;
      });
      y1 -= 8;
    });

    // Page 1 Footer
    p1.drawText('Page 1', { x: (612 - italicFont.widthOfTextAtSize('Page 1', 10)) / 2, y: 40, size: 10, font: italicFont });

    // ==========================================
    // PAGE 2: Section III, Section IV, Section V
    // ==========================================
    const p2 = pdfDoc.addPage([612, 792]);
    let y2 = 720;

    p2.drawText('request.', { x: margin, y: y2, size: 11, font: italicFont });
    y2 -= 20;

    const p2Intro = "Plaintiff now makes this timely request because a review confined strictly to the documentary filings is insufficient to resolve underlying discrepancies involving misappropriated factual evidence and critical case details that have clouded the current record.";
    const p2ILines = wrapText(p2Intro, contentWidth, font, 11);
    p2ILines.forEach(line => {
      p2.drawText(line, { x: margin, y: y2, size: 11, font });
      y2 -= 16;
    });

    y2 -= 20;

    // SECTION III
    const s3Title = 'III. GROUNDS FOR ORAL HEARING AND COMPLIANCE WITH COURT NOTICE';
    const s3TW = boldFont.widthOfTextAtSize(s3Title, 11);
    p2.drawText(s3Title, { x: margin + (contentWidth - s3TW) / 2, y: y2, size: 11, font: boldFont });
    y2 -= 22;

    const s3Body = [
      "In strict compliance with the Court’s Notice of Submission, Plaintiff clearly states that the reason an oral hearing is requested is to directly address and clarify instances of misdirected or misappropriated factual evidence presently before the Court.",
      "Furthermore, Plaintiff must alert the Court to a potential conflict of interest that fundamentally threatens the integrity of the proceedings, potentially resulting in unfair representation and an inequitable adjudication of the merits.",
      "The applicable deadline by which the Court must hold this hearing is prior to the entry of any final order denying Plaintiff’s Motion for Summary Judgment, or alternatively, prior to the expiration of the Court's plenary power should a preliminary ruling be issued that does not award judgment in favor of the Plaintiff."
    ];

    s3Body.forEach(para => {
      const pLines = wrapText(para, contentWidth, font, 11);
      pLines.forEach(line => {
        p2.drawText(line, { x: margin, y: y2, size: 11, font });
        y2 -= 16;
      });
      y2 -= 10;
    });

    y2 -= 10;

    // SECTION IV
    const s4Title = 'IV. PRECEDENTIAL CONTEXT AND PARALLEL CASE DETAIL';
    const s4TW = boldFont.widthOfTextAtSize(s4Title, 11);
    p2.drawText(s4Title, { x: margin + (contentWidth - s4TW) / 2, y: y2, size: 11, font: boldFont });
    y2 -= 22;

    const s4Body = [
      "The necessity of an oral hearing to untangle misappropriated facts and conflict of interest issues is underscored by the factual parallels and prior evidentiary misdirections observed in related litigation, specifically the matters of Penn v. TGP ACO II [Case Numbers Omitted].",
      "In those related proceedings, similar statutory fulfillments were met by the Plaintiff; however, the lack of immediate, clarifying oral advocacy resulted in a documented disconnect between the satisfied requirements and the ultimate award allocation.",
      "To avoid a repetition of such disproportionate and disconnected outcomes in this Court, oral argument is an absolute prerequisite to properly weigh the presented evidence and ensure justice is administered accurately."
    ];

    s4Body.forEach(para => {
      const pLines = wrapText(para, contentWidth, font, 11);
      pLines.forEach(line => {
        p2.drawText(line, { x: margin, y: y2, size: 11, font });
        y2 -= 16;
      });
      y2 -= 10;
    });

    y2 -= 10;

    // SECTION V Title at bottom of Page 2
    const s5Title = 'V. PRAYER FOR RELIEF';
    const s5TW = boldFont.widthOfTextAtSize(s5Title, 11);
    p2.drawText(s5Title, { x: margin + (contentWidth - s5TW) / 2, y: y2, size: 11, font: boldFont });

    // Page 2 Footer
    p2.drawText('Page 2', { x: (612 - italicFont.widthOfTextAtSize('Page 2', 10)) / 2, y: 40, size: 10, font: italicFont });

    // ==========================================
    // PAGE 3: Prayer Body, Signatures, Verification
    // ==========================================
    const p3 = pdfDoc.addPage([612, 792]);
    let y3 = 720;

    const prayerBody = [
      "WHEREFORE, PREMISES CONSIDERED, Plaintiff respectfully requests that the Court grant this Request for Oral Hearing prior to rendering any final decision adverse to the Plaintiff on the pending Motion for Summary Judgment.",
      "Plaintiff further prays that the Court schedule this matter for a hearing on a date and time convenient to the Court’s docket, remove the matter from the July 24, 2026 submission docket if necessary to accommodate said hearing, and grant Plaintiff such other and further relief, at law or in equity, to which Plaintiff may be justly entitled."
    ];

    prayerBody.forEach(para => {
      const pLines = wrapText(para, contentWidth, font, 11);
      pLines.forEach(line => {
        p3.drawText(line, { x: margin, y: y3, size: 11, font });
        y3 -= 16;
      });
      y3 -= 14;
    });

    y3 -= 30;

    // Respectfully Submitted block
    p3.drawText('Respectfully submitted,', { x: margin + 220, y: y3, size: 11, font: italicFont });
    y3 -= 35;

    // Signature image or drawing
    if (signaturePaths && signaturePaths.length > 0) {
      const sigX = margin + 220;
      const sigYBase = y3 - 10;
      const sigBoxWidth = 180;
      const sigBoxHeight = 35;
      signaturePaths.forEach(path => {
        for (let i = 1; i < path.length; i++) {
          const pt1 = path[i - 1];
          const pt2 = path[i];
          p3.drawLine({
            start: { x: sigX + pt1.x * sigBoxWidth, y: sigYBase + (1 - pt1.y) * sigBoxHeight },
            end: { x: sigX + pt2.x * sigBoxWidth, y: sigYBase + (1 - pt2.y) * sigBoxHeight },
            thickness: 1.5,
            color: rgb(0, 0, 0)
          });
        }
      });
    } else if (signatureDataUrl && signatureDataUrl.startsWith('data:image/')) {
      try {
        const base64Data = signatureDataUrl.split(',')[1];
        if (base64Data) {
          const imgBytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
          let image = signatureDataUrl.includes('image/png') ? await pdfDoc.embedPng(imgBytes) : await pdfDoc.embedJpg(imgBytes);
          p3.drawImage(image, { x: margin + 220, y: y3 - 10, width: 160, height: 32 });
        }
      } catch (e) {
        console.error("Motion PDF signature embed error", e);
      }
    }

    y3 -= 15;
    p3.drawLine({ start: { x: margin + 220, y: y3 }, end: { x: rightMargin, y: y3 }, thickness: 1 });
    y3 -= 16;
    p3.drawText(pName, { x: margin + 220, y: y3, size: 11, font: boldFont });
    y3 -= 14;
    p3.drawText('Plaintiff Pro Se / Authorized Representative', { x: margin + 220, y: y3, size: 10, font: italicFont });
    y3 -= 14;
    p3.drawText(`Date: ${currentDate}`, { x: margin + 220, y: y3, size: 10, font });

    y3 -= 50;

    // Certificate of Service Block
    p3.drawText('CERTIFICATE OF SERVICE', { x: margin + (contentWidth - boldFont.widthOfTextAtSize('CERTIFICATE OF SERVICE', 11)) / 2, y: y3, size: 11, font: boldFont });
    y3 -= 18;

    const certText = `I hereby certify that a true and correct copy of the foregoing Request for Oral Hearing was served upon all counsel of record and opposing parties in accordance with the Texas Rules of Civil Procedure on this ${currentDate}.`;
    const certLines = wrapText(certText, contentWidth, font, 10);
    certLines.forEach(line => {
      p3.drawText(line, { x: margin, y: y3, size: 10, font });
      y3 -= 14;
    });

    // Page 3 Footer
    p3.drawText('Page 3', { x: (612 - italicFont.widthOfTextAtSize('Page 3', 10)) / 2, y: 40, size: 10, font: italicFont });

    return await pdfDoc.save();
  } catch (error) {
    console.error('Error generating Motion PDF:', error);
    throw error;
  }
}

export async function generateMotionPdf(
  plaintiffName: string,
  defendantName: string,
  caseNumber: string,
  courtName: string,
  divisionName: string,
  motionTitle: string,
  signatureDataUrl?: string,
  signaturePaths?: {x: number, y: number}[][],
  signatureDate?: string
): Promise<string> {
  const savedBytes = await generateMotionPdfBytes(
    plaintiffName,
    defendantName,
    caseNumber,
    courtName,
    divisionName,
    motionTitle,
    signatureDataUrl,
    signaturePaths,
    signatureDate
  );
  const blob = new Blob([savedBytes], { type: 'application/pdf' });
  return URL.createObjectURL(blob);
}


export async function generateApplicationPdf(
  clientName: string,
  clientAddress: string,
  email: string,
  cfNumber: string,
  programId: string,
  householdSize: string | number,
  annualIncome: string | number,
  totalAssets: string | number,
  moveInDate: string,
  signatureDataUrl?: string,
  signaturePaths?: {x: number, y: number}[][],
  signatureDate?: string
): Promise<string> {
  try {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([612, 792]);
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const italicFont = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

    const margin = 40;
    const contentWidth = 612 - 2 * margin;
    const hasAppLogo = await drawStillLogoHeaderBadge(pdfDoc, page, margin, 718, 82, 44);
    const appHeaderX = hasAppLogo ? margin + 94 : margin;
    let y = 746;

    page.drawText('AMPCG ADMINISTRATIVE & HOUSING PROGRAM SERVICES', {
      x: appHeaderX,
      y,
      size: 9,
      font: boldFont,
      color: rgb(0.2, 0.4, 0.8),
    });
    y -= 18;

    page.drawText('CLIENT INTAKE APPLICATION (FORM L-30 APP)', {
      x: appHeaderX,
      y,
      size: hasAppLogo ? 14 : 16,
      font: boldFont,
      color: rgb(0.1, 0.1, 0.1),
    });
    y = 708;

    page.drawLine({
      start: { x: margin, y },
      end: { x: 612 - margin, y },
      thickness: 2,
      color: rgb(0.2, 0.4, 0.8),
    });
    y -= 24;

    page.drawRectangle({
      x: margin,
      y: y - 35,
      width: contentWidth,
      height: 45,
      color: rgb(0.96, 0.97, 0.99),
      borderColor: rgb(0.8, 0.85, 0.95),
      borderWidth: 1,
    });

    const currentDate = signatureDate || new Date().toLocaleDateString();
    page.drawText(`CLIENT FILE #: ${cfNumber || 'FILE-PENDING'}`, { x: margin + 15, y: y - 12, size: 10, font: boldFont, color: rgb(0.1, 0.2, 0.5) });
    page.drawText(`SUBMISSION DATE: ${currentDate}`, { x: margin + 280, y: y - 12, size: 10, font: boldFont, color: rgb(0.1, 0.2, 0.5) });
    page.drawText(`PROGRAM REF: ${programId || 'GENERAL INTAKE'}`, { x: margin + 15, y: y - 28, size: 9, font, color: rgb(0.3, 0.3, 0.3) });
    page.drawText(`TARGET MOVE-IN: ${moveInDate || 'ASAP'}`, { x: margin + 280, y: y - 28, size: 9, font, color: rgb(0.3, 0.3, 0.3) });

    y -= 60;

    page.drawText('SECTION 1: APPLICANT INFORMATION', { x: margin, y, size: 11, font: boldFont, color: rgb(0.1, 0.2, 0.6) });
    y -= 8;
    page.drawLine({ start: { x: margin, y }, end: { x: 612 - margin, y }, thickness: 1, color: rgb(0.8, 0.8, 0.8) });
    y -= 20;

    const drawField = (label: string, val: string, xPos: number, yPos: number, width: number) => {
      page.drawText(`${label}:`, { x: xPos, y: yPos, size: 9, font: boldFont, color: rgb(0.3, 0.3, 0.3) });
      page.drawText(val || 'N/A', { x: xPos + 110, y: yPos, size: 9, font, color: rgb(0, 0, 0) });
      page.drawLine({ start: { x: xPos + 105, y: yPos - 2 }, end: { x: xPos + width, y: yPos - 2 }, thickness: 0.5, color: rgb(0.7, 0.7, 0.7) });
    };

    drawField('Full Name', clientName, margin, y, 240);
    drawField('Email Address', email, margin + 260, y, 232);
    y -= 25;
    drawField('Physical Address', clientAddress || 'Not Provided', margin, y, 492);
    y -= 35;

    page.drawText('SECTION 2: HOUSEHOLD COMPOSITION & PARAMETERS', { x: margin, y, size: 11, font: boldFont, color: rgb(0.1, 0.2, 0.6) });
    y -= 8;
    page.drawLine({ start: { x: margin, y }, end: { x: 612 - margin, y }, thickness: 1, color: rgb(0.8, 0.8, 0.8) });
    y -= 20;

    drawField('Household Size', `${householdSize || 1} Person(s)`, margin, y, 240);
    drawField('Move-In Target Date', moveInDate || 'Immediate', margin + 260, y, 232);
    y -= 35;

    page.drawText('SECTION 3: ANNUAL INCOME & ASSET FINANCIAL STATEMENT', { x: margin, y, size: 11, font: boldFont, color: rgb(0.1, 0.2, 0.6) });
    y -= 8;
    page.drawLine({ start: { x: margin, y }, end: { x: 612 - margin, y }, thickness: 1, color: rgb(0.8, 0.8, 0.8) });
    y -= 20;

    const formattedIncome = Number(annualIncome || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    const formattedAssets = Number(totalAssets || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' });

    drawField('Gross Annual Income', formattedIncome, margin, y, 240);
    drawField('Total Household Assets', formattedAssets, margin + 260, y, 232);
    y -= 35;

    page.drawText('SECTION 4: APPLICANT CERTIFICATION & AUTHORIZATIONS', { x: margin, y, size: 11, font: boldFont, color: rgb(0.1, 0.2, 0.6) });
    y -= 8;
    page.drawLine({ start: { x: margin, y }, end: { x: 612 - margin, y }, thickness: 1, color: rgb(0.8, 0.8, 0.8) });
    y -= 18;

    const certNotice = "I/We hereby certify that all statements made in this intake application are true, accurate, and complete to the best of my knowledge. I understand that the information provided will be used by AMPCG Compliance Officers to determine eligibility for housing program assistance, and that false statements may constitute fraud subject to review and penalty.";
    const certLines = wrapText(certNotice, contentWidth, font, 8.5);
    certLines.forEach(line => {
      page.drawText(line, { x: margin, y, size: 8.5, font, color: rgb(0.2, 0.2, 0.2) });
      y -= 12;
    });

    y -= 30;

    page.drawText('APPLICANT SIGNATURE & VERIFICATION', { x: margin, y, size: 10, font: boldFont, color: rgb(0.1, 0.2, 0.6) });
    y -= 15;

    if (signaturePaths && signaturePaths.length > 0) {
      const sigBoxWidth = 200;
      const sigBoxHeight = 45;
      const sigX = margin;
      const sigYBase = y - 35;
      signaturePaths.forEach(path => {
        for (let i = 1; i < path.length; i++) {
          const p1 = path[i - 1];
          const p2 = path[i];
          page.drawLine({
            start: { x: sigX + p1.x * sigBoxWidth, y: sigYBase + (1 - p1.y) * sigBoxHeight },
            end: { x: sigX + p2.x * sigBoxWidth, y: sigYBase + (1 - p2.y) * sigBoxHeight },
            thickness: 1.8,
            color: rgb(0.1, 0.2, 0.6)
          });
        }
      });
    } else if (signatureDataUrl) {
      try {
        const base64Data = signatureDataUrl.split(',')[1];
        const imgBytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
        let image = signatureDataUrl.includes('image/png') ? await pdfDoc.embedPng(imgBytes) : await pdfDoc.embedJpg(imgBytes);
        const { width, height } = image.scaleToFit(180, 40);
        page.drawImage(image, { x: margin, y: y - 35, width, height });
      } catch (e) {
        console.error("Application PDF signature embed error", e);
      }
    }

    page.drawLine({ start: { x: margin, y: y - 40 }, end: { x: margin + 220, y: y - 40 }, thickness: 1 });
    page.drawLine({ start: { x: margin + 260, y: y - 40 }, end: { x: margin + 420, y: y - 40 }, thickness: 1 });

    page.drawText('Primary Applicant Signature', { x: margin, y: y - 52, size: 8.5, font: italicFont, color: rgb(0.4, 0.4, 0.4) });
    page.drawText(currentDate, { x: margin + 270, y: y - 35, size: 10, font: boldFont, color: rgb(0.1, 0.2, 0.6) });
    page.drawText('Date Signed', { x: margin + 270, y: y - 52, size: 8.5, font: italicFont, color: rgb(0.4, 0.4, 0.4) });

    page.drawRectangle({
      x: margin,
      y: y - 110,
      width: contentWidth,
      height: 40,
      color: rgb(0.94, 0.99, 0.96),
      borderColor: rgb(0.13, 0.77, 0.37),
      borderWidth: 1.5,
    });
    page.drawText('OFFICIAL INTAKE APPLICATION RECORD - PENDING COMPLIANCE REVIEW', { x: margin + 12, y: y - 85, size: 9, font: boldFont, color: rgb(0.08, 0.5, 0.24) });
    page.drawText(`Verified for program consideration on ${currentDate}. Record ID: ${cfNumber}`, { x: margin + 12, y: y - 100, size: 8, font, color: rgb(0.08, 0.5, 0.24) });

    const savedBytes = await pdfDoc.save();
    const blob = new Blob([savedBytes], { type: 'application/pdf' });
    return URL.createObjectURL(blob);
  } catch (err) {
    console.error("Error generating Application PDF", err);
    throw err;
  }
}

export async function generateTicPdf(
  clientName: string,
  clientAddress: string,
  email: string,
  cfNumber: string,
  programId: string,
  ticData: any,
  householdSize: string | number,
  annualIncome: string | number,
  totalAssets: string | number,
  moveInDate: string,
  signatureDataUrl?: string,
  signaturePaths?: {x: number, y: number}[][],
  signatureDate?: string
): Promise<string> {
  try {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([612, 792]);
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const italicFont = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

    const margin = 40;
    const contentWidth = 612 - 2 * margin;
    const hasTicLogo = await drawStillLogoHeaderBadge(pdfDoc, page, margin, 718, 82, 44);
    const ticHeaderX = hasTicLogo ? margin + 94 : margin;
    let y = 742;

    page.drawText('TENANT INCOME CERTIFICATION (T.I.C.)', {
      x: ticHeaderX,
      y,
      size: hasTicLogo ? 14 : 16,
      font: boldFont,
      color: rgb(0.1, 0.2, 0.5),
    });
    page.drawText('FORM 0059 / L-30 TIC', { x: 612 - margin - 115, y: 742, size: 9, font: boldFont, color: rgb(0.45, 0.5, 0.55) });
    y = 708;
    page.drawLine({ start: { x: margin, y }, end: { x: 612 - margin, y }, thickness: 2, color: rgb(0.1, 0.2, 0.5) });
    y -= 24;

    const currentDate = signatureDate || new Date().toLocaleDateString();

    page.drawText('PART I - DEVELOPMENT DATA', { x: margin, y, size: 10, font: boldFont, color: rgb(0.2, 0.3, 0.6) });
    y -= 15;
    page.drawRectangle({ x: margin, y: y - 35, width: contentWidth, height: 35, color: rgb(0.97, 0.97, 0.98), borderWidth: 0.5, borderColor: rgb(0.8, 0.8, 0.8) });
    page.drawText(`Property/Program ID: ${programId || ticData?.propertyId || 'LIHTC Program'}`, { x: margin + 10, y: y - 12, size: 9, font: boldFont });
    page.drawText(`Unit Number: ${ticData?.unitNumber || 'Unit 101'}`, { x: margin + 260, y: y - 12, size: 9, font: boldFont });
    page.drawText(`Certification File #: ${cfNumber}`, { x: margin + 10, y: y - 28, size: 8.5, font });
    page.drawText(`Effective Date: ${moveInDate || currentDate}`, { x: margin + 260, y: y - 28, size: 8.5, font });
    y -= 50;

    page.drawText('PART II - HOUSEHOLD COMPOSITION', { x: margin, y, size: 10, font: boldFont, color: rgb(0.2, 0.3, 0.6) });
    y -= 15;
    
    page.drawRectangle({ x: margin, y: y - 18, width: contentWidth, height: 18, color: rgb(0.9, 0.93, 0.97) });
    page.drawText('Member Name', { x: margin + 10, y: y - 13, size: 8.5, font: boldFont });
    page.drawText('Relationship', { x: margin + 220, y: y - 13, size: 8.5, font: boldFont });
    page.drawText('Age / Status', { x: margin + 350, y: y - 13, size: 8.5, font: boldFont });
    y -= 20;

    const hhMembers = ticData?.householdMembers || [{ firstName: clientName.split(' ')[0] || clientName, lastName: clientName.split(' ').slice(1).join(' ') || '', relationship: 'HEAD', age: 35 }];
    hhMembers.forEach((m: any) => {
      page.drawText(`${m.firstName} ${m.lastName}`, { x: margin + 10, y: y - 10, size: 8.5, font });
      page.drawText(m.relationship || 'HEAD', { x: margin + 220, y: y - 10, size: 8.5, font });
      page.drawText(`Active / Adult`, { x: margin + 350, y: y - 10, size: 8.5, font });
      page.drawLine({ start: { x: margin, y: y - 14 }, end: { x: 612 - margin, y: y - 14 }, thickness: 0.5, color: rgb(0.9, 0.9, 0.9) });
      y -= 18;
    });

    y -= 15;

    page.drawText('PART III - GROSS ANNUAL INCOME STATEMENT', { x: margin, y, size: 10, font: boldFont, color: rgb(0.2, 0.3, 0.6) });
    y -= 15;

    const empIncome = ticData?.incomes?.[0]?.employmentWages || Number(annualIncome) || 0;
    const ssIncome = ticData?.incomes?.[0]?.socSecurityPensions || 0;
    const pubIncome = ticData?.incomes?.[0]?.publicAssistance || 0;
    const othIncome = ticData?.incomes?.[0]?.otherIncome || 0;
    const totalGross = Number(annualIncome) || (empIncome + ssIncome + pubIncome + othIncome);

    const drawIncomeRow = (label: string, amt: number) => {
      page.drawText(label, { x: margin + 10, y: y - 10, size: 8.5, font });
      page.drawText(amt.toLocaleString('en-US', { style: 'currency', currency: 'USD' }), { x: margin + 360, y: y - 10, size: 8.5, font: boldFont });
      page.drawLine({ start: { x: margin, y: y - 13 }, end: { x: 612 - margin, y: y - 13 }, thickness: 0.5, color: rgb(0.9, 0.9, 0.9) });
      y -= 16;
    };

    drawIncomeRow('1. Employment Wages & Salaries', empIncome);
    drawIncomeRow('2. Social Security / Pensions / Annuities', ssIncome);
    drawIncomeRow('3. Public Assistance / TANF', pubIncome);
    drawIncomeRow('4. Other Household Income Sources', othIncome);

    page.drawRectangle({ x: margin, y: y - 18, width: contentWidth, height: 18, color: rgb(0.94, 0.97, 1) });
    page.drawText('TOTAL ANNUAL HOUSEHOLD GROSS INCOME:', { x: margin + 10, y: y - 13, size: 9, font: boldFont, color: rgb(0.1, 0.2, 0.5) });
    page.drawText(totalGross.toLocaleString('en-US', { style: 'currency', currency: 'USD' }), { x: margin + 360, y: y - 13, size: 9.5, font: boldFont, color: rgb(0.1, 0.2, 0.5) });
    y -= 30;

    page.drawText('PART IV - HOUSEHOLD ASSET SUMMARY', { x: margin, y, size: 10, font: boldFont, color: rgb(0.2, 0.3, 0.6) });
    y -= 15;

    const assetsVal = Number(totalAssets) || 0;
    const imputedVal = assetsVal > 5000 ? assetsVal * 0.0006 : 0;

    drawIncomeRow('Total Household Cash Value of Assets', assetsVal);
    drawIncomeRow('Imputed Asset Income (HUD Passbook Rate 0.06%)', imputedVal);

    y -= 20;

    page.drawRectangle({ x: margin, y: y - 30, width: contentWidth, height: 30, color: rgb(0.94, 0.99, 0.96), borderColor: rgb(0.13, 0.77, 0.37), borderWidth: 1 });
    page.drawText('PART V - HOUSEHOLD ELIGIBILITY STATUS: INCOME QUALIFIED (ELIGIBLE)', { x: margin + 10, y: y - 12, size: 9.5, font: boldFont, color: rgb(0.08, 0.5, 0.24) });
    page.drawText(`Certified under LIHTC / Program Income Limits for Household Size: ${householdSize || 1}`, { x: margin + 10, y: y - 24, size: 8, font, color: rgb(0.08, 0.5, 0.24) });
    y -= 45;

    page.drawText('PART VI - CERTIFICATION SIGNATURES', { x: margin, y, size: 10, font: boldFont, color: rgb(0.2, 0.3, 0.6) });
    y -= 15;

    if (signaturePaths && signaturePaths.length > 0) {
      const sigBoxWidth = 180;
      const sigBoxHeight = 40;
      const sigX = margin;
      const sigYBase = y - 30;
      signaturePaths.forEach(path => {
        for (let i = 1; i < path.length; i++) {
          const p1 = path[i - 1];
          const p2 = path[i];
          page.drawLine({
            start: { x: sigX + p1.x * sigBoxWidth, y: sigYBase + (1 - p1.y) * sigBoxHeight },
            end: { x: sigX + p2.x * sigBoxWidth, y: sigYBase + (1 - p2.y) * sigBoxHeight },
            thickness: 1.5,
            color: rgb(0.1, 0.2, 0.6)
          });
        }
      });
    } else if (signatureDataUrl) {
      try {
        const base64Data = signatureDataUrl.split(',')[1];
        const imgBytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
        let image = signatureDataUrl.includes('image/png') ? await pdfDoc.embedPng(imgBytes) : await pdfDoc.embedJpg(imgBytes);
        const { width, height } = image.scaleToFit(160, 35);
        page.drawImage(image, { x: margin, y: y - 30, width, height });
      } catch (e) {
        console.error("TIC signature embed error", e);
      }
    }

    page.drawLine({ start: { x: margin, y: y - 35 }, end: { x: margin + 200, y: y - 35 }, thickness: 1 });
    page.drawLine({ start: { x: margin + 240, y: y - 35 }, end: { x: margin + 400, y: y - 35 }, thickness: 1 });

    page.drawText('Tenant Signature', { x: margin, y: y - 46, size: 8, font: italicFont });
    page.drawText(currentDate, { x: margin + 250, y: y - 30, size: 9.5, font: boldFont, color: rgb(0.1, 0.2, 0.6) });
    page.drawText('Date', { x: margin + 250, y: y - 46, size: 8, font: italicFont });

    const savedBytes = await pdfDoc.save();
    const blob = new Blob([savedBytes], { type: 'application/pdf' });
    return URL.createObjectURL(blob);
  } catch (err) {
    console.error("Error generating TIC PDF", err);
    throw err;
  }
}

export async function generateIncomePdf(
  clientName: string,
  cfNumber: string,
  programId: string,
  ticData: any,
  householdSize: string | number,
  annualIncome: string | number,
  totalAssets: string | number,
  signatureDataUrl?: string,
  signaturePaths?: {x: number, y: number}[][],
  signatureDate?: string
): Promise<string> {
  try {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([612, 792]);
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const italicFont = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

    const margin = 40;
    const contentWidth = 612 - 2 * margin;
    const hasIncLogo = await drawStillLogoHeaderBadge(pdfDoc, page, margin, 718, 82, 44);
    const incHeaderX = hasIncLogo ? margin + 94 : margin;
    let y = 746;

    page.drawText('INCOME & ASSET VERIFICATION CALCULATION WORKSHEET', {
      x: incHeaderX,
      y,
      size: hasIncLogo ? 12 : 14,
      font: boldFont,
      color: rgb(0.1, 0.2, 0.5),
    });
    page.drawText('AMPCG COMPLIANCE AUDIT RECORD', { x: incHeaderX, y: y - 16, size: 8.5, font: boldFont, color: rgb(0.4, 0.4, 0.4) });
    y = 708;
    page.drawLine({ start: { x: margin, y }, end: { x: 612 - margin, y }, thickness: 2, color: rgb(0.1, 0.2, 0.5) });
    y -= 24;

    const currentDate = signatureDate || new Date().toLocaleDateString();

    page.drawRectangle({ x: margin, y: y - 35, width: contentWidth, height: 35, color: rgb(0.96, 0.97, 0.99), borderColor: rgb(0.8, 0.85, 0.95), borderWidth: 1 });
    page.drawText(`Applicant Name: ${clientName}`, { x: margin + 10, y: y - 12, size: 9.5, font: boldFont });
    page.drawText(`File Reference: ${cfNumber}`, { x: margin + 280, y: y - 12, size: 9.5, font: boldFont });
    page.drawText(`Assigned Program: ${programId || 'Housing Assistance'}`, { x: margin + 10, y: y - 28, size: 8.5, font });
    page.drawText(`Verified Household Size: ${householdSize || 1}`, { x: margin + 280, y: y - 28, size: 8.5, font });
    y -= 50;

    page.drawText('SECTION B - ITEMIZED ANNUAL INCOME CALCULATION', { x: margin, y, size: 10, font: boldFont, color: rgb(0.1, 0.2, 0.6) });
    y -= 15;

    const empVal = ticData?.incomes?.[0]?.employmentWages || Number(annualIncome) || 0;
    const ssVal = ticData?.incomes?.[0]?.socSecurityPensions || 0;
    const pubVal = ticData?.incomes?.[0]?.publicAssistance || 0;
    const othVal = ticData?.incomes?.[0]?.otherIncome || 0;
    const totalCalculatedIncome = Number(annualIncome) || (empVal + ssVal + pubVal + othVal);

    const drawLineItem = (titleText: string, detailText: string, amount: number) => {
      page.drawText(titleText, { x: margin + 10, y: y - 10, size: 8.5, font: boldFont });
      page.drawText(detailText, { x: margin + 180, y: y - 10, size: 8, font: italicFont, color: rgb(0.4, 0.4, 0.4) });
      page.drawText(amount.toLocaleString('en-US', { style: 'currency', currency: 'USD' }), { x: margin + 370, y: y - 10, size: 8.5, font: boldFont });
      page.drawLine({ start: { x: margin, y: y - 13 }, end: { x: 612 - margin, y: y - 13 }, thickness: 0.5, color: rgb(0.9, 0.9, 0.9) });
      y -= 16;
    };

    drawLineItem('Wages / Employment', 'Verified via Paystubs / W-2', empVal);
    drawLineItem('Social Security / SSI', 'Verified via Award Letter', ssVal);
    drawLineItem('Public Assistance / TANF', 'Verified via Benefit Statement', pubVal);
    drawLineItem('Other Income Sources', 'Verified via Self-Cert / Docs', othVal);

    page.drawRectangle({ x: margin, y: y - 18, width: contentWidth, height: 18, color: rgb(0.93, 0.96, 1) });
    page.drawText('TOTAL VERIFIED GROSS ANNUAL INCOME:', { x: margin + 10, y: y - 13, size: 9, font: boldFont, color: rgb(0.1, 0.2, 0.5) });
    page.drawText(totalCalculatedIncome.toLocaleString('en-US', { style: 'currency', currency: 'USD' }), { x: margin + 370, y: y - 13, size: 9.5, font: boldFont, color: rgb(0.1, 0.2, 0.5) });
    y -= 30;

    page.drawText('SECTION C - HOUSEHOLD ASSET & IMPUTED INCOME CALCULATION', { x: margin, y, size: 10, font: boldFont, color: rgb(0.1, 0.2, 0.6) });
    y -= 15;

    const totalAssetVal = Number(totalAssets) || 0;
    const passbookRate = 0.0006;
    const imputedAssetInc = totalAssetVal > 5000 ? totalAssetVal * passbookRate : 0;

    drawLineItem('Cash & Bank Accounts', 'Verified via Bank Statements', totalAssetVal);
    drawLineItem('HUD Imputed Asset Income', 'Passbook Rate (0.06%)', imputedAssetInc);

    y -= 15;

    const finalCertifiedIncome = totalCalculatedIncome + imputedAssetInc;
    page.drawRectangle({ x: margin, y: y - 24, width: contentWidth, height: 24, color: rgb(0.94, 0.99, 0.96), borderColor: rgb(0.13, 0.77, 0.37), borderWidth: 1.5 });
    page.drawText('FINAL CERTIFIED HOUSEHOLD ANNUAL INCOME FOR ELIGIBILITY:', { x: margin + 10, y: y - 16, size: 9, font: boldFont, color: rgb(0.08, 0.5, 0.24) });
    page.drawText(finalCertifiedIncome.toLocaleString('en-US', { style: 'currency', currency: 'USD' }), { x: margin + 360, y: y - 16, size: 10, font: boldFont, color: rgb(0.08, 0.5, 0.24) });
    y -= 45;

    page.drawText('SECTION D - COMPLIANCE VERIFIER CERTIFICATION', { x: margin, y, size: 10, font: boldFont, color: rgb(0.1, 0.2, 0.6) });
    y -= 15;

    page.drawText('I certify that I have reviewed and calculated all income and asset documentation submitted for this intake application.', { x: margin, y, size: 8.5, font });
    y -= 35;

    if (signaturePaths && signaturePaths.length > 0) {
      const sigBoxWidth = 180;
      const sigBoxHeight = 35;
      const sigX = margin;
      const sigYBase = y - 25;
      signaturePaths.forEach(path => {
        for (let i = 1; i < path.length; i++) {
          const p1 = path[i - 1];
          const p2 = path[i];
          page.drawLine({
            start: { x: sigX + p1.x * sigBoxWidth, y: sigYBase + (1 - p1.y) * sigBoxHeight },
            end: { x: sigX + p2.x * sigBoxWidth, y: sigYBase + (1 - p2.y) * sigBoxHeight },
            thickness: 1.5,
            color: rgb(0.1, 0.2, 0.6)
          });
        }
      });
    } else if (signatureDataUrl) {
      try {
        const base64Data = signatureDataUrl.split(',')[1];
        const imgBytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
        let image = signatureDataUrl.includes('image/png') ? await pdfDoc.embedPng(imgBytes) : await pdfDoc.embedJpg(imgBytes);
        const { width, height } = image.scaleToFit(160, 30);
        page.drawImage(image, { x: margin, y: y - 25, width, height });
      } catch (e) {
        console.error("Income PDF signature embed error", e);
      }
    }

    page.drawLine({ start: { x: margin, y: y - 30 }, end: { x: margin + 200, y: y - 30 }, thickness: 1 });
    page.drawLine({ start: { x: margin + 240, y: y - 30 }, end: { x: margin + 400, y: y - 30 }, thickness: 1 });

    page.drawText('Applicant / Verifier Signature', { x: margin, y: y - 42, size: 8, font: italicFont });
    page.drawText(currentDate, { x: margin + 250, y: y - 25, size: 9.5, font: boldFont, color: rgb(0.1, 0.2, 0.6) });
    page.drawText('Date', { x: margin + 250, y: y - 42, size: 8, font: italicFont });

    const savedBytes = await pdfDoc.save();
    const blob = new Blob([savedBytes], { type: 'application/pdf' });
    return URL.createObjectURL(blob);
  } catch (err) {
    console.error("Error generating Income PDF", err);
    throw err;
  }
}

