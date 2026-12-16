import * as XLSX from 'xlsx';
import {
  AppState,
  ClientProgramProfile,
  CustomComplianceChecklistTemplate,
  GeneratedAttachmentDoc,
  IRReport,
  LihtcDocument,
  LihtcDocumentStatus,
  LihtcTicFormData,
} from '../types';
import { getMemoryBlob } from './blobStore';

/**
 * =================================================================================
 * GOOGLE SHEETS INTEGRATION (Apps Script Bridge, Shared Sheet Reader, Service Account API & XLSX)
 * Zero Firebase / Zero Browser OAuth Verification Blocking
 * =================================================================================
 */

export type SheetsConnectionMode = 'apps-script' | 'service-account' | 'public-read';

export class SheetsApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'SheetsApiError';
    this.status = status;
  }
}

export interface SheetTabInfo {
  sheetId: number;
  title: string;
  index: number;
  rowCount: number;
  columnCount: number;
}

export interface SpreadsheetMetadata {
  spreadsheetId: string;
  spreadsheetUrl: string;
  title: string;
  sheets: SheetTabInfo[];
}

export interface SheetsBackendStatus {
  serviceAccountConfigured: boolean;
  serviceAccountEmail: string | null;
  envAppsScriptConfigured?: boolean;
  linkedSheetId?: string | null;
  linkedSheetTitle?: string | null;
  publicBaseUrl?: string | null;
}

export interface SheetsRequestContext {
  mode: SheetsConnectionMode | 'embedded';
  endpointUrl?: string;
}

export function createPortalWorkbookMetadata(
  title = 'AMP SCCMS & Portal Data Management Workbook',
  spreadsheetId = 'portal-embedded-workbook'
): SpreadsheetMetadata {
  return {
    spreadsheetId,
    spreadsheetUrl: '',
    title,
    sheets: PORTAL_DATASET_META.map((meta, idx) => ({
      sheetId: idx + 1,
      title: meta.defaultTabTitle,
      index: idx,
      rowCount: 100,
      columnCount: 14,
    })),
  };
}

export const COMPLIANCE_REVIEW_SPREADSHEET_ID =
  '1IWN9IIEU551MfVIxL6EpkfpwTmAzJrlx01jLk9t2LAE';
export const COMPLIANCE_REVIEW_SPREADSHEET_GID = '0';
export const COMPLIANCE_REVIEW_SPREADSHEET_URL =
  'https://docs.google.com/spreadsheets/d/1IWN9IIEU551MfVIxL6EpkfpwTmAzJrlx01jLk9t2LAE/edit?gid=0#gid=0';
export const COMPLIANCE_REVIEW_SPREADSHEET_EMBED_URL =
  'https://docs.google.com/spreadsheets/d/1IWN9IIEU551MfVIxL6EpkfpwTmAzJrlx01jLk9t2LAE/edit?gid=0&rm=minimal';

export function parseSpreadsheetId(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) {
    return match[1];
  }
  return trimmed.replace(/[^a-zA-Z0-9-_]/g, '');
}

export function extractSpreadsheetGid(input: string): string {
  const match = String(input || '').match(/[?&#]gid=(\d+)/i);
  return match && match[1] ? match[1] : '';
}

export function normalizeComplianceReviewSheetRows(rows: string[][]): string[][] {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const headerIdx = rows.findIndex((r) =>
    r.some((cell) => {
      const val = String(cell || '').trim().toLowerCase();
      return (
        val === 'client id code' ||
        val === 'client file #' ||
        val === 'client file number'
      );
    })
  );
  const sliced = headerIdx >= 0 ? rows.slice(headerIdx) : rows.filter((r) => r.some((c) => String(c || '').trim() !== ''));
  if (sliced.length === 0) return [];

  const maxCols = sliced.reduce((m, r) => Math.max(m, r.length), 0);
  const nonEmptyColIndices: number[] = [];
  for (let c = 0; c < maxCols; c++) {
    const hasVal = sliced.some((r) => String(r[c] || '').trim() !== '');
    if (hasVal) nonEmptyColIndices.push(c);
  }
  if (nonEmptyColIndices.length === 0) return [];

  return sliced.map((r) => nonEmptyColIndices.map((c) => String(r[c] ?? '').trim()));
}

export function extractPacketFileIdFromUrl(rawUrl: string): string {
  const s = String(rawUrl || '').trim();
  if (!s) return '';
  const cachedMatch = s.match(/\/api\/sheets\/packet-pdf\/([^/?#]+)/i);
  if (cachedMatch && cachedMatch[1]) {
    try {
      return decodeURIComponent(cachedMatch[1]);
    } catch {
      return cachedMatch[1];
    }
  }
  const publicMatch = s.match(/\/api\/public\/tic-applications\/([^/?#]+)\/packet\.pdf/i);
  if (publicMatch && publicMatch[1]) {
    try {
      return decodeURIComponent(publicMatch[1]);
    } catch {
      return publicMatch[1];
    }
  }
  return '';
}

export function parseSpreadsheetHyperlink(rawValue: string): {
  displayText: string;
  url: string;
  fileId: string;
} {
  const trimmed = String(rawValue || '').trim();
  if (!trimmed) return { displayText: '', url: '', fileId: '' };

  const formulaMatch = trimmed.match(/^=HYPERLINK\(\s*"((?:[^"]|"")*)"\s*[,;]\s*"((?:[^"]|"")*)"\s*\)$/i);
  if (formulaMatch) {
    const url = formulaMatch[1].replace(/""/g, '"').trim();
    const label = formulaMatch[2].replace(/""/g, '"').trim();
    return {
      displayText: label || url,
      url,
      fileId: extractPacketFileIdFromUrl(url),
    };
  }

  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/api/')) {
    const extractedId = extractPacketFileIdFromUrl(trimmed);
    return {
      displayText: trimmed,
      url: trimmed,
      fileId: extractedId,
    };
  }

  return {
    displayText: trimmed,
    url: '',
    fileId: '',
  };
}

export function formatSheetHyperlinkFormula(url: string, label: string): string {
  const safeUrl = String(url || '').replace(/"/g, '""');
  const safeLabel = String(label || 'Open Packet PDF').replace(/"/g, '""');
  return `=HYPERLINK("${safeUrl}", "${safeLabel}")`;
}

export function resolvePacketPdfBaseUrl(status?: SheetsBackendStatus | null): string {
  const statusBase = String(status?.publicBaseUrl || '').trim().replace(/\/+$/, '');
  const browserOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin.replace(/\/+$/, '')
      : '';

  if (
    statusBase &&
    /^https:\/\//i.test(statusBase) &&
    (!browserOrigin || !/^https:\/\//i.test(browserOrigin) || /localhost|127\.0\.0\.1/i.test(browserOrigin))
  ) {
    return statusBase;
  }
  if (browserOrigin) return browserOrigin;
  return statusBase;
}

export function buildPacketPdfUrl(fileId: string, baseUrl: string): string {
  const cleanId = String(fileId || '').trim();
  if (!cleanId) return '';
  const cleanBase = String(baseUrl || '').trim().replace(/\/+$/, '');
  const path = `/api/sheets/packet-pdf/${encodeURIComponent(cleanId)}`;
  return cleanBase ? `${cleanBase}${path}` : path;
}

export function mergeComplianceQueueRows(
  portalRows: string[][],
  remoteRows?: string[][] | null
): string[][] {
  if (!remoteRows || remoteRows.length <= 1) return portalRows;

  const portalBody = portalRows.slice(1).filter((r) => {
    const first = (r[0] || '').trim();
    return first && first !== 'No pending or review items';
  });

  const canonicalHeaders = portalRows[0] || [];
  const remoteHeaders = (remoteRows[0] || []).map((h) => String(h || '').trim().toLowerCase());
  const remoteRefIdx = remoteHeaders.findIndex(
    (h) => h === 'client id code' || h === 'client file #' || h === 'client file number' || h.includes('file #')
  );
  const effectiveRemoteRefIdx = remoteRefIdx >= 0 ? remoteRefIdx : 0;

  const portalIds = new Set(
    portalBody.map((r) => (r[0] || '').trim().toLowerCase()).filter(Boolean)
  );

  const remoteCodeIdx = remoteHeaders.findIndex(
    (h) => !h.includes('submission type') && (h.includes('packet pdf code') || h.includes('packet id') || h.includes('file id') || h.includes('attachment id'))
  );
  const remoteLinkIdx = remoteHeaders.findIndex(
    (h) => h.includes('packet pdf link') || h.includes('attachment') || h.includes('packet')
  );

  const remoteExtras: string[][] = [];
  for (const r of remoteRows.slice(1)) {
    const ref = String(r[effectiveRemoteRefIdx] ?? '').trim();
    if (!ref || ref === 'No pending or review items' || ref === 'No records with packet attachments' || portalIds.has(ref.toLowerCase())) {
      continue;
    }
    const rawCode = remoteCodeIdx >= 0 ? String(r[remoteCodeIdx] ?? '').trim() : '';
    const rawLink = remoteLinkIdx >= 0 ? parseSpreadsheetHyperlink(String(r[remoteLinkIdx] ?? '')).displayText : '';
    const hasRemoteAttachment =
      Boolean(rawCode && rawCode !== 'NO_PACKET' && !/^(not generated|no attachment|none|n\/a|-)$/i.test(rawCode)) ||
      Boolean(rawLink && !/^(not generated|no attachment|no packet|none|n\/a|-)$/i.test(rawLink));
    if (!hasRemoteAttachment) {
      continue;
    }
    const mapped = canonicalHeaders.map((ch, idx) => {
      const chLower = ch.trim().toLowerCase();
      if (chLower === 'submission type') {
        const subIdx = remoteHeaders.findIndex((rh) => rh === 'submission type' || rh === 'certification type');
        const rawSub = subIdx >= 0 ? String(r[subIdx] ?? '').trim() : '';
        return normalizeSubmissionType(rawSub);
      }
      const matchedRemoteIdx = remoteHeaders.findIndex((rh) => rh === chLower);
      if (matchedRemoteIdx >= 0) return String(r[matchedRemoteIdx] ?? '').trim();
      return String(r[idx] ?? '').trim();
    });
    remoteExtras.push(mapped);
  }

  if (portalBody.length === 0 && remoteExtras.length === 0) {
    return portalRows;
  }

  return [canonicalHeaders, ...portalBody, ...remoteExtras];
}

async function apiJsonFetch<T = any>(url: string, body?: any, method: 'GET' | 'POST' = 'POST'): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: method === 'GET' ? undefined : JSON.stringify(body || {}),
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.success === false) {
    throw new SheetsApiError(
      json?.message || json?.error || `Google Sheets request failed (HTTP ${res.status}).`,
      res.status
    );
  }
  return json as T;
}

async function callAppsScriptBridge<T = any>(endpointUrl: string, payload: Record<string, any>): Promise<T> {
  const cleanEndpoint = (endpointUrl || '').trim() || '__SERVER_ENV__';
  return apiJsonFetch<T>('/api/sheets/apps-script-proxy', {
    endpointUrl: cleanEndpoint,
    payload,
  });
}

export function isValidAppsScriptUrl(rawUrl?: string | null): boolean {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed || trimmed.includes('YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE')) return false;
  try {
    const u = new URL(trimmed);
    return (
      u.protocol === 'https:' &&
      (u.hostname === 'script.google.com' || u.hostname === 'script.googleusercontent.com')
    );
  } catch {
    return false;
  }
}

export function resolveAppsScriptEndpoint(
  portalState?: Pick<AppState, 'sheetsServiceEndpoint'> | null,
  status?: SheetsBackendStatus | null
): string | null {
  if (isValidAppsScriptUrl(portalState?.sheetsServiceEndpoint)) {
    return portalState!.sheetsServiceEndpoint.trim();
  }
  if (status?.envAppsScriptConfigured) {
    return '__SERVER_ENV__';
  }
  return null;
}

export async function testAppsScriptConnection(
  endpointUrl: string,
  spreadsheetIdOrUrl = COMPLIANCE_REVIEW_SPREADSHEET_ID
): Promise<{
  success: boolean;
  version?: string;
  spreadsheetId?: string;
  spreadsheetTitle?: string;
  tabs?: string[];
  metadata?: SpreadsheetMetadata | null;
  message: string;
}> {
  const res = await fetch('/api/sheets/test-apps-script', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      endpointUrl: (endpointUrl || '').trim() || '__SERVER_ENV__',
      spreadsheetIdOrUrl: (spreadsheetIdOrUrl || '').trim() || COMPLIANCE_REVIEW_SPREADSHEET_ID,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.success === false) {
    throw new SheetsApiError(
      data?.message || data?.error || `Apps Script connection check failed (HTTP ${res.status}).`,
      res.status
    );
  }
  return data;
}

export async function getSheetsBackendStatus(): Promise<SheetsBackendStatus> {
  const res = await fetch('/api/sheets/status');
  if (!res.ok) {
    return { serviceAccountConfigured: false, serviceAccountEmail: null };
  }
  const data = await res.json().catch(() => ({}));
  return {
    serviceAccountConfigured: Boolean(data?.serviceAccountConfigured),
    serviceAccountEmail: data?.serviceAccountEmail || null,
    envAppsScriptConfigured: Boolean(data?.envAppsScriptConfigured),
    linkedSheetId: data?.linkedSheetId || null,
    linkedSheetTitle: data?.linkedSheetTitle || null,
    publicBaseUrl: data?.publicBaseUrl || null,
  };
}

export async function getSpreadsheetMetadata(
  ctx: SheetsRequestContext,
  spreadsheetIdOrUrl: string,
  preferredTab?: string
): Promise<{ metadata: SpreadsheetMetadata; initialRows?: string[][]; isPortalFallback?: boolean }> {
  const trimmed = (spreadsheetIdOrUrl || '').trim();

  if (ctx.mode === 'embedded') {
    return { metadata: createPortalWorkbookMetadata(), isPortalFallback: true };
  }

  if (ctx.mode === 'service-account' && trimmed) {
    try {
      const res = await apiJsonFetch<{ metadata: SpreadsheetMetadata }>('/api/sheets/metadata', {
        spreadsheetIdOrUrl: trimmed,
      });
      return { metadata: res.metadata };
    } catch {
      return { metadata: createPortalWorkbookMetadata(), isPortalFallback: true };
    }
  }

  if (ctx.mode === 'apps-script') {
    try {
      const res = await callAppsScriptBridge<{ metadata: SpreadsheetMetadata }>(
        ctx.endpointUrl || '',
        { action: 'dmGetMetadata', spreadsheetUrlOrId: trimmed }
      );
      if (res.metadata) {
        return { metadata: res.metadata };
      }
    } catch {
      // Seamless fallback if Apps Script does not implement dmGetMetadata (prevents "Unknown action: dmGetMetadata")
      if (trimmed && ctx.endpointUrl && ctx.endpointUrl !== '__SERVER_ENV__') {
        const legacy = await getSheetData(ctx.endpointUrl, trimmed).catch(() => ({ success: false, data: undefined }));
        if (legacy.success && Array.isArray(legacy.data)) {
          const spreadsheetId = parseSpreadsheetId(trimmed) || 'linked-sheet';
          const normalizedRows = legacy.data.map((r: any[]) =>
            Array.isArray(r) ? r.map((c) => (c == null ? '' : String(c))) : []
          );
          return {
            metadata: {
              spreadsheetId,
              spreadsheetUrl: trimmed.startsWith('http')
                ? trimmed
                : `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
              title: `Connected Sheet (${spreadsheetId.slice(0, 8)}…)`,
              sheets: [
                {
                  sheetId: 0,
                  title: 'Sheet1',
                  index: 0,
                  rowCount: normalizedRows.length,
                  columnCount: normalizedRows[0]?.length || 10,
                },
              ],
            },
            initialRows: normalizedRows,
          };
        }
      }

      if (trimmed) {
        try {
          const gid =
            extractSpreadsheetGid(trimmed) ||
            (parseSpreadsheetId(trimmed) === COMPLIANCE_REVIEW_SPREADSHEET_ID
              ? COMPLIANCE_REVIEW_SPREADSHEET_GID
              : '');
          const pub = await apiJsonFetch<{
            spreadsheetId: string;
            spreadsheetUrl: string;
            title: string;
            tabTitle: string;
            rows: string[][];
          }>('/api/sheets/public-read', {
            spreadsheetIdOrUrl: trimmed,
            sheetTitle: preferredTab,
            gid: gid || undefined,
          });
          const normalized = normalizeComplianceReviewSheetRows(pub.rows);
          return {
            metadata: {
              spreadsheetId: pub.spreadsheetId,
              spreadsheetUrl: pub.spreadsheetUrl,
              title: pub.title,
              sheets: [
                {
                  sheetId: 0,
                  title: pub.tabTitle || 'Default Tab',
                  index: 0,
                  rowCount: normalized.length,
                  columnCount: normalized[0]?.length || 10,
                },
              ],
            },
            initialRows: normalized.length > 0 ? normalized : pub.rows,
          };
        } catch {
          // Fall through to embedded workbook
        }
      }

      return { metadata: createPortalWorkbookMetadata(), isPortalFallback: true };
    }
  }

  // public-read mode
  if (trimmed) {
    try {
      const gid =
        extractSpreadsheetGid(trimmed) ||
        (parseSpreadsheetId(trimmed) === COMPLIANCE_REVIEW_SPREADSHEET_ID
          ? COMPLIANCE_REVIEW_SPREADSHEET_GID
          : '');
      const pub = await apiJsonFetch<{
        spreadsheetId: string;
        spreadsheetUrl: string;
        title: string;
        tabTitle: string;
        rows: string[][];
      }>('/api/sheets/public-read', {
        spreadsheetIdOrUrl: trimmed,
        sheetTitle: preferredTab,
        gid: gid || undefined,
      });
      const normalized = normalizeComplianceReviewSheetRows(pub.rows);

      return {
        metadata: {
          spreadsheetId: pub.spreadsheetId,
          spreadsheetUrl: pub.spreadsheetUrl,
          title: pub.title,
          sheets: [
            {
              sheetId: 0,
              title: pub.tabTitle || 'Default Tab',
              index: 0,
              rowCount: normalized.length,
              columnCount: normalized[0]?.length || 10,
            },
          ],
        },
        initialRows: normalized.length > 0 ? normalized : pub.rows,
      };
    } catch {
      return { metadata: createPortalWorkbookMetadata(), isPortalFallback: true };
    }
  }

  return { metadata: createPortalWorkbookMetadata(), isPortalFallback: true };
}

export async function fetchLiveComplianceReviewWorksheet(
  portalState: AppState
): Promise<{ rows: string[][]; source: 'google-sheet' | 'portal'; writeAccessConfigured: boolean }> {
  let writeAccessConfigured = false;
  try {
    const status = await getSheetsBackendStatus();
    const resolvedScriptUrl = resolveAppsScriptEndpoint(portalState, status);
    writeAccessConfigured = Boolean(
      status.serviceAccountConfigured || resolvedScriptUrl
    );
    const targetId =
      (status.linkedSheetId || portalState.linkedGoogleSheetId || COMPLIANCE_REVIEW_SPREADSHEET_ID).trim();

    if (status.serviceAccountConfigured) {
      const res = await apiJsonFetch<{ rows: string[][] }>('/api/sheets/read', {
        spreadsheetIdOrUrl: targetId,
        sheetTitle: 'AMP SCCMS Queue',
      }).catch(() => null);
      if (res?.rows && res.rows.length > 0) {
        const normalized = normalizeComplianceReviewSheetRows(res.rows);
        if (normalized.length > 0) {
          return { rows: normalized, source: 'google-sheet', writeAccessConfigured };
        }
      }
    }

    if (resolvedScriptUrl) {
      const scriptRows = await callAppsScriptBridge<{ rows?: string[][] }>(resolvedScriptUrl, {
        action: 'dmReadTab',
        spreadsheetUrlOrId: targetId,
        sheetTitle: 'AMP SCCMS Queue',
      }).catch(() => null);
      if (scriptRows?.rows && scriptRows.rows.length > 0) {
        const normalized = normalizeComplianceReviewSheetRows(scriptRows.rows);
        if (normalized.length > 0) {
          return { rows: normalized, source: 'google-sheet', writeAccessConfigured };
        }
      }
    }

    const pub = await apiJsonFetch<{ rows: string[][] }>('/api/sheets/public-read', {
      spreadsheetIdOrUrl: targetId,
      gid: COMPLIANCE_REVIEW_SPREADSHEET_GID,
    }).catch(() => null);

    if (pub?.rows && pub.rows.length > 0) {
      const normalized = normalizeComplianceReviewSheetRows(pub.rows);
      if (normalized.length > 0) {
        return { rows: normalized, source: 'google-sheet', writeAccessConfigured };
      }
    }
  } catch {
    // Graceful fallback to portal dataset
  }

  return {
    rows: serializePortalDatasetToRows('ampSccmsQueue', portalState),
    source: 'portal',
    writeAccessConfigured,
  };
}

export async function createManagementSpreadsheet(
  ctx: SheetsRequestContext,
  title: string,
  tabTitles: string[] = [
    'AMP SCCMS Queue',
    'Time Clock Management',
    'Application Overview',
    'Generated Documents',
    'Client Profiles',
    'Compliance & TIC Queue',
    'Checklist Config',
    'IR Reports',
    'Invoices',
    'Leads',
  ]
): Promise<SpreadsheetMetadata> {
  if (ctx.mode === 'service-account') {
    const res = await apiJsonFetch<{ metadata: SpreadsheetMetadata }>('/api/sheets/create', {
      title,
      tabTitles,
    });
    return res.metadata;
  }

  if (ctx.mode === 'apps-script') {
    const res = await callAppsScriptBridge<{ metadata: SpreadsheetMetadata }>(
      ctx.endpointUrl || '',
      {
        action: 'dmCreateWorkbook',
        title,
        tabTitles,
      }
    );
    return res.metadata;
  }

  return createPortalWorkbookMetadata(title);
}

export async function readSheetValues(
  ctx: SheetsRequestContext,
  spreadsheetIdOrUrl: string,
  sheetTitle: string,
  portalState?: AppState
): Promise<string[][]> {
  const embeddedFallback = () => {
    if (!portalState) return [];
    const matchMeta = PORTAL_DATASET_META.find(
      (m) => m.defaultTabTitle.toLowerCase() === sheetTitle.trim().toLowerCase()
    );
    return matchMeta ? serializePortalDatasetToRows(matchMeta.key, portalState) : [];
  };

  if (ctx.mode === 'embedded' || spreadsheetIdOrUrl === 'portal-embedded-workbook') {
    return embeddedFallback();
  }

  if (ctx.mode === 'service-account') {
    try {
      const res = await apiJsonFetch<{ rows: string[][] }>('/api/sheets/read', {
        spreadsheetIdOrUrl,
        sheetTitle,
      });
      return res.rows || [];
    } catch {
      return embeddedFallback();
    }
  }

  if (ctx.mode === 'apps-script') {
    try {
      const res = await callAppsScriptBridge<{ rows: string[][] }>(
        ctx.endpointUrl || '',
        {
          action: 'dmReadTab',
          spreadsheetUrlOrId: spreadsheetIdOrUrl,
          sheetTitle,
        }
      );
      return res.rows || [];
    } catch {
      if (ctx.endpointUrl && ctx.endpointUrl !== '__SERVER_ENV__' && spreadsheetIdOrUrl) {
        const legacy = await getSheetData(ctx.endpointUrl, spreadsheetIdOrUrl).catch(() => ({ success: false, data: undefined }));
        if (legacy.success && Array.isArray(legacy.data)) {
          return legacy.data.map((r: any[]) =>
            Array.isArray(r) ? r.map((c) => (c == null ? '' : String(c))) : []
          );
        }
      }
      if (spreadsheetIdOrUrl) {
        try {
          const pub = await apiJsonFetch<{ rows: string[][] }>('/api/sheets/public-read', {
            spreadsheetIdOrUrl,
            sheetTitle,
          });
          return pub.rows || [];
        } catch {
          // Fall back to embedded dataset
        }
      }
      return embeddedFallback();
    }
  }

  if (spreadsheetIdOrUrl) {
    try {
      const pub = await apiJsonFetch<{ rows: string[][] }>('/api/sheets/public-read', {
        spreadsheetIdOrUrl,
        sheetTitle,
      });
      return pub.rows || [];
    } catch {
      return embeddedFallback();
    }
  }
  return embeddedFallback();
}

export async function addSheetTab(
  ctx: SheetsRequestContext,
  spreadsheetIdOrUrl: string,
  tabTitle: string
): Promise<SheetTabInfo> {
  if (ctx.mode === 'service-account') {
    const res = await apiJsonFetch<{ tab: SheetTabInfo }>('/api/sheets/add-tab', {
      spreadsheetIdOrUrl,
      tabTitle,
    });
    return res.tab;
  }

  if (ctx.mode === 'apps-script') {
    const res = await callAppsScriptBridge<{ tab: SheetTabInfo }>(
      ctx.endpointUrl || '',
      {
        action: 'dmAddTab',
        spreadsheetUrlOrId: spreadsheetIdOrUrl,
        sheetTitle: tabTitle,
      }
    );
    return res.tab;
  }

  throw new SheetsApiError('Adding tabs requires Apps Script Bridge or Service Account mode.', 400);
}

export async function deleteSheetTab(
  ctx: SheetsRequestContext,
  spreadsheetIdOrUrl: string,
  sheetId: number,
  sheetTitle?: string
): Promise<void> {
  if (ctx.mode === 'service-account') {
    await apiJsonFetch('/api/sheets/delete-tab', { spreadsheetIdOrUrl, sheetId });
    return;
  }

  if (ctx.mode === 'apps-script') {
    await callAppsScriptBridge(ctx.endpointUrl || '', {
      action: 'dmDeleteTab',
      spreadsheetUrlOrId: spreadsheetIdOrUrl,
      sheetId,
      sheetTitle,
    });
    return;
  }

  throw new SheetsApiError('Deleting tabs requires Apps Script Bridge or Service Account mode.', 400);
}

export async function overwriteSheetValues(
  ctx: SheetsRequestContext,
  spreadsheetIdOrUrl: string,
  sheetTitle: string,
  rows: string[][]
): Promise<{ updatedRows: number }> {
  if (ctx.mode === 'service-account') {
    const res = await apiJsonFetch<{ updatedRows: number }>('/api/sheets/overwrite', {
      spreadsheetIdOrUrl,
      sheetTitle,
      rows,
    });
    return { updatedRows: res.updatedRows ?? rows.length };
  }

  if (ctx.mode === 'apps-script') {
    const res = await callAppsScriptBridge<{ updatedRows: number }>(
      ctx.endpointUrl || '',
      {
        action: 'dmOverwriteTab',
        spreadsheetUrlOrId: spreadsheetIdOrUrl,
        sheetTitle,
        rows,
      }
    );
    return { updatedRows: res.updatedRows ?? rows.length };
  }

  throw new SheetsApiError('Writing data requires Apps Script Bridge or Service Account mode.', 400);
}

export async function appendSheetRows(
  ctx: SheetsRequestContext,
  spreadsheetIdOrUrl: string,
  sheetTitle: string,
  rows: string[][]
): Promise<void> {
  if (ctx.mode === 'service-account') {
    await apiJsonFetch('/api/sheets/append', {
      spreadsheetIdOrUrl,
      sheetTitle,
      rows,
    });
    return;
  }

  if (ctx.mode === 'apps-script') {
    for (const row of rows) {
      await callAppsScriptBridge(ctx.endpointUrl || '', {
        action: 'dmAppendRow',
        spreadsheetUrlOrId: spreadsheetIdOrUrl,
        sheetTitle,
        row,
      });
    }
    return;
  }

  throw new SheetsApiError('Appending rows requires Apps Script Bridge or Service Account mode.', 400);
}

export async function updateSheetRow(
  ctx: SheetsRequestContext,
  spreadsheetIdOrUrl: string,
  sheetTitle: string,
  rowNumber1Based: number,
  values: string[]
): Promise<void> {
  if (ctx.mode === 'service-account') {
    await apiJsonFetch('/api/sheets/update-row', {
      spreadsheetIdOrUrl,
      sheetTitle,
      rowNumber1Based,
      values,
    });
    return;
  }

  if (ctx.mode === 'apps-script') {
    await callAppsScriptBridge(ctx.endpointUrl || '', {
      action: 'dmUpdateRow',
      spreadsheetUrlOrId: spreadsheetIdOrUrl,
      sheetTitle,
      rowNumber1Based,
      row: values,
    });
    return;
  }

  throw new SheetsApiError('Updating rows requires Apps Script Bridge or Service Account mode.', 400);
}

export async function deleteSheetRow(
  ctx: SheetsRequestContext,
  spreadsheetIdOrUrl: string,
  sheetId: number,
  rowIndex0Based: number,
  sheetTitle?: string
): Promise<void> {
  if (ctx.mode === 'service-account') {
    await apiJsonFetch('/api/sheets/delete-row', {
      spreadsheetIdOrUrl,
      sheetId,
      rowIndex0Based,
    });
    return;
  }

  if (ctx.mode === 'apps-script') {
    await callAppsScriptBridge(ctx.endpointUrl || '', {
      action: 'dmDeleteRow',
      spreadsheetUrlOrId: spreadsheetIdOrUrl,
      sheetId,
      sheetTitle,
      rowNumber1Based: rowIndex0Based + 1,
    });
    return;
  }

  throw new SheetsApiError('Deleting rows requires Apps Script Bridge or Service Account mode.', 400);
}

export function exportPortalWorkbookToXlsx(state: AppState, fileName = 'AMPCG_Portal_Data.xlsx'): void {
  const wb = XLSX.utils.book_new();
  const baseUrl = resolvePacketPdfBaseUrl(null);
  for (const meta of PORTAL_DATASET_META.filter((m) => !m.hiddenFromSelector)) {
    const rows = serializePortalDatasetToRows(meta.key, state, {
      includeHyperlinks: Boolean(baseUrl),
      baseUrl,
    });
    const displayRows = rows.map((r) =>
      r.map((cell) => {
        const parsed = parseSpreadsheetHyperlink(cell);
        return parsed.displayText;
      })
    );
    const ws = XLSX.utils.aoa_to_sheet(displayRows);
    rows.forEach((r, rIdx) => {
      r.forEach((cell, cIdx) => {
        const parsed = parseSpreadsheetHyperlink(cell);
        if (parsed.url && /^=HYPERLINK\(/i.test(cell)) {
          const ref = XLSX.utils.encode_cell({ r: rIdx, c: cIdx });
          ws[ref] = {
            t: 's',
            v: parsed.displayText,
            l: { Target: parsed.url, Tooltip: `Open ${parsed.displayText}` },
          };
        }
      });
    });
    const colCount = displayRows.reduce((max, r) => Math.max(max, r.length), 0);
    ws['!cols'] = Array.from({ length: colCount }, (_, colIdx) => {
      const maxLen = displayRows.reduce((w, r) => Math.max(w, String(r[colIdx] ?? '').length), 10);
      return { wch: Math.min(48, Math.max(14, maxLen + 3)) };
    });
    XLSX.utils.book_append_sheet(wb, ws, meta.defaultTabTitle.slice(0, 31));
  }
  XLSX.writeFile(wb, fileName);
}

export const APPS_SCRIPT_SETUP_SNIPPET = `/**
 * AMPCG Google Sheets & Compliance Review Bridge v10.3
 * Target Sheet: https://docs.google.com/spreadsheets/d/1IWN9IIEU551MfVIxL6EpkfpwTmAzJrlx01jLk9t2LAE/edit?gid=0#gid=0
 * Paste into your Google Sheet -> Extensions -> Apps Script -> Deploy -> New deployment -> Web app
 * Execute as: Me | Who has access: Anyone
 */
const DEFAULT_SPREADSHEET_ID = '1IWN9IIEU551MfVIxL6EpkfpwTmAzJrlx01jLk9t2LAE';

function doGet() {
  try {
    const ss = openTargetSS(DEFAULT_SPREADSHEET_ID);
    return jsonOut({ success: true, version: '10.3', status: 'AMPCG Sheets Bridge v10.3 Active', metadata: metaOf(ss) });
  } catch (err) {
    return jsonOut({ success: true, version: '10.3', status: 'AMPCG Sheets Bridge v10.3 Active', warning: String(err) });
  }
}

function doOptions() {
  return ContentService.createTextOutput('').setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  let data;
  try { data = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (err) { return jsonOut({ success: false, message: 'Invalid JSON: ' + err }); }
  try {
    switch (data.action) {
      case 'ping':
      case 'testConnection': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        return jsonOut({ success: true, version: '10.3', message: 'Connected to Google Spreadsheet: ' + ss.getName(), metadata: metaOf(ss) });
      }
      case 'sendEmail': {
        const opts = { replyTo: data.replyTo || 'ampcompliancecms@ampcgllp.com', name: 'AMPCG Portal Security & Compliance' };
        if (data.htmlBody) opts.htmlBody = data.htmlBody;
        GmailApp.sendEmail(data.to, data.subject, data.body || '', opts);
        return jsonOut({ success: true, message: 'Email dispatched via GmailApp relay.' });
      }
      case 'dmGetMetadata': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        return jsonOut({ success: true, version: '10.3', metadata: metaOf(ss) });
      }
      case 'dmCreateWorkbook': {
        const tabs = Array.isArray(data.tabTitles) && data.tabTitles.length ? data.tabTitles : ['AMP SCCMS Queue'];
        const ss = SpreadsheetApp.create(String(data.title || 'AMPCG Portal Data Management'));
        const first = ss.getSheets()[0];
        first.setName(String(tabs[0]));
        first.setFrozenRows(1);
        for (let i = 1; i < tabs.length; i++) {
          if (!ss.getSheetByName(tabs[i])) ss.insertSheet(tabs[i]).setFrozenRows(1);
        }
        return jsonOut({ success: true, metadata: metaOf(ss) });
      }
      case 'dmReadTab': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        const s = resolveSheetTab(ss, data.sheetTitle, false);
        if (!s) return jsonOut({ success: false, message: 'Tab not found: ' + data.sheetTitle });
        const vals = s.getDataRange().getDisplayValues();
        const has = vals.length > 1 || (vals.length === 1 && vals[0].some(c => c !== ''));
        return jsonOut({ success: true, rows: has ? vals : [] });
      }
      case 'dmAddTab': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        const s = ss.getSheetByName(data.sheetTitle) || ss.insertSheet(data.sheetTitle);
        s.setFrozenRows(1);
        return jsonOut({ success: true, tab: { sheetId: s.getSheetId(), title: s.getName(), index: s.getIndex() - 1, rowCount: s.getMaxRows(), columnCount: s.getMaxColumns() } });
      }
      case 'dmDeleteTab': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        const t = ss.getSheets().find(s => (data.sheetId && s.getSheetId() === Number(data.sheetId)) || s.getName() === data.sheetTitle);
        if (!t) return jsonOut({ success: false, message: 'Tab not found' });
        ss.deleteSheet(t);
        return jsonOut({ success: true });
      }
      case 'dmOverwriteTab': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        const s = resolveSheetTab(ss, data.sheetTitle, true);
        const rows = Array.isArray(data.rows) ? data.rows : [];
        s.clearContents();
        s.clearFormats();
        if (!rows.length) return jsonOut({ success: true, updatedRows: 0 });
        const cols = rows.reduce((m, r) => Math.max(m, r.length), 1);
        const grid = rows.map(r => { const a = r.map(v => v == null ? '' : String(v)); while (a.length < cols) a.push(''); return a; });
        s.getRange(1, 1, grid.length, cols).setValues(grid);
        s.getRange(1, 1, 1, cols).setFontWeight('bold').setBackground('#0F172A').setFontColor('#FFFFFF');
        s.setFrozenRows(1);
        for (let r = 1; r < grid.length; r++) styleTrafficRow(s, r + 1, grid[r], grid[0]);
        try { s.autoResizeColumns(1, cols); } catch (_resizeErr) {}
        return jsonOut({ success: true, updatedRows: grid.length, tabTitle: s.getName() });
      }
      case 'dmAppendRow': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        const s = resolveSheetTab(ss, data.sheetTitle, true);
        const row = (data.row || []).map(v => v == null ? '' : String(v));
        s.appendRow(row);
        const hdr = s.getRange(1, 1, 1, Math.max(1, s.getLastColumn())).getDisplayValues()[0] || [];
        styleTrafficRow(s, s.getLastRow(), row, hdr);
        return jsonOut({ success: true });
      }
      case 'dmUpdateRow': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        const s = resolveSheetTab(ss, data.sheetTitle, true);
        const r = (data.row || []).map(v => v == null ? '' : String(v));
        const rowNum = Number(data.rowNumber1Based);
        s.getRange(rowNum, 1, 1, r.length).setValues([r]);
        const hdr = s.getRange(1, 1, 1, Math.max(1, s.getLastColumn())).getDisplayValues()[0] || [];
        styleTrafficRow(s, rowNum, r, hdr);
        return jsonOut({ success: true });
      }
      case 'dmDeleteRow': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        const s = resolveSheetTab(ss, data.sheetTitle, false);
        if (!s) return jsonOut({ success: false, message: 'Tab not found: ' + data.sheetTitle });
        s.deleteRow(Number(data.rowNumber1Based));
        return jsonOut({ success: true });
      }
      case 'logTic': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        let sheet = ss.getSheetByName('TIC_Logs');
        if (!sheet) {
          sheet = ss.insertSheet('TIC_Logs');
          sheet.appendRow(['Timestamp', 'Property Name', 'Unit Number', 'Effective Date', 'Head of Household', 'Household Size', 'Total Annual Income', 'Approved By', 'Full Data JSON']);
          sheet.setFrozenRows(1);
        }
        sheet.appendRow([data.timestamp || new Date().toISOString(), data.propertyName || '', data.unitNumber || '', data.effectiveDate || '', data.headOfHousehold || '', data.householdSize || '', data.totalAnnualIncome || '', data.approvedBy || '', data.fullDataJson || '']);
        return jsonOut({ success: true, message: 'TIC logged successfully.' });
      }
      case 'logSubsidySync': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        let sheet = ss.getSheetByName('SubsidySync_Logs');
        if (!sheet) {
          sheet = ss.insertSheet('SubsidySync_Logs');
          sheet.appendRow(['Timestamp', 'Property Name', 'Unit Number', 'Tenant Name', 'Agent Name', 'Packet File Name']);
          sheet.setFrozenRows(1);
        }
        sheet.appendRow([data.timestamp || new Date().toISOString(), data.propertyName || '', data.unitNumber || '', data.tenantName || '', data.agentName || '', data.packetFileName || '']);
        return jsonOut({ success: true, message: 'SubsidySync log added successfully.' });
      }
      case 'logIrReport': {
        const ss = openTargetSS(data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        let sheet = ss.getSheetByName('Incident Reports (IR)');
        if (!sheet) {
          sheet = ss.insertSheet('Incident Reports (IR)');
          sheet.appendRow(['Report ID', 'Timestamp', 'Incident Date', 'Employee', 'Property / Location', 'Category', 'Severity', 'Summary', 'Attachment']);
          sheet.setFrozenRows(1);
        }
        const rep = data.report || {};
        sheet.appendRow([rep.id || '', rep.timestamp || new Date().toISOString(), rep.incidentDate || '', rep.employeeName || '', rep.location || rep.propertyName || '', rep.category || '', rep.severity || '', rep.description || rep.summary || '', (rep.attachment && rep.attachment.name) || '']);
        return jsonOut({ success: true, message: 'Incident Report logged successfully.' });
      }
      case 'getSheetData': {
        const ss = openTargetSS(data.url || data.spreadsheetUrlOrId || DEFAULT_SPREADSHEET_ID);
        return jsonOut({ success: true, data: ss.getSheets()[0].getDataRange().getDisplayValues() });
      }
      default:
        return jsonOut({ success: false, message: 'Unknown action: ' + data.action });
    }
  } catch (err) {
    return jsonOut({ success: false, message: String(err) });
  }
}

function resolveSheetTab(ss, sheetTitle, createIfMissing) {
  const title = String(sheetTitle || '').trim();
  if (!title) return ss.getSheets()[0] || null;
  let sheet = ss.getSheetByName(title);
  if (sheet) return sheet;
  const lower = title.toLowerCase();
  const sheets = ss.getSheets();
  for (let i = 0; i < sheets.length; i++) {
    if (sheets[i].getName().toLowerCase() === lower) return sheets[i];
  }
  if (lower === 'amp sccms queue') {
    const gid0 = sheets.find(s => s.getSheetId() === 0);
    if (gid0 && sheets.length === 1 && /^sheet\\s*1$/i.test(gid0.getName())) {
      gid0.setName('AMP SCCMS Queue');
      return gid0;
    }
    if (gid0) return gid0;
  }
  if (createIfMissing) {
    const created = ss.insertSheet(title);
    created.setFrozenRows(1);
    return created;
  }
  return null;
}

function styleTrafficRow(s, rowNum, rowVals, headers) {
  if (rowNum < 2 || !rowVals.length) return;
  let tone = '';
  const pal = { red: ['#FEE2E2', '#991B1B', '#FEF2F2'], yellow: ['#FEF9C3', '#854D0E', '#FFFBEB'], green: ['#DCFCE7', '#166534', '#F0FDF4'] };
  const tones = rowVals.map((val, i) => {
    const rawStr = String(val || '');
    const v = rawStr.toLowerCase();
    const h = String((headers && headers[i]) || '').toLowerCase();
    if (/^=hyperlink\(/i.test(rawStr) || h.indexOf('link') !== -1 || h.indexOf('packet') !== -1 || h.indexOf('filename') !== -1 || h.indexOf('file id') !== -1 || h.indexOf('attachment id') !== -1) return '';
    let t = '';
    if (h.indexOf('over income') !== -1) t = v.indexOf('yes') === 0 ? 'red' : (v.indexOf('no') === 0 ? 'green' : '');
    else if (/\\b(denied|reject|overdue|cancel|inactive|removed|archived|over income|exceeds|correction|missing)\\b/.test(v)) t = 'red';
    else if (/\\b(approved|eligible|paid|completed|verified|active|signed|within limit|compliant)\\b/.test(v)) t = 'green';
    else if (/\\b(pending|review|awaiting|submitted|in progress|new|prospect|needs signature|sent)\\b/.test(v)) t = 'yellow';
    if (t && (h.indexOf('status') !== -1 || h.indexOf('decision') !== -1 || h.indexOf('over income') !== -1 || h.indexOf('signature') !== -1)) {
      if (t === 'red') tone = 'red';
      else if (t === 'yellow' && tone !== 'red') tone = 'yellow';
      else if (t === 'green' && !tone) tone = 'green';
    }
    return t;
  });
  if (tone && pal[tone]) s.getRange(rowNum, 1, 1, rowVals.length).setBackground(pal[tone][2]);
  tones.forEach((t, c) => { if (t && pal[t]) s.getRange(rowNum, c + 1).setBackground(pal[t][0]).setFontColor(pal[t][1]).setFontWeight('bold'); });
}

function openSS(idOrUrl) { return openTargetSS(idOrUrl); }
function openTargetSS(idOrUrl) {
  const s = String(idOrUrl || '').trim();
  if (!s) return SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(DEFAULT_SPREADSHEET_ID);
  const match = s.match(/\\/spreadsheets\\/d\\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return SpreadsheetApp.openById(match[1]);
  return /^https?:\\/\\//i.test(s) ? SpreadsheetApp.openByUrl(s) : SpreadsheetApp.openById(s);
}

function metaOf(ss) {
  return {
    spreadsheetId: ss.getId(),
    spreadsheetUrl: ss.getUrl(),
    title: ss.getName(),
    sheets: ss.getSheets().map((s, idx) => ({
      sheetId: s.getSheetId(),
      title: s.getName(),
      index: idx,
      rowCount: s.getMaxRows(),
      columnCount: s.getMaxColumns(),
    })),
  };
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}`;

export type PortalDatasetKey =
  | 'ampSccmsQueue'
  | 'timeClock'
  | 'applicationOverview'
  | 'generatedDocuments'
  | 'clientProfiles'
  | 'complianceDocs'
  | 'checklistItems'
  | 'irReports'
  | 'invoices'
  | 'leads';

export type WorksheetCategoryId =
  | 'compliance'
  | 'applications'
  | 'operations'
  | 'billing';

export type WorksheetIconKey =
  | 'clipboard-list'
  | 'file-check'
  | 'check-square'
  | 'layout-list'
  | 'file-text'
  | 'users'
  | 'clock'
  | 'alert-triangle'
  | 'receipt'
  | 'user-plus'
  | 'shield-check'
  | 'folder-kanban'
  | 'briefcase'
  | 'credit-card';

export const PORTAL_WORKSHEET_CATEGORIES: Array<{
  id: WorksheetCategoryId;
  label: string;
  icon: WorksheetIconKey;
}> = [
  {
    id: 'compliance',
    label: 'Compliance & Review',
    icon: 'shield-check',
  },
  {
    id: 'applications',
    label: 'Applications & Packets',
    icon: 'folder-kanban',
  },
  {
    id: 'operations',
    label: 'Operations & Workforce',
    icon: 'briefcase',
  },
  {
    id: 'billing',
    label: 'Billing & Intake',
    icon: 'credit-card',
  },
];

export const PORTAL_DATASET_META: Array<{
  key: PortalDatasetKey;
  label: string;
  defaultTabTitle: string;
  description: string;
  category: WorksheetCategoryId;
  icon: WorksheetIconKey;
  hiddenFromSelector?: boolean;
}> = [
  {
    key: 'ampSccmsQueue',
    label: 'AMP SCCMS — Compliance Review & Packet Queue',
    defaultTabTitle: 'AMP SCCMS Queue',
    description:
      'Unified compliance review spreadsheet containing all client compliance entries, complete Packet PDF attachments, and full-row Red/Yellow/Green status coloring.',
    category: 'compliance',
    icon: 'clipboard-list',
  },
  {
    key: 'complianceDocs',
    label: 'Compliance & TIC Queue',
    defaultTabTitle: 'Compliance & TIC Queue',
    description: 'LIHTC/TIC submissions, unit numbers, income stats, review decisions, and attached PDF IDs.',
    category: 'compliance',
    icon: 'file-check',
  },
  {
    key: 'checklistItems',
    label: 'Custom Checklist Config',
    defaultTabTitle: 'Checklist Config',
    description: 'Compliance admin custom checklist items and required/optional rules.',
    category: 'compliance',
    icon: 'check-square',
    hiddenFromSelector: true,
  },
  {
    key: 'applicationOverview',
    label: 'Application & Packet Overview',
    defaultTabTitle: 'Application Overview',
    description:
      'Live per-applicant packet ledger with Red/Yellow/Green compliance status, income/rent stats, signatures, and direct packet file links.',
    category: 'applications',
    icon: 'layout-list',
  },
  {
    key: 'generatedDocuments',
    label: 'Generated Documents & Attachments',
    defaultTabTitle: 'Generated Documents',
    description:
      'Organized index of every generated PDF packet, TIC-0059 form, Acceptance of Rules, and checklist attachment viewable in-portal.',
    category: 'applications',
    icon: 'file-text',
  },
  {
    key: 'clientProfiles',
    label: 'Client Program Profiles',
    defaultTabTitle: 'Client Profiles',
    description: 'File numbers, applicant names, program status, compliance review status, and latest packet IDs.',
    category: 'applications',
    icon: 'users',
  },
  {
    key: 'timeClock',
    label: 'Time Clock Management',
    defaultTabTitle: 'Time Clock Management',
    description:
      'Staff clock-in/clock-out timesheet log with computed hours, shift status badges (Completed, Active, Missing Clock-Out), and payroll audit details.',
    category: 'operations',
    icon: 'clock',
  },
  {
    key: 'irReports',
    label: 'IR Incident Reports',
    defaultTabTitle: 'IR Reports',
    description: 'Submitted incident reports, categories, reporters, and status.',
    category: 'operations',
    icon: 'alert-triangle',
  },
  {
    key: 'invoices',
    label: 'Invoices & Billing',
    defaultTabTitle: 'Invoices',
    description: 'Client invoices, totals, payment statuses, and dates.',
    category: 'billing',
    icon: 'receipt',
  },
  {
    key: 'leads',
    label: 'Leads & Intake',
    defaultTabTitle: 'Leads',
    description: 'Prospective clients, contact emails, statuses, and submission dates.',
    category: 'billing',
    icon: 'user-plus',
  },
];

function computeTicIncomeAndAssets(formData?: Partial<LihtcTicFormData>): {
  annualIncome: number;
  totalAssets: number;
  incomeLimit: number;
  totalRent: number;
  rentLimit: number;
} {
  if (!formData) {
    return { annualIncome: 0, totalAssets: 0, incomeLimit: 0, totalRent: 0, rentLimit: 0 };
  }
  const gross = (formData.incomes || []).reduce(
    (sum, inc) =>
      sum +
      (Number(inc.employmentWages) || 0) +
      (Number(inc.socSecurityPensions) || 0) +
      (Number(inc.publicAssistance) || 0) +
      (Number(inc.otherIncome) || 0),
    0
  );
  const totalCashAssets = (formData.assets || []).reduce(
    (sum, a) => sum + (Number(a.cashValue) || 0),
    0
  );
  const actualAssetIncome = (formData.assets || []).reduce(
    (sum, a) => sum + (Number(a.cashValue) || 0) * ((Number(a.ai) || 0) / 100),
    0
  );
  const imputedAssetIncome = totalCashAssets > 5000 ? totalCashAssets * 0.0006 : 0;
  const assetIncome = Math.max(actualAssetIncome, imputedAssetIncome);
  const totalRent =
    (Number(formData.tenantPaidRent) || 0) +
    (Number(formData.utilityAllowance) || 0) +
    (Number(formData.otherFees) || 0) -
    (Number(formData.rentalAssistance) || 0);

  return {
    annualIncome: Math.round(gross + assetIncome),
    totalAssets: Math.round(totalCashAssets),
    incomeLimit: Number(formData.currentIncomeLimit) || 0,
    totalRent: Math.max(0, Math.round(totalRent)),
    rentLimit: Number(formData.applicableRentLimit) || 0,
  };
}

export interface ComplianceRowAttachment {
  id: string;
  label: string;
  isPrimary: boolean;
}

export interface SheetSerializeOptions {
  includeHyperlinks?: boolean;
  baseUrl?: string;
}

const uploadedPacketSignatures = new Map<string, string>();

function buildProfileAttachmentMap(
  profiles: ClientProgramProfile[]
): Map<string, { att: GeneratedAttachmentDoc; refId: string }> {
  const map = new Map<string, { att: GeneratedAttachmentDoc; refId: string }>();
  for (const p of profiles || []) {
    const refId = p.clientFileNumber || p.id;
    for (const att of p.generatedAttachments || []) {
      if (att?.id && (att.content || att.filename)) {
        map.set(att.id, { att, refId });
      }
    }
  }
  return map;
}

function resolveDocAttachmentMeta(
  fileId: string | undefined,
  fileMap: Map<string, { name?: string; content?: string }>,
  profileAttMap: Map<string, { att: GeneratedAttachmentDoc; refId: string }>
): { id: string; name: string } | null {
  const cleanId = String(fileId || '').trim();
  if (!cleanId || cleanId === 'NO_PACKET') return null;
  const mf = fileMap.get(cleanId);
  if (mf) {
    return { id: cleanId, name: mf.name || `Complete_Packet_${cleanId.slice(-8)}.pdf` };
  }
  const profAtt = profileAttMap.get(cleanId);
  if (profAtt) {
    return {
      id: cleanId,
      name: profAtt.att.filename || profAtt.att.title || `Complete_Packet_${profAtt.refId}.pdf`,
    };
  }
  return null;
}

export async function ensurePacketPdfsCachedOnServer(state: AppState): Promise<void> {
  try {
    const candidates = new Map<
      string,
      { id: string; filename: string; mimeType: string; content: string; refId?: string }
    >();

    const allDocs = state.lihtcDocuments || [];
    const referencedFileIds = new Set<string>();
    for (const d of allDocs) {
      if (d.fileId) referencedFileIds.add(d.fileId);
    }

    const resolveBlobContent = (rawContent: string | undefined, profileId?: string, attId?: string): string => {
      const trimmed = String(rawContent || '').trim();
      if (trimmed && trimmed !== '__IDB__') return trimmed;
      if (profileId && attId) {
        return getMemoryBlob(`att::${profileId}::${attId}`) || '';
      }
      return '';
    };

    for (const p of state.clientProgramProfiles || []) {
      const refId = p.clientFileNumber || p.id;
      if (p.combinedPacketFileId) referencedFileIds.add(p.combinedPacketFileId);
      if (p.documents?.ticId) referencedFileIds.add(p.documents.ticId);
      if (p.documents?.applicationId) referencedFileIds.add(p.documents.applicationId);

      for (const att of p.generatedAttachments || []) {
        if (!att?.id) continue;
        referencedFileIds.add(att.id);
        const content = resolveBlobContent(att.content, p.id, att.id);
        if (!content || content.startsWith('http://') || content.startsWith('https://') || content.startsWith('/')) {
          continue;
        }
        candidates.set(att.id, {
          id: att.id,
          filename: att.filename || att.title || `Complete_Packet_${refId}.pdf`,
          mimeType: att.mimeType || 'application/pdf',
          content,
          refId,
        });
      }
    }

    for (const mf of state.managedFiles || []) {
      if (!mf?.id || !mf?.content) continue;
      const isComplianceOrPacket =
        referencedFileIds.has(mf.id) ||
        mf.type === 'application/pdf' ||
        /^(pkt-|file-lihtc-|tic-|packet)/i.test(mf.id);
      if (!isComplianceOrPacket) continue;
      const content = String(mf.content).trim();
      if (!content || content === '__IDB__' || content.startsWith('http://') || content.startsWith('https://') || content.startsWith('/')) {
        continue;
      }
      if (!candidates.has(mf.id)) {
        candidates.set(mf.id, {
          id: mf.id,
          filename: mf.name || `Document_${mf.id.slice(-8)}.pdf`,
          mimeType: mf.type || 'application/pdf',
          content,
        });
      }
    }

    const toUpload = Array.from(candidates.values()).filter((item) => {
      const sig = `${item.content.length}:${item.filename}`;
      return uploadedPacketSignatures.get(item.id) !== sig;
    });

    if (toUpload.length === 0) return;

    // Upload in batches capped by item count (20) and ~3.5MB payload size
    let batch: typeof toUpload = [];
    let batchBytes = 0;

    const flushBatch = async () => {
      if (batch.length === 0) return;
      const currentBatch = batch;
      batch = [];
      batchBytes = 0;
      try {
        const res = await apiJsonFetch<{ cachedIds?: string[] }>('/api/sheets/cache-packets', {
          items: currentBatch,
        });
        const confirmed = new Set(res.cachedIds || []);
        currentBatch.forEach((item) => {
          if (confirmed.size === 0 || confirmed.has(item.id)) {
            uploadedPacketSignatures.set(item.id, `${item.content.length}:${item.filename}`);
          }
        });
      } catch {
        // Non-blocking: continue writing sheet rows even if an individual batch fails
      }
    };

    for (const item of toUpload) {
      const itemLen = item.content.length;
      if (batch.length >= 20 || (batch.length > 0 && batchBytes + itemLen > 3_500_000)) {
        await flushBatch();
      }
      batch.push(item);
      batchBytes += itemLen;
    }
    await flushBatch();
  } catch {
    // Non-blocking helper
  }
}

function hasValidAttachmentForProfile(
  cleanId: string,
  p: ClientProgramProfile,
  fileMap: Map<string, { name?: string }>
): boolean {
  if (!cleanId || cleanId === 'NO_PACKET') return false;
  if (fileMap.has(cleanId)) return true;
  if ((p.generatedAttachments || []).some((a) => a.id === cleanId && Boolean(a.content || a.filename))) {
    return true;
  }
  if ((p.submittedViaExternalLink || p.id.startsWith('cp-ext-')) && p.combinedPacketFileId === cleanId) {
    return true;
  }
  return false;
}

function collectAttachmentsForProfile(
  p: ClientProgramProfile,
  matchingDocs: LihtcDocument[],
  fileMap: Map<string, { name?: string }>
): ComplianceRowAttachment[] {
  const combinedFromAtt = (p.generatedAttachments || []).find((a) => a.isCombinedPacket)?.id;
  const firstNamedAtt = (p.generatedAttachments || []).find((a) => Boolean(a.id && (a.content || a.filename)))?.id;
  const candidateIds = [
    p.combinedPacketFileId,
    combinedFromAtt,
    ...matchingDocs.map((d) => d.fileId),
    p.documents?.ticId,
    p.documents?.applicationId,
    firstNamedAtt,
  ]
    .map((id) => String(id || '').trim())
    .filter(Boolean);

  const validId = candidateIds.find((id) => hasValidAttachmentForProfile(id, p, fileMap));
  if (!validId) return [];

  const mf = fileMap.get(validId);
  const attMeta = (p.generatedAttachments || []).find((a) => a.id === validId);
  const label =
    mf?.name ||
    attMeta?.filename ||
    attMeta?.title ||
    `Complete_Packet_${p.clientFileNumber || validId.slice(-8)}.pdf`;

  return [{ id: validId, label, isPrimary: true }];
}

function findMatchingDocsForProfile(
  p: ClientProgramProfile,
  allDocs: LihtcDocument[]
): LihtcDocument[] {
  const cf = (p.clientFileNumber || '').trim();
  const profileUnit = (p.ticData?.unitNumber || '').trim().toLowerCase();
  const hasRealUnit = Boolean(
    profileUnit && !['tbd', 'n/a', 'na', 'pending', 'none', '-'].includes(profileUnit)
  );
  const otherDocSet = new Set(p.documents?.otherDocumentIds || []);
  const attIdSet = new Set((p.generatedAttachments || []).map((a) => a.id));

  return allDocs
    .filter((d) => {
      const docCf = (d.data?.clientFileNumber || d.formData?.clientFileNumber || '').trim();
      if (cf && docCf && cf.toLowerCase() === docCf.toLowerCase()) return true;
      if (d.fileId && (d.fileId === p.combinedPacketFileId || d.fileId === p.documents?.ticId || otherDocSet.has(d.fileId) || attIdSet.has(d.fileId))) {
        return true;
      }
      const docUnit = (d.unitNumber || d.unitId || d.formData?.unitNumber || '').trim().toLowerCase();
      if (
        hasRealUnit &&
        docUnit === profileUnit &&
        (!d.propertyId || !p.ticData?.propertyId || d.propertyId === p.ticData.propertyId)
      ) {
        return true;
      }
      return false;
    })
    .sort((a, b) => new Date(b.uploadDate || 0).getTime() - new Date(a.uploadDate || 0).getTime());
}

export function getComplianceRowAttachments(
  refId: string,
  state: AppState
): ComplianceRowAttachment[] {
  const key = String(refId || '').trim();
  if (!key) return [];
  const keyLower = key.toLowerCase();
  const fileMap = new Map((state.managedFiles || []).map((f) => [f.id, f]));
  const profileAttMap = buildProfileAttachmentMap(state.clientProgramProfiles || []);
  const allDocs = state.lihtcDocuments || [];

  const profile = (state.clientProgramProfiles || []).find(
    (p) => (p.clientFileNumber || '').trim().toLowerCase() === keyLower || p.id.toLowerCase() === keyLower
  );
  if (profile) {
    const matchingDocs = findMatchingDocsForProfile(profile, allDocs);
    return collectAttachmentsForProfile(profile, matchingDocs, fileMap);
  }

  const matchedDoc = [...allDocs]
    .filter(
      (d) =>
        Boolean(d.fileId) &&
        (d.id.toLowerCase() === keyLower ||
          (d.fileId || '').toLowerCase() === keyLower ||
          (d.data?.clientFileNumber || '').trim().toLowerCase() === keyLower ||
          (d.formData?.clientFileNumber || '').trim().toLowerCase() === keyLower)
    )
    .sort((a, b) => new Date(b.uploadDate || 0).getTime() - new Date(a.uploadDate || 0).getTime())[0];

  if (matchedDoc && matchedDoc.fileId) {
    const resolved = resolveDocAttachmentMeta(matchedDoc.fileId, fileMap, profileAttMap);
    if (resolved) {
      return [
        {
          id: resolved.id,
          label: resolved.name || `Complete_Packet_${key}.pdf`,
          isPrimary: true,
        },
      ];
    }
  }

  const directFile = resolveDocAttachmentMeta(key, fileMap, profileAttMap);
  if (directFile) {
    return [{ id: directFile.id, label: directFile.name, isPrimary: true }];
  }

  return [];
}

export interface MissingAttachmentNotice {
  id: string;
  refId: string;
  clientName: string;
  source: 'profile' | 'document' | 'sheet';
  unitNumber?: string;
  propertyName?: string;
  alertMessage: 'No attachment';
  errorCode?: string;
  recordStatus?: string;
  submittedAt?: string;
  expectedPacketRef?: string;
  errorDetail?: string;
  remediation?: string;
}

export function findMissingPacketAttachments(state: AppState): MissingAttachmentNotice[] {
  const fileMap = new Map((state.managedFiles || []).map((f) => [f.id, f]));
  const profileAttMap = buildProfileAttachmentMap(state.clientProgramProfiles || []);
  const propMap = new Map((state.lihtcProperties || []).map((pr) => [pr.id, pr.name]));
  const allDocs = state.lihtcDocuments || [];
  const usedDocIds = new Set<string>();
  const missing: MissingAttachmentNotice[] = [];

  for (const p of state.clientProgramProfiles || []) {
    const matchingDocs = findMatchingDocsForProfile(p, allDocs);
    matchingDocs.forEach((d) => usedDocIds.add(d.id));
    const atts = collectAttachmentsForProfile(p, matchingDocs, fileMap);
    if (atts.length === 0) {
      const refId = p.clientFileNumber || p.id;
      const expectedPacketRef =
        p.combinedPacketFileId ||
        p.documents?.ticId ||
        p.generatedAttachments?.[0]?.id ||
        matchingDocs.find((d) => d.fileId && d.fileId !== 'NO_PACKET')?.fileId;
      const errorDetail = expectedPacketRef
        ? `Referenced packet file (${expectedPacketRef}) is missing from File Manager or has no PDF payload. Record is excluded from active report tables until a valid Complete Packet PDF is attached.`
        : `No Complete Packet PDF or TIC attachment is linked to this client profile. Record is excluded from active report tables until a Complete Packet PDF is compiled or attached.`;

      missing.push({
        id: p.id,
        refId,
        clientName: p.clientName || 'Applicant',
        source: 'profile',
        unitNumber: p.ticData?.unitNumber || matchingDocs[0]?.unitNumber || matchingDocs[0]?.unitId,
        propertyName:
          propMap.get(p.ticData?.propertyId || '') || p.ticData?.propertyName || p.programName,
        alertMessage: 'No attachment',
        errorCode: 'ERR_MISSING_PACKET_PDF',
        recordStatus: p.status || p.profileStatus || 'Active',
        submittedAt: p.submittedToComplianceAt || p.ticData?.effectiveDate || matchingDocs[0]?.uploadDate || '',
        expectedPacketRef,
        errorDetail,
        remediation:
          'Open the client profile or compliance packet panel to compile/attach a Complete Packet PDF, then refresh.',
      });
    }
  }

  for (const d of allDocs) {
    if (usedDocIds.has(d.id)) continue;
    const hasFile = Boolean(resolveDocAttachmentMeta(d.fileId, fileMap, profileAttMap));
    if (!hasFile) {
      const refId = (d.data?.clientFileNumber || d.formData?.clientFileNumber || '').trim() || d.id;
      const expectedPacketRef = d.fileId && d.fileId !== 'NO_PACKET' ? d.fileId : undefined;
      const errorDetail = expectedPacketRef
        ? `Compliance document (${d.documentType || 'LIHTC'}) references file ID (${expectedPacketRef}), which could not be resolved in File Manager. Excluded from report tables until re-attached.`
        : `Compliance document (${d.documentType || 'LIHTC'}) has no associated Complete Packet PDF attachment. Excluded from report tables until a PDF is uploaded.`;

      missing.push({
        id: d.id,
        refId,
        clientName: d.lastName || d.formData?.householdMembers?.[0]?.lastName || 'Applicant',
        source: 'document',
        unitNumber: d.unitNumber || d.unitId || d.formData?.unitNumber,
        propertyName: propMap.get(d.propertyId) || d.formData?.propertyName || d.propertyId,
        alertMessage: 'No attachment',
        errorCode: 'ERR_MISSING_DOC_ATTACHMENT',
        recordStatus: d.status || 'Pending Review',
        submittedAt: d.uploadDate || d.effectiveDate || '',
        expectedPacketRef,
        errorDetail,
        remediation: `Upload or link a Complete Packet PDF for this ${d.documentType || 'compliance'} record in File Manager.`,
      });
    }
  }

  return missing;
}

export async function syncComplianceQueueToConnectedSheet(state: AppState): Promise<void> {
  try {
    const status = await getSheetsBackendStatus();
    const targetSheetId = (status.linkedSheetId || state.linkedGoogleSheetId || COMPLIANCE_REVIEW_SPREADSHEET_ID).trim();
    if (!targetSheetId) return;

    const resolvedScriptUrl = resolveAppsScriptEndpoint(state, status);
    const ctx: SheetsRequestContext | null = status.serviceAccountConfigured
      ? { mode: 'service-account' }
      : resolvedScriptUrl
      ? { mode: 'apps-script', endpointUrl: resolvedScriptUrl }
      : null;

    if (!ctx) return;

    await ensurePacketPdfsCachedOnServer(state);
    const baseUrl = resolvePacketPdfBaseUrl(status);
    const serializeOpts: SheetSerializeOptions = { includeHyperlinks: true, baseUrl };

    const queueRows = serializePortalDatasetToRows('ampSccmsQueue', state, serializeOpts);
    await overwriteSheetValues(ctx, targetSheetId, 'AMP SCCMS Queue', queueRows).catch(async () => {
      await overwriteSheetValues(ctx, targetSheetId, 'Sheet1', queueRows).catch(() => {});
    });
    const genDocRows = serializePortalDatasetToRows('generatedDocuments', state, serializeOpts);
    await overwriteSheetValues(ctx, targetSheetId, 'Generated Documents', genDocRows).catch(() => {});
  } catch {
    // Silent non-blocking sync
  }
}

function normalizeSubmissionType(
  rawType?: string,
  ticOption?: string
): 'Recertification' | 'Initial Application' | 'Interim' {
  const combined = `${rawType || ''} ${ticOption || ''}`.trim().toLowerCase();
  if (/interim|mid[\s-]*year|change/.test(combined)) {
    return 'Interim';
  }
  if (/recert|annual/.test(combined)) {
    return 'Recertification';
  }
  return 'Initial Application';
}

export function serializePortalDatasetToRows(
  datasetKey: PortalDatasetKey,
  state: AppState,
  options: SheetSerializeOptions = {}
): string[][] {
  const fileMap = new Map((state.managedFiles || []).map((f) => [f.id, f]));
  const profileAttMap = buildProfileAttachmentMap(state.clientProgramProfiles || []);
  const propMap = new Map((state.lihtcProperties || []).map((pr) => [pr.id, pr.name]));
  const userMap = new Map((state.users || []).map((u) => [u.id, u]));
  const shouldHyperlink = Boolean(options.includeHyperlinks);
  const linkBaseUrl = options.baseUrl ?? resolvePacketPdfBaseUrl(null);
  const toPacketCell = (fileId: string | undefined, label: string): string => {
    const cleanId = String(fileId || '').trim();
    if (!shouldHyperlink || !cleanId || cleanId === 'NO_PACKET') {
      return label;
    }
    const url = buildPacketPdfUrl(cleanId, linkBaseUrl);
    return url ? formatSheetHyperlinkFormula(url, label || cleanId) : label;
  };

  switch (datasetKey) {
    case 'ampSccmsQueue': {
      const headers = [
        'Client ID Code',
        'Current Detail',
        'Submission Type',
        'Packet PDF Link',
        'Last Updated',
        'Status',
        'Agent Login',
        'Notes / Comments',
      ];

      const allDocs = state.lihtcDocuments || [];
      const usedDocIds = new Set<string>();
      const rows: string[][] = [];

      for (const p of state.clientProgramProfiles || []) {
        const matchingDocs = findMatchingDocsForProfile(p, allDocs);
        matchingDocs.forEach((d) => usedDocIds.add(d.id));
        const matchingDoc = matchingDocs[0];

        const ticData: Partial<LihtcTicFormData> | undefined = matchingDoc?.formData || p.ticData;
        const stats = computeTicIncomeAndAssets(ticData);
        const rowAttachments = collectAttachmentsForProfile(p, matchingDocs, fileMap);
        const primaryAtt = rowAttachments[0];
        if (!primaryAtt) {
          // Do not display on report if there is no associated packet attachment
          continue;
        }
        const packetFileId = primaryAtt.id;
        const packetLinkLabel = primaryAtt.label;

        const propName =
          propMap.get(ticData?.propertyId || '') ||
          ticData?.propertyName ||
          p.programName ||
          'LIHTC Program';
        const unitNum = ticData?.unitNumber || matchingDoc?.unitNumber || matchingDoc?.unitId || 'Pending';
        const isOverIncome =
          Boolean(ticData?.isOverIncome) ||
          (stats.incomeLimit > 0 && stats.annualIncome > stats.incomeLimit);
        const incomeSummary =
          stats.incomeLimit > 0
            ? `Income $${stats.annualIncome.toLocaleString()}/$${stats.incomeLimit.toLocaleString()} (${isOverIncome ? 'Over Income' : 'Within Limit'})`
            : stats.annualIncome > 0
            ? `Income $${stats.annualIncome.toLocaleString()}`
            : 'Income Pending';
        const currentDetail = `${p.clientName || 'Applicant'} · ${propName} · Unit ${unitNum} · ${incomeSummary}`;

        const decisionStatus =
          p.status === 'Approved' || p.status === 'Eligible'
            ? 'Approved'
            : p.status === 'Denied' || p.status === 'Not Eligible'
            ? 'Denied'
            : p.status === 'Corrections Requested'
            ? 'Awaiting Corrections'
            : matchingDoc?.status ||
              (p.submittedToCompliance
                ? 'Pending Review'
                : p.status || 'Submitted New Application');

        const agentLogin =
          matchingDoc?.submittedByUserName ||
          p.submittedToComplianceBy ||
          p.complianceReviewedBy ||
          'Portal Agent';

        const lastNote = (p.complianceReviewNotes || matchingDoc?.complianceReviewNotes || p.notes || '')
          .split('\n')
          .filter(Boolean)
          .slice(-1)[0] || 'Complete compliance packet attached';

        const updatedAt =
          matchingDoc?.uploadDate ||
          p.submittedToComplianceAt ||
          p.complianceReviewedAt ||
          p.submittedAt ||
          '';

        const submissionType = normalizeSubmissionType(
          p.certificationType || matchingDoc?.certificationType,
          ticData?.certificationOption
        );

        rows.push([
          p.clientFileNumber || p.id,
          currentDetail,
          submissionType,
          toPacketCell(packetFileId, packetLinkLabel),
          updatedAt ? new Date(updatedAt).toLocaleString() : '—',
          decisionStatus,
          agentLogin,
          lastNote.slice(0, 220),
        ]);
      }

      const seenStandaloneCfs = new Set<string>();
      const sortedStandaloneDocs = [...allDocs]
        .filter((d) => !usedDocIds.has(d.id) && Boolean(resolveDocAttachmentMeta(d.fileId, fileMap, profileAttMap)))
        .sort((a, b) => new Date(b.uploadDate || 0).getTime() - new Date(a.uploadDate || 0).getTime());

      for (const d of sortedStandaloneDocs) {
        const rawCf = (d.data?.clientFileNumber || d.formData?.clientFileNumber || '').trim();
        const cfCode = rawCf || d.id;
        if (rawCf && seenStandaloneCfs.has(rawCf.toLowerCase())) continue;
        if (rawCf) seenStandaloneCfs.add(rawCf.toLowerCase());

        const resolvedFile = resolveDocAttachmentMeta(d.fileId, fileMap, profileAttMap);
        const stats = computeTicIncomeAndAssets(d.formData);
        const isOverIncome =
          Boolean(d.formData?.isOverIncome) ||
          (stats.incomeLimit > 0 && stats.annualIncome > stats.incomeLimit);
        const propName = propMap.get(d.propertyId) || d.formData?.propertyName || d.propertyId || 'LIHTC Property';
        const unitNum = d.unitNumber || d.unitId || d.formData?.unitNumber || 'Unit TBD';
        const applicant = d.lastName || d.formData?.householdMembers?.[0]?.lastName || 'Applicant';
        const currentDetail = `${applicant} · ${propName} · Unit ${unitNum} · ${
          stats.incomeLimit > 0
            ? `Income $${stats.annualIncome.toLocaleString()}/$${stats.incomeLimit.toLocaleString()} (${isOverIncome ? 'Over Income' : 'Within Limit'})`
            : `$${stats.annualIncome.toLocaleString()} Annual`
        }`;
        const submissionType = normalizeSubmissionType(
          d.certificationType,
          d.formData?.certificationOption
        );
        rows.push([
          cfCode,
          currentDetail,
          submissionType,
          toPacketCell(d.fileId, resolvedFile?.name || `Complete_Packet_${cfCode}.pdf`),
          d.complianceReviewedAt || d.uploadDate ? new Date(d.complianceReviewedAt || d.uploadDate).toLocaleString() : '—',
          d.status || 'Pending Review',
          d.submittedByUserName || 'Portal Agent',
          (d.complianceReviewNotes || d.correctionNotes || d.notes || '').split('\n')[0]?.slice(0, 220) || d.documentType,
        ]);
      }

      return [headers, ...rows];
    }

    case 'timeClock': {
      const headers = [
        'Entry ID',
        'Emp ID',
        'Staff Name',
        'Role',
        'Date',
        'Time In',
        'Time Out',
        'Total Hours',
        'Shift Status',
        'Pay Period / Notes',
      ];
      const sortedEntries = [...(state.timeClockEntries || [])].sort(
        (a, b) => new Date(b.timeIn).getTime() - new Date(a.timeIn).getTime()
      );
      const rows = sortedEntries.map((entry) => {
        const usr = userMap.get(entry.userId);
        const inDate = new Date(entry.timeIn);
        const outDate = entry.timeOut ? new Date(entry.timeOut) : null;
        const nowMs = Date.now();
        const elapsedHours = ((outDate ? outDate.getTime() : nowMs) - inDate.getTime()) / 3600000;
        const safeHours = Number.isFinite(elapsedHours) && elapsedHours >= 0 ? elapsedHours : 0;

        let shiftStatus = 'Completed Shift';
        let notes = 'Recorded clock-in and clock-out pair';
        if (!outDate) {
          if (safeHours > 12) {
            shiftStatus = 'Missing Clock-Out (>12h)';
            notes = 'Shift exceeded 12h without clock-out punch — supervisor review needed';
          } else {
            shiftStatus = 'Clocked In / Active';
            notes = 'Staff member currently on active shift';
          }
        }

        return [
          entry.id,
          usr?.empId || `EMP-${entry.userId}`,
          usr?.name || `Staff #${entry.userId}`,
          usr?.position || usr?.role || 'Agent',
          entry.date || inDate.toLocaleDateString(),
          inDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          outDate ? outDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Open',
          `${safeHours.toFixed(2)} hrs`,
          shiftStatus,
          notes,
        ];
      });

      return [headers, ...rows];
    }

    case 'applicationOverview': {
      const headers = [
        'Client File #',
        'Applicant / Head of Household',
        'Property / Program',
        'Unit #',
        'Packet Status',
        'Compliance Decision',
        'Income vs Limit Stat',
        'Rent vs Limit Stat',
        'Over Income?',
        'Signature Status',
        'Attachments Count',
        'Combined Packet Filename',
        'Attachment File ID',
        'Last Updated',
      ];

      const allDocs = state.lihtcDocuments || [];
      const usedDocIds = new Set<string>();
      const rows: string[][] = [];

      for (const p of state.clientProgramProfiles || []) {
        const matchingDocs = findMatchingDocsForProfile(p, allDocs);
        matchingDocs.forEach((d) => usedDocIds.add(d.id));
        const matchingDoc = matchingDocs[0];

        const ticData: Partial<LihtcTicFormData> | undefined = matchingDoc?.formData || p.ticData;
        const stats = computeTicIncomeAndAssets(ticData);

        const rowAttachments = collectAttachmentsForProfile(p, matchingDocs, fileMap);
        const primaryAtt = rowAttachments[0];
        if (!primaryAtt) {
          // Exclude rows without a valid associated packet attachment
          continue;
        }
        const packetFileId = primaryAtt.id;
        const packetFileName = primaryAtt.label;
        const attachmentCount = 1;

        const isSigned =
          Boolean(p.allFormsSigned) ||
          Boolean(p.documents?.allDocsSignedByClient) ||
          Boolean(ticData?.tenantSignatureUrl) ||
          Object.keys(p.documentSignatures || {}).length > 0;

        const signatureStatus = isSigned
          ? 'Signed / Complete'
          : p.needsClientSignature || ticData?.needsClientSignature
          ? 'Needs Client Signature'
          : 'Pending Signature';

        const isOverIncome =
          Boolean(ticData?.isOverIncome) ||
          (stats.incomeLimit > 0 && stats.annualIncome > stats.incomeLimit);

        const incomeStatText =
          stats.incomeLimit > 0
            ? `$${stats.annualIncome.toLocaleString()} / $${stats.incomeLimit.toLocaleString()} (${isOverIncome ? 'Over Limit' : 'Within Limit'})`
            : stats.annualIncome > 0
            ? `$${stats.annualIncome.toLocaleString()} Annual`
            : 'Pending Income';

        const isOverRent = stats.rentLimit > 0 && stats.totalRent > stats.rentLimit;
        const rentStatText =
          stats.rentLimit > 0
            ? `$${stats.totalRent.toLocaleString()} / $${stats.rentLimit.toLocaleString()} (${isOverRent ? 'Exceeds Limit' : 'Within Limit'})`
            : stats.totalRent > 0
            ? `$${stats.totalRent.toLocaleString()} / mo`
            : 'N/A';

        const complianceDecision =
          matchingDoc?.status ||
          (p.status === 'Approved' || p.status === 'Eligible'
            ? 'Approved'
            : p.status === 'Denied' || p.status === 'Not Eligible'
            ? 'Denied'
            : p.status === 'Corrections Requested'
            ? 'Awaiting Corrections'
            : p.submittedToCompliance
            ? 'Pending Review'
            : 'Draft / Intake');

        rows.push([
          p.clientFileNumber || p.id,
          p.clientName || '',
          propMap.get(ticData?.propertyId || '') || ticData?.propertyName || p.programName || 'LIHTC Program',
          ticData?.unitNumber || matchingDoc?.unitNumber || matchingDoc?.unitId || 'Pending',
          p.status || 'Pending/Applied',
          complianceDecision,
          incomeStatText,
          rentStatText,
          stats.incomeLimit > 0 || ticData?.isOverIncome ? (isOverIncome ? 'Yes (Over Income)' : 'No (Within Limit)') : 'Pending',
          signatureStatus,
          String(attachmentCount),
          toPacketCell(packetFileId, packetFileName),
          packetFileId,
          p.submittedToComplianceAt || p.submittedAt || matchingDoc?.uploadDate || '',
        ]);
      }

      // Include any standalone LIHTC documents with a valid attachment
      const unmatchedDocs = allDocs.filter(
        (d) => !usedDocIds.has(d.id) && Boolean(resolveDocAttachmentMeta(d.fileId, fileMap, profileAttMap))
      );
      for (const d of unmatchedDocs) {
        const stats = computeTicIncomeAndAssets(d.formData);
        const isOverIncome =
          Boolean(d.formData?.isOverIncome) ||
          (stats.incomeLimit > 0 && stats.annualIncome > stats.incomeLimit);
        const resolvedFile = resolveDocAttachmentMeta(d.fileId, fileMap, profileAttMap);
        rows.push([
          (d.data?.clientFileNumber || d.formData?.clientFileNumber || '').trim() || d.id,
          d.lastName || d.formData?.householdMembers?.[0]?.lastName || 'Applicant',
          propMap.get(d.propertyId) || d.formData?.propertyName || d.propertyId || '',
          d.unitId || d.unitNumber || d.formData?.unitNumber || '',
          d.submittedToCompliance ? 'Compliance Review' : d.status,
          d.status,
          stats.incomeLimit > 0
            ? `$${stats.annualIncome.toLocaleString()} / $${stats.incomeLimit.toLocaleString()} (${isOverIncome ? 'Over Limit' : 'Within Limit'})`
            : `$${stats.annualIncome.toLocaleString()} Annual`,
          stats.rentLimit > 0
            ? `$${stats.totalRent.toLocaleString()} / $${stats.rentLimit.toLocaleString()} (${stats.totalRent > stats.rentLimit ? 'Exceeds Limit' : 'Within Limit'})`
            : `$${stats.totalRent.toLocaleString()} / mo`,
          isOverIncome ? 'Yes (Over Income)' : 'No (Within Limit)',
          d.signatureDataUrl || d.formData?.tenantSignatureUrl ? 'Signed / Complete' : 'Pending Signature',
          '1',
          toPacketCell(d.fileId, resolvedFile?.name || d.documentType),
          d.fileId || '',
          d.complianceReviewedAt || d.uploadDate || '',
        ]);
      }

      return [headers, ...rows];
    }

    case 'generatedDocuments': {
      const headers = [
        'Client File #',
        'Applicant Name',
        'Order #',
        'Document Title',
        'Filename',
        'Category / Type',
        'Size (KB)',
        'Signature Date',
        'Packet Status',
        'Attachment ID',
      ];
      const rows: string[][] = [];
      const seenAttIds = new Set<string>();

      for (const p of state.clientProgramProfiles || []) {
        const clientCf = p.clientFileNumber || p.id;
        const clientName = p.clientName || '';
        const packetStatus = p.status || 'Active';

        const pushGeneratedRow = (
          id: string | undefined,
          orderNum: number,
          title: string,
          filename: string,
          categoryType: string,
          sizeBytes: number,
          sigDate: string
        ) => {
          const cleanId = String(id || '').trim();
          if (!cleanId || seenAttIds.has(cleanId)) return;
          seenAttIds.add(cleanId);
          const mf = fileMap.get(cleanId);
          const resolvedName = mf?.name || filename;
          rows.push([
            clientCf,
            clientName,
            String(orderNum),
            title,
            toPacketCell(cleanId, resolvedName),
            categoryType,
            String(Math.max(1, Math.round((mf?.size || sizeBytes || 0) / 1024))),
            mf?.signatureDate || sigDate || p.certificationDate || 'Pending',
            packetStatus,
            cleanId,
          ]);
        };

        if (p.combinedPacketFileId) {
          pushGeneratedRow(
            p.combinedPacketFileId,
            0,
            'Complete Certification Packet (PDF)',
            `Complete_Packet_${clientCf}.pdf`,
            'Complete Packet PDF',
            0,
            p.certificationDate || ''
          );
        }

        for (const att of p.generatedAttachments || []) {
          pushGeneratedRow(
            att.id,
            att.order ?? 1,
            att.title || att.filename,
            att.filename,
            att.isCombinedPacket ? 'Complete Packet PDF' : att.key || 'Generated Form',
            att.size || 0,
            att.signatureDate || ''
          );
        }

        const docSlots: Array<{ label: string; id?: string; order: number; category: string }> = [
          { label: 'Housing Application', id: p.documents?.applicationId, order: 2, category: 'Housing Application' },
          { label: 'TIC-0059 Certification', id: p.documents?.ticId, order: 3, category: 'TIC-0059 Form' },
          { label: 'Consent to Release', id: p.documents?.consentId, order: 4, category: 'Consent Form' },
          { label: 'Qualification Documents', id: p.documents?.qualificationDocsId, order: 5, category: 'Qualification Docs' },
          { label: 'Program Guidelines', id: p.documents?.programGuidelinesId, order: 6, category: 'Program Guidelines' },
          { label: 'Acceptance of Program Rules', id: p.documents?.acceptanceOfProgramRulesId, order: 7, category: 'Rules Acceptance' },
          { label: 'Income Documentation', id: p.documents?.incomeId, order: 8, category: 'Income Docs' },
          { label: 'Agency Referral', id: p.documents?.agencyReferralId, order: 9, category: 'Agency Referral' },
        ];
        for (const slot of docSlots) {
          if (!slot.id) continue;
          pushGeneratedRow(
            slot.id,
            slot.order,
            slot.label,
            `${slot.label}.pdf`,
            slot.category,
            0,
            p.certificationDate || ''
          );
        }

        const customChecklistValues = Object.values(p.documents?.customChecklistDocs || {}) as Array<{
          checked?: boolean;
          fileId?: string;
          title?: string;
        }>;
        customChecklistValues.forEach((customDoc, idx) => {
          if (!customDoc?.fileId) return;
          pushGeneratedRow(
            customDoc.fileId,
            10 + idx,
            customDoc.title || 'Custom Checklist Attachment',
            `${customDoc.title || 'Custom_Checklist'}.pdf`,
            'Custom Checklist PDF',
            0,
            p.certificationDate || ''
          );
        });

        (p.verificationTrackers || []).forEach((vt, idx) => {
          if (!vt.fileId) return;
          pushGeneratedRow(
            vt.fileId,
            20 + idx,
            vt.docTitle || vt.docType,
            `${vt.docTitle || vt.docType}.pdf`,
            'Verification Attachment',
            0,
            vt.dateReceived || vt.dateSent || ''
          );
        });
      }

      for (const doc of state.lihtcDocuments || []) {
        if (!doc.fileId || seenAttIds.has(doc.fileId)) continue;
        seenAttIds.add(doc.fileId);
        const resolved = resolveDocAttachmentMeta(doc.fileId, fileMap, profileAttMap);
        const mf = fileMap.get(doc.fileId);
        const resolvedName = resolved?.name || `${doc.documentType}_${doc.id}.pdf`;
        rows.push([
          doc.data?.clientFileNumber || doc.formData?.clientFileNumber || doc.id,
          doc.lastName || doc.formData?.householdMembers?.[0]?.lastName || 'Applicant',
          '1',
          `${doc.documentType} (${doc.unitNumber || doc.unitId || 'Unit'})`,
          toPacketCell(doc.fileId, resolvedName),
          doc.documentType,
          String(Math.max(1, Math.round((mf?.size || 0) / 1024))),
          doc.complianceReviewedAt || doc.uploadDate || '',
          doc.status,
          doc.fileId,
        ]);
      }

      const complianceFolderIds = new Set(
        (state.folders || [])
          .filter((f) => f.name === 'Compliance' || f.name === 'Approved Compliance Documents')
          .map((f) => f.id)
      );
      for (const mf of state.managedFiles || []) {
        if (!mf.id || seenAttIds.has(mf.id)) continue;
        const isComplianceGenerated =
          (mf.parentId && complianceFolderIds.has(mf.parentId)) ||
          /^(pkt-|file-lihtc-|tic-|packet)/i.test(mf.id);
        if (!isComplianceGenerated) continue;
        seenAttIds.add(mf.id);
        rows.push([
          'Portal File',
          'Compliance Attachment',
          '1',
          mf.name,
          toPacketCell(mf.id, mf.name),
          mf.type === 'application/pdf' ? 'Generated PDF Attachment' : mf.type || 'Portal Document',
          String(Math.max(1, Math.round((mf.size || 0) / 1024))),
          mf.signatureDate || mf.uploadDate || '',
          'Uploaded / Generated',
          mf.id,
        ]);
      }

      return [headers, ...rows];
    }

    case 'clientProfiles': {
      const headers = [
        'Profile ID',
        'Client File #',
        'Client Name',
        'Email',
        'Phone',
        'Program',
        'Participation Status',
        'Submitted To Compliance',
        'Compliance Reviewed By',
        'Certification Type',
        'Certification Date',
        'Expiration Date',
        'Profile Status',
        'Attachments Count',
        'Combined Packet ID',
      ];
      const rows = (state.clientProgramProfiles || []).map((p) => {
        const packetId = p.combinedPacketFileId || p.documents?.ticId || p.documents?.applicationId || '';
        return [
          p.id || '',
          p.clientFileNumber || '',
          p.clientName || '',
          p.email || '',
          p.phone || '',
          p.programName || p.programId || '',
          p.status || '',
          p.submittedToCompliance ? 'Yes' : 'No',
          p.complianceReviewedBy || '',
          p.certificationType || '',
          p.certificationDate || '',
          p.certificationExpirationDate || '',
          p.profileStatus || 'Active',
          String(
            p.generatedAttachments?.length ||
              [p.combinedPacketFileId, p.documents?.applicationId, p.documents?.ticId].filter(Boolean).length
          ),
          toPacketCell(packetId, packetId),
        ];
      });
      return [headers, ...rows];
    }
    case 'complianceDocs': {
      const headers = [
        'Document ID',
        'Client File #',
        'Document Type',
        'Property',
        'Unit #',
        'Applicant / Last Name',
        'Status',
        'Over Income?',
        'Submitted To Compliance',
        'Submitted By',
        'Upload Date',
        'Reviewed By',
        'Reviewed At',
        'Packet / File ID',
      ];
      const rows = (state.lihtcDocuments || [])
        .filter((d: LihtcDocument) => Boolean(resolveDocAttachmentMeta(d.fileId, fileMap, profileAttMap)))
        .map((d: LihtcDocument) => {
          const resolved = resolveDocAttachmentMeta(d.fileId, fileMap, profileAttMap);
          return [
            d.id || '',
            d.data?.clientFileNumber || d.formData?.clientFileNumber || '',
            d.documentType || '',
            propMap.get(d.propertyId) || d.formData?.propertyName || d.propertyId || '',
            d.unitId || d.unitNumber || d.formData?.unitNumber || '',
            d.lastName || d.formData?.householdMembers?.[0]?.lastName || '',
            d.status || '',
            d.formData?.isOverIncome ? 'Yes (Over Income)' : 'No (Within Limit)',
            d.submittedToCompliance ? 'Yes' : 'No',
            d.submittedByUserName || '',
            d.uploadDate || '',
            d.complianceReviewedBy || '',
            d.complianceReviewedAt || '',
            toPacketCell(d.fileId, resolved?.name || d.fileId || ''),
          ];
        });
      return [headers, ...rows];
    }
    case 'checklistItems': {
      const headers = [
        'Item ID',
        'Key',
        'Title',
        'Category',
        'Required',
        'Created By',
        'Created At',
        'Description',
      ];
      const rows = (state.customComplianceChecklistItems || []).map(
        (c: CustomComplianceChecklistTemplate) => [
          c.id || '',
          c.key || '',
          c.title || '',
          c.category || '',
          c.required ? 'Yes' : 'No',
          c.createdBy || '',
          c.createdAt || '',
          c.description || '',
        ]
      );
      return [headers, ...rows];
    }
    case 'irReports': {
      const headers = [
        'Report ID',
        'Report Date',
        'Incident Date',
        'Subject',
        'Submitted By',
        'Attachment',
        'Details',
      ];
      const rows = (state.irReports || []).map((r: IRReport) => [
        r.id || '',
        r.reportDate || '',
        r.incidentDate || '',
        r.subject || '',
        r.submittedBy || '',
        r.attachment?.name || '',
        (r.details || '').slice(0, 500),
      ]);
      return [headers, ...rows];
    }
    case 'invoices': {
      const headers = ['Invoice ID', 'Client', 'Email', 'Date', 'Subtotal', 'Tax', 'Total', 'Status', 'Description'];
      const rows = (state.invoices || []).map((inv) => [
        inv.id || '',
        inv.client || '',
        inv.email || '',
        inv.date || '',
        inv.subtotal.toFixed(2),
        inv.tax.toFixed(2),
        inv.total.toFixed(2),
        inv.status || '',
        inv.description || '',
      ]);
      return [headers, ...rows];
    }
    case 'leads': {
      const headers = ['Lead ID', 'Submission Date', 'Full Name', 'Company', 'Email', 'Phone', 'Status', 'Budget'];
      const rows = (state.leads || []).map((lead) => [
        lead.id || '',
        lead.submissionDate || '',
        lead.fullName || '',
        lead.companyName || '',
        lead.email || '',
        lead.phone || '',
        lead.status || '',
        lead.budget || '',
      ]);
      return [headers, ...rows];
    }
  }
}

export function parseChecklistRowsFromSheet(rows: string[][]): CustomComplianceChecklistTemplate[] {
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const idx = (name: string, fallback: number) => {
    const found = headers.findIndex((h) => h.includes(name));
    return found >= 0 ? found : fallback;
  };
  const idIdx = idx('id', 0);
  const keyIdx = idx('key', 1);
  const titleIdx = idx('title', 2);
  const catIdx = idx('category', 3);
  const reqIdx = idx('required', 4);
  const byIdx = idx('created by', 5);
  const atIdx = idx('created at', 6);
  const descIdx = idx('description', 7);

  return rows
    .slice(1)
    .filter((r) => (r[titleIdx] || '').trim() !== '')
    .map((r, i) => {
      const rawTitle = (r[titleIdx] || '').trim();
      const rawReq = (r[reqIdx] || '').trim().toLowerCase();
      return {
        id: (r[idIdx] || '').trim() || `custom-chk-sheet-${Date.now()}-${i}`,
        key:
          (r[keyIdx] || '').trim() ||
          `custom_${rawTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        title: rawTitle,
        category: (r[catIdx] || '').trim() || 'Compliance & Program Requirements',
        required: rawReq === 'yes' || rawReq === 'true' || rawReq === '1' || rawReq === 'required',
        createdBy: (r[byIdx] || '').trim() || 'Google Sheets Import',
        createdAt: (r[atIdx] || '').trim() || new Date().toISOString(),
        description: (r[descIdx] || '').trim() || undefined,
      };
    });
}

export function parseClientProfileUpdatesFromSheet(
  rows: string[][],
  existingProfiles: ClientProgramProfile[]
): { updated: ClientProgramProfile[]; addedCount: number; updatedCount: number } {
  if (rows.length < 2) {
    return { updated: existingProfiles, addedCount: 0, updatedCount: 0 };
  }
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const col = (needle: string, fallback: number) => {
    const found = headers.findIndex((h) => h.includes(needle));
    return found >= 0 ? found : fallback;
  };
  const idCol = col('profile id', 0);
  const cfCol = col('file #', 1);
  const nameCol = col('client name', 2);
  const emailCol = col('email', 3);
  const phoneCol = col('phone', 4);
  const progCol = col('program', 5);
  const statusCol = col('participation status', 6);
  const certTypeCol = col('certification type', 9);
  const certDateCol = col('certification date', 10);
  const expDateCol = col('expiration date', 11);
  const profStatusCol = col('profile status', 12);

  const next = [...existingProfiles];
  let addedCount = 0;
  let updatedCount = 0;

  for (const row of rows.slice(1)) {
    const name = (row[nameCol] || '').trim();
    const cf = (row[cfCol] || '').trim();
    const rowId = (row[idCol] || '').trim();
    if (!name && !cf && !rowId) continue;

    const existingIdx = next.findIndex(
      (p) => (rowId && p.id === rowId) || (cf && p.clientFileNumber === cf)
    );
    const profStatusRaw = (row[profStatusCol] || '').trim();
    const profileStatus: 'Active' | 'Inactive' | 'Pending' =
      profStatusRaw === 'Inactive' || profStatusRaw === 'Pending' ? profStatusRaw : 'Active';

    if (existingIdx >= 0) {
      const existing = next[existingIdx];
      next[existingIdx] = {
        ...existing,
        clientName: name || existing.clientName,
        email: (row[emailCol] || '').trim() || existing.email,
        phone: (row[phoneCol] || '').trim() || existing.phone,
        programName: (row[progCol] || '').trim() || existing.programName,
        certificationType: (row[certTypeCol] || '').trim() || existing.certificationType,
        certificationDate: (row[certDateCol] || '').trim() || existing.certificationDate,
        certificationExpirationDate:
          (row[expDateCol] || '').trim() || existing.certificationExpirationDate,
        profileStatus,
      };
      updatedCount++;
    } else {
      const newProfile: ClientProgramProfile = {
        id: rowId || `profile-sheet-${Date.now()}-${addedCount}`,
        clientFileNumber: cf || `CF-${Date.now().toString().slice(-6)}-${addedCount}`,
        clientId: `client-sheet-${Date.now()}-${addedCount}`,
        clientName: name || 'Imported Client',
        email: (row[emailCol] || '').trim() || undefined,
        phone: (row[phoneCol] || '').trim() || undefined,
        programId: 'imported-sheet',
        programName: (row[progCol] || '').trim() || 'AMPCG Housing Program',
        status: ((row[statusCol] || '').trim() as any) || 'Submitted New Application',
        profileStatus,
        certificationType: (row[certTypeCol] || '').trim() || 'Initial Certification',
        certificationDate: (row[certDateCol] || '').trim() || undefined,
        certificationExpirationDate: (row[expDateCol] || '').trim() || undefined,
        submittedToCompliance: false,
        documents: {
          app: false,
          tic: false,
          qualificationDocs: false,
          consentToRelease: false,
          programGuidelines: false,
          acceptanceOfProgramRules: false,
        },
        notes: `[${new Date().toLocaleString()}] Imported from Google Sheets Data Manager.\n`,
      };
      next.unshift(newProfile);
      addedCount++;
    }
  }

  return { updated: next, addedCount, updatedCount };
}

export interface FullPortalExportResult {
  success: boolean;
  mode: 'google-sheets' | 'xlsx-fallback';
  exportedTabs: string[];
  totalRowsExported: number;
  missingAttachmentCount: number;
  message: string;
}

export async function exportAllPortalDataToSheet(
  state: AppState,
  targetSpreadsheetId = COMPLIANCE_REVIEW_SPREADSHEET_ID
): Promise<FullPortalExportResult> {
  const missingList = findMissingPacketAttachments(state);
  const datasetsToExport = PORTAL_DATASET_META.filter((m) => !m.hiddenFromSelector);

  const status = await getSheetsBackendStatus().catch(() => ({
    serviceAccountConfigured: false,
    serviceAccountEmail: null,
    envAppsScriptConfigured: false,
    linkedSheetId: null,
    linkedSheetTitle: null,
    publicBaseUrl: null,
  }));

  await ensurePacketPdfsCachedOnServer(state);
  const baseUrl = resolvePacketPdfBaseUrl(status);
  const serializeOpts: SheetSerializeOptions = {
    includeHyperlinks: Boolean(baseUrl),
    baseUrl,
  };

  const serializedTabs = datasetsToExport.map((meta) => ({
    meta,
    rows: serializePortalDatasetToRows(meta.key, state, serializeOpts),
  }));
  const totalRowsExported = serializedTabs.reduce(
    (sum, t) => sum + Math.max(0, t.rows.length - 1),
    0
  );

  const effectiveSheetId = (targetSpreadsheetId || state.linkedGoogleSheetId || status.linkedSheetId || COMPLIANCE_REVIEW_SPREADSHEET_ID).trim();
  const resolvedScriptUrl = resolveAppsScriptEndpoint(state, status);
  const ctx: SheetsRequestContext | null = status.serviceAccountConfigured
    ? { mode: 'service-account' }
    : resolvedScriptUrl
    ? { mode: 'apps-script', endpointUrl: resolvedScriptUrl }
    : null;

  if (ctx && effectiveSheetId) {
    try {
      const metaRes = await getSpreadsheetMetadata(ctx, effectiveSheetId, 'AMP SCCMS Queue');
      let existingSheets = [...(metaRes.metadata?.sheets || [])];
      const gid0Tab =
        existingSheets.find((s) => String(s.sheetId) === COMPLIANCE_REVIEW_SPREADSHEET_GID)?.title ||
        existingSheets[0]?.title;

      const exportedTabs: string[] = [];
      for (const item of serializedTabs) {
        let targetTab = existingSheets.find(
          (s) => s.title.toLowerCase() === item.meta.defaultTabTitle.toLowerCase()
        )?.title;

        if (!targetTab && item.meta.key === 'ampSccmsQueue' && gid0Tab) {
          targetTab = gid0Tab;
        }

        if (!targetTab) {
          const added = await addSheetTab(ctx, effectiveSheetId, item.meta.defaultTabTitle).catch(() => null);
          if (added) {
            existingSheets.push(added);
            targetTab = added.title;
          }
        }

        if (targetTab) {
          await overwriteSheetValues(ctx, effectiveSheetId, targetTab, item.rows);
          exportedTabs.push(targetTab);
        }
      }

      if (gid0Tab && !exportedTabs.includes(gid0Tab)) {
        const queueData = serializedTabs.find((t) => t.meta.key === 'ampSccmsQueue')?.rows;
        if (queueData) {
          await overwriteSheetValues(ctx, effectiveSheetId, gid0Tab, queueData).catch(() => {});
          exportedTabs.unshift(gid0Tab);
        }
      }

      return {
        success: true,
        mode: 'google-sheets',
        exportedTabs,
        totalRowsExported,
        missingAttachmentCount: missingList.length,
        message: `Exported all ${exportedTabs.length} portal worksheets (${totalRowsExported} rows) to Google Sheet (${effectiveSheetId.slice(0, 8)}…).${
          missingList.length > 0
            ? ` Alert: ${missingList.length} record(s) have No attachment and were excluded from the report.`
            : ''
        }`,
      };
    } catch {
      // Fallback to complete Excel workbook download when remote Google Sheet rejects write
    }
  }

  exportPortalWorkbookToXlsx(state, 'AMPCG_All_Portal_Data.xlsx');
  return {
    success: true,
    mode: 'xlsx-fallback',
    exportedTabs: datasetsToExport.map((d) => d.defaultTabTitle),
    totalRowsExported,
    missingAttachmentCount: missingList.length,
    message: `Exported all ${datasetsToExport.length} portal datasets (${totalRowsExported} rows) to AMPCG_All_Portal_Data.xlsx for Google Sheet ${effectiveSheetId.slice(0, 8)}….${
      missingList.length > 0
        ? ` Alert: ${missingList.length} record(s) have No attachment and were excluded from the report.`
        : ''
    }`,
  };
}

export interface FullPortalImportResult {
  patch: Partial<AppState>;
  importedSheets: string[];
  counts: {
    profiles: number;
    complianceDocs: number;
    timeClock: number;
    irReports: number;
    invoices: number;
    leads: number;
    checklistItems: number;
  };
  missingAttachmentItems: MissingAttachmentNotice[];
  summaryText: string;
}

export function detectDatasetFromRows(sheetName: string, rows: string[][]): PortalDatasetKey | null {
  const nameLower = (sheetName || '').trim().toLowerCase();
  const headersLower = (rows[0] || []).map((h) => String(h || '').trim().toLowerCase());
  const hasHeader = (needle: string) => headersLower.some((h) => h.includes(needle));

  if (nameLower.includes('time clock') || (hasHeader('entry id') && hasHeader('time in'))) return 'timeClock';
  if (nameLower.includes('invoice') || (hasHeader('invoice id') && hasHeader('subtotal'))) return 'invoices';
  if (nameLower.includes('lead') || (hasHeader('lead id') && hasHeader('full name'))) return 'leads';
  if (nameLower.includes('ir report') || nameLower.includes('incident') || (hasHeader('report id') && hasHeader('incident date'))) return 'irReports';
  if (nameLower.includes('checklist') || (hasHeader('item id') && hasHeader('required'))) return 'checklistItems';
  if (nameLower.includes('generated document') || (hasHeader('document title') && hasHeader('attachment id'))) return 'generatedDocuments';
  if (nameLower.includes('compliance & tic') || (hasHeader('document id') && hasHeader('document type'))) return 'complianceDocs';
  if (nameLower.includes('client profile') || (hasHeader('profile id') && hasHeader('client name'))) return 'clientProfiles';
  if (nameLower.includes('application overview') || (hasHeader('client file #') && hasHeader('compliance decision'))) return 'applicationOverview';
  if (nameLower.includes('amp sccms') || nameLower.includes('sheet1') || hasHeader('client id code') || hasHeader('packet pdf code') || hasHeader('submission type')) return 'ampSccmsQueue';
  return null;
}

export function mergeImportedTabDatasetsIntoState(
  tabEntries: Array<{ sheetName: string; rows: string[][] }>,
  state: AppState
): FullPortalImportResult {
  const fileMap = new Map((state.managedFiles || []).map((f) => [f.id, f]));
  const fileByNameMap = new Map(
    (state.managedFiles || []).map((f) => [f.name.trim().toLowerCase(), f])
  );
  let nextProfiles = [...(state.clientProgramProfiles || [])];
  let nextDocs = [...(state.lihtcDocuments || [])];
  let nextTimeClock = [...(state.timeClockEntries || [])];
  let nextIrReports = [...(state.irReports || [])];
  let nextInvoices = [...(state.invoices || [])];
  let nextLeads = [...(state.leads || [])];
  let nextChecklist = [...(state.customComplianceChecklistItems || [])];

  const importedSheets: string[] = [];
  const missingAttachmentItems: MissingAttachmentNotice[] = [];
  const counts = {
    profiles: 0,
    complianceDocs: 0,
    timeClock: 0,
    irReports: 0,
    invoices: 0,
    leads: 0,
    checklistItems: 0,
  };

  for (const entry of tabEntries) {
    const cleanRows = normalizeComplianceReviewSheetRows(entry.rows);
    if (cleanRows.length < 2) continue;

    const datasetKey = detectDatasetFromRows(entry.sheetName, cleanRows);
    if (!datasetKey) continue;
    importedSheets.push(entry.sheetName);

    const headers = cleanRows[0].map((h) => h.trim().toLowerCase());
    const findCol = (needles: string[], fallback = -1) => {
      const idx = headers.findIndex((h) => needles.some((n) => h.includes(n)));
      return idx >= 0 ? idx : fallback;
    };

    if (datasetKey === 'clientProfiles') {
      const { updated, addedCount, updatedCount } = parseClientProfileUpdatesFromSheet(cleanRows, nextProfiles);
      nextProfiles = updated;
      counts.profiles += addedCount + updatedCount;
    } else if (datasetKey === 'checklistItems') {
      const parsed = parseChecklistRowsFromSheet(cleanRows);
      const map = new Map<string, CustomComplianceChecklistTemplate>();
      nextChecklist.forEach((c) => map.set(c.key, c));
      parsed.forEach((c) => map.set(c.key, c));
      nextChecklist = Array.from(map.values());
      counts.checklistItems += parsed.length;
    } else if (datasetKey === 'ampSccmsQueue' || datasetKey === 'applicationOverview') {
      const cfCol = findCol(['client id code', 'client file #', 'file #'], 0);
      const detailCol = findCol(['current detail', 'applicant / head of household', 'client name'], 1);
      const subTypeCol = findCol(['submission type', 'certification type'], 2);
      const codeCol = findCol(['packet pdf code', 'attachment file id', 'file id', 'packet id'], -1);
      const linkCol = findCol(['packet pdf link', 'combined packet filename'], 3);
      const statusCol = findCol(['compliance decision', 'status'], 5);
      const agentCol = findCol(['agent login', 'submitted by'], 6);
      const notesCol = findCol(['notes', 'comments'], 7);

      for (const r of cleanRows.slice(1)) {
        const cf = String(r[cfCol] ?? '').trim();
        if (!cf || cf === 'No pending or review items' || cf === 'No records with packet attachments') continue;

        const rawCode = codeCol >= 0 ? parseSpreadsheetHyperlink(String(r[codeCol] ?? '')).displayText : '';
        const parsedLink = linkCol >= 0 ? parseSpreadsheetHyperlink(String(r[linkCol] ?? '')) : { displayText: '', url: '', fileId: '' };
        const rawLink = parsedLink.displayText;
        const rawSubType = subTypeCol >= 0 ? String(r[subTypeCol] ?? '').trim() : '';
        const rawDetail = detailCol >= 0 ? String(r[detailCol] ?? '').trim() : '';
        const clientName = rawDetail.split('·')[0]?.trim() || cf;
        const statusText = statusCol >= 0 ? String(r[statusCol] ?? '').trim() : 'Pending Review';
        const agentText = agentCol >= 0 ? String(r[agentCol] ?? '').trim() : 'Sheets Import';
        const noteText = notesCol >= 0 ? String(r[notesCol] ?? '').trim() : '';

        const matchedByCode = rawCode && fileMap.has(rawCode) ? fileMap.get(rawCode) : undefined;
        const matchedByName =
          !matchedByCode && rawLink ? fileByNameMap.get(rawLink.trim().toLowerCase()) : undefined;
        const resolvedFileId = matchedByCode?.id || matchedByName?.id || parsedLink.fileId || '';

        const hasPacketRef =
          Boolean(resolvedFileId) ||
          Boolean(rawCode && rawCode !== 'NO_PACKET' && !/^(not generated|no attachment|none|-)$/i.test(rawCode)) ||
          Boolean(rawLink && !/^(not generated|no attachment|no packet|none|-)$/i.test(rawLink));

        const existingIdx = nextProfiles.findIndex(
          (p) => (p.clientFileNumber || '').trim().toLowerCase() === cf.toLowerCase() || p.id === cf
        );

        const mappedStatus: ClientProgramProfile['status'] =
          /approved|eligible/i.test(statusText)
            ? 'Approved'
            : /denied|not eligible|reject/i.test(statusText)
            ? 'Denied'
            : /correction/i.test(statusText)
            ? 'Corrections Requested'
            : 'Compliance Review';

        const mappedSubmissionType = rawSubType
          ? normalizeSubmissionType(rawSubType)
          : undefined;

        if (!hasPacketRef) {
          missingAttachmentItems.push({
            id: existingIdx >= 0 ? nextProfiles[existingIdx].id : `sheet-row-${cf}`,
            refId: cf,
            clientName,
            source: 'sheet',
            alertMessage: 'No attachment',
            errorCode: 'ERR_SHEET_NO_ATTACHMENT',
            recordStatus: statusText || 'Pending Review',
            expectedPacketRef: rawCode || rawLink || undefined,
            errorDetail:
              'Imported worksheet row does not reference a valid Complete Packet PDF filename or File ID. Excluded from report tables until matched.',
            remediation:
              'Attach the Complete Packet PDF in the portal or verify the Packet PDF Link / File ID column in the spreadsheet.',
          });
          continue;
        }

        const existingAttValid =
          existingIdx >= 0 &&
          Boolean(
            (nextProfiles[existingIdx].combinedPacketFileId &&
              fileMap.has(nextProfiles[existingIdx].combinedPacketFileId!)) ||
              resolvedFileId
          );

        if (existingIdx >= 0) {
          const prevP = nextProfiles[existingIdx];
          nextProfiles[existingIdx] = {
            ...prevP,
            status: mappedStatus,
            ...(mappedSubmissionType ? { certificationType: mappedSubmissionType } : {}),
            submittedToCompliance: true,
            submittedToComplianceBy: agentText || prevP.submittedToComplianceBy,
            complianceReviewNotes: noteText || prevP.complianceReviewNotes,
            combinedPacketFileId: resolvedFileId || prevP.combinedPacketFileId,
          };
          if (!existingAttValid) {
            missingAttachmentItems.push({
              id: prevP.id,
              refId: cf,
              clientName: prevP.clientName || clientName,
              source: 'sheet',
              alertMessage: 'No attachment',
              errorCode: 'ERR_SHEET_NO_ATTACHMENT',
              recordStatus: mappedStatus,
              expectedPacketRef: rawCode || rawLink || prevP.combinedPacketFileId || undefined,
              errorDetail:
                'Matched profile has no valid Complete Packet PDF file in File Manager. Excluded from report tables until a packet PDF is attached.',
              remediation:
                'Open the client profile to generate or upload the Complete Packet PDF.',
            });
          }
          counts.profiles++;
        } else if (resolvedFileId) {
          nextProfiles.unshift({
            id: `profile-imp-${Date.now()}-${counts.profiles}`,
            clientFileNumber: cf,
            clientId: `client-imp-${Date.now()}-${counts.profiles}`,
            clientName,
            programId: 'amp-lihtc',
            programName: 'AMPCG Compliance Program',
            certificationType: mappedSubmissionType || 'Initial Application',
            status: mappedStatus,
            profileStatus: 'Active',
            submittedToCompliance: true,
            submittedToComplianceAt: new Date().toISOString(),
            submittedToComplianceBy: agentText,
            combinedPacketFileId: resolvedFileId,
            documents: {
              app: false,
              tic: true,
              ticId: resolvedFileId,
              qualificationDocs: false,
              consentToRelease: false,
              programGuidelines: false,
              acceptanceOfProgramRules: false,
            },
            notes: `[${new Date().toLocaleString()}] Imported from Google Sheet: ${noteText}\n`,
          });
          counts.profiles++;
        } else {
          missingAttachmentItems.push({
            id: `sheet-row-${cf}`,
            refId: cf,
            clientName,
            source: 'sheet',
            alertMessage: 'No attachment',
          });
        }
      }
    } else if (datasetKey === 'complianceDocs') {
      const idCol = findCol(['document id'], 0);
      const cfCol = findCol(['client file #'], 1);
      const typeCol = findCol(['document type'], 2);
      const propCol = findCol(['property'], 3);
      const unitCol = findCol(['unit'], 4);
      const nameCol = findCol(['applicant', 'last name'], 5);
      const statusCol = findCol(['status'], 6);
      const fileCol = findCol(['packet / file id', 'file id'], 13);

      for (const r of cleanRows.slice(1)) {
        const docId = String(r[idCol] ?? '').trim();
        const cf = String(r[cfCol] ?? '').trim();
        const fId = fileCol >= 0 ? String(r[fileCol] ?? '').trim() : '';
        if (!docId && !cf) continue;
        if (!fId || !fileMap.has(fId)) {
          missingAttachmentItems.push({
            id: docId || cf,
            refId: cf || docId,
            clientName: String(r[nameCol] ?? '').trim() || 'Applicant',
            source: 'sheet',
            alertMessage: 'No attachment',
          });
          continue;
        }
        const existingIdx = nextDocs.findIndex((d) => (docId && d.id === docId) || (cf && d.data?.clientFileNumber === cf));
        const rawStatus = String(r[statusCol] ?? '').trim();
        const docStatus: LihtcDocumentStatus =
          rawStatus === 'Approved'
            ? 'Approved'
            : rawStatus === 'Rejected' || rawStatus === 'Denied'
            ? 'Denied'
            : rawStatus === 'Corrections Needed' || rawStatus === 'Awaiting Corrections'
            ? 'Awaiting Corrections'
            : 'Pending Review';
        if (existingIdx >= 0) {
          nextDocs[existingIdx] = {
            ...nextDocs[existingIdx],
            status: docStatus,
            fileId: fId,
          };
        } else {
          nextDocs.unshift({
            id: docId || `doc-imp-${Date.now()}-${counts.complianceDocs}`,
            propertyId: String(r[propCol] ?? '').trim() || 'imported',
            fileId: fId,
            documentType: (String(r[typeCol] ?? '').trim() as LihtcDocument['documentType']) || 'TIC',
            effectiveDate: new Date().toISOString().split('T')[0],
            uploadDate: new Date().toISOString(),
            status: docStatus,
            submittedToCompliance: true,
            unitId: String(r[unitCol] ?? '').trim(),
            unitNumber: String(r[unitCol] ?? '').trim(),
            lastName: String(r[nameCol] ?? '').trim(),
            data: cf ? { clientFileNumber: cf } : undefined,
            notes: 'Imported from Sheets report.',
          });
        }
        counts.complianceDocs++;
      }
    } else if (datasetKey === 'timeClock') {
      const idCol = findCol(['entry id'], 0);
      const empCol = findCol(['emp id'], 1);
      const staffCol = findCol(['staff name'], 2);
      const dateCol = findCol(['date'], 4);
      const inCol = findCol(['time in'], 5);
      const outCol = findCol(['time out'], 6);
      const existingIds = new Set(nextTimeClock.map((t) => String(t.id)));
      for (const r of cleanRows.slice(1)) {
        const entryId = String(r[idCol] ?? '').trim();
        if (!entryId || entryId === 'No time clock entries recorded' || existingIds.has(entryId)) continue;
        const empId = String(r[empCol] ?? '').trim();
        const staffName = String(r[staffCol] ?? '').trim();
        const dateStr = String(r[dateCol] ?? '').trim() || new Date().toISOString().split('T')[0];
        const inStr = String(r[inCol] ?? '').trim();
        const outStr = String(r[outCol] ?? '').trim();
        const matchedUser = (state.users || []).find(
          (u) => (empId && u.empId === empId) || (staffName && u.name.toLowerCase() === staffName.toLowerCase())
        );
        const parsedIn = new Date(`${dateStr} ${inStr}`);
        const parsedOut = outStr && outStr !== 'Open' ? new Date(`${dateStr} ${outStr}`) : null;
        nextTimeClock.unshift({
          id: entryId,
          userId: matchedUser?.id || 0,
          date: dateStr,
          timeIn: isNaN(parsedIn.getTime()) ? new Date().toISOString() : parsedIn.toISOString(),
          timeOut: parsedOut && !isNaN(parsedOut.getTime()) ? parsedOut.toISOString() : undefined,
        });
        existingIds.add(entryId);
        counts.timeClock++;
      }
    } else if (datasetKey === 'irReports') {
      const idCol = findCol(['report id'], 0);
      const reportDateCol = findCol(['report date'], 1);
      const incDateCol = findCol(['incident date'], 2);
      const subjCol = findCol(['subject'], 3);
      const byCol = findCol(['submitted by'], 4);
      const detailsCol = findCol(['details'], 6);
      const existingIds = new Set(nextIrReports.map((ir) => ir.id));
      for (const r of cleanRows.slice(1)) {
        const id = String(r[idCol] ?? '').trim();
        const subject = String(r[subjCol] ?? '').trim();
        if (!id && !subject) continue;
        if (id && existingIds.has(id)) continue;
        nextIrReports.unshift({
          id: id || `ir-imp-${Date.now()}-${counts.irReports}`,
          reportDate: String(r[reportDateCol] ?? '').trim() || new Date().toISOString().split('T')[0],
          incidentDate: String(r[incDateCol] ?? '').trim() || new Date().toISOString().split('T')[0],
          subject: subject || 'Imported Incident Report',
          submittedBy: String(r[byCol] ?? '').trim() || 'Sheets Import',
          details: String(r[detailsCol] ?? '').trim(),
        });
        counts.irReports++;
      }
    } else if (datasetKey === 'invoices') {
      const idCol = findCol(['invoice id'], 0);
      const clientCol = findCol(['client'], 1);
      const emailCol = findCol(['email'], 2);
      const dateCol = findCol(['date'], 3);
      const subCol = findCol(['subtotal'], 4);
      const taxCol = findCol(['tax'], 5);
      const totCol = findCol(['total'], 6);
      const statCol = findCol(['status'], 7);
      const descCol = findCol(['description'], 8);
      const existingIds = new Set(nextInvoices.map((inv) => inv.id));
      for (const r of cleanRows.slice(1)) {
        const id = String(r[idCol] ?? '').trim();
        const client = String(r[clientCol] ?? '').trim();
        if (!id && !client) continue;
        if (id && existingIds.has(id)) continue;
        const subtotal = parseFloat(String(r[subCol] ?? '0').replace(/[^0-9.-]/g, '')) || 0;
        const tax = parseFloat(String(r[taxCol] ?? '0').replace(/[^0-9.-]/g, '')) || 0;
        const total = parseFloat(String(r[totCol] ?? '0').replace(/[^0-9.-]/g, '')) || subtotal + tax;
        const rawStatus = String(r[statCol] ?? '').trim();
        const status: 'Paid' | 'Pending' | 'Overdue' =
          rawStatus === 'Paid' || rawStatus === 'Overdue' ? rawStatus : 'Pending';
        nextInvoices.unshift({
          id: id || `INV-IMP-${Date.now()}-${counts.invoices}`,
          client: client || 'Imported Client',
          email: String(r[emailCol] ?? '').trim(),
          date: String(r[dateCol] ?? '').trim() || new Date().toISOString().split('T')[0],
          subtotal,
          tax,
          total,
          status,
          description: String(r[descCol] ?? '').trim() || 'Imported via Sheets',
        });
        counts.invoices++;
      }
    } else if (datasetKey === 'leads') {
      const idCol = findCol(['lead id'], 0);
      const dateCol = findCol(['submission date'], 1);
      const nameCol = findCol(['full name'], 2);
      const compCol = findCol(['company'], 3);
      const emailCol = findCol(['email'], 4);
      const phoneCol = findCol(['phone'], 5);
      const statCol = findCol(['status'], 6);
      const budgetCol = findCol(['budget'], 7);
      const existingIds = new Set(nextLeads.map((l) => String(l.id)));
      for (const r of cleanRows.slice(1)) {
        const fullName = String(r[nameCol] ?? '').trim();
        const email = String(r[emailCol] ?? '').trim();
        if (!fullName && !email) continue;
        const rawId = String(r[idCol] ?? '').trim();
        if (rawId && existingIds.has(rawId)) continue;
        const rawStatus = String(r[statCol] ?? '').trim();
        const status: 'New' | 'Contacted' | 'Archived' | 'Prospect' =
          rawStatus === 'Contacted' || rawStatus === 'Archived' || rawStatus === 'Prospect'
            ? rawStatus
            : 'New';
        nextLeads.unshift({
          id: rawId || `lead-imp-${Date.now()}-${counts.leads}`,
          submissionDate: String(r[dateCol] ?? '').trim() || new Date().toISOString(),
          fullName: fullName || 'Imported Lead',
          companyName: String(r[compCol] ?? '').trim(),
          email,
          phone: String(r[phoneCol] ?? '').trim(),
          businessDescription: 'Imported via Sheets Report',
          productsServices: 'Compliance Services',
          targetAudience: '',
          websiteGoals: [],
          marketingGoals: [],
          budget: String(r[budgetCol] ?? '').trim(),
          status,
        });
        counts.leads++;
      }
    }
  }

  const patch: Partial<AppState> = {};
  if (counts.profiles > 0) patch.clientProgramProfiles = nextProfiles;
  if (counts.complianceDocs > 0) patch.lihtcDocuments = nextDocs;
  if (counts.timeClock > 0) patch.timeClockEntries = nextTimeClock;
  if (counts.irReports > 0) patch.irReports = nextIrReports;
  if (counts.invoices > 0) patch.invoices = nextInvoices;
  if (counts.leads > 0) patch.leads = nextLeads;
  if (counts.checklistItems > 0) patch.customComplianceChecklistItems = nextChecklist;

  const totalImported =
    counts.profiles +
    counts.complianceDocs +
    counts.timeClock +
    counts.irReports +
    counts.invoices +
    counts.leads +
    counts.checklistItems;

  return {
    patch,
    importedSheets,
    counts,
    missingAttachmentItems,
    summaryText:
      totalImported > 0
        ? `Imported ${totalImported} record(s) across ${importedSheets.length} sheet(s).${
            missingAttachmentItems.length > 0
              ? ` Alert: ${missingAttachmentItems.length} record(s) have No attachment and were excluded from the report.`
              : ''
          }`
        : missingAttachmentItems.length > 0
        ? `Alert: No attachment found on ${missingAttachmentItems.length} row(s) — excluded from report display.`
        : 'No new portal records were found in the imported spreadsheet.',
  };
}

export async function importAllPortalDataFromWorkbook(
  file: File,
  state: AppState
): Promise<FullPortalImportResult> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const tabEntries = wb.SheetNames.map((sheetName) => {
    const ws = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<string[]>(ws, {
      header: 1,
      defval: '',
      raw: false,
    }) as string[][];
    return {
      sheetName,
      rows: rows.map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '').trim()) : [])),
    };
  });
  return mergeImportedTabDatasetsIntoState(tabEntries, state);
}

export async function importAllPortalDataFromGoogleSheet(
  state: AppState,
  targetSpreadsheetId = COMPLIANCE_REVIEW_SPREADSHEET_ID
): Promise<FullPortalImportResult> {
  const status = await getSheetsBackendStatus().catch(() => ({
    serviceAccountConfigured: false,
    serviceAccountEmail: null,
    envAppsScriptConfigured: false,
    linkedSheetId: null,
    linkedSheetTitle: null,
  }));

  const effectiveSheetId = (targetSpreadsheetId || state.linkedGoogleSheetId || status.linkedSheetId || COMPLIANCE_REVIEW_SPREADSHEET_ID).trim();
  const resolvedScriptUrl = resolveAppsScriptEndpoint(state, status);
  const ctx: SheetsRequestContext = status.serviceAccountConfigured
    ? { mode: 'service-account' }
    : resolvedScriptUrl
    ? { mode: 'apps-script', endpointUrl: resolvedScriptUrl }
    : { mode: 'public-read' };

  const tabEntries: Array<{ sheetName: string; rows: string[][] }> = [];
  const metaRes = await getSpreadsheetMetadata(ctx, effectiveSheetId, 'AMP SCCMS Queue').catch(() => null);

  if (metaRes && !metaRes.isPortalFallback && metaRes.metadata.sheets.length > 0) {
    if (metaRes.initialRows && metaRes.initialRows.length > 1) {
      tabEntries.push({
        sheetName: metaRes.metadata.sheets[0].title || 'AMP SCCMS Queue',
        rows: metaRes.initialRows,
      });
    }
    for (const s of metaRes.metadata.sheets) {
      if (tabEntries.some((t) => t.sheetName === s.title)) continue;
      const tabRows = await readSheetValues(ctx, effectiveSheetId, s.title).catch(() => []);
      if (tabRows.length > 1) {
        tabEntries.push({ sheetName: s.title, rows: tabRows });
      }
    }
  } else {
    const liveRes = await fetchLiveComplianceReviewWorksheet(state);
    if (liveRes.source === 'google-sheet' && liveRes.rows.length > 1) {
      tabEntries.push({ sheetName: 'AMP SCCMS Queue', rows: liveRes.rows });
    }
  }

  if (tabEntries.length === 0) {
    const missing = findMissingPacketAttachments(state);
    return {
      patch: {},
      importedSheets: [],
      counts: { profiles: 0, complianceDocs: 0, timeClock: 0, irReports: 0, invoices: 0, leads: 0, checklistItems: 0 },
      missingAttachmentItems: missing,
      summaryText:
        'Could not read remote rows from Google Sheet (private permissions). Upload an exported .xlsx/.csv file using "Import Excel/CSV" to import all portal data.',
    };
  }

  return mergeImportedTabDatasetsIntoState(tabEntries, state);
}

export async function appendIrReportToSheet(
  endpoint: string,
  report: IRReport
): Promise<{ success: boolean; message: string }> {
  if (!endpoint || endpoint.includes('YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE')) {
    return {
      success: false,
      message: 'The Google Sheets service is not configured. Please contact an administrator.',
    };
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'logIrReport',
        report: {
          ...report,
          attachment: report.attachment ? { name: report.attachment.name } : null,
        },
      }),
      redirect: 'follow',
    });

    if (response.ok) {
      const result = await response.json();
      return { success: result.success, message: result.message || 'An unspecified error occurred.' };
    } else {
      const errorText = await response.text();
      return {
        success: false,
        message: `The spreadsheet service returned an HTTP error: ${response.status}. Details: ${errorText}`,
      };
    }
  } catch (error) {
    console.error('Error submitting IR report to Google Sheet:', error);
    const userFriendlyMessage =
      "Action failed due to a network or configuration issue. Please contact your supervisor and ask them to check the browser's developer console for error details.";
    return { success: false, message: userFriendlyMessage };
  }
}

export async function appendTicToSheet(
  endpoint: string,
  ticData: LihtcTicFormData,
  totalAnnualIncome: number,
  approvedBy: string
): Promise<{ success: boolean; message: string }> {
  if (!endpoint || endpoint.includes('YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE')) {
    return { success: false, message: 'The Google Sheets service is not configured.' };
  }

  try {
    const headOfHousehold = ticData.householdMembers[0]
      ? `${ticData.householdMembers[0].firstName} ${ticData.householdMembers[0].lastName}`
      : 'N/A';

    const payload = {
      action: 'logTic',
      timestamp: new Date().toISOString(),
      propertyName: ticData.propertyName,
      unitNumber: ticData.unitNumber,
      effectiveDate: ticData.effectiveDate,
      headOfHousehold: headOfHousehold,
      householdSize: ticData.householdMembers.length,
      totalAnnualIncome: totalAnnualIncome,
      approvedBy: approvedBy,
      fullDataJson: JSON.stringify(ticData),
    };

    const response = await fetch(endpoint, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    if (response.ok) {
      const result = await response.json();
      return { success: result.success, message: result.message || 'An unspecified error occurred.' };
    } else {
      const errorText = await response.text();
      return {
        success: false,
        message: `The spreadsheet service returned an HTTP error: ${response.status}. Details: ${errorText}`,
      };
    }
  } catch (error) {
    console.error('Error submitting TIC to Google Sheet:', error);
    const userFriendlyMessage =
      'Action failed due to a network or configuration issue. Please check your developer console for details.';
    return { success: false, message: userFriendlyMessage };
  }
}

export async function appendSubsidySyncLog(
  endpoint: string,
  logData: {
    timestamp: string;
    unitNumber: string;
    tenantName: string;
    propertyName: string;
    packetFileName: string;
    agentName: string;
  }
): Promise<{ success: boolean; message: string }> {
  if (!endpoint || endpoint.includes('YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE')) {
    return { success: false, message: 'The Google Sheets service is not configured.' };
  }

  try {
    const payload = {
      action: 'logSubsidySync',
      ...logData,
    };

    const response = await fetch(endpoint, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    if (response.ok) {
      const result = await response.json();
      const success = result.success !== false && result.error === undefined;
      return { success, message: result.message || 'Log recorded successfully.' };
    } else {
      const errorText = await response.text();
      return {
        success: false,
        message: `The spreadsheet service returned an HTTP error: ${response.status}. Details: ${errorText}`,
      };
    }
  } catch (error) {
    console.error('Error submitting SubsidySync log to Google Sheet:', error);
    return { success: false, message: 'Network error while logging to sheet.' };
  }
}

export async function getSheetData(
  endpoint: string,
  sheetUrl: string
): Promise<{ success: boolean; data?: any; message: string }> {
  if (!endpoint || endpoint.includes('YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE')) {
    return { success: false, message: 'The Google Sheets service is not configured.' };
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'getSheetData',
        url: sheetUrl,
      }),
      redirect: 'follow',
    });

    if (response.ok) {
      return await response.json();
    } else {
      const errorText = await response.text();
      return {
        success: false,
        message: `Service returned an HTTP error: ${response.status}. Details: ${errorText}`,
      };
    }
  } catch (error) {
    console.error('Error getting sheet data from Google Sheet:', error);
    return {
      success: false,
      message: 'Action failed due to a network or configuration issue. Check the sheet URL and sharing permissions.',
    };
  }
}

