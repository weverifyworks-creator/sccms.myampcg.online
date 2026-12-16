import {
  AppState,
  ClientProgramProfile,
  Folder,
  Invoice,
  IRReport,
  LihtcDocument,
  ManagedFile,
  MonthlyCloseArchiveRecord,
  QuickLogEntry,
  SignatureRecord,
  WorkLog,
  CallLog,
} from '../types';

export const MONTHLY_ARCHIVES_ROOT_FOLDER_ID = 'folder-monthly-archives';

export function getYearMonthKey(rawDate?: string | Date | null): string | null {
  if (!rawDate) return null;
  if (rawDate instanceof Date) {
    if (isNaN(rawDate.getTime())) return null;
    const y = rawDate.getFullYear();
    const m = String(rawDate.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }
  const s = String(rawDate).trim();
  if (!s) return null;

  const isoMatch = s.match(/^(\d{4})-(\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}`;
  }

  const usMatch = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (usMatch) {
    return `${usMatch[3]}-${usMatch[1].padStart(2, '0')}`;
  }

  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }

  return null;
}

export function getCurrentCalendarMonthKey(systemDate?: string): string {
  const realKey = getYearMonthKey(new Date()) || '2026-12';
  const sysKey = getYearMonthKey(systemDate);
  if (sysKey && sysKey > realKey) {
    return sysKey;
  }
  return realKey;
}

export function getNextMonthKey(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr) || new Date().getFullYear();
  const m = Number(mStr) || 1;
  if (m >= 12) return `${y + 1}-01`;
  return `${y}-${String(m + 1).padStart(2, '0')}`;
}

export function getPreviousMonthKey(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr) || new Date().getFullYear();
  const m = Number(mStr) || 1;
  if (m <= 1) return `${y - 1}-12`;
  return `${y}-${String(m - 1).padStart(2, '0')}`;
}

export function formatMonthDisplayName(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m || m < 1 || m > 12) return monthKey;
  const d = new Date(Date.UTC(y, m - 1, 15));
  return d.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatMonthFolderName(monthKey: string): string {
  return `${formatMonthDisplayName(monthKey)} (${monthKey})`;
}

export function isCompletedComplianceStatus(status?: string): boolean {
  const s = String(status || '').trim().toLowerCase();
  return (
    s === 'approved' ||
    s === 'compliance approved' ||
    s === 'denied' ||
    s === 'compliance reviewed denied' ||
    s === 'rejected' ||
    s === 'cancelled' ||
    s === 'removed' ||
    s === 'not eligible'
  );
}

export function getDocMonthKey(doc: LihtcDocument): string {
  return (
    doc.archivedMonth ||
    getYearMonthKey(doc.complianceReviewedAt) ||
    getYearMonthKey(doc.submittedToComplianceAt) ||
    getYearMonthKey(doc.uploadDate) ||
    getYearMonthKey(doc.effectiveDate) ||
    getCurrentCalendarMonthKey()
  );
}

export function getProfileMonthKey(profile: ClientProgramProfile): string {
  return (
    profile.archivedMonth ||
    getYearMonthKey(profile.complianceReviewedAt) ||
    getYearMonthKey(profile.submittedToComplianceAt) ||
    getYearMonthKey(profile.submittedAt) ||
    getYearMonthKey(profile.certificationDate) ||
    getCurrentCalendarMonthKey()
  );
}

export function detectPendingAutoCloseMonths(
  state: AppState,
  currentCalendarMonthKey = getCurrentCalendarMonthKey(state.currentSystemDate)
): string[] {
  const closedSet = new Set(
    (state.monthlyCloseArchives || []).map((a) => a.monthKey)
  );
  const candidateMonths = new Set<string>();

  if (
    state.activeComplianceMonth &&
    state.activeComplianceMonth < currentCalendarMonthKey &&
    !closedSet.has(state.activeComplianceMonth)
  ) {
    candidateMonths.add(state.activeComplianceMonth);
  }

  // Scan prior-month unarchived completed compliance docs, profiles, or reports
  for (const doc of state.lihtcDocuments || []) {
    if (doc.archivedMonth) continue;
    const mk = getDocMonthKey(doc);
    if (mk < currentCalendarMonthKey && !closedSet.has(mk)) {
      if (isCompletedComplianceStatus(doc.status) || mk < (state.activeComplianceMonth || currentCalendarMonthKey)) {
        candidateMonths.add(mk);
      }
    }
  }

  for (const p of state.clientProgramProfiles || []) {
    if (p.archivedMonth) continue;
    const mk = getProfileMonthKey(p);
    if (mk < currentCalendarMonthKey && !closedSet.has(mk)) {
      if (isCompletedComplianceStatus(p.status)) {
        candidateMonths.add(mk);
      }
    }
  }

  const checkDatedItems = <T extends { archivedMonth?: string }>(
    items: T[],
    getDate: (item: T) => string | undefined
  ) => {
    for (const item of items || []) {
      if (item.archivedMonth) continue;
      const mk = getYearMonthKey(getDate(item));
      if (mk && mk < currentCalendarMonthKey && !closedSet.has(mk)) {
        candidateMonths.add(mk);
      }
    }
  };

  checkDatedItems(state.invoices || [], (i) => i.date);
  checkDatedItems(state.workLogs || [], (w) => w.timestamp);
  checkDatedItems(state.quickLogs || [], (q) => q.timestamp);
  checkDatedItems(state.irReports || [], (r) => r.reportDate || r.incidentDate);
  checkDatedItems(state.signatureRecords || [], (s) => s.timestamp);
  checkDatedItems(state.callLogs || [], (c) => c.timestamp);

  return Array.from(candidateMonths).sort();
}

async function loadLogoImage(): Promise<HTMLImageElement | null> {
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const loaded = await new Promise<HTMLImageElement | null>((resolve) => {
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = '/amp_compliance_cms_logo.png';
    });
    return loaded;
  } catch {
    return null;
  }
}

async function createReportPdfFile(params: {
  id: string;
  filename: string;
  parentId: string;
  title: string;
  subtitle: string;
  kpis: Array<{ label: string; value: string }>;
  sections: Array<{
    heading: string;
    columns: string[];
    rows: string[][];
    emptyMessage?: string;
  }>;
}): Promise<ManagedFile> {
  const jspdfGlobal = (window as any).jspdf;
  const nowIso = new Date().toISOString();

  if (!jspdfGlobal?.jsPDF) {
    const fallbackLines = [
      params.title,
      params.subtitle,
      '',
      ...params.kpis.map((k) => `${k.label}: ${k.value}`),
      '',
      ...params.sections.flatMap((s) => [
        `=== ${s.heading} ===`,
        s.columns.join(' | '),
        ...(s.rows.length > 0 ? s.rows.map((r) => r.join(' | ')) : [s.emptyMessage || 'None']),
        '',
      ]),
    ].join('\n');
    const b64 = btoa(unescape(encodeURIComponent(fallbackLines)));
    const content = `data:text/plain;base64,${b64}`;
    return {
      id: params.id,
      name: params.filename.replace(/\.pdf$/i, '.txt'),
      type: 'text/plain',
      size: fallbackLines.length,
      parentId: params.parentId,
      uploadDate: nowIso,
      content,
    };
  }

  const { jsPDF } = jspdfGlobal;
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  let y = 36;

  const logoImg = await loadLogoImage();
  if (logoImg) {
    try {
      const ratio = logoImg.width ? logoImg.height / logoImg.width : 0.35;
      const logoW = 135;
      const logoH = Math.min(50, logoW * ratio);
      pdf.addImage(logoImg, 'PNG', 36, y, logoW, logoH);
      y += logoH + 10;
    } catch {
      // ignore
    }
  }

  // Title banner
  pdf.setFillColor(15, 23, 42);
  pdf.rect(36, y, pageWidth - 72, 44, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13);
  pdf.text(params.title, 48, y + 18);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(203, 213, 225);
  pdf.text(params.subtitle, 48, y + 34);
  y += 56;

  // KPI strip
  if (params.kpis.length > 0) {
    const colW = (pageWidth - 72) / Math.min(params.kpis.length, 4);
    const chunked: Array<typeof params.kpis> = [];
    for (let i = 0; i < params.kpis.length; i += 4) {
      chunked.push(params.kpis.slice(i, i + 4));
    }
    for (const row of chunked) {
      row.forEach((kpi, idx) => {
        const x = 36 + idx * colW;
        pdf.setFillColor(248, 250, 252);
        pdf.setDrawColor(203, 213, 225);
        pdf.rect(x, y, colW - 4, 38, 'FD');
        pdf.setTextColor(100, 116, 139);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(7.5);
        pdf.text(kpi.label.toUpperCase(), x + 8, y + 13);
        pdf.setTextColor(15, 23, 42);
        pdf.setFontSize(12);
        pdf.text(kpi.value, x + 8, y + 29);
      });
      y += 46;
    }
  }

  for (const section of params.sections) {
    if (y > pageHeight - 100) {
      pdf.addPage();
      y = 42;
    }

    pdf.setFillColor(241, 245, 249);
    pdf.rect(36, y, pageWidth - 72, 20, 'F');
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    pdf.text(section.heading, 44, y + 14);
    y += 26;

    if (section.rows.length === 0) {
      pdf.setFont('helvetica', 'italic');
      pdf.setFontSize(9);
      pdf.setTextColor(100, 116, 139);
      pdf.text(section.emptyMessage || 'No records for this section in period.', 44, y + 4);
      y += 22;
      continue;
    }

    const usableW = pageWidth - 72;
    const colW = usableW / section.columns.length;

    // Header row
    pdf.setFillColor(30, 41, 59);
    pdf.rect(36, y, usableW, 18, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7.5);
    section.columns.forEach((col, cIdx) => {
      const txt = col.slice(0, 26);
      pdf.text(txt, 40 + cIdx * colW, y + 12);
    });
    y += 20;

    for (let rIdx = 0; rIdx < section.rows.length; rIdx++) {
      const row = section.rows[rIdx];
      const wrappedCells = row.map((cell) =>
        pdf.splitTextToSize((cell || '—').trim() || '—', colW - 8)
      );
      const maxLines = Math.max(1, ...wrappedCells.map((w) => w.length));
      const rowH = Math.max(16, maxLines * 10 + 6);

      if (y + rowH > pageHeight - 40) {
        pdf.addPage();
        y = 42;
        pdf.setFillColor(30, 41, 59);
        pdf.rect(36, y, usableW, 18, 'F');
        pdf.setTextColor(255, 255, 255);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(7.5);
        section.columns.forEach((col, cIdx) => {
          pdf.text(col.slice(0, 26), 40 + cIdx * colW, y + 12);
        });
        y += 20;
      }

      if (rIdx % 2 === 0) {
        pdf.setFillColor(248, 250, 252);
        pdf.rect(36, y, usableW, rowH, 'F');
      }

      pdf.setTextColor(15, 23, 42);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(7.5);
      wrappedCells.forEach((lines, cIdx) => {
        pdf.text(lines.slice(0, 4), 40 + cIdx * colW, y + 11);
      });

      pdf.setDrawColor(226, 232, 240);
      pdf.line(36, y + rowH, pageWidth - 36, y + rowH);
      y += rowH;
    }

    y += 14;
  }

  const dataUri = pdf.output('datauristring');
  return {
    id: params.id,
    name: params.filename,
    type: 'application/pdf',
    size: dataUri.length,
    parentId: params.parentId,
    uploadDate: nowIso,
    content: dataUri,
  };
}

export interface CompileMonthlyCloseResult {
  nextState: AppState;
  archiveRecord: MonthlyCloseArchiveRecord;
  monthFolder: Folder;
  generatedFiles: ManagedFile[];
}

export async function compileAndArchiveMonth(params: {
  state: AppState;
  targetMonthKey: string;
  nextActiveMonthKey: string;
  closedBy: string;
  trigger: 'auto' | 'manual';
  customSummary?: string;
}): Promise<CompileMonthlyCloseResult> {
  const { state, targetMonthKey, nextActiveMonthKey, closedBy, trigger, customSummary } = params;
  const nowIso = new Date().toISOString();
  const monthLabel = formatMonthDisplayName(targetMonthKey);
  const monthFolderName = formatMonthFolderName(targetMonthKey);

  // 1. Ensure Monthly Report Archives root folder & month subfolder exist inside File Manager
  const nextFolders = [...(state.folders || [])];
  const opsFolder = nextFolders.find(
    (f) => f.name === 'AMPCGLLP Operations' && f.parentId === null
  );

  let archivesRoot = nextFolders.find(
    (f) => f.id === MONTHLY_ARCHIVES_ROOT_FOLDER_ID || f.name === 'Monthly Report Archives'
  );
  if (!archivesRoot) {
    archivesRoot = {
      id: MONTHLY_ARCHIVES_ROOT_FOLDER_ID,
      name: 'Monthly Report Archives',
      parentId: opsFolder ? opsFolder.id : null,
    };
    nextFolders.push(archivesRoot);
  }

  const monthFolderId = `folder-month-${targetMonthKey}`;
  let monthFolder = nextFolders.find(
    (f) =>
      f.id === monthFolderId ||
      (f.parentId === archivesRoot!.id && f.name === monthFolderName)
  );
  if (!monthFolder) {
    monthFolder = {
      id: monthFolderId,
      name: monthFolderName,
      parentId: archivesRoot.id,
    };
    nextFolders.push(monthFolder);
  }

  // 2. Partition compliance packets: Completed (Approved/Denied) get archived into targetMonthKey,
  //    while active in-progress packets (Pending Review, Awaiting Corrections, Compliance Review, etc.)
  //    stay unarchived and active for the new month.
  let approvedCount = 0;
  let deniedCount = 0;
  let correctionsCount = 0;
  let pendingCount = 0;
  let archivedComplianceTotal = 0;
  let activeCarriedForward = 0;

  const archivedDocsForReport: LihtcDocument[] = [];
  const nextLihtcDocuments: LihtcDocument[] = (state.lihtcDocuments || []).map((doc) => {
    const docMk = getDocMonthKey(doc);
    const alreadyArchived = Boolean(doc.archivedMonth);
    const isCompleted = isCompletedComplianceStatus(doc.status);

    if (alreadyArchived) {
      if (doc.archivedMonth === targetMonthKey) {
        archivedDocsForReport.push(doc);
      }
      return doc;
    }

    if (doc.status === 'Approved') approvedCount++;
    else if (doc.status === 'Denied') deniedCount++;
    else if (doc.status === 'Awaiting Corrections') correctionsCount++;
    else pendingCount++;

    if (isCompleted && (trigger === 'manual' || docMk <= targetMonthKey)) {
      archivedComplianceTotal++;
      const archivedDoc: LihtcDocument = {
        ...doc,
        archivedMonth: targetMonthKey,
        archivedAt: nowIso,
        archiveFolderId: monthFolder!.id,
      };
      archivedDocsForReport.push(archivedDoc);
      return archivedDoc;
    }

    activeCarriedForward++;
    archivedDocsForReport.push(doc);
    return doc;
  });

  const archivedProfilesForReport: ClientProgramProfile[] = [];
  const nextClientProfiles: ClientProgramProfile[] = (state.clientProgramProfiles || []).map((prof) => {
    const profMk = getProfileMonthKey(prof);
    if (prof.archivedMonth) {
      if (prof.archivedMonth === targetMonthKey) archivedProfilesForReport.push(prof);
      return prof;
    }

    const completed = isCompletedComplianceStatus(prof.status);
    if (completed && (trigger === 'manual' || profMk <= targetMonthKey)) {
      const hasLinkedDoc = nextLihtcDocuments.some(
        (d) =>
          (prof.clientFileNumber && d.data?.clientFileNumber === prof.clientFileNumber) ||
          (prof.documents?.ticId && d.fileId === prof.documents.ticId)
      );
      if (!hasLinkedDoc) {
        if (prof.status === 'Approved' || prof.status === 'Eligible') approvedCount++;
        else if (prof.status === 'Denied' || prof.status === 'Cancelled' || prof.status === 'Removed' || prof.status === 'Not Eligible') deniedCount++;
        archivedComplianceTotal++;
      }
      const archivedProf: ClientProgramProfile = {
        ...prof,
        archivedMonth: targetMonthKey,
        archivedAt: nowIso,
        archiveFolderId: monthFolder!.id,
      };
      archivedProfilesForReport.push(archivedProf);
      return archivedProf;
    }

    archivedProfilesForReport.push(prof);
    return prof;
  });

  // 3. Archive operational reports for targetMonthKey
  let archivedReportsCount = 0;

  const archivedInvoicesForReport: Invoice[] = [];
  const nextInvoices: Invoice[] = (state.invoices || []).map((inv) => {
    if (inv.archivedMonth) {
      if (inv.archivedMonth === targetMonthKey) archivedInvoicesForReport.push(inv);
      return inv;
    }
    const mk = getYearMonthKey(inv.date) || targetMonthKey;
    if (trigger === 'manual' || mk <= targetMonthKey) {
      archivedReportsCount++;
      const updated = {
        ...inv,
        archivedMonth: targetMonthKey,
        archivedAt: nowIso,
        archiveFolderId: monthFolder!.id,
      };
      archivedInvoicesForReport.push(updated);
      return updated;
    }
    return inv;
  });

  const archivedWorkLogsForReport: WorkLog[] = [];
  const nextWorkLogs: WorkLog[] = (state.workLogs || []).map((w) => {
    if (w.archivedMonth) {
      if (w.archivedMonth === targetMonthKey) archivedWorkLogsForReport.push(w);
      return w;
    }
    const mk = getYearMonthKey(w.timestamp) || targetMonthKey;
    if (trigger === 'manual' || mk <= targetMonthKey) {
      archivedReportsCount++;
      const updated = { ...w, archivedMonth: targetMonthKey, archivedAt: nowIso };
      archivedWorkLogsForReport.push(updated);
      return updated;
    }
    return w;
  });

  const archivedQuickLogsForReport: QuickLogEntry[] = [];
  const nextQuickLogs: QuickLogEntry[] = (state.quickLogs || []).map((q) => {
    if (q.archivedMonth) {
      if (q.archivedMonth === targetMonthKey) archivedQuickLogsForReport.push(q);
      return q;
    }
    const mk = getYearMonthKey(q.timestamp) || targetMonthKey;
    if (trigger === 'manual' || mk <= targetMonthKey) {
      archivedReportsCount++;
      const updated = { ...q, archivedMonth: targetMonthKey, archivedAt: nowIso };
      archivedQuickLogsForReport.push(updated);
      return updated;
    }
    return q;
  });

  const archivedIrForReport: IRReport[] = [];
  const nextIrReports: IRReport[] = (state.irReports || []).map((r) => {
    if (r.archivedMonth) {
      if (r.archivedMonth === targetMonthKey) archivedIrForReport.push(r);
      return r;
    }
    const mk = getYearMonthKey(r.reportDate || r.incidentDate) || targetMonthKey;
    if (trigger === 'manual' || mk <= targetMonthKey) {
      archivedReportsCount++;
      const updated = { ...r, archivedMonth: targetMonthKey, archivedAt: nowIso };
      archivedIrForReport.push(updated);
      return updated;
    }
    return r;
  });

  const archivedSignaturesForReport: SignatureRecord[] = [];
  const nextSignatureRecords: SignatureRecord[] = (state.signatureRecords || []).map((s) => {
    if (s.archivedMonth) {
      if (s.archivedMonth === targetMonthKey) archivedSignaturesForReport.push(s);
      return s;
    }
    const mk = getYearMonthKey(s.timestamp) || targetMonthKey;
    if (trigger === 'manual' || mk <= targetMonthKey) {
      archivedReportsCount++;
      const updated = { ...s, archivedMonth: targetMonthKey, archivedAt: nowIso };
      archivedSignaturesForReport.push(updated);
      return updated;
    }
    return s;
  });

  const archivedCallLogsForReport: CallLog[] = [];
  const nextCallLogs: CallLog[] = (state.callLogs || []).map((c) => {
    if (c.archivedMonth) {
      if (c.archivedMonth === targetMonthKey) archivedCallLogsForReport.push(c);
      return c;
    }
    const mk = getYearMonthKey(c.timestamp) || targetMonthKey;
    if (trigger === 'manual' || mk <= targetMonthKey) {
      archivedReportsCount++;
      const updated = { ...c, archivedMonth: targetMonthKey, archivedAt: nowIso };
      archivedCallLogsForReport.push(updated);
      return updated;
    }
    return c;
  });

  // 4. Move associated ManagedFiles of newly archived completed compliance docs into Month Folder (optional copy reference stays linked)
  const propMap = (state.lihtcProperties || []).reduce<Record<string, string>>((acc, p) => {
    acc[p.id] = p.name;
    return acc;
  }, {});

  // 5. Generate PDF Reports saved directly in the Month Folder inside File Manager
  const masterFileId = `file-mcr-master-${targetMonthKey}`;
  const complianceArchiveFileId = `file-mcr-compliance-${targetMonthKey}`;
  const reportsArchiveFileId = `file-mcr-reports-${targetMonthKey}`;

  const complianceRows = archivedDocsForReport.map((d) => [
    d.data?.clientFileNumber || `DOC-${d.id.slice(-5)}`,
    d.lastName || d.formData?.householdMembers?.[0]?.lastName || 'Household',
    propMap[d.propertyId] || d.formData?.propertyName || 'Program Unit',
    d.unitId || d.formData?.unitNumber || 'N/A',
    d.status === 'Approved'
      ? 'Approved (Archived)'
      : d.status === 'Denied'
      ? 'Denied (Archived)'
      : d.status === 'Awaiting Corrections'
      ? 'Needs Corrections (Active)'
      : `${d.status} (Active)`,
    d.complianceReviewedBy || d.submittedByUserName || 'Staff',
  ]);

  archivedProfilesForReport.forEach((p) => {
    const alreadyInDocs = archivedDocsForReport.some(
      (d) =>
        (p.clientFileNumber && d.data?.clientFileNumber === p.clientFileNumber) ||
        (p.documents?.ticId && d.fileId === p.documents.ticId)
    );
    if (!alreadyInDocs) {
      complianceRows.push([
        p.clientFileNumber || p.id.slice(-6),
        p.clientName || 'Applicant',
        p.programName || 'Assistance Program',
        p.ticData?.unitNumber || 'N/A',
        isCompletedComplianceStatus(p.status)
          ? `${p.status} (Archived)`
          : `${p.status} (Active)`,
        p.complianceReviewedBy || p.reviewedByAgentName || 'Staff',
      ]);
    }
  });

  const invoiceRows = archivedInvoicesForReport.map((inv) => [
    inv.id,
    inv.client,
    inv.date ? new Date(inv.date).toLocaleDateString() : targetMonthKey,
    `$${(inv.total || 0).toFixed(2)}`,
    inv.status,
  ]);

  const workLogRows = [
    ...archivedWorkLogsForReport.map((w) => [
      new Date(w.timestamp).toLocaleDateString(),
      w.time || 'Logged',
      w.task,
      'Work Log',
    ]),
    ...archivedQuickLogsForReport.map((q) => [
      new Date(q.timestamp).toLocaleDateString(),
      q.userName,
      q.note,
      'Quick Log',
    ]),
  ];

  const irRows = archivedIrForReport.map((r) => [
    r.id,
    r.incidentDate || r.reportDate,
    r.submittedBy,
    r.subject,
    r.details.slice(0, 80),
  ]);

  const sigRows = archivedSignaturesForReport.map((s) => [
    new Date(s.timestamp).toLocaleDateString(),
    s.clientName,
    s.clientEmail,
    s.policyName,
  ]);

  const masterSummaryText =
    customSummary?.trim() ||
    `Automated ${trigger === 'auto' ? 'end-of-month rollover' : 'manual monthly close'} compilation for ${monthLabel}. Archived ${archivedComplianceTotal} completed compliance packet(s) (${approvedCount} Approved, ${deniedCount} Denied) and ${archivedReportsCount} operational report records. Carried forward ${activeCarriedForward} active compliance packet(s) into ${formatMonthDisplayName(nextActiveMonthKey)}.`;

  const masterPdf = await createReportPdfFile({
    id: masterFileId,
    filename: `Monthly-Master-Compilation-${targetMonthKey}.pdf`,
    parentId: monthFolder.id,
    title: `AMPCG MONTHLY COMPILATION & CLOSE REPORT — ${monthLabel.toUpperCase()}`,
    subtitle: `Closed ${new Date(nowIso).toLocaleString()} | Trigger: ${trigger.toUpperCase()} | Prepared by: ${closedBy}`,
    kpis: [
      { label: 'Archived Approved', value: String(approvedCount) },
      { label: 'Archived Denied', value: String(deniedCount) },
      { label: 'Active Carried Forward', value: String(activeCarriedForward) },
      { label: 'Archived Reports', value: String(archivedReportsCount) },
    ],
    sections: [
      {
        heading: 'Executive Closeout Summary',
        columns: ['Period', 'Archive Folder', 'Next Active Month', 'Compilation Summary'],
        rows: [[monthLabel, monthFolderName, formatMonthDisplayName(nextActiveMonthKey), masterSummaryText]],
      },
      {
        heading: `Compliance Packets Registry (${complianceRows.length})`,
        columns: ['File #', 'Client / Household', 'Property / Program', 'Unit', 'Disposition', 'Reviewer / Agent'],
        rows: complianceRows,
        emptyMessage: 'No compliance packets recorded for this period.',
      },
      {
        heading: `Archived Invoices (${invoiceRows.length})`,
        columns: ['Invoice ID', 'Client', 'Date', 'Total', 'Status'],
        rows: invoiceRows,
        emptyMessage: 'No invoices archived for this period.',
      },
      {
        heading: `Incident Reports (${irRows.length})`,
        columns: ['Report ID', 'Incident Date', 'Submitted By', 'Subject', 'Details'],
        rows: irRows,
        emptyMessage: 'No incident reports archived for this period.',
      },
    ],
  });

  const compliancePdf = await createReportPdfFile({
    id: complianceArchiveFileId,
    filename: `Compliance-Packets-Archive-${targetMonthKey}.pdf`,
    parentId: monthFolder.id,
    title: `COMPLIANCE PACKETS ARCHIVE — ${monthLabel.toUpperCase()}`,
    subtitle: `Approved: ${approvedCount} | Denied: ${deniedCount} | Corrections: ${correctionsCount} | Active Carried Forward: ${activeCarriedForward}`,
    kpis: [
      { label: 'Approved', value: String(approvedCount) },
      { label: 'Denied', value: String(deniedCount) },
      { label: 'Needs Corrections', value: String(correctionsCount) },
      { label: 'Pending Active', value: String(pendingCount) },
    ],
    sections: [
      {
        heading: 'All Compliance Packets Recorded in Period',
        columns: ['File #', 'Client / Household', 'Property / Program', 'Unit', 'Disposition', 'Reviewer / Agent'],
        rows: complianceRows,
        emptyMessage: 'No compliance packets recorded for this period.',
      },
    ],
  });

  const operationsPdf = await createReportPdfFile({
    id: reportsArchiveFileId,
    filename: `Operations-Reports-Archive-${targetMonthKey}.pdf`,
    parentId: monthFolder.id,
    title: `OPERATIONAL REPORTS ARCHIVE — ${monthLabel.toUpperCase()}`,
    subtitle: `Invoices, Work Logs, Call Logs, IR Reports, and Directives & Signatures`,
    kpis: [
      { label: 'Invoices', value: String(invoiceRows.length) },
      { label: 'Work & Quick Logs', value: String(workLogRows.length) },
      { label: 'IR Reports', value: String(irRows.length) },
      { label: 'Signatures', value: String(sigRows.length) },
    ],
    sections: [
      {
        heading: `Invoices (${invoiceRows.length})`,
        columns: ['Invoice ID', 'Client', 'Date', 'Total', 'Status'],
        rows: invoiceRows,
      },
      {
        heading: `Work Logs & Check-Ins (${workLogRows.length})`,
        columns: ['Date', 'Duration / User', 'Task / Note', 'Source'],
        rows: workLogRows,
      },
      {
        heading: `Captured Policy & Directive Signatures (${sigRows.length})`,
        columns: ['Date', 'Client Name', 'Client Email', 'Policy / Document'],
        rows: sigRows,
      },
      {
        heading: `IR Incident Reports (${irRows.length})`,
        columns: ['Report ID', 'Incident Date', 'Submitted By', 'Subject', 'Details'],
        rows: irRows,
      },
    ],
  });

  const generatedFiles = [masterPdf, compliancePdf, operationsPdf];
  const generatedIds = new Set(generatedFiles.map((f) => f.id));

  // Move managed PDFs belonging strictly to archived completed compliance docs into the Month Folder?
  // Note: keeping them searchable in managedFiles while copying/preserving IDs ensures existing references remain intact.
  const nextManagedFiles: ManagedFile[] = [
    ...generatedFiles,
    ...(state.managedFiles || []).filter((f) => !generatedIds.has(f.id)),
  ];

  const archiveRecord: MonthlyCloseArchiveRecord = {
    id: `close-${targetMonthKey}-${Date.now()}`,
    monthKey: targetMonthKey,
    monthLabel,
    closedAt: nowIso,
    closedBy,
    trigger,
    folderId: monthFolder.id,
    folderName: monthFolder.name,
    masterReportFileId: masterPdf.id,
    complianceArchiveFileId: compliancePdf.id,
    reportsArchiveFileId: operationsPdf.id,
    counts: {
      activeCarriedForward,
      archivedComplianceTotal,
      approvedCount,
      deniedCount,
      correctionsCount,
      pendingCount,
      archivedReportsCount,
    },
    summary: masterSummaryText,
  };

  const existingArchives = (state.monthlyCloseArchives || []).filter(
    (a) => a.monthKey !== targetMonthKey
  );

  const nextState: AppState = {
    ...state,
    folders: nextFolders,
    managedFiles: nextManagedFiles,
    lihtcDocuments: nextLihtcDocuments,
    clientProgramProfiles: nextClientProfiles,
    invoices: nextInvoices,
    workLogs: nextWorkLogs,
    quickLogs: nextQuickLogs,
    irReports: nextIrReports,
    signatureRecords: nextSignatureRecords,
    callLogs: nextCallLogs,
    activeComplianceMonth: nextActiveMonthKey,
    lastMonthlyClosePeriod: targetMonthKey,
    monthlyCloseArchives: [archiveRecord, ...existingArchives],
  };

  return {
    nextState,
    archiveRecord,
    monthFolder,
    generatedFiles,
  };
}
