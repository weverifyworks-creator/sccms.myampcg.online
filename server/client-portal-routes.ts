import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import { getDoc, getDocs, setDoc } from './db.ts';
import { DEFAULT_HELPDESK_EMAIL, escapeHtml, hasConfiguredSmtpAuth, sendMailViaConfiguredSmtp } from './mail-config.ts';
import {
  doesClientOwnRecord,
  hashPortalPassword,
  issuePortalToken,
  stripSensitiveApplicationFields,
  verifyPortalPassword,
  verifyPortalToken,
  type PortalTokenPayload,
} from './portal-auth.ts';

const router = express.Router();

const PUBLIC_APPS_COLLECTION = 'public_applications';
const INQUIRIES_COLLECTION = 'client_helpdesk_inquiries';

const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

interface ResetCodeEntry {
  codeHash: string;
  email: string;
  fileNumber: string;
  expiresAt: number;
}

const resetCodes = new Map<string, ResetCodeEntry>();

function cleanStr(val: unknown, maxLen = 300): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function sanitizeFilename(name: string): string {
  const base = name.replace(/[/\\?%*:|"<>]/g, '_').replace(/\.\.+/g, '.').trim();
  return (base || `document_${Date.now()}.pdf`).slice(0, 140);
}

function hashResetCode(code: string): string {
  return crypto.createHash('sha256').update(code.trim()).digest('hex');
}

interface AuthedRequest extends Request {
  portalClient?: PortalTokenPayload;
}

function requireClientPortalAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const payload = verifyPortalToken(req);
  if (!payload) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required. Please sign in at myampcg.online.',
    });
  }
  req.portalClient = payload;
  next();
}

async function loadAllApplicationsForClient(clientEmail: string) {
  const normalized = clientEmail.trim().toLowerCase();
  const publicDocs = (await getDocs(PUBLIC_APPS_COLLECTION)) || [];
  const matched: { source: 'public_applications' | 'app_state'; record: any }[] = [];
  const seenIds = new Set<string>();

  for (const doc of Array.isArray(publicDocs) ? publicDocs : []) {
    if (doc?.id && doesClientOwnRecord(doc, normalized)) {
      seenIds.add(doc.id);
      matched.push({ source: 'public_applications', record: doc });
    }
  }

  // Also include staff-created ClientProgramProfile records if not already in public_applications
  try {
    const appState = await getDoc('system', 'app_state');
    const profiles = Array.isArray(appState?.clientProgramProfiles) ? appState.clientProgramProfiles : [];
    for (const profile of profiles) {
      if (profile?.id && !seenIds.has(profile.id) && doesClientOwnRecord(profile, normalized)) {
        matched.push({ source: 'app_state', record: profile });
      }
    }
  } catch (err) {
    console.warn('[Client Portal] Could not read app_state profiles:', err);
  }

  matched.sort((a, b) => {
    const da = new Date(a.record.submittedAt || a.record.certificationDate || 0).getTime();
    const db = new Date(b.record.submittedAt || b.record.certificationDate || 0).getTime();
    return db - da;
  });

  return matched;
}

async function findApplicationByIdForClient(id: string, clientEmail: string) {
  const publicDoc = await getDoc(PUBLIC_APPS_COLLECTION, id);
  if (publicDoc && doesClientOwnRecord(publicDoc, clientEmail)) {
    return { source: 'public_applications' as const, record: publicDoc };
  }
  const appState = await getDoc('system', 'app_state');
  const profiles = Array.isArray(appState?.clientProgramProfiles) ? appState.clientProgramProfiles : [];
  const found = profiles.find((p: any) => p?.id === id && doesClientOwnRecord(p, clientEmail));
  if (found) {
    return { source: 'app_state' as const, record: found, appState };
  }
  return null;
}

async function persistUpdatedApplication(
  source: 'public_applications' | 'app_state',
  id: string,
  updatedRecord: any,
  existingAppState?: any
) {
  if (source === 'public_applications') {
    await setDoc(PUBLIC_APPS_COLLECTION, id, updatedRecord);
    return;
  }
  const appState = existingAppState || (await getDoc('system', 'app_state')) || {};
  const profiles = Array.isArray(appState.clientProgramProfiles) ? appState.clientProgramProfiles : [];
  const nextProfiles = profiles.map((p: any) => (p.id === id ? updatedRecord : p));
  await setDoc('system', 'app_state', {
    ...appState,
    clientProgramProfiles: nextProfiles,
  });
}

function extractLastNameFromRecord(record: any): string {
  const head = record?.ticData?.householdMembers?.[0];
  if (head?.lastName) return String(head.lastName).trim().toLowerCase();
  const fullName = String(record?.clientName || '').trim();
  const parts = fullName.split(/\s+/);
  return parts.length > 0 ? parts[parts.length - 1].toLowerCase() : '';
}

function summarizeApplicationForClient(record: any) {
  const safe = stripSensitiveApplicationFields(record);
  const attachments = Array.isArray(safe.generatedAttachments)
    ? safe.generatedAttachments.map((att: any) => ({
        id: att.id,
        order: att.order ?? 0,
        key: att.key,
        title: att.title,
        filename: att.filename,
        mimeType: att.mimeType || 'application/pdf',
        size: att.size || 0,
        isCombinedPacket: Boolean(att.isCombinedPacket),
        uploadDate: att.uploadDate,
        signatureDate: att.signatureDate,
        uploadedByClient: Boolean(att.uploadedByClient),
      }))
    : [];

  return {
    ...safe,
    generatedAttachments: attachments,
  };
}

// POST /api/public/client-portal/login
// Supports:
//  1) mode === 'password': email + password
//  2) mode === 'claim': first-time activation / login via email + fileNumber + lastName + newPassword
router.post('/client-portal/login', async (req: Request, res: Response) => {
  try {
    const mode = req.body?.mode === 'claim' ? 'claim' : 'password';
    const email = cleanStr(req.body?.email, 200).toLowerCase();

    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
    }

    const matches = await loadAllApplicationsForClient(email);
    if (matches.length === 0) {
      return res.status(401).json({
        success: false,
        error: 'No matching application found for that email address. Please verify the email you submitted on your application.',
      });
    }

    if (mode === 'claim') {
      const fileNumber = cleanStr(req.body?.fileNumber, 40).toUpperCase();
      const lastName = cleanStr(req.body?.lastName, 100).toLowerCase();
      const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword.trim() : '';

      if (!fileNumber || !lastName) {
        return res.status(400).json({
          success: false,
          error: 'Confirmation File # and Head of Household Legal Last Name are required to activate portal access.',
        });
      }
      if (newPassword.length < 6 || newPassword.length > 128) {
        return res.status(400).json({
          success: false,
          error: 'Please choose a portal password of at least 6 characters.',
        });
      }

      const targetMatch = matches.find(
        (m) =>
          String(m.record.clientFileNumber || '').trim().toUpperCase() === fileNumber &&
          extractLastNameFromRecord(m.record) === lastName
      );

      if (!targetMatch) {
        return res.status(401).json({
          success: false,
          error: 'Confirmation File # and Legal Last Name do not match our records for that email.',
        });
      }

      if (targetMatch.record.portalPasswordHash) {
        return res.status(409).json({
          success: false,
          error: 'A portal password is already set for this account. Please sign in with your password or use Reset Password.',
        });
      }

      const passwordHash = hashPortalPassword(newPassword);
      const now = new Date().toISOString();
      for (const m of matches) {
        const updated = {
          ...m.record,
          portalAccessEnabled: true,
          portalPasswordSet: true,
          portalPasswordHash: passwordHash,
          portalLastLoginAt: now,
        };
        await persistUpdatedApplication(m.source, m.record.id, updated);
        m.record = updated;
      }

      const token = issuePortalToken(email);
      return res.json({
        success: true,
        token,
        client: {
          email,
          name: targetMatch.record.clientName || 'Client',
        },
        applications: matches.map((m) => summarizeApplicationForClient(m.record)),
      });
    }

    // Standard email + password sign in
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      return res.status(400).json({ success: false, error: 'Please enter your portal password.' });
    }

    const withPassword = matches.filter((m) => Boolean(m.record.portalPasswordHash));
    if (withPassword.length === 0) {
      return res.status(401).json({
        success: false,
        needsActivation: true,
        error:
          'Portal password has not been created yet. Choose "Activate with File #" and enter your Confirmation File # and Last Name to set your password.',
      });
    }

    const valid = withPassword.some((m) => verifyPortalPassword(password, m.record.portalPasswordHash));
    if (!valid) {
      return res.status(401).json({
        success: false,
        error: 'Incorrect email or password. Use "Activate with File #" or "Reset Password" if needed.',
      });
    }

    const now = new Date().toISOString();
    for (const m of matches) {
      const updated = {
        ...m.record,
        portalAccessEnabled: true,
        portalLastLoginAt: now,
      };
      await persistUpdatedApplication(m.source, m.record.id, updated);
      m.record = updated;
    }

    const token = issuePortalToken(email);
    return res.json({
      success: true,
      token,
      client: {
        email,
        name: matches[0].record.clientName || 'Client',
      },
      applications: matches.map((m) => summarizeApplicationForClient(m.record)),
    });
  } catch (err: any) {
    console.error('[Client Portal] Login error:', err);
    return res.status(500).json({ success: false, error: 'Unable to sign in right now. Please try again.' });
  }
});

// POST /api/public/client-portal/request-reset
router.post('/client-portal/request-reset', async (req: Request, res: Response) => {
  try {
    const email = cleanStr(req.body?.email, 200).toLowerCase();
    const fileNumber = cleanStr(req.body?.fileNumber, 40).toUpperCase();

    if (!email || !isValidEmail(email) || !fileNumber) {
      return res.status(400).json({
        success: false,
        error: 'Valid email address and Confirmation File # are required.',
      });
    }

    const matches = await loadAllApplicationsForClient(email);
    const target = matches.find(
      (m) => String(m.record.clientFileNumber || '').trim().toUpperCase() === fileNumber
    );

    if (!target) {
      // Uniform message avoids disclosing file status while helping real clients verify fields
      return res.status(404).json({
        success: false,
        error: 'No matching application found for that email and Confirmation File #.',
      });
    }

    if (!hasConfiguredSmtpAuth()) {
      return res.status(503).json({
        success: false,
        error: `Email verification codes are unavailable right now. Please contact ${DEFAULT_HELPDESK_EMAIL} for assistance resetting access.`,
      });
    }

    const code = String(crypto.randomInt(100000, 999999));
    resetCodes.set(`${email}:${fileNumber}`, {
      codeHash: hashResetCode(code),
      email,
      fileNumber,
      expiresAt: Date.now() + 15 * 60 * 1000,
    });

    await sendMailViaConfiguredSmtp({
      from: `"myAMPCG Client Portal" <${DEFAULT_HELPDESK_EMAIL}>`,
      to: email,
      replyTo: DEFAULT_HELPDESK_EMAIL,
      subject: `myAMPCG.online Password Reset Code (${fileNumber})`,
      text: `Your myAMPCG.online verification code for File # ${fileNumber} is: ${code}\n\nThis code expires in 15 minutes.`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 520px; border: 1px solid #cbd5e1; border-radius: 10px;">
          <h2 style="margin-top: 0; color: #0f172a;">myAMPCG.online Verification Code</h2>
          <p>Use the 6-digit security code below to reset your password for File # <strong>${escapeHtml(fileNumber)}</strong>:</p>
          <p style="font-size: 28px; font-weight: bold; letter-spacing: 6px; font-family: monospace; color: #0369a1; margin: 18px 0;">${escapeHtml(code)}</p>
          <p style="font-size: 12px; color: #475569;">This code expires in 15 minutes. If you did not request this, contact ${escapeHtml(DEFAULT_HELPDESK_EMAIL)}.</p>
        </div>
      `,
    });

    return res.json({
      success: true,
      message: 'A 6-digit verification code has been emailed to your address on file.',
    });
  } catch (err: any) {
    console.error('[Client Portal] Request reset error:', err);
    return res.status(500).json({ success: false, error: 'Failed to send reset code.' });
  }
});

// POST /api/public/client-portal/reset-password
router.post('/client-portal/reset-password', async (req: Request, res: Response) => {
  try {
    const email = cleanStr(req.body?.email, 200).toLowerCase();
    const fileNumber = cleanStr(req.body?.fileNumber, 40).toUpperCase();
    const code = cleanStr(req.body?.code, 12);
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword.trim() : '';

    if (!email || !fileNumber || !code || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Email, File #, 6-digit verification code, and a new password (6+ characters) are required.',
      });
    }

    const entry = resetCodes.get(`${email}:${fileNumber}`);
    if (!entry || Date.now() > entry.expiresAt) {
      resetCodes.delete(`${email}:${fileNumber}`);
      return res.status(401).json({ success: false, error: 'Reset code is invalid or expired.' });
    }

    const providedHash = Buffer.from(hashResetCode(code), 'hex');
    const expectedHash = Buffer.from(entry.codeHash, 'hex');
    if (providedHash.length !== expectedHash.length || !crypto.timingSafeEqual(providedHash, expectedHash)) {
      return res.status(401).json({ success: false, error: 'Incorrect verification code.' });
    }

    resetCodes.delete(`${email}:${fileNumber}`);
    const matches = await loadAllApplicationsForClient(email);
    const passwordHash = hashPortalPassword(newPassword);
    const now = new Date().toISOString();

    for (const m of matches) {
      const updated = {
        ...m.record,
        portalAccessEnabled: true,
        portalPasswordSet: true,
        portalPasswordHash: passwordHash,
        portalLastLoginAt: now,
      };
      await persistUpdatedApplication(m.source, m.record.id, updated);
      m.record = updated;
    }

    const token = issuePortalToken(email);
    return res.json({
      success: true,
      token,
      client: {
        email,
        name: matches[0]?.record?.clientName || 'Client',
      },
      applications: matches.map((m) => summarizeApplicationForClient(m.record)),
    });
  } catch (err: any) {
    console.error('[Client Portal] Reset password error:', err);
    return res.status(500).json({ success: false, error: 'Unable to reset password.' });
  }
});

// GET /api/public/client-portal/me
router.get('/client-portal/me', requireClientPortalAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const email = req.portalClient!.email;
    const matches = await loadAllApplicationsForClient(email);
    const allInquiries = (await getDocs(INQUIRIES_COLLECTION)) || [];
    const clientInquiries = (Array.isArray(allInquiries) ? allInquiries : [])
      .filter((inq: any) => String(inq?.email || '').trim().toLowerCase() === email)
      .sort((a: any, b: any) => new Date(b.lastUpdatedAt || b.submittedAt || 0).getTime() - new Date(a.lastUpdatedAt || a.submittedAt || 0).getTime());

    return res.json({
      success: true,
      client: {
        email,
        name: matches[0]?.record?.clientName || 'Client',
      },
      applications: matches.map((m) => summarizeApplicationForClient(m.record)),
      inquiries: clientInquiries,
    });
  } catch (err: any) {
    console.error('[Client Portal] Fetch profile error:', err);
    return res.status(500).json({ success: false, error: 'Failed to load client portal data.' });
  }
});

// GET /api/public/client-portal/applications/:id/attachments/:fileId
router.get(
  '/client-portal/applications/:id/attachments/:fileId',
  requireClientPortalAuth,
  async (req: AuthedRequest, res: Response) => {
    try {
      const id = cleanStr(req.params.id, 120);
      const fileId = cleanStr(req.params.fileId, 160);
      const email = req.portalClient!.email;

      const found = await findApplicationByIdForClient(id, email);
      if (!found) {
        return res.status(404).json({ success: false, error: 'Application not found.' });
      }

      const attachments = Array.isArray(found.record.generatedAttachments)
        ? found.record.generatedAttachments
        : [];
      const doc = attachments.find((a: any) => a.id === fileId);
      if (!doc || !doc.content) {
        return res.status(404).json({ success: false, error: 'Document not found.' });
      }

      const contentStr = String(doc.content);
      const base64 = contentStr.includes('base64,') ? contentStr.split('base64,')[1] : contentStr;
      const mime = doc.mimeType && ALLOWED_UPLOAD_MIME_TYPES.has(doc.mimeType)
        ? doc.mimeType
        : 'application/pdf';
      const safeName = sanitizeFilename(doc.filename || 'document.pdf');
      const buffer = Buffer.from(base64, 'base64');

      res.setHeader('Content-Type', mime);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
      return res.send(buffer);
    } catch (err: any) {
      console.error('[Client Portal] Attachment view error:', err);
      return res.status(500).json({ success: false, error: 'Failed to load document.' });
    }
  }
);

// POST /api/public/client-portal/applications/:id/upload
router.post(
  '/client-portal/applications/:id/upload',
  requireClientPortalAuth,
  async (req: AuthedRequest, res: Response) => {
    try {
      const id = cleanStr(req.params.id, 120);
      const email = req.portalClient!.email;
      const found = await findApplicationByIdForClient(id, email);
      if (!found) {
        return res.status(404).json({ success: false, error: 'Application not found.' });
      }

      const rawFilename = cleanStr(req.body?.filename, 180);
      const rawContent = typeof req.body?.content === 'string' ? req.body.content : '';
      const rawTitle = cleanStr(req.body?.title, 200);
      const checklistKey = cleanStr(req.body?.checklistKey, 80);

      const dataUrlMatch = rawContent.match(/^data:([a-zA-Z0-9/+.-]+);base64,([A-Za-z0-9+/=]+)$/);
      if (!dataUrlMatch) {
        return res.status(400).json({
          success: false,
          error: 'Invalid file format. Please upload a valid PDF, PNG, JPEG, or WEBP document.',
        });
      }

      const mimeType = dataUrlMatch[1].toLowerCase();
      const base64Data = dataUrlMatch[2];
      if (!ALLOWED_UPLOAD_MIME_TYPES.has(mimeType)) {
        return res.status(400).json({
          success: false,
          error: 'Unsupported file type. Only PDF, PNG, JPEG, and WEBP files are accepted.',
        });
      }

      const buffer = Buffer.from(base64Data, 'base64');
      if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
        return res.status(400).json({
          success: false,
          error: 'File must be between 1 byte and 10 MB.',
        });
      }

      const existing = found.record;
      const prevAttachments = Array.isArray(existing.generatedAttachments) ? existing.generatedAttachments : [];
      const docId = `client-upload-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const safeName = sanitizeFilename(rawFilename || `Client_Upload_${Date.now()}.pdf`);
      const uploadDate = new Date().toLocaleDateString('en-US');

      const newAttachment = {
        id: docId,
        order: prevAttachments.length + 1,
        key: checklistKey || `client_upload_${Date.now()}`,
        title: rawTitle || safeName,
        filename: safeName,
        mimeType,
        size: buffer.length,
        content: rawContent,
        isCombinedPacket: false,
        uploadDate,
        uploadedByClient: true,
      };

      const nextAttachments = [...prevAttachments, newAttachment];
      const prevDocs = existing.documents || {};
      const nextCustomDocs = { ...(prevDocs.customChecklistDocs || {}) };
      if (checklistKey) {
        nextCustomDocs[checklistKey] = {
          checked: true,
          fileId: docId,
          required: true,
          title: rawTitle || safeName,
        };
      }

      const nextDocs = {
        ...prevDocs,
        qualificationDocs: true,
        customChecklistDocs: nextCustomDocs,
        otherDocumentIds: [...(Array.isArray(prevDocs.otherDocumentIds) ? prevDocs.otherDocumentIds : []), docId],
        ...(checklistKey === 'tic_0059' ? { tic: true, ticId: docId } : {}),
        ...(checklistKey === 'consent_to_release' ? { consentToRelease: true, consentId: docId } : {}),
        ...(checklistKey === 'application_pdf' ? { app: true, applicationId: docId } : {}),
        ...(checklistKey === 'employment_verification' || checklistKey === 'self_employment_affidavit'
          ? { incomeId: docId }
          : {}),
      };

      const nextChecklist = Array.isArray(existing.certificationChecklist)
        ? existing.certificationChecklist.map((item: any) =>
            checklistKey && item.key === checklistKey
              ? { ...item, included: true, status: 'Included', filename: safeName }
              : item
          )
        : existing.certificationChecklist;

      const readableTs = new Date().toLocaleString();
      const updatedRecord = {
        ...existing,
        generatedAttachments: nextAttachments,
        documents: nextDocs,
        certificationChecklist: nextChecklist,
        notes:
          (existing.notes || '') +
          `[${readableTs}] Client Portal Upload (myampcg.online): ${existing.clientName || email} uploaded "${safeName}" (${rawTitle || checklistKey || 'Supporting Document'}).\n`,
      };

      await persistUpdatedApplication(found.source, id, updatedRecord, found.appState);

      // Notify compliance helpdesk of client upload
      sendMailViaConfiguredSmtp({
        from: `"myAMPCG Client Portal" <${DEFAULT_HELPDESK_EMAIL}>`,
        to: DEFAULT_HELPDESK_EMAIL,
        replyTo: email,
        subject: `Client Document Uploaded (${existing.clientFileNumber || id}) — ${safeName}`,
        text: `Client ${existing.clientName || email} (${email}) uploaded "${safeName}" (${rawTitle || 'Supporting Document'}) via myampcg.online for File # ${existing.clientFileNumber || id}.`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #cbd5e1; border-radius: 10px; max-width: 580px;">
            <h2 style="margin-top: 0; color: #0f172a;">New Document Uploaded via myAMPCG.online</h2>
            <p><strong>Applicant:</strong> ${escapeHtml(existing.clientName || 'Client')} (${escapeHtml(email)})</p>
            <p><strong>File #:</strong> <span style="font-family: monospace;">${escapeHtml(existing.clientFileNumber || id)}</span></p>
            <p><strong>Document:</strong> ${escapeHtml(rawTitle || safeName)} (${escapeHtml(safeName)})</p>
            <p style="font-size: 12px; color: #475569;">This document is now attached to the application in Staff Review &amp; Waitlist.</p>
          </div>
        `,
      }).catch(() => {});

      return res.json({
        success: true,
        application: summarizeApplicationForClient(updatedRecord),
      });
    } catch (err: any) {
      console.error('[Client Portal] Upload error:', err);
      return res.status(500).json({ success: false, error: 'Failed to upload document.' });
    }
  }
);

// POST /api/public/client-portal/applications/:id/sign
router.post(
  '/client-portal/applications/:id/sign',
  requireClientPortalAuth,
  async (req: AuthedRequest, res: Response) => {
    try {
      const id = cleanStr(req.params.id, 120);
      const email = req.portalClient!.email;
      const found = await findApplicationByIdForClient(id, email);
      if (!found) {
        return res.status(404).json({ success: false, error: 'Application not found.' });
      }

      const signatureDataUrl = typeof req.body?.signatureDataUrl === 'string' ? req.body.signatureDataUrl : '';
      if (
        !signatureDataUrl.startsWith('data:image/png;base64,') &&
        !signatureDataUrl.startsWith('data:image/jpeg;base64,')
      ) {
        return res.status(400).json({ success: false, error: 'A valid drawn e-signature image is required.' });
      }

      const existing = found.record;
      const todayStr = new Date().toISOString().split('T')[0];
      const readableTs = new Date().toLocaleString();
      const docKey = cleanStr(req.body?.docKey, 80);
      const signAllPending = req.body?.signAllPending !== false;

      const nextDocSigs: Record<string, string> = { ...(existing.documentSignatures || {}) };
      const nextDocDates: Record<string, string> = { ...(existing.documentSignatureDates || {}) };

      if (docKey) {
        nextDocSigs[docKey] = signatureDataUrl.slice(0, 500000);
        nextDocDates[docKey] = todayStr;
      }

      if (signAllPending && Array.isArray(existing.certificationChecklist)) {
        for (const item of existing.certificationChecklist) {
          if (item?.included && !nextDocSigs[item.key]) {
            nextDocSigs[item.key] = signatureDataUrl.slice(0, 500000);
            nextDocDates[item.key] = todayStr;
          }
        }
      }

      // Accept optional full list of pre-existing/recompiled attachments if validated as PDF
      let nextAttachments = Array.isArray(existing.generatedAttachments) ? existing.generatedAttachments : [];
      if (Array.isArray(req.body?.recompiledAttachments) && req.body.recompiledAttachments.length > 0) {
        const compiledValid = req.body.recompiledAttachments
          .slice(0, 25)
          .filter((att: any) => typeof att?.content === 'string' && att.content.startsWith('data:application/pdf;base64,'))
          .map((att: any, idx: number) => ({
            id: cleanStr(att.id, 120) || `att-signed-${Date.now()}-${idx}`,
            order: Number(att.order) ?? idx,
            key: cleanStr(att.key, 80),
            title: cleanStr(att.title, 200),
            filename: sanitizeFilename(cleanStr(att.filename, 180) || `signed_${idx + 1}.pdf`),
            mimeType: 'application/pdf',
            size: Number(att.size) || Math.round((att.content.length * 3) / 4),
            content: String(att.content).slice(0, 8_000_000),
            isCombinedPacket: Boolean(att.isCombinedPacket),
            uploadDate: cleanStr(att.uploadDate, 40) || new Date().toLocaleDateString('en-US'),
            signatureDate: todayStr,
          }));

        if (compiledValid.length > 0) {
          const compiledKeys = new Set(compiledValid.map((c: any) => c.key));
          const preservedClientUploads = nextAttachments.filter(
            (a: any) => a.uploadedByClient || (a.key && String(a.key).startsWith('client_upload_') && !compiledKeys.has(a.key))
          );
          nextAttachments = [...compiledValid, ...preservedClientUploads];
        }
      }

      const includedItems = Array.isArray(existing.certificationChecklist)
        ? existing.certificationChecklist.filter((c: any) => c.included && c.key !== 'all_docs_signed_by_client')
        : [];
      const allSigned =
        includedItems.length > 0
          ? includedItems.every((c: any) => Boolean(nextDocSigs[c.key]))
          : true;

      const updatedRecord = {
        ...existing,
        signatureDataUrl: signatureDataUrl.slice(0, 500000),
        documentSignatures: nextDocSigs,
        documentSignatureDates: nextDocDates,
        allFormsSigned: allSigned,
        needsClientSignature: !allSigned,
        generatedAttachments: nextAttachments,
        documents: {
          ...(existing.documents || {}),
          allDocsSignedByClient: allSigned,
        },
        ticData: existing.ticData
          ? {
              ...existing.ticData,
              tenantSignatureUrl: signatureDataUrl.slice(0, 500000),
              tenantSignatureDates: [todayStr],
              documentSignatures: nextDocSigs,
              documentSignatureDates: nextDocDates,
              needsClientSignature: !allSigned,
            }
          : existing.ticData,
        notes:
          (existing.notes || '') +
          `[${readableTs}] Client E-Signature Completed (myampcg.online): ${existing.clientName || email} signed ${docKey || 'all required certification documents'}.\n`,
      };

      await persistUpdatedApplication(found.source, id, updatedRecord, found.appState);

      sendMailViaConfiguredSmtp({
        from: `"myAMPCG Client Portal" <${DEFAULT_HELPDESK_EMAIL}>`,
        to: email,
        bcc: DEFAULT_HELPDESK_EMAIL,
        replyTo: DEFAULT_HELPDESK_EMAIL,
        subject: `E-Signature Recorded (${existing.clientFileNumber || id}) — myAMPCG.online`,
        text: `Thank you ${existing.clientName || ''}. Your electronic signature for File # ${existing.clientFileNumber || id} has been recorded and attached to your compliance packet.`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #cbd5e1; border-radius: 10px; max-width: 580px;">
            <h2 style="margin-top: 0; color: #0f172a;">Electronic Signature Confirmed</h2>
            <p>Your e-signature on <strong>${escapeHtml(docKey || 'Application & Certification Packet')}</strong> for File # <strong style="font-family: monospace;">${escapeHtml(existing.clientFileNumber || id)}</strong> has been securely recorded.</p>
            <p style="font-size: 12px; color: #475569;">Need help? Visit <a href="https://helpdesk.myampcg.online">helpdesk.myampcg.online</a> or email ${escapeHtml(DEFAULT_HELPDESK_EMAIL)}.</p>
          </div>
        `,
      }).catch(() => {});

      return res.json({
        success: true,
        application: summarizeApplicationForClient(updatedRecord),
      });
    } catch (err: any) {
      console.error('[Client Portal] Sign error:', err);
      return res.status(500).json({ success: false, error: 'Failed to save signature.' });
    }
  }
);

// POST /api/public/helpdesk/inquiries
// Submit a client inquiry from helpdesk.myampcg.online or myampcg.online
router.post('/helpdesk/inquiries', async (req: AuthedRequest, res: Response) => {
  try {
    const authPayload = verifyPortalToken(req);
    const name = cleanStr(req.body?.name, 160);
    const bodyEmail = cleanStr(req.body?.email, 200).toLowerCase();
    const email = authPayload ? authPayload.email : bodyEmail;
    const fileNumber = cleanStr(req.body?.fileNumber, 40).toUpperCase();
    const subject = cleanStr(req.body?.subject, 200);
    const message = cleanStr(req.body?.message, 4000);
    const allowedCategories = ['Billing', 'General', 'IT', 'Agent Support', 'Client Support', 'HR'];
    const category = allowedCategories.includes(req.body?.category) ? req.body.category : 'Client Support';
    const allowedPriorities = ['Low', 'Medium', 'High', 'Urgent'];
    const priority = allowedPriorities.includes(req.body?.priority) ? req.body.priority : 'Medium';
    const source = req.body?.source === 'myampcg.online' ? 'myampcg.online' : 'helpdesk.myampcg.online';

    if (!name || !email || !isValidEmail(email) || !subject || !message) {
      return res.status(400).json({
        success: false,
        error: 'Name, valid email address, subject, and inquiry message are required.',
      });
    }

    let attachment: any = undefined;
    if (req.body?.attachment && typeof req.body.attachment === 'object') {
      const attContent = typeof req.body.attachment.content === 'string' ? req.body.attachment.content : '';
      const attMatch = attContent.match(/^data:([a-zA-Z0-9/+.-]+);base64,([A-Za-z0-9+/=]+)$/);
      if (attMatch && ALLOWED_UPLOAD_MIME_TYPES.has(attMatch[1].toLowerCase())) {
        const buf = Buffer.from(attMatch[2], 'base64');
        if (buf.length > 0 && buf.length <= MAX_UPLOAD_BYTES) {
          attachment = {
            name: sanitizeFilename(cleanStr(req.body.attachment.name, 140) || 'inquiry_attachment.pdf'),
            mimeType: attMatch[1].toLowerCase(),
            size: buf.length,
            content: attContent,
          };
        }
      }
    }

    const now = new Date().toISOString();
    const inquiryNumber = `INQ-${Math.floor(100000 + Math.random() * 900000)}`;
    const inquiryId = `HD-EXT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const inquiryRecord = {
      id: inquiryId,
      inquiryNumber,
      name,
      email,
      ...(fileNumber ? { fileNumber } : {}),
      category,
      priority,
      subject,
      message,
      status: 'Open',
      source,
      submittedAt: now,
      lastUpdatedAt: now,
      ...(attachment ? { attachment } : {}),
      updates: [
        {
          author: name,
          role: 'client',
          message,
          timestamp: now,
        },
      ],
    };

    await setDoc(INQUIRIES_COLLECTION, inquiryId, inquiryRecord);

    // Send confirmation email to client + notice to helpdesk@myampcg.online
    sendMailViaConfiguredSmtp({
      from: `"myAMPCG Helpdesk" <${DEFAULT_HELPDESK_EMAIL}>`,
      to: email,
      bcc: DEFAULT_HELPDESK_EMAIL,
      replyTo: DEFAULT_HELPDESK_EMAIL,
      subject: `[${inquiryNumber}] Inquiry Received: ${subject}`,
      text: `Hello ${name},\n\nWe received your support inquiry (${inquiryNumber}) via ${source}.\n${fileNumber ? `File #: ${fileNumber}\n` : ''}Category: ${category} | Priority: ${priority}\n\nMessage:\n${message}\n\nOur support desk (${DEFAULT_HELPDESK_EMAIL}) will respond shortly.`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #cbd5e1; border-radius: 10px; max-width: 600px;">
          <h2 style="margin-top: 0; color: #0f172a;">Support Inquiry Received — ${escapeHtml(inquiryNumber)}</h2>
          <p>Hello <strong>${escapeHtml(name)}</strong>,</p>
          <p>Thank you for contacting <strong>helpdesk.myampcg.online</strong>. Your inquiry has been logged for our Client Support &amp; Subsidy Compliance team.</p>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; margin: 14px 0;">
            <p style="margin: 4px 0;"><strong>Inquiry Reference:</strong> <span style="font-family: monospace;">${escapeHtml(inquiryNumber)}</span></p>
            ${fileNumber ? `<p style="margin: 4px 0;"><strong>File #:</strong> <span style="font-family: monospace;">${escapeHtml(fileNumber)}</span></p>` : ''}
            <p style="margin: 4px 0;"><strong>Category:</strong> ${escapeHtml(category)} &bull; <strong>Priority:</strong> ${escapeHtml(priority)}</p>
            <p style="margin: 4px 0;"><strong>Subject:</strong> ${escapeHtml(subject)}</p>
          </div>
          <p style="white-space: pre-wrap; font-size: 13px; color: #334155;">${escapeHtml(message)}</p>
          <p style="font-size: 12px; color: #475569; border-top: 1px solid #e2e8f0; padding-top: 12px;">You can track status anytime at <a href="https://helpdesk.myampcg.online">helpdesk.myampcg.online</a> or reply to <a href="mailto:${escapeHtml(DEFAULT_HELPDESK_EMAIL)}">${escapeHtml(DEFAULT_HELPDESK_EMAIL)}</a>.</p>
        </div>
      `,
    }).catch(() => {});

    return res.status(201).json({
      success: true,
      inquiry: inquiryRecord,
    });
  } catch (err: any) {
    console.error('[Client Helpdesk] Submit inquiry error:', err);
    return res.status(500).json({ success: false, error: 'Failed to submit inquiry.' });
  }
});

// GET /api/public/helpdesk/inquiries
// Authenticated client gets all own inquiries, OR guest provides exact email + inquiryNumber
router.get('/helpdesk/inquiries', async (req: Request, res: Response) => {
  try {
    const authPayload = verifyPortalToken(req);
    const allInquiries = (await getDocs(INQUIRIES_COLLECTION)) || [];
    const rows = Array.isArray(allInquiries) ? allInquiries : [];

    if (authPayload) {
      const own = rows
        .filter((inq: any) => String(inq?.email || '').trim().toLowerCase() === authPayload.email)
        .sort((a: any, b: any) => new Date(b.lastUpdatedAt || b.submittedAt || 0).getTime() - new Date(a.lastUpdatedAt || a.submittedAt || 0).getTime());
      return res.json({ success: true, inquiries: own });
    }

    const email = cleanStr(req.query.email, 200).toLowerCase();
    const inquiryNumber = cleanStr(req.query.inquiryNumber, 40).toUpperCase();

    if (!email || !isValidEmail(email) || !inquiryNumber) {
      return res.status(400).json({
        success: false,
        error: 'Provide both your email address and Inquiry Reference # (e.g. INQ-123456) to look up an inquiry.',
      });
    }

    const matched = rows.filter(
      (inq: any) =>
        String(inq?.email || '').trim().toLowerCase() === email &&
        (String(inq?.inquiryNumber || '').trim().toUpperCase() === inquiryNumber ||
          String(inq?.id || '').trim().toUpperCase() === inquiryNumber)
    );

    if (matched.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No inquiry found matching that email and Inquiry Reference #.',
      });
    }

    return res.json({ success: true, inquiries: matched });
  } catch (err: any) {
    console.error('[Client Helpdesk] Fetch inquiries error:', err);
    return res.status(500).json({ success: false, error: 'Failed to load inquiries.' });
  }
});

// GET /api/public/helpdesk/staff-inquiries
// Staff HelpdeskAdmin fetches external client inquiries
router.get('/helpdesk/staff-inquiries', async (_req: Request, res: Response) => {
  try {
    const allInquiries = (await getDocs(INQUIRIES_COLLECTION)) || [];
    const sorted = (Array.isArray(allInquiries) ? allInquiries : []).sort(
      (a: any, b: any) => new Date(b.lastUpdatedAt || b.submittedAt || 0).getTime() - new Date(a.lastUpdatedAt || a.submittedAt || 0).getTime()
    );
    return res.json({ success: true, inquiries: sorted });
  } catch (err: any) {
    console.error('[Client Helpdesk] Staff inquiries fetch error:', err);
    return res.status(500).json({ success: false, error: 'Failed to load client inquiries.' });
  }
});

// POST /api/public/helpdesk/inquiries/:id/reply
// Staff HelpdeskAdmin updates status/priority/category and/or replies to a client inquiry
router.post('/helpdesk/inquiries/:id/reply', async (req: Request, res: Response) => {
  try {
    const id = cleanStr(req.params.id, 120);
    if (!id) {
      return res.status(400).json({ success: false, error: 'Inquiry ID is required.' });
    }
    const existing = await getDoc(INQUIRIES_COLLECTION, id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Inquiry not found.' });
    }

    const now = new Date().toISOString();
    const replyMessage = cleanStr(req.body?.replyMessage, 4000);
    const staffName = cleanStr(req.body?.staffName, 120) || 'Support Staff';
    const nextStatus = ['Open', 'In Progress', 'Resolved', 'Closed'].includes(req.body?.status)
      ? req.body.status
      : existing.status;
    const nextPriority = ['Low', 'Medium', 'High', 'Urgent'].includes(req.body?.priority)
      ? req.body.priority
      : existing.priority;
    const nextCategory = ['Billing', 'General', 'IT', 'Agent Support', 'Client Support', 'HR'].includes(req.body?.category)
      ? req.body.category
      : existing.category;

    const updates = Array.isArray(existing.updates) ? [...existing.updates] : [];
    if (replyMessage) {
      updates.push({
        author: staffName,
        role: 'staff',
        message: replyMessage,
        timestamp: now,
      });
    }

    const updated = {
      ...existing,
      status: nextStatus,
      priority: nextPriority,
      category: nextCategory,
      lastUpdatedAt: now,
      updates,
    };

    await setDoc(INQUIRIES_COLLECTION, id, updated);

    if (replyMessage && isValidEmail(String(existing.email || ''))) {
      sendMailViaConfiguredSmtp({
        from: `"myAMPCG Helpdesk" <${DEFAULT_HELPDESK_EMAIL}>`,
        to: existing.email,
        bcc: DEFAULT_HELPDESK_EMAIL,
        replyTo: DEFAULT_HELPDESK_EMAIL,
        subject: `Re: [${existing.inquiryNumber || id}] ${existing.subject}`,
        text: `Hello ${existing.name || 'Applicant'},\n\nSupport Staff (${staffName}) replied to your inquiry (${existing.inquiryNumber || id}):\n\n${replyMessage}\n\nStatus: ${nextStatus}\nPortal: https://helpdesk.myampcg.online`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #cbd5e1; border-radius: 10px; max-width: 600px;">
            <h2 style="margin-top: 0; color: #0f172a;">Update on Support Inquiry ${escapeHtml(existing.inquiryNumber || id)}</h2>
            <p><strong>Status:</strong> ${escapeHtml(nextStatus)}</p>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; margin: 14px 0; white-space: pre-wrap;">${escapeHtml(replyMessage)}</div>
            <p style="font-size: 12px; color: #475569;">Signed, ${escapeHtml(staffName)} &bull; <a href="https://helpdesk.myampcg.online">helpdesk.myampcg.online</a></p>
          </div>
        `,
      }).catch(() => {});
    }

    return res.json({ success: true, inquiry: updated });
  } catch (err: any) {
    console.error('[Client Helpdesk] Reply error:', err);
    return res.status(500).json({ success: false, error: 'Failed to save inquiry reply.' });
  }
});

export default router;
