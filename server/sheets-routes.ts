import express, { type Request, type Response } from 'express';
import crypto from 'crypto';
import axios from 'axios';
import { getDoc, setDoc } from './db.ts';

const router = express.Router();
const PACKET_PDF_COLLECTION = 'packet_pdfs';
const SAFE_PACKET_ID_RE = /^[a-zA-Z0-9._:-]{1,160}$/;
const ALLOWED_PACKET_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);
const MAX_SINGLE_PACKET_BYTES = 20 * 1024 * 1024;
const MAX_CACHE_BATCH_ITEMS = 60;

interface CachedPacketRecord {
  id: string;
  filename: string;
  mimeType: string;
  refId?: string;
  size: number;
  base64Data: string;
  updatedAt: string;
}

const packetMemoryCache = new Map<string, CachedPacketRecord>();

function sanitizePacketFilename(rawName: unknown, fallbackId: string): string {
  const cleaned = String(rawName || '')
    .replace(/[\r\n"\\\/]+/g, '_')
    .replace(/[^\w.\- ()]/g, '_')
    .trim()
    .slice(0, 140);
  if (cleaned) return cleaned;
  return `Complete_Packet_${fallbackId.replace(/[^\w.-]/g, '_').slice(-24)}.pdf`;
}

function normalizePacketMimeType(rawMime: unknown): string {
  const lowered = String(rawMime || '').trim().toLowerCase().split(';')[0];
  if (ALLOWED_PACKET_MIME_TYPES.has(lowered)) {
    return lowered;
  }
  return 'application/pdf';
}

function extractBase64Payload(rawContent: unknown): { mimeType: string; base64Data: string } | null {
  const raw = String(rawContent || '').trim();
  if (!raw || raw === '__IDB__' || raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('/')) {
    return null;
  }
  const dataUrlMatch = raw.match(/^data:([^;]+);base64,(.+)$/i);
  if (dataUrlMatch) {
    return {
      mimeType: normalizePacketMimeType(dataUrlMatch[1]),
      base64Data: dataUrlMatch[2].replace(/\s+/g, ''),
    };
  }
  const cleanB64 = raw.replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/=]{16,}$/.test(cleanB64)) {
    return null;
  }
  return {
    mimeType: 'application/pdf',
    base64Data: cleanB64,
  };
}

function resolvePublicBaseUrl(req: Request): string {
  const envUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envUrl && /^https?:\/\//i.test(envUrl) && !envUrl.includes('MY_APP_URL')) {
    return envUrl;
  }
  const forwardedHost = String(req.headers['x-forwarded-host'] || req.get('host') || '').split(',')[0].trim();
  const forwardedProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
  if (forwardedHost) {
    const safeProto = forwardedProto === 'http' || forwardedProto === 'https' ? forwardedProto : 'https';
    return `${safeProto}://${forwardedHost}`;
  }
  return '';
}

const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';

interface ServiceAccountCreds {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

let cachedSaToken: { token: string; expiresAtMs: number; email: string } | null = null;

function parseServiceAccountFromEnv(): ServiceAccountCreds | null {
  const rawJson = (process.env.GOOGLE_SERVICE_ACCOUNT_JSON || '').trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson);
      if (parsed?.client_email && parsed?.private_key) {
        return {
          client_email: String(parsed.client_email).trim(),
          private_key: String(parsed.private_key).replace(/\\n/g, '\n'),
          token_uri: parsed.token_uri || GOOGLE_TOKEN_URL,
        };
      }
    } catch (err) {
      console.warn('[Sheets] Invalid GOOGLE_SERVICE_ACCOUNT_JSON env var:', err);
    }
  }

  const email = (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '').trim();
  const key = (process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY || '').trim();
  if (email && key) {
    return {
      client_email: email,
      private_key: key.replace(/\\n/g, '\n'),
      token_uri: GOOGLE_TOKEN_URL,
    };
  }
  return null;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

async function getServiceAccountAccessToken(): Promise<string> {
  const creds = parseServiceAccountFromEnv();
  if (!creds) {
    throw new Error(
      'Google Service Account is not configured on this server. Use the Google Apps Script Bridge or Public/Shared Sheet Reader instead.'
    );
  }

  if (
    cachedSaToken &&
    cachedSaToken.email === creds.client_email &&
    Date.now() < cachedSaToken.expiresAtMs - 60_000
  ) {
    return cachedSaToken.token;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: creds.client_email,
      scope: 'https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive.file',
      aud: creds.token_uri || GOOGLE_TOKEN_URL,
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );

  const signingInput = `${header}.${claimSet}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(creds.private_key));
  const assertion = `${signingInput}.${signature}`;

  const params = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion,
  });

  const tokenRes = await axios.post(creds.token_uri || GOOGLE_TOKEN_URL, params.toString(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    timeout: 12000,
  });

  const accessToken = tokenRes.data?.access_token;
  const expiresIn = Number(tokenRes.data?.expires_in || 3600);
  if (!accessToken) {
    throw new Error('Failed to obtain access token from Google Service Account.');
  }

  cachedSaToken = {
    token: accessToken,
    expiresAtMs: Date.now() + expiresIn * 1000,
    email: creds.client_email,
  };
  return accessToken;
}

const DEFAULT_COMPLIANCE_REVIEW_SHEET_ID = '1IWN9IIEU551MfVIxL6EpkfpwTmAzJrlx01jLk9t2LAE';

function extractSpreadsheetId(input: string): string {
  const trimmed = String(input || '').trim();
  if (!trimmed) return '';
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  return trimmed.replace(/[^a-zA-Z0-9-_]/g, '');
}

function extractGid(input: string, explicitGid?: string): string {
  const direct = String(explicitGid ?? '').trim();
  if (direct && /^\d+$/.test(direct)) return direct;
  const match = String(input || '').match(/[?&#]gid=(\d+)/i);
  return match && match[1] ? match[1] : '';
}

function escapeSheetTitle(sheetTitle: string): string {
  return `'${String(sheetTitle || '').replace(/'/g, "''")}'`;
}

function isAllowedAppsScriptUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:') return false;
    return (
      u.hostname === 'script.google.com' ||
      u.hostname === 'script.googleusercontent.com'
    );
  } catch {
    return false;
  }
}

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

router.get('/status', (req: Request, res: Response) => {
  const creds = parseServiceAccountFromEnv();
  const envAppsScriptUrl = (process.env.SHEETS_APPS_SCRIPT_URL || '').trim();
  const linkedSheetId = extractSpreadsheetId(
    process.env.LINKED_GOOGLE_SHEET_ID || DEFAULT_COMPLIANCE_REVIEW_SHEET_ID
  );
  const linkedSheetTitle =
    (process.env.LINKED_GOOGLE_SHEET_TITLE || '').trim() ||
    'AMP SCCMS — Compliance Review Worksheet';
  res.json({
    success: true,
    serviceAccountConfigured: Boolean(creds),
    serviceAccountEmail: creds?.client_email || null,
    envAppsScriptConfigured: isAllowedAppsScriptUrl(envAppsScriptUrl),
    linkedSheetId: linkedSheetId || null,
    linkedSheetTitle,
    publicBaseUrl: resolvePublicBaseUrl(req) || null,
  });
});

// Cache packet & compliance PDFs on the backend so Google Sheets HYPERLINK URLs load real attachments reliably
router.post('/cache-packets', async (req: Request, res: Response) => {
  try {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    if (rawItems.length === 0) {
      return res.json({ success: true, cachedIds: [], skippedCount: 0 });
    }
    if (rawItems.length > MAX_CACHE_BATCH_ITEMS) {
      return res.status(400).json({
        success: false,
        message: `Too many packet attachments in one batch (max ${MAX_CACHE_BATCH_ITEMS}).`,
      });
    }

    const cachedIds: string[] = [];
    let skippedCount = 0;

    for (const rawItem of rawItems) {
      const id = String(rawItem?.id || '').trim();
      if (!id || !SAFE_PACKET_ID_RE.test(id)) {
        skippedCount++;
        continue;
      }

      const extracted = extractBase64Payload(rawItem?.content);
      if (!extracted) {
        skippedCount++;
        continue;
      }

      const decodedSize = Buffer.byteLength(extracted.base64Data, 'base64');
      if (decodedSize <= 0 || decodedSize > MAX_SINGLE_PACKET_BYTES) {
        skippedCount++;
        continue;
      }

      const mimeType = rawItem?.mimeType
        ? normalizePacketMimeType(rawItem.mimeType)
        : extracted.mimeType;
      const filename = sanitizePacketFilename(rawItem?.filename || rawItem?.name, id);
      const refId = rawItem?.refId ? String(rawItem.refId).trim().slice(0, 120) : undefined;

      const record: CachedPacketRecord = {
        id,
        filename,
        mimeType,
        refId,
        size: decodedSize,
        base64Data: extracted.base64Data,
        updatedAt: new Date().toISOString(),
      };

      packetMemoryCache.set(id, record);
      await setDoc(PACKET_PDF_COLLECTION, id, record);
      cachedIds.push(id);
    }

    return res.json({
      success: true,
      cachedIds,
      skippedCount,
    });
  } catch (err: any) {
    console.error('[Sheets Packet Cache] Error:', err?.message || err);
    return res.status(500).json({
      success: false,
      message: err?.message || 'Failed to cache packet PDFs.',
    });
  }
});

async function resolveStoredPacketRecord(packetId: string): Promise<CachedPacketRecord | null> {
  const fromMem = packetMemoryCache.get(packetId);
  if (fromMem?.base64Data) return fromMem;

  const fromDb = await getDoc(PACKET_PDF_COLLECTION, packetId);
  if (fromDb?.base64Data) {
    const rec: CachedPacketRecord = {
      id: packetId,
      filename: sanitizePacketFilename(fromDb.filename, packetId),
      mimeType: normalizePacketMimeType(fromDb.mimeType),
      refId: fromDb.refId,
      size: Number(fromDb.size || 0),
      base64Data: String(fromDb.base64Data),
      updatedAt: String(fromDb.updatedAt || new Date().toISOString()),
    };
    packetMemoryCache.set(packetId, rec);
    return rec;
  }

  // Fallback 1: check external public TIC application record if packetId is the application ID
  if (packetId.startsWith('cp-ext-')) {
    const extDoc = await getDoc('public_tic_applications', packetId);
    const atts = Array.isArray(extDoc?.generatedAttachments) ? extDoc.generatedAttachments : [];
    const combined = atts.find((a: any) => a?.isCombinedPacket || a?.key === 'combined_packet') || atts[0];
    const extracted = extractBase64Payload(combined?.content);
    if (extracted) {
      return {
        id: packetId,
        filename: sanitizePacketFilename(combined?.filename, packetId),
        mimeType: normalizePacketMimeType(combined?.mimeType || extracted.mimeType),
        size: Buffer.byteLength(extracted.base64Data, 'base64'),
        base64Data: extracted.base64Data,
        updatedAt: String(extDoc?.updatedAt || new Date().toISOString()),
      };
    }
  }

  // Fallback 2: check persisted system app_state managedFiles / clientProgramProfiles
  const appState = await getDoc('system', 'app_state');
  if (appState && typeof appState === 'object') {
    const managedFiles = Array.isArray(appState.managedFiles) ? appState.managedFiles : [];
    const matchedFile = managedFiles.find((f: any) => f?.id === packetId && f?.content);
    if (matchedFile) {
      const extracted = extractBase64Payload(matchedFile.content);
      if (extracted) {
        return {
          id: packetId,
          filename: sanitizePacketFilename(matchedFile.name, packetId),
          mimeType: normalizePacketMimeType(matchedFile.type || extracted.mimeType),
          size: Buffer.byteLength(extracted.base64Data, 'base64'),
          base64Data: extracted.base64Data,
          updatedAt: String(matchedFile.uploadDate || new Date().toISOString()),
        };
      }
    }

    const profiles = Array.isArray(appState.clientProgramProfiles) ? appState.clientProgramProfiles : [];
    for (const prof of profiles) {
      const atts = Array.isArray(prof?.generatedAttachments) ? prof.generatedAttachments : [];
      const matchedAtt = atts.find((a: any) => a?.id === packetId && a?.content);
      if (matchedAtt) {
        const extracted = extractBase64Payload(matchedAtt.content);
        if (extracted) {
          return {
            id: packetId,
            filename: sanitizePacketFilename(matchedAtt.filename || matchedAtt.title, packetId),
            mimeType: normalizePacketMimeType(matchedAtt.mimeType || extracted.mimeType),
            size: Buffer.byteLength(extracted.base64Data, 'base64'),
            base64Data: extracted.base64Data,
            updatedAt: String(matchedAtt.uploadDate || new Date().toISOString()),
          };
        }
      }
    }
  }

  return null;
}

// Serve cached packet/compliance PDFs inline for Google Sheets hyperlinks and in-portal fallback viewing
router.get('/packet-pdf/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!id || !SAFE_PACKET_ID_RE.test(id)) {
      return res.status(400).json({ success: false, message: 'Invalid packet attachment ID.' });
    }

    const record = await resolveStoredPacketRecord(id);
    if (!record || !record.base64Data) {
      return res.status(404).json({
        success: false,
        message: 'Packet PDF attachment has not been synced to the server yet. Click "Export All to Sheets Report" or "Sync Active Worksheet" in the portal.',
      });
    }

    const buffer = Buffer.from(record.base64Data, 'base64');
    res.setHeader('Content-Type', record.mimeType || 'application/pdf');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `inline; filename="${record.filename}"`);
    res.setHeader('Cache-Control', 'private, max-age=300');
    return res.send(buffer);
  } catch (err: any) {
    console.error('[Sheets Packet Serve] Error:', err?.message || err);
    return res.status(500).json({
      success: false,
      message: 'Failed to load packet PDF attachment.',
    });
  }
});

// Proxy requests to server-configured or linked Google Apps Script Web App URL cleanly (avoids browser CORS issues on 302 redirects)
router.post('/apps-script-proxy', async (req: Request, res: Response) => {
  try {
    const { endpointUrl: rawUrl, payload } = req.body || {};
    const endpointUrl =
      rawUrl === '__SERVER_ENV__' || !rawUrl
        ? (process.env.SHEETS_APPS_SCRIPT_URL || '').trim()
        : String(rawUrl).trim();

    if (!endpointUrl || !isAllowedAppsScriptUrl(endpointUrl)) {
      return res.status(400).json({
        success: false,
        message: 'A valid Google Apps Script Web App URL (https://script.google.com/...) is not configured on the server.',
      });
    }

    const upstream = await axios.post(endpointUrl, JSON.stringify(payload || {}), {
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      maxRedirects: 5,
      timeout: 25000,
      validateStatus: () => true,
    });

    if (typeof upstream.data === 'object' && upstream.data !== null) {
      return res.status(upstream.status >= 400 ? upstream.status : 200).json(upstream.data);
    }

    const text = String(upstream.data || '');
    try {
      const parsed = JSON.parse(text);
      return res.status(upstream.status >= 400 ? upstream.status : 200).json(parsed);
    } catch {
      const looksLikeAuthHtml = /accounts\.google\.com|Sign in|ServiceLogin/i.test(text);
      return res.status(502).json({
        success: false,
        message: looksLikeAuthHtml
          ? 'Your Google Apps Script Web App requires "Who has access: Anyone" when deployed so the portal can reach it.'
          : `Google Apps Script returned a non-JSON response (HTTP ${upstream.status}). Ensure you deployed the latest Code.gs as a Web App.`,
      });
    }
  } catch (err: any) {
    console.error('[Sheets Apps Script Proxy] Error:', err?.message || err);
    return res.status(500).json({
      success: false,
      message: err?.message || 'Failed to connect to Google Apps Script endpoint.',
    });
  }
});

// Verify Google Apps Script Web App deployment & spreadsheet access for 1IWN9IIEU551MfVIxL6EpkfpwTmAzJrlx01jLk9t2LAE
router.post('/test-apps-script', async (req: Request, res: Response) => {
  try {
    const { endpointUrl: rawUrl, spreadsheetIdOrUrl } = req.body || {};
    const endpointUrl =
      rawUrl === '__SERVER_ENV__' || !rawUrl
        ? (process.env.SHEETS_APPS_SCRIPT_URL || '').trim()
        : String(rawUrl).trim();

    if (!endpointUrl || !isAllowedAppsScriptUrl(endpointUrl)) {
      return res.status(400).json({
        success: false,
        message:
          'Enter a valid Google Apps Script Web App URL (https://script.google.com/macros/s/.../exec).',
      });
    }

    const targetSheetId =
      extractSpreadsheetId(spreadsheetIdOrUrl || '') ||
      extractSpreadsheetId(process.env.LINKED_GOOGLE_SHEET_ID || '') ||
      DEFAULT_COMPLIANCE_REVIEW_SHEET_ID;

    let pingRes = await axios.post(
      endpointUrl,
      JSON.stringify({ action: 'ping', spreadsheetUrlOrId: targetSheetId }),
      {
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        maxRedirects: 5,
        timeout: 20000,
        validateStatus: () => true,
      }
    );

    const parseUpstream = (raw: any): any => {
      if (typeof raw === 'object' && raw !== null) return raw;
      const text = String(raw || '');
      try {
        return JSON.parse(text);
      } catch {
        return { rawText: text };
      }
    };

    let parsed = parseUpstream(pingRes.data);
    if (parsed?.rawText) {
      const looksLikeAuthHtml = /accounts\.google\.com|Sign in|ServiceLogin/i.test(parsed.rawText);
      return res.status(502).json({
        success: false,
        message: looksLikeAuthHtml
          ? 'Access denied by Google Apps Script. Redeploy the Web App with "Execute as: Me" and "Who has access: Anyone".'
          : `Apps Script returned a non-JSON response (HTTP ${pingRes.status}). Verify you deployed as a Web App and pasted the /exec URL.`,
      });
    }

    // Fallback for older script deployments that implement dmGetMetadata instead of ping
    if (parsed?.success === false && /unknown action/i.test(String(parsed?.message || ''))) {
      pingRes = await axios.post(
        endpointUrl,
        JSON.stringify({ action: 'dmGetMetadata', spreadsheetUrlOrId: targetSheetId }),
        {
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          maxRedirects: 5,
          timeout: 20000,
          validateStatus: () => true,
        }
      );
      parsed = parseUpstream(pingRes.data);
    }

    if (parsed?.success === false) {
      return res.status(400).json({
        success: false,
        message: parsed.message || 'Apps Script responded with an error.',
      });
    }

    return res.json({
      success: true,
      version: parsed?.version || '10.1+',
      metadata: parsed?.metadata || null,
      spreadsheetId: parsed?.metadata?.spreadsheetId || targetSheetId,
      spreadsheetTitle: parsed?.metadata?.title || 'Connected Google Spreadsheet',
      tabs: Array.isArray(parsed?.metadata?.sheets)
        ? parsed.metadata.sheets.map((s: any) => s.title)
        : [],
      message: parsed?.metadata?.title
        ? `Connected to "${parsed.metadata.title}" (${parsed.metadata.sheets?.length || 0} tab(s)).`
        : 'Google Apps Script Web App connection verified.',
    });
  } catch (err: any) {
    console.error('[Sheets Test Apps Script] Error:', err?.message || err);
    return res.status(500).json({
      success: false,
      message: err?.message || 'Unable to reach Google Apps Script Web App.',
    });
  }
});

// Read any Google Sheet shared as "Anyone with the link can view" without Firebase or OAuth
router.post('/public-read', async (req: Request, res: Response) => {
  try {
    const { spreadsheetIdOrUrl, sheetTitle, gid: rawGid } = req.body || {};
    const spreadsheetId = extractSpreadsheetId(spreadsheetIdOrUrl);
    const gid = extractGid(spreadsheetIdOrUrl, rawGid);
    if (!spreadsheetId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid Google Sheets URL or Spreadsheet ID.',
      });
    }

    const gvizUrl = new URL(`https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}/gviz/tq`);
    gvizUrl.searchParams.set('tqx', 'out:json');
    if (sheetTitle && typeof sheetTitle === 'string' && sheetTitle.trim()) {
      gvizUrl.searchParams.set('sheet', sheetTitle.trim());
    } else if (gid) {
      gvizUrl.searchParams.set('gid', gid);
    }

    const gvizRes = await axios.get(gvizUrl.toString(), {
      timeout: 15000,
      validateStatus: () => true,
      responseType: 'text',
    });

    const rawText = String(gvizRes.data || '');
    const jsonMatch = rawText.match(/google\.visualization\.Query\.setResponse\(([\s\S]*?)\);?\s*$/);

    if (gvizRes.status === 200 && jsonMatch && jsonMatch[1]) {
      const payload = JSON.parse(jsonMatch[1]);
      if (payload.status === 'error') {
        const msg = payload.errors?.[0]?.detailed_message || payload.errors?.[0]?.message || 'Unable to query sheet.';
        return res.status(400).json({ success: false, message: msg });
      }
      const cols: any[] = payload.table?.cols || [];
      const tableRows: any[] = payload.table?.rows || [];
      const headerRow = cols.map((c, idx) => String(c?.label || c?.id || `Column ${idx + 1}`).trim());
      const hasLabels = headerRow.some((h, idx) => h && h !== String(cols[idx]?.id || ''));

      const parsedRows: string[][] = [];
      if (hasLabels) {
        parsedRows.push(headerRow);
      }
      for (const r of tableRows) {
        const cells: any[] = r?.c || [];
        parsedRows.push(
          cols.map((_, idx) => {
            const cell = cells[idx];
            if (!cell || (cell.v === null && cell.f == null)) return '';
            return String(cell.f ?? cell.v ?? '');
          })
        );
      }

      return res.json({
        success: true,
        spreadsheetId,
        spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit${gid ? `?gid=${gid}#gid=${gid}` : ''}`,
        title: `Shared Sheet (${spreadsheetId.slice(0, 8)}…)`,
        tabTitle: (sheetTitle && String(sheetTitle).trim()) || 'Default Tab',
        rows: parsedRows,
      });
    }

    // Fallback to public CSV export
    const csvUrl = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}/export?format=csv${gid ? `&gid=${encodeURIComponent(gid)}` : ''}`;
    const csvRes = await axios.get(csvUrl, {
      timeout: 15000,
      maxRedirects: 5,
      validateStatus: () => true,
      responseType: 'text',
    });

    const csvText = String(csvRes.data || '');
    if (csvRes.status === 200 && csvText && !/<!doctype html|<html/i.test(csvText.slice(0, 200))) {
      return res.json({
        success: true,
        spreadsheetId,
        spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit${gid ? `?gid=${gid}#gid=${gid}` : ''}`,
        title: `Shared Sheet (${spreadsheetId.slice(0, 8)}…)`,
        tabTitle: (sheetTitle && String(sheetTitle).trim()) || 'Default Tab',
        rows: parseCsvRows(csvText),
      });
    }

    return res.status(403).json({
      success: false,
      message:
        'This spreadsheet is private. Either share it as "Anyone with the link can view", or connect using the Google Apps Script Bridge.',
    });
  } catch (err: any) {
    console.error('[Sheets Public Read] Error:', err?.message || err);
    return res.status(500).json({
      success: false,
      message: err?.message || 'Failed to read shared Google Spreadsheet.',
    });
  }
});

// --- Server-Side Google Service Account Sheets API v4 Routes ---

async function saSheetsRequest(url: string, method: 'GET' | 'POST' | 'PUT' = 'GET', body?: any) {
  const token = await getServiceAccountAccessToken();
  const response = await axios.request({
    url,
    method,
    data: body,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    timeout: 15000,
    validateStatus: () => true,
  });

  if (response.status >= 400) {
    const apiMsg =
      response.data?.error?.message ||
      `Google Sheets API returned HTTP ${response.status}`;
    const err: any = new Error(apiMsg);
    err.status = response.status;
    throw err;
  }
  return response.data;
}

router.post('/metadata', async (req: Request, res: Response) => {
  try {
    const spreadsheetId = extractSpreadsheetId(req.body?.spreadsheetIdOrUrl);
    if (!spreadsheetId) {
      return res.status(400).json({ success: false, message: 'Invalid Spreadsheet URL or ID.' });
    }
    const fields =
      'spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(sheetId,title,index,gridProperties(rowCount,columnCount))';
    const data = await saSheetsRequest(
      `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}?fields=${encodeURIComponent(fields)}`
    );
    res.json({
      success: true,
      metadata: {
        spreadsheetId: data.spreadsheetId,
        spreadsheetUrl:
          data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
        title: data.properties?.title || 'Untitled Spreadsheet',
        sheets: (data.sheets || []).map((s: any) => ({
          sheetId: s.properties?.sheetId ?? 0,
          title: s.properties?.title ?? 'Sheet',
          index: s.properties?.index ?? 0,
          rowCount: s.properties?.gridProperties?.rowCount ?? 1000,
          columnCount: s.properties?.gridProperties?.columnCount ?? 26,
        })),
      },
    });
  } catch (err: any) {
    res.status(err?.status || 500).json({ success: false, message: err?.message || 'Failed to read spreadsheet metadata.' });
  }
});

router.post('/create', async (req: Request, res: Response) => {
  try {
    const title = String(req.body?.title || 'AMPCG Portal Data Management').trim();
    const tabTitles: string[] = Array.isArray(req.body?.tabTitles) ? req.body.tabTitles : ['Data'];
    const uniqueTabs = Array.from(new Set(tabTitles.map((t) => String(t).trim()).filter(Boolean)));
    const data = await saSheetsRequest(SHEETS_API_BASE, 'POST', {
      properties: { title },
      sheets: (uniqueTabs.length > 0 ? uniqueTabs : ['Data']).map((tabTitle, idx) => ({
        properties: {
          title: tabTitle,
          index: idx,
          gridProperties: { frozenRowCount: 1 },
        },
      })),
    });
    res.json({
      success: true,
      metadata: {
        spreadsheetId: data.spreadsheetId,
        spreadsheetUrl:
          data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
        title: data.properties?.title || title,
        sheets: (data.sheets || []).map((s: any) => ({
          sheetId: s.properties?.sheetId ?? 0,
          title: s.properties?.title ?? 'Data',
          index: s.properties?.index ?? 0,
          rowCount: s.properties?.gridProperties?.rowCount ?? 1000,
          columnCount: s.properties?.gridProperties?.columnCount ?? 26,
        })),
      },
    });
  } catch (err: any) {
    res.status(err?.status || 500).json({ success: false, message: err?.message || 'Failed to create spreadsheet.' });
  }
});

router.post('/read', async (req: Request, res: Response) => {
  try {
    const spreadsheetId = extractSpreadsheetId(req.body?.spreadsheetIdOrUrl);
    const sheetTitle = String(req.body?.sheetTitle || '').trim();
    const rangeSuffix = String(req.body?.rangeSuffix || 'A1:Z2000');
    const fullRange = `${escapeSheetTitle(sheetTitle)}!${rangeSuffix}`;
    const data = await saSheetsRequest(
      `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(fullRange)}`
    );
    const rows = (data.values || []).map((row: any[]) =>
      row.map((cell) => (cell == null ? '' : String(cell)))
    );
    res.json({ success: true, rows });
  } catch (err: any) {
    res.status(err?.status || 500).json({ success: false, message: err?.message || 'Failed to read tab rows.' });
  }
});

router.post('/add-tab', async (req: Request, res: Response) => {
  try {
    const spreadsheetId = extractSpreadsheetId(req.body?.spreadsheetIdOrUrl);
    const tabTitle = String(req.body?.tabTitle || '').trim();
    const data = await saSheetsRequest(
      `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      'POST',
      {
        requests: [
          {
            addSheet: {
              properties: { title: tabTitle, gridProperties: { frozenRowCount: 1 } },
            },
          },
        ],
      }
    );
    const props = data.replies?.[0]?.addSheet?.properties;
    res.json({
      success: true,
      tab: {
        sheetId: props?.sheetId ?? Date.now(),
        title: props?.title ?? tabTitle,
        index: props?.index ?? 0,
        rowCount: props?.gridProperties?.rowCount ?? 1000,
        columnCount: props?.gridProperties?.columnCount ?? 26,
      },
    });
  } catch (err: any) {
    res.status(err?.status || 500).json({ success: false, message: err?.message || 'Failed to add tab.' });
  }
});

router.post('/delete-tab', async (req: Request, res: Response) => {
  try {
    const spreadsheetId = extractSpreadsheetId(req.body?.spreadsheetIdOrUrl);
    const sheetId = Number(req.body?.sheetId);
    await saSheetsRequest(
      `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      'POST',
      { requests: [{ deleteSheet: { sheetId } }] }
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(err?.status || 500).json({ success: false, message: err?.message || 'Failed to delete tab.' });
  }
});

router.post('/overwrite', async (req: Request, res: Response) => {
  try {
    const spreadsheetId = extractSpreadsheetId(req.body?.spreadsheetIdOrUrl);
    const sheetTitle = String(req.body?.sheetTitle || '').trim();
    const rows: string[][] = Array.isArray(req.body?.rows) ? req.body.rows : [];
    const clearRange = `${escapeSheetTitle(sheetTitle)}!A:ZZ`;
    await saSheetsRequest(
      `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(clearRange)}:clear`,
      'POST',
      {}
    );
    if (rows.length === 0) {
      return res.json({ success: true, updatedRows: 0 });
    }
    const writeRange = `${escapeSheetTitle(sheetTitle)}!A1`;
    const data = await saSheetsRequest(
      `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(writeRange)}?valueInputOption=USER_ENTERED`,
      'PUT',
      { range: writeRange, majorDimension: 'ROWS', values: rows }
    );
    res.json({ success: true, updatedRows: data.updatedRows ?? rows.length });
  } catch (err: any) {
    res.status(err?.status || 500).json({ success: false, message: err?.message || 'Failed to overwrite tab.' });
  }
});

router.post('/append', async (req: Request, res: Response) => {
  try {
    const spreadsheetId = extractSpreadsheetId(req.body?.spreadsheetIdOrUrl);
    const sheetTitle = String(req.body?.sheetTitle || '').trim();
    const rows: string[][] = Array.isArray(req.body?.rows) ? req.body.rows : [];
    const range = `${escapeSheetTitle(sheetTitle)}!A1`;
    await saSheetsRequest(
      `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
      'POST',
      { majorDimension: 'ROWS', values: rows }
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(err?.status || 500).json({ success: false, message: err?.message || 'Failed to append row.' });
  }
});

router.post('/update-row', async (req: Request, res: Response) => {
  try {
    const spreadsheetId = extractSpreadsheetId(req.body?.spreadsheetIdOrUrl);
    const sheetTitle = String(req.body?.sheetTitle || '').trim();
    const rowNumber1Based = Number(req.body?.rowNumber1Based);
    const values: string[] = Array.isArray(req.body?.values) ? req.body.values : [];
    const range = `${escapeSheetTitle(sheetTitle)}!A${rowNumber1Based}`;
    await saSheetsRequest(
      `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`,
      'PUT',
      { range, majorDimension: 'ROWS', values: [values] }
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(err?.status || 500).json({ success: false, message: err?.message || 'Failed to update row.' });
  }
});

router.post('/delete-row', async (req: Request, res: Response) => {
  try {
    const spreadsheetId = extractSpreadsheetId(req.body?.spreadsheetIdOrUrl);
    const sheetId = Number(req.body?.sheetId);
    const rowIndex0Based = Number(req.body?.rowIndex0Based);
    await saSheetsRequest(
      `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      'POST',
      {
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId,
                dimension: 'ROWS',
                startIndex: rowIndex0Based,
                endIndex: rowIndex0Based + 1,
              },
            },
          },
        ],
      }
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(err?.status || 500).json({ success: false, message: err?.message || 'Failed to delete row.' });
  }
});

export default router;
