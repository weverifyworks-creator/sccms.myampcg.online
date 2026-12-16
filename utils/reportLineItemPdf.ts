import { AppState, ManagedFile } from '../types';

export interface LineItemPdfInput {
  fileId?: string;
  refId?: string;
  worksheetTitle: string;
  headers: string[];
  cells: string[];
  state: AppState;
}

function resolveDirectPortalFile(fileId: string, state: AppState): ManagedFile | undefined {
  if (!fileId) return undefined;
  const mf = (state.managedFiles || []).find((f) => f.id === fileId);
  if (mf && mf.content && mf.content !== '__IDB__') return mf;

  for (const profile of state.clientProgramProfiles || []) {
    const att = (profile.generatedAttachments || []).find((a) => a.id === fileId);
    if (att?.content) {
      return {
        id: att.id,
        name: att.filename || att.title || 'Compliance_Document.pdf',
        type: att.mimeType || 'application/pdf',
        size: att.size || 0,
        parentId: null,
        uploadDate: att.uploadDate || new Date().toISOString(),
        content: att.content,
      };
    }
  }

  // Resolve embedded IR report attachment when fileId matches ir-<id>
  if (fileId.startsWith('ir-att-')) {
    const irId = fileId.replace(/^ir-att-/, '');
    const report = (state.irReports || []).find((r) => r.id === irId);
    if (report?.attachment?.content) {
      return {
        id: fileId,
        name: report.attachment.name || `IR_Attachment_${irId}.pdf`,
        type: report.attachment.content.startsWith('data:image/')
          ? 'image/png'
          : 'application/pdf',
        size: report.attachment.content.length,
        parentId: null,
        uploadDate: report.reportDate,
        content: report.attachment.content,
      };
    }
  }

  // Resolve signature record image/PDF if prefixed
  if (fileId.startsWith('sig-img-')) {
    const sigId = fileId.replace(/^sig-img-/, '');
    const rec = (state.signatureRecords || []).find((s) => s.id === sigId);
    if (rec?.signature) {
      return {
        id: fileId,
        name: `Signature_${rec.clientName.replace(/\s+/g, '_')}.png`,
        type: 'image/png',
        size: rec.signature.length,
        parentId: null,
        uploadDate: rec.timestamp,
        content: rec.signature,
      };
    }
  }

  return undefined;
}

export async function resolveOrBuildLineItemFile({
  fileId,
  refId,
  worksheetTitle,
  headers,
  cells,
  state,
}: LineItemPdfInput): Promise<ManagedFile | null> {
  const cleanFileId = (fileId || '').trim();
  const cleanRefId = (refId || '').trim();

  if (cleanFileId) {
    const direct = resolveDirectPortalFile(cleanFileId, state);
    if (direct) return direct;
  }

  // Try resolving matching client profile combined packet or TIC document if refId matches
  if (cleanRefId) {
    const matchedProfile = (state.clientProgramProfiles || []).find(
      (p) => p.clientFileNumber === cleanRefId || p.id === cleanRefId
    );
    if (matchedProfile) {
      const candidateId =
        matchedProfile.combinedPacketFileId ||
        matchedProfile.documents?.ticId ||
        matchedProfile.documents?.applicationId;
      if (candidateId) {
        const found = resolveDirectPortalFile(candidateId, state);
        if (found) return found;
      }
    }
  }

  // Build a crisp branded PDF attachment on demand for ANY line item in any report worksheet
  const jspdfGlobal = (window as any).jspdf;
  if (!jspdfGlobal?.jsPDF) {
    return null;
  }

  const { jsPDF } = jspdfGlobal;
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  let y = 42;

  // Attempt to embed portal header logo
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve) => {
      img.onload = () => {
        try {
          const ratio = img.width ? img.height / img.width : 0.35;
          const logoW = 140;
          const logoH = Math.min(54, logoW * ratio);
          pdf.addImage(img, 'PNG', 40, y, logoW, logoH);
          y += logoH + 14;
        } catch {
          // ignore logo embedding issues
        }
        resolve();
      };
      img.onerror = () => resolve();
      img.src = '/amp_compliance_cms_logo.png';
    });
  } catch {
    // ignore
  }

  pdf.setFillColor(15, 23, 42);
  pdf.rect(40, y, pageWidth - 80, 34, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(12);
  pdf.text(`AMPCG PORTAL WORKSHEET RECORD — ${worksheetTitle.toUpperCase()}`, 52, y + 21);
  y += 48;

  pdf.setTextColor(71, 85, 105);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.text(`Generated: ${new Date().toLocaleString()} | Record Ref: ${cleanRefId || cleanFileId || 'Line Item'}`, 40, y);
  y += 18;

  pdf.setDrawColor(203, 213, 225);
  pdf.line(40, y, pageWidth - 40, y);
  y += 18;

  for (let i = 0; i < headers.length; i++) {
    const label = headers[i] || `Field ${i + 1}`;
    const value = (cells[i] || '—').trim() || '—';

    if (y > pageHeight - 90) {
      pdf.addPage();
      y = 48;
    }

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.setTextColor(30, 41, 59);
    pdf.text(`${label}:`, 42, y);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9.5);
    pdf.setTextColor(15, 23, 42);
    const wrapped = pdf.splitTextToSize(value, pageWidth - 220);
    pdf.text(wrapped, 185, y);

    const rowHeight = Math.max(18, wrapped.length * 12 + 6);
    y += rowHeight;
    pdf.setDrawColor(241, 245, 249);
    pdf.line(40, y - 4, pageWidth - 40, y - 4);
  }

  // Embed signature image at bottom if this is a signature record
  if (cleanFileId.startsWith('sig-img-') || cleanRefId.startsWith('SIG-')) {
    const sigId = cleanFileId.replace(/^sig-img-/, '') || cleanRefId;
    const rec = (state.signatureRecords || []).find(
      (s) => s.id === sigId || `SIG-${s.id}` === cleanRefId
    );
    if (rec?.signature?.startsWith('data:image/')) {
      if (y > pageHeight - 130) {
        pdf.addPage();
        y = 48;
      }
      y += 12;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9.5);
      pdf.text('Captured Signature Image:', 42, y);
      y += 8;
      try {
        pdf.addImage(rec.signature, 'PNG', 42, y, 220, 70);
      } catch {
        // ignore bad image data
      }
    }
  }

  const dataUri = pdf.output('datauristring');
  const safeSlug = (cleanRefId || cleanFileId || worksheetTitle)
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .slice(0, 48);

  return {
    id: cleanFileId || `report-pdf-${safeSlug}-${Date.now()}`,
    name: `${safeSlug}.pdf`,
    type: 'application/pdf',
    size: dataUri.length,
    parentId: null,
    uploadDate: new Date().toISOString(),
    content: dataUri,
  };
}
