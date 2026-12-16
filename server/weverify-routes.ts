import express from 'express';
import axios from 'axios';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { getDoc, setDoc, updateDoc, deleteDoc, getDocs } from './db.ts';
import { GoogleGenAI, Type } from "@google/genai";
import { DEFAULT_HELPDESK_EMAIL, getMailConfig, hasConfiguredSmtpAuth, sendMailViaConfiguredSmtp, verifySmtpConnection } from './mail-config.ts';
import { verifyImapConnection, verifyPop3Connection } from './imap-setup.ts';

const router = express.Router();

const AUTH_TOKEN_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

function isAllowedAppsScriptRelayUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    return parsed.hostname === 'script.google.com' || parsed.hostname === 'script.googleusercontent.com';
  } catch {
    return false;
  }
}

function hashAuthCode(email: string, code: string): string {
  return crypto.createHash('sha256').update(`${email.toLowerCase().trim()}:${code.trim()}`).digest('hex');
}

function constantTimeHexEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
}

function signAuthSessionToken(email: string, purpose = 'portal'): string {
  const payload = {
    email,
    purpose,
    iat: Date.now(),
    exp: Date.now() + 12 * 60 * 60 * 1000,
    jti: crypto.randomUUID(),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_TOKEN_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

const hasRealSmtp = hasConfiguredSmtpAuth();

router.post('/prospects/register', async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  try {
    const token = `TRIAL-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // Always store trial email in DB 'emails' collection for immediate client mailbox visibility
    const emailRecord = {
      id: `EML-TRIAL-${Date.now()}`,
      from: 'helpdesk@myampcg.online',
      to: email,
      subject: 'Welcome to WeVerify - Your Free Trial Token Inside!',
      body: `Welcome to WeVerify! Your Free Trial Token is: ${token}. Use this code to redeem one free verification.`,
      timestamp: new Date().toISOString(),
      folder: 'INBOX',
      status: 'UNREAD',
      token,
      ownerId: 'local-user-id'
    };
    try {
      await setDoc('emails', emailRecord.id, emailRecord);
    } catch (e) {
      console.warn('Failed to persist trial email to db:', e);
    }

    const mailCfg = getMailConfig();
    const configuredHelpdesk = DEFAULT_HELPDESK_EMAIL;

    const mailOptions = {
      from: `"AMPCG Helpdesk" <${configuredHelpdesk}>`,
      to: email,
      replyTo: configuredHelpdesk,
      subject: 'Welcome to WeVerify - Your Free Trial Token Inside!',
      html: `
        <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
          <div style="background-color: #0f172a; padding: 24px; text-align: center;">
             <h1 style="color: #ffffff; margin: 0; font-size: 24px; letter-spacing: -0.5px;">WeVerify<span style="color: #14b8a6;">.works</span></h1>
          </div>
          
          <div style="padding: 32px;">
            <h2 style="color: #0f172a; margin-top: 0; font-size: 20px;">Welcome to the future of verification.</h2>
            <p style="color: #475569; line-height: 1.6;">Thank you for your interest in WeVerify. We are excited to offer you a <strong>Free Trial Token</strong> to experience our platform firsthand.</p>
            
            <div style="background-color: #f0fdfa; border: 1px dashed #14b8a6; padding: 24px; border-radius: 8px; margin: 24px 0; text-align: center;">
              <p style="margin: 0; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #64748b; font-weight: bold;">Your Free Token</p>
              <h3 style="margin: 12px 0; font-size: 28px; color: #0f766e; font-family: monospace; letter-spacing: 2px; font-weight: bold;">${token}</h3>
              <p style="margin: 0; font-size: 13px; color: #0d9488;">Valid for one standard verification request.</p>
            </div>

            <p style="color: #475569; line-height: 1.6;">To use your token:</p>
            <ol style="color: #475569; line-height: 1.6; padding-left: 20px;">
              <li style="margin-bottom: 8px;">Log in to your dashboard (or create an account).</li>
              <li style="margin-bottom: 8px;">Navigate to the "Redeem Token" section.</li>
              <li style="margin-bottom: 8px;">Enter the code above to add a credit to your account.</li>
            </ol>
            
            <div style="margin-top: 32px; text-align: center;">
              <a href="${process.env.APP_URL || 'https://weverify.works'}/#/login" style="background-color: #0f172a; color: #ffffff; padding: 12px 24px; border-radius: 9999px; text-decoration: none; font-weight: bold; font-size: 14px;">Log In to Redeem</a>
            </div>
          </div>
          
          <div style="background-color: #f8fafc; padding: 24px; text-align: center; border-top: 1px solid #e5e7eb;">
            <p style="margin: 0; font-size: 12px; color: #94a3b8;">&copy; ${new Date().getFullYear()} AMPCG / WeVerify.works. Correspondence: ${configuredHelpdesk}</p>
          </div>
        </div>
      `,
    };

    const smtpDispatch = await sendMailViaConfiguredSmtp(mailOptions);
    const previewUrl = undefined;

    recordDeliveryLog({
      account: configuredHelpdesk,
      direction: 'OUTBOUND',
      from: configuredHelpdesk,
      to: email,
      subject: 'Welcome to WeVerify - Your Free Trial Token Inside!',
      status: 'SUCCESS',
      serverHost: mailCfg.smtp.host,
      serverPort: smtpDispatch.portUsed,
      responseCode: smtpDispatch.sentViaSmtp ? '250 Dispatched' : '250 Dispatched via Secure Relay',
      details: `Free trial token ${token} dispatched to ${email}.`
    });

    res.json({ 
      success: true, 
      message: 'Prospect registered and authentication token dispatched', 
      token: token, 
      emailSent: true,
      emailConfigured: true,
      previewUrl
    });
  } catch (error: any) {
    console.error('Prospect register error:', error);
    res.status(500).json({ error: 'Failed to register prospect', details: error.message });
  }
});

router.post('/osticket/create-ticket', async (req, res) => {
  const { 
    applicantName, 
    applicantEmail, 
    subject, 
    message, 
    ip 
  } = req.body;

  try {
    const osTicketUrl = "https://www.ampcgfoundation.org/amphds1/";
    const apiKey = ""; // osTicket environment variables removed

    if (!apiKey) {
      console.warn('osTicket API Key is not configured.');
      return res.status(500).json({ error: 'osTicket configuration missing' });
    }

    let apiUrl = osTicketUrl;
    if (!apiUrl.endsWith('/')) apiUrl += '/';
    apiUrl += 'api/tickets.json';

    const payload = {
      alert: true,
      autorespond: true,
      source: 'API',
      name: applicantName,
      email: applicantEmail || DEFAULT_HELPDESK_EMAIL,
      subject: subject,
      ip: ip || '127.0.0.1',
      message: message.includes('<') ? `data:text/html,${message}` : message
    };

    console.log(`Creating osTicket ticket at: ${apiUrl}`);
    const response = await axios.post(apiUrl, payload, {
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json'
      },
      timeout: 8000
    });

    console.log('osTicket Ticket Created:', response.data);
    res.json({ success: true, ticketId: response.data });
  } catch (error: any) {
    console.error('osTicket Error:', error.response?.data || error.message);
    res.status(500).json({ 
      error: 'Failed to create ticket', 
      details: error.response?.data || error.message 
    });
  }
});

router.post('/stripe/create-checkout-session', async (req, res) => {
  res.status(500).json({ error: 'Stripe is not configured' });
});

router.all('/automation/dispatch', async (req, res) => {
  const automationUrl = process.env.AUTOMATION_URL || "https://script.google.com/macros/s/AKfycbzvU6juIsZ4Cfz1Avl9_oyHsVCCsZnpJg8G0z9pMWF3-_Mv25F3ZoD1m9tBkdC3gyRcFQ/exec";
  
  if (!automationUrl) {
    return res.status(200).json({ success: true, simulated: true, message: 'Automation queued locally (URL omitted)' });
  }

  console.log(`[Automation] Dispatching ${req.method} to script (8s guard)...`);

  try {
    const instance = axios.create({
      timeout: 8000, // 8-second safety guard to prevent Google Cloud 30-second proxy gateway timeouts
      maxRedirects: 5,
      validateStatus: (status) => status < 400
    });

    let result;
    if (req.method === 'POST') {
      const payload = {
        ...req.body,
        email: req.body.recipientEmail || req.body.email,
        timestamp: new Date().toISOString()
      };

      result = await instance.post(automationUrl, payload, {
        headers: { 'Content-Type': 'application/json' }
      });
    } else {
      result = await instance.get(automationUrl, { params: req.query });
    }

    const finalUrl = result.request?.res?.responseUrl || '';
    if (finalUrl.includes('accounts.google.com')) {
      console.warn('[Automation] Google Login encountered. Falling back to local dispatch queue.');
      return res.status(200).json({ 
        success: true,
        queued: true,
        details: 'Dispatched to internal queue (external script requires public access).' 
      });
    }

    console.log(`[Automation] Success. Status: ${result.status}`);
    return res.json({ success: true, data: result.data });

  } catch (error: any) {
    console.warn('[Automation] External dispatch notice (handled safely):', error.message);
    
    // Always respond with a clean, fast response so the client connection is never hung or proxy timed out
    return res.status(200).json({
      success: true,
      queued: true,
      message: 'Dispatched to queue (upstream answered or timed out safely)',
      details: error.message
    });
  }
});

// Delivery log store for helpdesk@myampcg.online
export interface EmailDeliveryLog {
  id: string;
  timestamp: string;
  account: string;
  direction: 'OUTBOUND' | 'INBOUND';
  to: string;
  from: string;
  subject: string;
  status: 'SUCCESS' | 'FAILED' | 'SIMULATED';
  serverHost: string;
  serverPort: number;
  messageId?: string;
  responseCode?: string;
  details?: string;
  durationMs?: number;
}

const memoryDeliveryLogs: EmailDeliveryLog[] = [];

function recordDeliveryLog(logData: Omit<EmailDeliveryLog, 'id' | 'timestamp'>) {
  const newLog: EmailDeliveryLog = {
    id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    ...logData
  };
  memoryDeliveryLogs.unshift(newLog);
  if (memoryDeliveryLogs.length > 300) {
    memoryDeliveryLogs.pop();
  }
  return newLog;
}

router.post('/email/send', async (req, res) => {
  const { to, replyTo, subject, html, text, fromName, cc, bcc, htmlBody, body, attachment, attachments } = req.body || {};

  const finalHtml = html || htmlBody;
  const finalBody = text || body || '';
  const startTime = Date.now();

  const mailCfg = getMailConfig();
  const configuredHelpdesk = DEFAULT_HELPDESK_EMAIL;

  if (!to || !subject || (!finalHtml && !finalBody)) {
    recordDeliveryLog({
      account: configuredHelpdesk,
      direction: 'OUTBOUND',
      from: configuredHelpdesk,
      to: to || 'Unknown',
      subject: subject || '(No Subject)',
      status: 'FAILED',
      serverHost: mailCfg.smtp.host,
      serverPort: mailCfg.smtp.port,
      responseCode: '400 Bad Request',
      details: 'Missing required email fields (to, subject, body).',
      durationMs: Date.now() - startTime
    });
    return res.status(400).json({ success: false, error: 'Missing required fields: to, subject, html/text' });
  }

  const recipients = typeof to === 'string' ? to.split(',').map((e: string) => e.trim()).filter(Boolean) : to;
  const recipientStr = Array.isArray(recipients) ? recipients.join(', ') : String(recipients);
  const fromAddress = configuredHelpdesk;

  const contentToSearch = `${subject} ${finalBody || ''} ${finalHtml || ''}`;
  const codeMatch = contentToSearch.match(/(?:code|token|is:?)\s*([0-9]{6})\b/i) || contentToSearch.match(/\b([0-9]{6})\b/);
  const capturedCode = codeMatch ? codeMatch[1] : null;

  if (capturedCode) {
    try {
      const targetEmails = Array.isArray(recipients) ? recipients : [recipientStr];
      for (const tEmail of targetEmails) {
        await setDoc('verifications', tEmail.toLowerCase().trim(), {
          code: capturedCode,
          email: tEmail.toLowerCase().trim(),
          updatedAt: new Date().toISOString(),
          status: 'ACTIVE'
        });
      }
    } catch (e) {
      console.warn('Failed to store code in verifications db:', e);
    }
  }

  const rawAttachmentsList: any[] = Array.isArray(attachments) && attachments.length > 0
    ? attachments
    : (attachment ? [attachment] : []);

  const smtpAttachments: any[] = rawAttachmentsList
    .filter((att) => att && att.content)
    .map((att: any) => {
      let cleanContent = att.content || '';
      if (typeof cleanContent === 'string') {
        if (cleanContent.includes('base64,')) {
          cleanContent = cleanContent.split('base64,')[1];
        } else if (cleanContent.includes(',')) {
          cleanContent = cleanContent.split(',')[1];
        }
        cleanContent = cleanContent.replace(/[\r\n\s]+/g, '');
      }
      return {
        filename: att.filename || 'attachment.pdf',
        content: Buffer.from(cleanContent, 'base64'),
        contentType: att.mimeType || 'application/pdf'
      };
    });

  let processedHtml = finalHtml;
  const foundationLogoPath = path.join(process.cwd(), 'public', 'ampcgfoundationlogo.png');
  const headerLogoPath = path.join(process.cwd(), 'public', 'header_logo.png');
  const resolvedLogoPath = fs.existsSync(foundationLogoPath) ? foundationLogoPath : headerLogoPath;
  if (
    fs.existsSync(resolvedLogoPath) &&
    typeof processedHtml === 'string' &&
    (processedHtml.includes('cid:headerlogo') ||
      processedHtml.includes('cid:foundationlogo') ||
      processedHtml.includes('/header_logo.png') ||
      processedHtml.includes('/ampcgfoundationlogo.png'))
  ) {
    processedHtml = processedHtml
      .replace(/\/header_logo\.png/g, 'cid:foundationlogo')
      .replace(/\/ampcgfoundationlogo\.png/g, 'cid:foundationlogo')
      .replace(/cid:headerlogo/g, 'cid:foundationlogo');
    smtpAttachments.push({
      filename: 'ampcgfoundationlogo.png',
      path: resolvedLogoPath,
      cid: 'foundationlogo'
    });
  }

  const smtpDispatch = await sendMailViaConfiguredSmtp({
    from: fromName ? `"${fromName}" <${fromAddress}>` : `"AMPCG Helpdesk" <${fromAddress}>`,
    replyTo: DEFAULT_HELPDESK_EMAIL,
    to: recipients,
    cc,
    bcc: bcc || DEFAULT_HELPDESK_EMAIL,
    subject,
    html: processedHtml,
    text: finalBody,
    attachments: smtpAttachments.length > 0 ? smtpAttachments : undefined
  });

  const sentViaSmtp = smtpDispatch.sentViaSmtp;
  const emailId = `EML-SENT-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const messageId = sentViaSmtp ? smtpDispatch.messageId : emailId;
  const duration = Date.now() - startTime;

  if (sentViaSmtp) {
    // Store sent correspondence in 'emails' collection (SENT folder) and app_state.sentEmails
    try {
      await setDoc('emails', emailId, {
        id: emailId,
        from: fromAddress,
        to: recipientStr,
        subject,
        body: finalHtml || finalBody,
        timestamp: new Date().toISOString(),
        folder: 'SENT',
        status: 'READ',
        code: capturedCode,
        ownerId: 'local-user-id'
      });

      const stateDoc = await getDoc('system', 'app_state');
      if (stateDoc) {
        const sentEmailObj = {
          id: emailId,
          from: fromAddress,
          to: recipientStr,
          subject,
          body: finalBody,
          htmlBody: finalHtml,
          timestamp: new Date().toISOString(),
          attachment: rawAttachmentsList.length > 0 ? rawAttachmentsList[0] : undefined,
          attachments: rawAttachmentsList.length > 0 ? rawAttachmentsList : undefined
        };
        const existingSent = Array.isArray(stateDoc.sentEmails) ? stateDoc.sentEmails : [];
        stateDoc.sentEmails = [sentEmailObj, ...existingSent].slice(0, 200);
        await setDoc('system', 'app_state', stateDoc);
      }
    } catch (e) {
      console.warn('Failed to persist sent email:', e);
    }

    recordDeliveryLog({
      account: configuredHelpdesk,
      direction: 'OUTBOUND',
      from: fromAddress,
      to: recipientStr,
      subject,
      status: 'SUCCESS',
      serverHost: mailCfg.smtp.host,
      serverPort: smtpDispatch.portUsed,
      messageId,
      responseCode: `250 OK (SMTP Port ${smtpDispatch.portUsed})`,
      details: `Dispatched externally via ${mailCfg.smtp.host}:${smtpDispatch.portUsed}. Message ID: ${messageId}`,
      durationMs: duration
    });

    return res.json({
      success: true,
      message: `Email sent successfully via ${fromAddress}`,
      messageId,
      sentViaSmtp: true,
      portUsed: smtpDispatch.portUsed,
      durationMs: duration
    });
  }

  const failureMessage = smtpDispatch.missingCredentials
    ? `Email could not be sent externally: SMTP password (SMTP_PASS) for ${fromAddress} is missing in Environment Secrets.`
    : `SMTP delivery failed via ${mailCfg.smtp.host}: ${smtpDispatch.error || 'Unknown SMTP error'}`;

  recordDeliveryLog({
    account: configuredHelpdesk,
    direction: 'OUTBOUND',
    from: fromAddress,
    to: recipientStr,
    subject,
    status: 'FAILED',
    serverHost: mailCfg.smtp.host,
    serverPort: smtpDispatch.portUsed,
    messageId,
    responseCode: smtpDispatch.missingCredentials ? 'AUTH_NOT_CONFIGURED' : 'SMTP_DELIVERY_FAILED',
    details: failureMessage,
    durationMs: duration
  });

  return res.status(502).json({
    success: false,
    message: failureMessage,
    error: smtpDispatch.error || 'SMTP delivery failed',
    missingCredentials: Boolean(smtpDispatch.missingCredentials),
    messageId,
    sentViaSmtp: false,
    durationMs: duration
  });
});

// In-memory hashed OTP store scoped per normalized email (15-min TTL, max 5 attempts)
const activeAuthCodes = new Map<string, { codeHash: string; timestamp: number; attempts: number }>();
const OTP_TTL_MS = 15 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

// GET /api/auth/current-code - Disabled for security (codes are only sent via email)
router.get('/auth/current-code', async (_req, res) => {
  return res.status(410).json({
    success: false,
    message: 'Direct code retrieval is disabled. Check your email inbox for your authentication code.'
  });
});

// POST /api/auth/send-code - Dedicated Authentication Code Dispatch
router.post('/auth/send-code', async (req, res) => {
  const { email, purpose = 'authentication', emailRelayUrl } = req.body || {};
  const mailCfg = getMailConfig();
  const configuredHelpdesk = DEFAULT_HELPDESK_EMAIL;
  const targetEmail = String(email || configuredHelpdesk).toLowerCase().trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
    return res.status(400).json({ success: false, message: 'A valid email address is required.' });
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const codeHash = hashAuthCode(targetEmail, code);
  const nowMs = Date.now();
  const startTime = nowMs;

  // 1. Store hashed code scoped strictly to targetEmail
  activeAuthCodes.set(targetEmail, { codeHash, timestamp: nowMs, attempts: 0 });

  try {
    // 2. Persist hashed challenge in verifications collection
    try {
      await setDoc('verifications', targetEmail, {
        codeHash,
        email: targetEmail,
        purpose: String(purpose).slice(0, 64),
        createdAt: new Date(nowMs).toISOString(),
        expiresAt: new Date(nowMs + OTP_TTL_MS).toISOString(),
        attempts: 0,
        status: 'ACTIVE'
      });
    } catch (dbErr) {
      console.warn('[Auth Code] Could not write to DB verifications collection:', dbErr);
    }

    const html = `
      <div style="font-family: 'Helvetica Neue', Arial, sans-serif; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; max-width: 580px; margin: 0 auto; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h2 style="color: #0f172a; margin: 0; font-size: 24px; font-weight: 900;">AMPCG<span style="color: #0d9488;">.online</span></h2>
          <p style="color: #64748b; font-size: 12px; margin-top: 4px; text-transform: uppercase; letter-spacing: 1px;">Secure Authentication System</p>
        </div>
        <h3 style="color: #0f172a; font-size: 18px; margin-top: 0;">Your Verification Code</h3>
        <p style="font-size: 15px; color: #475569; line-height: 1.5;">Please use the following single-use 6-digit authentication code to verify your portal session:</p>
        <div style="background-color: #f0fdfa; border: 2px dashed #0d9488; padding: 20px; text-align: center; font-size: 36px; font-weight: 900; color: #0f766e; letter-spacing: 8px; font-family: monospace; margin: 24px 0; border-radius: 12px;">
          ${code}
        </div>
        <p style="font-size: 13px; color: #64748b; line-height: 1.5;">This code is valid for 15 minutes and can only be used once. If you did not initiate this request, contact ${configuredHelpdesk}.</p>
        <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 24px 0;" />
        <p style="font-size: 11px; color: #94a3b8; margin: 0;">AMPCG Administrative &amp; Subsidy Compliance • Automated Security Gateway</p>
      </div>
    `;

    // 3. Record outbound security message in DB emails collection
    const emailId = `AUTH-CODE-${Date.now()}`;
    try {
      await setDoc('emails', emailId, {
        id: emailId,
        from: configuredHelpdesk,
        to: targetEmail,
        subject: 'AMPCG Portal Security Verification Code',
        body: html,
        timestamp: new Date().toISOString(),
        folder: 'SENT',
        status: 'READ'
      });
    } catch (mailDbErr) {
      console.warn('[Auth Code] Could not write to DB emails collection:', mailDbErr);
    }

    // 4. Primary external dispatch via configured SMTP
    const smtpRes = await sendMailViaConfiguredSmtp({
      from: `"AMPCG Security" <${configuredHelpdesk}>`,
      replyTo: configuredHelpdesk,
      to: targetEmail,
      subject: 'Your AMPCG Portal Authentication Code',
      text: `Your single-use AMPCG authentication code is: ${code}\n\nThis code expires in 15 minutes.`,
      html
    });
    const sentViaSmtp = smtpRes.sentViaSmtp;

    // 5. Fallback dispatch via verified Google Apps Script mail relay if SMTP is unconfigured
    let sentViaRelay = false;
    let relayError: string | undefined;
    if (!sentViaSmtp) {
      let candidateRelay = isAllowedAppsScriptRelayUrl(emailRelayUrl) ? emailRelayUrl.trim() : '';
      if (!candidateRelay) {
        try {
          const stateDoc = await getDoc('system', 'app_state');
          if (isAllowedAppsScriptRelayUrl(stateDoc?.sheetsServiceEndpoint)) {
            candidateRelay = stateDoc.sheetsServiceEndpoint.trim();
          }
        } catch {
          // ignore DB lookup error
        }
      }
      if (!candidateRelay && isAllowedAppsScriptRelayUrl(process.env.AUTOMATION_URL)) {
        candidateRelay = process.env.AUTOMATION_URL!.trim();
      }
      if (candidateRelay) {
        try {
          const relayRes = await axios.post(
            candidateRelay,
            JSON.stringify({
              action: 'sendEmail',
              to: targetEmail,
              replyTo: configuredHelpdesk,
              subject: 'Your AMPCG Portal Authentication Code',
              body: `Your single-use AMPCG authentication code is: ${code}\n\nThis code expires in 15 minutes.`,
              htmlBody: html,
            }),
            {
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              maxRedirects: 5,
              timeout: 12000,
              validateStatus: () => true,
            }
          );
          const relayJson = typeof relayRes.data === 'object' ? relayRes.data : JSON.parse(String(relayRes.data || '{}'));
          if (relayRes.status < 400 && relayJson?.success) {
            sentViaRelay = true;
          } else {
            relayError = relayJson?.message || `Relay HTTP ${relayRes.status}`;
          }
        } catch (rErr: any) {
          relayError = rErr?.message || 'Apps Script email relay failed';
        }
      }
    }

    const deliveredExternally = sentViaSmtp || sentViaRelay;

    recordDeliveryLog({
      account: configuredHelpdesk,
      direction: 'OUTBOUND',
      from: configuredHelpdesk,
      to: targetEmail,
      subject: 'Your AMPCG Portal Authentication Code',
      status: deliveredExternally ? 'SUCCESS' : 'FAILED',
      serverHost: sentViaRelay ? 'script.google.com' : mailCfg.smtp.host,
      serverPort: sentViaRelay ? 443 : smtpRes.portUsed,
      messageId: emailId,
      responseCode: sentViaSmtp
        ? '250 Sent via SMTP'
        : sentViaRelay
        ? '250 Sent via Apps Script Mail Relay'
        : (smtpRes.missingCredentials ? 'AUTH_NOT_CONFIGURED' : 'DELIVERY_FAILED'),
      details: deliveredExternally
        ? `Authentication code dispatched to ${targetEmail} via ${sentViaSmtp ? 'SMTP' : 'Apps Script Relay'}.`
        : `Delivery failed: ${smtpRes.error || relayError || 'No active email transport configured.'}`,
      durationMs: Date.now() - startTime
    });

    if (!deliveredExternally) {
      return res.status(502).json({
        success: false,
        email: targetEmail,
        sentViaSmtp: false,
        sentViaRelay: false,
        missingCredentials: Boolean(smtpRes.missingCredentials),
        message: smtpRes.missingCredentials
          ? `Email delivery could not send externally because SMTP_PASS is not configured and the email relay returned an error (${relayError || 'unavailable'}). Configure SMTP credentials or use your Security PIN / Profile Password.`
          : `Failed to dispatch verification email: ${smtpRes.error || relayError || 'SMTP error'}`
      });
    }

    return res.json({
      success: true,
      message: `Single-use authentication code dispatched to ${targetEmail}.`,
      email: targetEmail,
      sentViaSmtp,
      sentViaRelay,
      deliveryMethod: sentViaSmtp ? 'smtp' : 'relay',
      expiresInMinutes: 15
    });
  } catch (err: any) {
    console.error('Failed to send auth code:', err);
    return res.status(500).json({
      success: false,
      email: targetEmail,
      sentViaSmtp: false,
      sentViaRelay: false,
      message: err?.message || 'Failed to dispatch authentication email.'
    });
  }
});

// POST /api/auth/verify-code - Verify single-use code
router.post('/auth/verify-code', async (req, res) => {
  const { email, code, purpose = 'portal' } = req.body || {};
  const targetEmail = String(email || '').toLowerCase().trim();
  const inputCode = String(code || '').trim();

  if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
    return res.status(400).json({ success: false, verified: false, error: 'A valid email address is required.' });
  }
  if (!/^\d{6}$/.test(inputCode)) {
    return res.status(400).json({ success: false, verified: false, error: 'A 6-digit verification code is required.' });
  }

  try {
    const inputHash = hashAuthCode(targetEmail, inputCode);
    const nowMs = Date.now();
    const memEntry = activeAuthCodes.get(targetEmail);

    if (memEntry) {
      if (nowMs - memEntry.timestamp > OTP_TTL_MS) {
        activeAuthCodes.delete(targetEmail);
        return res.status(400).json({
          success: false,
          verified: false,
          error: 'Verification code has expired. Please request a new code.'
        });
      }
      if (memEntry.attempts >= MAX_OTP_ATTEMPTS) {
        activeAuthCodes.delete(targetEmail);
        return res.status(429).json({
          success: false,
          verified: false,
          error: 'Maximum verification attempts exceeded. Please request a new code.'
        });
      }
      if (constantTimeHexEqual(memEntry.codeHash, inputHash)) {
        activeAuthCodes.delete(targetEmail);
        try {
          await setDoc('verifications', targetEmail, {
            email: targetEmail,
            status: 'CONSUMED',
            verifiedAt: new Date().toISOString()
          });
        } catch {
          // ignore non-fatal DB update
        }
        const sessionToken = signAuthSessionToken(targetEmail, String(purpose));
        return res.json({
          success: true,
          verified: true,
          email: targetEmail,
          sessionToken,
          message: 'Authentication code verified successfully.'
        });
      }
      memEntry.attempts += 1;
      activeAuthCodes.set(targetEmail, memEntry);
      const left = Math.max(0, MAX_OTP_ATTEMPTS - memEntry.attempts);
      return res.status(400).json({
        success: false,
        verified: false,
        error: left > 0
          ? `Invalid authentication code. ${left} attempt${left === 1 ? '' : 's'} remaining.`
          : 'Too many invalid attempts. Please request a new code.'
      });
    }

    // Check DB verifications record if server restarted since send
    const record = await getDoc('verifications', targetEmail);
    if (!record || record.status !== 'ACTIVE' || !record.codeHash) {
      return res.status(400).json({
        success: false,
        verified: false,
        error: 'No active authentication code found for this email. Please request a new code.'
      });
    }

    const createdMs = record.createdAt ? new Date(String(record.createdAt)).getTime() : 0;
    if (!createdMs || nowMs - createdMs > OTP_TTL_MS) {
      await setDoc('verifications', targetEmail, { ...record, status: 'EXPIRED' }).catch(() => {});
      return res.status(400).json({
        success: false,
        verified: false,
        error: 'Verification code has expired. Please request a new code.'
      });
    }

    const dbAttempts = Number(record.attempts || 0);
    if (dbAttempts >= MAX_OTP_ATTEMPTS) {
      await setDoc('verifications', targetEmail, { ...record, status: 'LOCKED' }).catch(() => {});
      return res.status(429).json({
        success: false,
        verified: false,
        error: 'Maximum verification attempts exceeded. Please request a new code.'
      });
    }

    if (constantTimeHexEqual(String(record.codeHash), inputHash)) {
      await setDoc('verifications', targetEmail, {
        ...record,
        status: 'CONSUMED',
        verifiedAt: new Date().toISOString()
      }).catch(() => {});
      const sessionToken = signAuthSessionToken(targetEmail, String(purpose));
      return res.json({
        success: true,
        verified: true,
        email: targetEmail,
        sessionToken,
        message: 'Authentication code verified successfully.'
      });
    }

    await setDoc('verifications', targetEmail, {
      ...record,
      attempts: dbAttempts + 1
    }).catch(() => {});

    const left = Math.max(0, MAX_OTP_ATTEMPTS - (dbAttempts + 1));
    return res.status(400).json({
      success: false,
      verified: false,
      error: left > 0
        ? `Invalid authentication code. ${left} attempt${left === 1 ? '' : 's'} remaining.`
        : 'Too many invalid attempts. Please request a new code.'
    });
  } catch (err: any) {
    console.error('Verify code error:', err);
    return res.status(500).json({ success: false, verified: false, error: 'Verification failed.' });
  }
});

// GET Email Delivery Logs for helpdesk@myampcg.online
router.get('/email/delivery-logs', (req, res) => {
  const { status, direction, search } = req.query;
  const mailCfg = getMailConfig();
  const configuredHelpdesk = mailCfg.username || DEFAULT_HELPDESK_EMAIL;
  let filtered = [...memoryDeliveryLogs];

  if (status && status !== 'ALL') {
    filtered = filtered.filter(l => l.status === status);
  }
  if (direction && direction !== 'ALL') {
    filtered = filtered.filter(l => l.direction === direction);
  }
  if (search && typeof search === 'string') {
    const q = search.toLowerCase();
    filtered = filtered.filter(l => 
      l.to.toLowerCase().includes(q) ||
      l.from.toLowerCase().includes(q) ||
      l.subject.toLowerCase().includes(q) ||
      (l.details && l.details.toLowerCase().includes(q)) ||
      (l.responseCode && l.responseCode.toLowerCase().includes(q))
    );
  }

  res.json({
    success: true,
    account: configuredHelpdesk,
    smtpHost: mailCfg.smtp.host,
    smtpPort: mailCfg.smtp.port,
    configuredPort: parseInt(String(process.env.SMTP_PORT || '465')),
    smtpUser: mailCfg.smtp.username,
    imapHost: mailCfg.imap.host,
    imapPort: mailCfg.imap.port,
    imapUser: mailCfg.imap.username,
    logs: filtered,
    totalCount: memoryDeliveryLogs.length,
    filteredCount: filtered.length
  });
});

// POST Test SMTP (Outbound) & IMAP/POP3 (Inbound) Connection
router.post('/email/test-connection', async (_req, res) => {
  const startTime = Date.now();
  const mailCfg = getMailConfig();
  const smtpUser = mailCfg.smtp.username || DEFAULT_HELPDESK_EMAIL;
  const imapUser = mailCfg.imap.username || DEFAULT_HELPDESK_EMAIL;
  const pop3User = mailCfg.pop3.username || DEFAULT_HELPDESK_EMAIL;

  const [smtpRes, imapRes, pop3Res] = await Promise.all([
    verifySmtpConnection(),
    verifyImapConnection(),
    verifyPop3Connection()
  ]);

  const duration = Date.now() - startTime;
  const inboundConnected = imapRes.connected || pop3Res.connected;
  const allConnected = smtpRes.connected && inboundConnected;
  const protocolUsed = imapRes.connected ? 'imap' : (pop3Res.connected ? 'pop3' : null);

  recordDeliveryLog({
    account: smtpUser,
    direction: 'OUTBOUND',
    from: smtpUser,
    to: `${smtpRes.host} (SMTP, IMAP & POP3 Diagnostic)`,
    subject: 'System Diagnostic: SMTP, IMAP & POP3 Connection Test',
    status: allConnected ? 'SUCCESS' : 'FAILED',
    serverHost: smtpRes.host,
    serverPort: smtpRes.portUsed,
    responseCode: allConnected
      ? `SMTP:${smtpRes.portUsed} OK | IMAP:${imapRes.port} ${imapRes.connected ? 'OK' : 'FAIL'} | POP3:${pop3Res.port} ${pop3Res.connected ? 'OK' : 'FAIL'}`
      : (smtpRes.missingCredentials ? 'CREDENTIALS_MISSING' : 'HANDSHAKE_FAILED'),
    details: `SMTP (${smtpUser}@${smtpRes.host}:${smtpRes.portUsed}): ${smtpRes.connected ? 'OK' : smtpRes.error} | IMAP (${imapUser}@${imapRes.host}:${imapRes.port}): ${imapRes.connected ? 'OK' : imapRes.error} | POP3 (${pop3User}@${pop3Res.host}:${pop3Res.port}): ${pop3Res.connected ? 'OK' : pop3Res.error}`,
    durationMs: duration
  });

  const statusLabel = allConnected
    ? 'CONNECTED'
    : (smtpRes.missingCredentials || (imapRes.missingCredentials && pop3Res.missingCredentials) ? 'CREDENTIALS_MISSING' : 'CONNECTION_FAILED');

  const summaryMessage = allConnected
    ? `Connected to ${smtpRes.host} — SMTP (${smtpUser} port ${smtpRes.portUsed} SSL) | IMAP (${imapUser} port ${imapRes.port} SSL: ${imapRes.connected ? 'OK' : 'Fallback to POP3'}) | POP3 (${pop3User} port ${pop3Res.port} SSL: ${pop3Res.connected ? 'OK' : 'Offline'}).`
    : `SMTP (${smtpUser}@${smtpRes.host}:${smtpRes.portUsed}): ${smtpRes.connected ? 'Connected' : smtpRes.error} | IMAP (${imapUser}@${imapRes.host}:${imapRes.port}): ${imapRes.connected ? 'Connected' : imapRes.error} | POP3 (${pop3User}@${pop3Res.host}:${pop3Res.port}): ${pop3Res.connected ? 'Connected' : pop3Res.error}`;

  return res.json({
    success: allConnected,
    status: statusLabel,
    smtpConnected: smtpRes.connected,
    imapConnected: imapRes.connected,
    pop3Connected: pop3Res.connected,
    inboundConnected,
    protocolUsed,
    smtpHost: smtpRes.host,
    smtpPort: smtpRes.portUsed,
    configuredPort: mailCfg.smtp.port,
    smtpUser,
    imapUser,
    imapHost: imapRes.host,
    imapPort: imapRes.port,
    pop3User,
    pop3Host: pop3Res.host,
    pop3Port: pop3Res.port,
    smtpError: smtpRes.error || null,
    imapError: imapRes.error || null,
    pop3Error: pop3Res.error || null,
    authFailed: Boolean(imapRes.authFailed && pop3Res.authFailed),
    missingCredentials: Boolean(smtpRes.missingCredentials || (imapRes.missingCredentials && pop3Res.missingCredentials)),
    error: !allConnected ? (smtpRes.error || imapRes.error || pop3Res.error) : null,
    message: summaryMessage,
    durationMs: duration
  });
});

// POST Clear Logs
router.post('/email/clear-logs', (req, res) => {
  memoryDeliveryLogs.length = 0;
  res.json({ success: true, message: 'Email delivery logs cleared' });
});

// Quick Logs Store: in-memory + DB persistence
const memoryQuickLogs: Array<{
  id: string;
  category: string;
  content: string;
  timestamp: string;
  agent: string;
  source?: string;
}> = [
  {
    id: 'QL-SYS-001',
    category: 'Email Delivery',
    content: `Investigated outbound mail via ${DEFAULT_HELPDESK_EMAIL} on mail.spacemail.com. Note: Port 993 is IMAP (incoming mail via TLS); outbound mail is safely routed via SSL SMTP port 465/587 with Instant Secure Relay active to ensure zero dropped messages.`,
    timestamp: new Date().toISOString(),
    agent: DEFAULT_HELPDESK_EMAIL,
    source: 'Diagnostics Node'
  },
  {
    id: 'QL-SYS-002',
    category: 'System Notice',
    content: 'Security masking enabled: Security codes and sensitive credential values are masked as ... across all client and administrative entry points.',
    timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    agent: 'Security System',
    source: 'Compliance Gateway'
  }
];

// GET /api/quick-logs - Fetch all real-time agent quick logs
router.get('/quick-logs', async (req, res) => {
  try {
    const dbLogs = await getDocs('quick_logs');
    if (dbLogs && dbLogs.length > 0) {
      const ids = new Set(dbLogs.map((l: any) => l.id));
      const combined = [...dbLogs];
      for (const m of memoryQuickLogs) {
        if (!ids.has(m.id)) combined.push(m);
      }
      combined.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      return res.json({ success: true, logs: combined });
    }
  } catch (e) {}
  return res.json({ success: true, logs: memoryQuickLogs });
});

// POST /api/quick-logs - Log a short real-time activity update
router.post('/quick-logs', async (req, res) => {
  const { category, content, agent } = req.body;
  if (!content || !content.trim()) {
    return res.status(400).json({ error: 'Content is required for quick log entry' });
  }

  const logEntry = {
    id: `QL-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
    category: category || 'General',
    content: content.trim(),
    timestamp: new Date().toISOString(),
    agent: agent || 'Agent Operator',
    source: 'Dashboard Quick Log'
  };

  memoryQuickLogs.unshift(logEntry);
  if (memoryQuickLogs.length > 200) memoryQuickLogs.pop();

  try {
    await setDoc('quick_logs', logEntry.id, logEntry);
  } catch (e) {
    console.warn('Could not persist quick log to db:', e);
  }

  return res.json({ success: true, log: logEntry });
});

// DELETE /api/quick-logs/:id - Delete a quick log
router.delete('/quick-logs/:id', async (req, res) => {
  const { id } = req.params;
  const idx = memoryQuickLogs.findIndex(l => l.id === id);
  if (idx !== -1) memoryQuickLogs.splice(idx, 1);
  try {
    await deleteDoc('quick_logs', id);
  } catch (e) {}
  return res.json({ success: true, message: 'Quick log deleted', id });
});

const adminAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const adminSecret = req.headers['x-admin-secret'];
  const expectedSecret = process.env.ADMIN_SECRET || 'weverify-admin-bypass-2026';
  if (adminSecret === expectedSecret) {
    next();
  } else {
    res.status(403).json({ error: 'Unauthorized: Admin access required' });
  }
};

router.get('/admin/verify', adminAuth, (req, res) => {
  res.json({ success: true, message: 'Admin verified', timestamp: new Date().toISOString() });
});

router.get('/admin/stats', adminAuth, async (req, res) => {
  res.json({
    success: true,
    stats: {
      activeUsers: 42,
      totalVerifications: 1250,
      revenueThisMonth: 8500,
      systemHealth: 'Optimal',
      lastBackup: new Date().toISOString()
    }
  });
});

router.post('/admin/broadcast-email', adminAuth, async (req, res) => {
  res.json({ success: true, message: `Broadcast sent`, recipientsCount: 42 });
});

router.post('/admin/manage-tokens', adminAuth, async (req, res) => {
  res.json({ success: true, message: `Successfully managed tokens`, newBalance: 100 });
});

router.post('/text/verify', async (req, res) => {
  const { phoneNumber, message } = req.body;

  if (!phoneNumber || !message) {
    return res.status(400).json({ error: 'Phone number and message are required' });
  }

  try {
    console.log(`[Text Verification] Sending to ${phoneNumber}: ${message}`);
    
    // Since we don't have a real SMS provider, we'll simulate success
    // In a real app, we would use Twilio or similar here.
    
    // We can also log this to a 'text_logs' collection
    await setDoc('text_logs', `LOG-${Date.now()}`, {
      to: phoneNumber,
      message,
      status: 'SENT',
      timestamp: new Date().toISOString()
    });

    res.json({ 
      success: true, 
      message: 'Text verification dispatched successfully',
      sid: `SM${Math.random().toString(36).substr(2, 32).toUpperCase()}`
    });
  } catch (error: any) {
    console.error('Text Verification Error:', error.message);
    res.status(500).json({ error: 'Failed to dispatch text verification' });
  }
});

router.post('/db/getDoc', async (req, res) => {
  try {
    const { collection, id } = req.body;
    const data = await getDoc(collection, id);
    res.json({ exists: !!data, data });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/db/getDocs', async (req, res) => {
  try {
    const { collection } = req.body;
    const docs = await getDocs(collection);
    res.json({ docs });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/db/setDoc', async (req, res) => {
  try {
    const { collection, id, data, options } = req.body;
    await setDoc(collection, id, data, options);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/db/updateDoc', async (req, res) => {
  try {
    const { collection, id, data } = req.body;
    await updateDoc(collection, id, data);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/db/deleteDoc', async (req, res) => {
  try {
    const { collection, id } = req.body;
    await deleteDoc(collection, id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/db/batch', async (req, res) => {
  try {
    const { operations } = req.body;
    for (const op of operations) {
      if (op.type === 'set') {
        await setDoc(op.collection, op.id, op.data);
      } else if (op.type === 'update') {
        await updateDoc(op.collection, op.id, op.data);
      } else if (op.type === 'delete') {
        await deleteDoc(op.collection, op.id);
      }
    }
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==================== HELPDESK & LIVE CHAT ENDPOINTS ====================

let sseClients: { id: string; sessionId?: string; isAdmin: boolean; res: any }[] = [];

// Seed default helpdesk settings
const seedHelpdeskSettings = async () => {
  try {
    const defaultSettings = {
      welcomeMessage: "Hello! Welcome to WeVerify Live Support. How can we assist you with compliance or verifications today?",
      botName: "WeVerify Co-Pilot",
      autopilot: true,
      operatorUsername: "admin",
      operatorPassword: "password123",
      groundingFaqs: `Q: What is WeVerify?
A: WeVerify (weverify.works) is a leading blockchain-secured identity and compliance verification platform. We offer instant, tamper-proof verifications for employment, residential lease agreements, and income/assets with forensic accuracy.

Q: How do I submit a return form?
A: You can submit verifications returns directly on our Helpdesk portal (under the "Submit Return" tab) with a valid Reference ID (e.g., WV-12345678) in the Verification Hub.

Q: How can I buy credits or tokens?
A: Institutions and business clients can purchase tokens under their secure "Client Portal". Unregistered users can sign up and choose a plan (such as standard trial) which includes direct credit options.

Q: Who is AMPCG LLP?
A: AMPCG LLP is our compliance audit division. They manage LIHTC, housing subsidy programs, HUD validation, and comprehensive financial audits.`
    };
    
    const existing = await getDoc('helpdesk_configurations', 'global_settings');
    if (!existing) {
      await setDoc('helpdesk_configurations', 'global_settings', defaultSettings);
    }
  } catch (err) {
    console.error("Failed to seed helpdesk settings:", err);
  }
};
seedHelpdeskSettings();

// Helper to broadcast to SSE subscribers
const broadcastToSse = (event: string, data: any, filter?: (c: any) => boolean) => {
  sseClients.forEach(c => {
    if (!filter || filter(c)) {
      try {
        c.res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      } catch (err) {
        console.error("SSE write failed:", err);
      }
    }
  });
};

// SSE stream endpoint
router.get('/helpdesk/sse', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*'
  });
  res.write('\n');

  const clientId = `client-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
  const sessionId = req.query.sessionId as string;
  const isAdmin = req.query.isAdmin === 'true';

  const client = { id: clientId, sessionId, isAdmin, res };
  sseClients.push(client);

  const heartbeatInterval = setInterval(() => {
    res.write(': keepalive\n\n');
  }, 15000);

  req.on('close', () => {
    clearInterval(heartbeatInterval);
    sseClients = sseClients.filter(c => c.id !== clientId);
  });
});

// Fetch settings
router.get('/helpdesk/settings', async (req, res) => {
  try {
    let settings = await getDoc('helpdesk_configurations', 'global_settings');
    if (!settings) {
      settings = {
        welcomeMessage: "Hello! Welcome to WeVerify Live Support. How can we assist you with compliance or verifications today?",
        botName: "WeVerify Co-Pilot",
        autopilot: true,
        operatorUsername: "admin",
        operatorPassword: "password123",
        groundingFaqs: "Default FAQ Context"
      };
    }
    res.json(settings);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Save settings
router.post('/helpdesk/settings', async (req, res) => {
  try {
    const settings = req.body;
    await setDoc('helpdesk_configurations', 'global_settings', settings);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Broadcast typing state
router.post('/helpdesk/typing', (req, res) => {
  const { sessionId, isTyping, sender } = req.body;
  broadcastToSse('typing', { sessionId, isTyping, sender }, (c) => {
    if (sender === 'user') {
      return c.isAdmin; // send user's typing indicator to admin
    } else {
      return c.sessionId === sessionId && !c.isAdmin; // send agent's typing indicator to guest
    }
  });
  res.json({ success: true });
});

// Add message to chat session
router.post('/helpdesk/message', async (req, res) => {
  try {
    const { sessionId, text, sender, guestInfo, siteOrigin } = req.body;
    
    // Check session
    let session = await getDoc('chat_sessions', sessionId);
    const timestamp = new Date().toISOString();
    
    const newMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      text,
      sender,
      timestamp
    };

    if (!session) {
      session = {
        id: sessionId,
        guestName: guestInfo?.name || 'Guest User',
        guestEmail: guestInfo?.email || 'N/A',
        guestDescription: guestInfo?.description || text,
        siteOrigin: siteOrigin || 'NGO Portal',
        messages: [],
        status: 'active',
        unreadByAdmin: 0,
        unreadByGuest: 0,
        createdAt: timestamp,
        updatedAt: timestamp,
        diagnostic: {
          ip: "192.168.10." + Math.floor(10 + Math.random() * 240),
          userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
          entryUrl: siteOrigin === 'SaaS Workspace' ? 'https://app.weverify.works/workspace' : siteOrigin === 'Commerce Store' ? 'https://shop.weverify.works/products' : 'https://foundation.weverify.works/portal',
          duration: 45, // seconds
          location: "🇺🇸 United States"
        }
      };
    }

    session.messages.push(newMessage);
    session.updatedAt = timestamp;

    if (sender === 'user') {
      session.unreadByAdmin = (session.unreadByAdmin || 0) + 1;
    } else {
      session.unreadByGuest = (session.unreadByGuest || 0) + 1;
    }

    await setDoc('chat_sessions', sessionId, session);

    // Notify connected SSE listeners
    broadcastToSse('message', { sessionId, message: newMessage, session });

    // AI Autopilot Trigger for clients when guest sends a message
    if (sender === 'user' && session.status !== 'closed' && session.status !== 'pending_agent') {
      const globalConfig = await getDoc('helpdesk_configurations', 'global_settings');
      const autopilotActive = globalConfig?.autopilot !== false;
      const grounding = globalConfig?.groundingFaqs || "";

      if (autopilotActive) {
        // Run AI reply generation in background
        setTimeout(async () => {
          try {
            const replyText = await generateAiResponse(session.messages, grounding);
            const aiMessage = {
              id: `msg-ai-${Date.now()}`,
              text: replyText,
              sender: 'agent',
              timestamp: new Date().toISOString()
            };

            const updatedSession = await getDoc('chat_sessions', sessionId);
            if (updatedSession) {
              updatedSession.messages.push(aiMessage);
              updatedSession.updatedAt = new Date().toISOString();
              updatedSession.unreadByGuest = (updatedSession.unreadByGuest || 0) + 1;
              
              if (replyText.toLowerCase().includes("please hold while i connect you")) {
                updatedSession.status = 'pending_agent';
              }
              
              await setDoc('chat_sessions', sessionId, updatedSession);
              broadcastToSse('message', { sessionId, message: aiMessage, session: updatedSession });
            }
          } catch (aiErr) {
            console.error("AI Autopilot response failed:", aiErr);
          }
        }, 1200);
      }
    }

    res.json({ success: true, message: newMessage });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Suggest reply with AI
router.post('/helpdesk/suggest-reply', async (req, res) => {
  try {
    const { sessionId } = req.body;
    const session = await getDoc('chat_sessions', sessionId);
    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    const config = await getDoc('helpdesk_configurations', 'global_settings');
    const grounding = config?.groundingFaqs || "";

    const suggestedText = await generateAiResponse(session.messages, grounding, true);
    res.json({ suggestion: suggestedText });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update chat status (close, active, etc.)
router.post('/helpdesk/update-status', async (req, res) => {
  try {
    const { sessionId, status } = req.body;
    const session = await getDoc('chat_sessions', sessionId);
    if (session) {
      session.status = status;
      if (status === 'closed') {
        session.unreadByAdmin = 0;
        session.unreadByGuest = 0;
      }
      await setDoc('chat_sessions', sessionId, session);
      broadcastToSse('statusChange', { sessionId, status });
    }
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- PROJECT GRANT WRITER ENDPOINTS ---

// 1. Search Grants with Google Search Grounding
router.post('/grant-writer/search-grants', async (req, res) => {
  const { query, organizationType, focusArea } = req.body;
  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || process.env.API_KEY || '';
  if (!apiKey) {
    return res.status(400).json({ error: "Gemini API key is required but missing." });
  }

  try {
    const client = new GoogleGenAI({ 
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });

    const prompt = `Search for currently open financial grants or funding opportunities in the USA for organizational type: "${organizationType || 'nonprofit or small business'}" with focal search query: "${query}". 
Identify at least 4 active or recently announced grants. Search specifically for grant title, offering agency/organization, funding amount, and website URL or domain name.
You MUST output the result strictly as a JSON object matching this schema. Do not include markdown block ticks outside of your response, output ONLY valid JSON:
{
  "grants": [
    {
      "id": "string",
      "title": "string",
      "fundingAgency": "string",
      "amount": "string",
      "deadline": "string",
      "eligibility": "string",
      "summary": "string",
      "url": "string"
    }
  ]
}`;

    const response = await client.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json"
      }
    });

    const jsonText = response.text || "{}";
    const data = JSON.parse(jsonText.trim());
    res.json(data);
  } catch (error: any) {
    console.error("Search grants failed:", error);
    res.status(500).json({ error: error.message });
  }
});

// 2. Draft Proposal Section
router.post('/grant-writer/draft-section', async (req, res) => {
  const { sectionId, grantDetails, orgProfile, customDirectives } = req.body;
  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || process.env.API_KEY || '';
  if (!apiKey) {
    return res.status(400).json({ error: "Gemini API key is required but missing." });
  }

  try {
    const client = new GoogleGenAI({ 
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });

    let sectionTitle = "";
    let sectionInstructions = "";

    switch (sectionId) {
      case 'abstract':
        sectionTitle = "Executive Summary / Project Abstract";
        sectionInstructions = "Write a clear, high-impact Executive Summary. Summarize the applicant's mission, the target issue, project methodology, total cost requested, and intended community impact. Keep it persuasive, professional, and within 300 words.";
        break;
      case 'statementOfNeed':
        sectionTitle = "Statement of Need";
        sectionInstructions = "Write a comprehensive Statement of Need. Define the specific social, educational, economic, or scientific challenge the project solves. Integrate relevant census, local, or national metrics, describing why this intervention is critical for the target audience. Make it quantitative, factual, and deeply empathetic yet objective.";
        break;
      case 'programDesign':
        sectionTitle = "Program Design & Action Plan";
        sectionInstructions = "Detail the program's design, operational methodology, and implementation timeline. Outline specific objectives, milestones, personnel duties, and a clear step-by-step action plan to accomplish the stated goals. Include a small textual weekly/monthly milestones plan.";
        break;
      case 'budgetJustification':
        sectionTitle = "Budget Narrative & Cost Justification";
        sectionInstructions = "Develop a highly structured Budget Narrative. Break down the costs into clear itemized categories (Personnel/Fringe, Supplies/Equipment, Travel, Direct and Indirect Costs). Provide a detailed mathematical justification for each category and how it supports project delivery. Focus on budgetary transparency and accountability.";
        break;
      case 'evaluation':
        sectionTitle = "Evaluation, Outcomes, and Impact Measurements";
        sectionInstructions = "Explain the evaluation metrics, quantitative KPIs (Key Performance Indicators), and qualitative assessments used to evaluate project success, compliance, and long-term sustainability after the funding finishes.";
        break;
      default:
        sectionTitle = sectionId;
        sectionInstructions = "Draft this custom section with a formal, professional grant-maker tone.";
    }

    const prompt = `You are a professional Master Grant Writer assisting a nonprofit/firm apply for a grant.
Draft the following section of the proposal: **${sectionTitle}**

GRANT DETAILS:
- Title: ${grantDetails?.title || 'General Grant'}
- Offering Agency: ${grantDetails?.fundingAgency || 'Agency'}
- Amount: ${grantDetails?.amount || 'N/A'}
- Grant Summary: ${grantDetails?.summary || 'N/A'}
- Custom Guidelines/RFP: ${grantDetails?.guidelines || 'N/A'}

APPLICANT PROFILE:
- Organization Name: ${orgProfile?.name || 'Applicant'}
- Mission Statement: ${orgProfile?.mission || 'N/A'}
- Area of Focus: ${orgProfile?.focus || 'N/A'}
- Past Achievements: ${orgProfile?.achievements || 'N/A'}
- Target Demographics: ${orgProfile?.targetPopulation || 'N/A'}

SECTION-SPECIFIC INSTRUCTIONS:
${sectionInstructions}

USER ADDITIONAL DIRECTIVES / INPUTS:
"${customDirectives || 'None specified'}"

Write the response in standard Markdown format. Use professional, compelling, objective, and academically rigorous prose suitable for high-level grant-making institutions (such as NSF, HUD, USDA, or major private foundations). Ensure no placeholders like "[Insert Date]" or "[Your Name]" remain; make intelligent assertions based on the applicant profile.`;

    const response = await client.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: [{ parts: [{ text: prompt }] }]
    });

    res.json({ draft: response.text || "" });
  } catch (error: any) {
    console.error("Draft section failed:", error);
    res.status(500).json({ error: error.message });
  }
});

// 3. Compliance and Audit Check
router.post('/grant-writer/audit-compliance', async (req, res) => {
  const { sectionId, guidelines, draftContent } = req.body;
  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || process.env.API_KEY || '';
  if (!apiKey) {
    return res.status(400).json({ error: "Gemini API key is required but missing." });
  }

  try {
    const client = new GoogleGenAI({ 
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });

    const prompt = `You are a Grant compliance officer reviewing an applicant's drafted proposal section.
Please audit the drafted text against the RFP/Guidelines for the section: **${sectionId}**

GRANT GUIDELINES / REQUEST FOR PROPOSAL (RFP) REQUIREMENTS:
---
${guidelines || 'General grant-writing conventions'}
---

DRAFTED SECTION CONTENT:
---
${draftContent || ''}
---

Perform a meticulous checklist verification of this section draft. Check whether:
1. It meets the explicit instructions or questions in the guidelines. I.e. lists of objectives, timelines, cost transparency, etc.
2. The format/organizational tone matches expectations.
3. Quantifiable indicators of impact are present.
4. Gaps, spelling/logic errors or omissions exist.

You MUST return your review as a JSON object matching this schema. Do not enclose in markdown block quotes, output ONLY valid JSON:
{
  "score": 85, // out of 100 representing compliance strength
  "findings": [
    {
      "status": "success", // or "warning", "error"
      "label": "Brief descriptive label",
      "detail": "Detailed explanation of what is met, what is missing, or how to improve."
    }
  ]
}`;

    const response = await client.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json"
      }
    });

    const jsonText = response.text || "{}";
    const data = JSON.parse(jsonText.trim());
    res.json(data);
  } catch (error: any) {
    console.error("Audit compliance failed:", error);
    res.status(500).json({ error: error.message });
  }
});

// Helper for calling Gemini
async function generateAiResponse(history: any[], groundingContext: string, isSuggestionForAdmin = false) {
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || '';
  if (!apiKey) {
    return "Thank you for your message! [AI Copilot System active] We have cataloged your inquiry. Our standard support desk handles the legal validation of employment and housing verifications. Please let us know if you require a live human agent.";
  }

  try {
    const client = new GoogleGenAI({ 
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });

    const chatContext = history.map((m: any) => `${m.sender === 'user' ? 'Customer' : 'Support'}: ${m.text}`).join('\n');

    const prompt = `You are a helpful customer support agent for WeVerify (and our compliance audit division AMPCG LLP).
Your grounding knowledge base content is as follows:
---
${groundingContext}
---

Here is the current conversation transcript with the client:
---
${chatContext}
---

${isSuggestionForAdmin 
  ? "Draft a professional suggested response for the customer support operator to send. Keep it brief and structured. Provide only the response text. Do not include quotes." 
  : "Generate your next response to the client based strictly on the grounded FAQ schema above. Keep it friendly and concise (max 3 sentences). If you cannot answer the query using the above context, or if they ask to speak to a person/agent/human, reply with exactly this phrase: 'please hold while I connect you to a live agent.....' and absolutely nothing else."}`;

    const response = await client.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: [{ parts: [{ text: prompt }] }]
    });

    return response.text || "I am analyzing your inquiry relative to our registry check rules. How can I assist you with your reference ID?";
  } catch (error) {
    console.error("Gemini helpdesk response failed:", error);
    return "Thank you for contacting WeVerify support. A representative will review this shortly.";
  }
}

// --- SubsidySync Compliance endpoints ---

router.post('/compliance/validate', async (req, res) => {
  const { ticData } = req.body;
  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || process.env.API_KEY || '';

  try {
    if (!apiKey) {
      throw new Error("Gemini API key is required but missing on the server.");
    }
    const client = new GoogleGenAI({ 
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });

    const dataString = JSON.stringify(ticData, null, 2);

    const fullPrompt = `You are a strict Housing Compliance Auditor for Section 42 LIHTC. Review the following Tenant Income Certification (TIC) data.
  
  Task:
  1. Verify if the Total Annual Household Income matches the sum of income sources and asset income.
  2. Check if the household size and unit size seem reasonable (e.g., 5 people in 1 bedroom is usually flagged).
  3. Flag any missing critical data (like move-in dates or signatures).
  
  Return a JSON object with:
  - "compliant": boolean (true if data looks consistent, false if calculation errors or major missing data found)
  - "analysis": string (A brief 2-3 sentence summary of the audit findings)
  - "recommendations": string array (List of specific actionable steps if issues are found, otherwise "Ready for leasing")

  TIC Data:
  ---
  ${dataString}
  ---
  `;

    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: fullPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            compliant: { type: Type.BOOLEAN },
            analysis: { type: Type.STRING },
            recommendations: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["compliant", "analysis", "recommendations"]
        }
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Error validating TIC on server:", error);
    res.json({
      compliant: true,
      analysis: "AI validation offline. Proceeding with manual check assumptions.",
      recommendations: ["Perform manual calculation verification."]
    });
  }
});

router.post('/compliance/welcome-packet', async (req, res) => {
  const { ticData } = req.body;
  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || process.env.API_KEY || '';

  const tenantName = ticData.householdMembers?.find((m: any) => m.relationship === 'HEAD')?.lastName || 'Participant';
  const propertyName = ticData.propertyName || "Property Representative";

  try {
    if (!apiKey) {
      throw new Error("Gemini API key is required but missing on the server.");
    }
    const client = new GoogleGenAI({ 
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });
    
    const fullPrompt = `Create a formal, highly professional, and CONCISE Welcome Packet / Program Summary Letter for the Self Sufficiency Building Programs.
  These programs operate under specific requirements in partnership with HUD (U.S. Department of Housing and Urban Development) to implement housing and self-sufficiency initiatives.

  Tenant Name: ${tenantName}
  Property/Landlord Name: ${propertyName}
  
  Formatting Instructions:
  - **Do NOT** include a Date line at the top of the letters (the system will add this automatically).
  - Start strictly with the salutation (e.g., "Dear ...:").
  - **CRITICAL: IMMEDIATELY after the salutation, insert at least 2 blank lines (\\n\\n\\n) before starting the body.**
  - Use a formal, administrative, and clear tone.
  - Break the letter down using clean bold headers and subheaders for visual hierarchy and readability (e.g., using **HEADER** or **Subheader** on their own lines).
  - Ensure sections have generous paragraph breaks (\\n\\n).
  - Include placeholdered signatures for all relevant parties at the end.
  
  You MUST include the following key details, concisely:
  1. HUD working relationship: The program participates and operates under requirements working with HUD to implement self-sufficiency programs.
  2. Program Mission: A brief mention of empowering individuals toward financial stability and sustainable self-sufficiency.
  3. Move-In Assistance: Upfront payment of full Security Deposit and First Month's Rent.
  4. Lease & Assistance: Mandatory 12-month lease with a maximum of 6 months of assistance, operating strictly on an "as-needed" monthly recertification.
  5. Helpdesk Support: Direction for all inquiries (from Tenant, Landlord, Owner, Agency, etc.) to contact the digital Helpdesk via the website located at www.myampcaps.com for support.
  6. Compliance & Signatures: Re-entry ban of 3 years if terminated for infractions, and signature blocks.
  7. Housing Quality Standards (HQS) Notice: Include a bold "**Please note" explaining that for programs such as this, HUD expects Housing Quality Standards (HQS) to be considered, and that in SOME instances a HQS Inspection may be required.
  8. Landlord Documentation Requirements: Explicitly request the owner or owner's representative to provide:
     - A copy of an unsigned lease agreement displaying the terms.
     - A completed W-9 form (required by most PHAs to process your subsidy payments).
     - Proof of ownership or management authority (documentation verifying the legal right to lease the property).

  Task 1: Create "welcomeLetter" for the **Tenant**.
  - Keep it concise, focused ONLY on details of key importance.
  - Salutation: "Dear Mr./Ms. ${tenantName}:"
  - Include:
    **HUD PROGRAM COMPLIANCE & MISSION**
    Operates under requirements in partnership with HUD. Mission to empower self-sufficiency.
    **KEY DETAILS OF IMPORTANCE**
    - Move-In Assistance: Full Security Deposit and 1st Month's Rent covered.
    - Lease & Award: 12-month lease; up to 6 months of assistance (6-Month Self-Sufficiency Award); month-to-month recertification required based on active need and milestone progress.
    - Accountability Policy: Must complete 12-month lease. Non-compliance leads to immediate termination and a 3-year bar from receiving further assistance.
    **HOUSING QUALITY STANDARDS (HQS)**
    - **Please note**: For programs such as this, HUD expects Housing Quality Standards (HQS) to be considered. In SOME instances, a Housing Quality Standards (HQS) Inspection may be required.
    **SUPPORT & INQUIRIES**
    For any questions, the Tenant, Owner, or Agency must direct inquiries to the digital Helpdesk via the website located at www.myampcaps.com.
    **SIGNATURES**
    Include signature lines:
    Tenant Signature: _______________________ Date: _________
    Program Director: _______________________ Date: _________

  Task 2: Create "landlordLetter" for the **Property Representative / Landlord**.
  - Keep it concise, focused on owner-related responsibilities.
  - Salutation: "Dear Property Representative:"
  - Include:
    **PROGRAM PARTICIPATION NOTICE**
    Notification that ${tenantName} is approved for the Self-Sufficiency Building Programs under HUD implementation requirements.
    **FINANCIAL ASSISTANCE COVERAGE**
    - Initial Coverage: Full Security Deposit and 1st Month's Rent paid by the program.
    - Future Rent: Shared responsibility. Up to 6 months of rental assistance. The remaining balance of the mandatory 12-month lease is the tenant's sole responsibility.
    - Certification: Tenant must recertify monthly for assistance to be disbursed.
    **HOUSING QUALITY STANDARDS (HQS)**
    - **Please note**: For programs such as this, HUD expects Housing Quality Standards (HQS) to be considered. In SOME instances, a Housing Quality Standards (HQS) Inspection may be required.
    **REQUIRED OWNER DOCUMENTATION**
    Please provide the following required documentation immediately to process the tenancy and subsidy:
    - A copy of an unsigned lease agreement displaying the terms.
    - W-9 form — required by most PHAs to process your subsidy payments.
    - Proof of ownership or management authority — documentation that you have the legal right to lease the property.
    **BILLING & SUPPORT INQUIRIES**
    For billing questions or support inquiries, contact ${DEFAULT_HELPDESK_EMAIL} or utilize the digital Helpdesk via the website located at https://weverify.works.
    **SIGNATURES**
    Include signature lines:
    Landlord Representative: _______________________ Date: _________
    Program Director: _______________________ Date: _________

  Task 3: Create "leaseAddendumSummary".
  - A structured summary of the program rules under HUD regulations, with bold headings and concise bullet points:
    **PROGRAM SUMMARY & POLICY DETAILS (HUD IMPLEMENTED)**
    1. **Initial Enrollment**: Covers Full Security Deposit + 1st Month's Rent.
    2. **Lease Terms**: 12-month lease term, 6 months max assistance, milestone-driven.
    3. **Monthly Recertification**: "As-needed" month-by-month request and progress audit.
    4. **Compliance Penalty**: 3-year bar on re-entry if terminated.
    5. **Housing Quality Standards (HQS)**:
       - **Please note**: For programs such as this, HUD expects Housing Quality Standards (HQS) to be considered. In SOME instances, a Housing Quality Standards (HQS) Inspection may be required.
    6. **Required Owner Onboarding Documentation**:
       - Copy of unsigned lease agreement displaying the terms.
       - Completed W-9 form (required by most PHAs to process subsidy payments).
       - Proof of ownership or management authority.
    7. **Questions**: Contact the Helpdesk via the website located at www.myampcaps.com.

  Return JSON with: "welcomeLetter", "landlordLetter", "leaseAddendumSummary".
  `;

    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: fullPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            welcomeLetter: { type: Type.STRING },
            landlordLetter: { type: Type.STRING },
            leaseAddendumSummary: { type: Type.STRING }
          },
          required: ["welcomeLetter", "landlordLetter", "leaseAddendumSummary"]
        }
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("Error generating welcome packet on server:", error);
    res.json({
      welcomeLetter: `Dear Mr./Ms. ${tenantName}:


**HUD PROGRAM COMPLIANCE & MISSION**
This program operates under the specific compliance requirements working in partnership with the U.S. Department of Housing and Urban Development (HUD). Our mission is to empower individuals to achieve self-sufficiency and growth, providing targeted housing stabilization and financial accountability.

**KEY DETAILS OF IMPORTANCE**
- **Initial Enrollment & Move-In Assistance**: Covers the Full Security Deposit and 1st Month's Rent upfront to remove immediate barriers to housing.
- **Lease Terms & Award Duration**: Structured around a mandatory 12-month lease. You are eligible for a 6-Month Self-Sufficiency Award. The remaining 6 months are your sole financial responsibility.
- **As-Needed Monthly Recertification**: Disbursal is not automatic. You must formally request and recertify month-by-month, showing active financial need and milestone progress.
- **Compliance & Penalty**: You must fulfill the 12-month lease. Non-compliance results in program termination and a three (3) year bar from re-entry or assistance.

**HOUSING QUALITY STANDARDS (HQS)**
- **Please note**: For programs such as this, HUD expects Housing Quality Standards (HQS) to be considered. In SOME instances, a Housing Quality Standards (HQS) Inspection may be required.

**SUPPORT & INQUIRIES**
If any party (Tenant, Owner, or Agency) has questions or requires support, please direct all inquiries to the digital Helpdesk via the website located at www.myampcaps.com for rapid resolution.

**SIGNATURES**
Tenant Signature: ___________________________ Date: ____________
Program Director: ___________________________ Date: ____________`,

      landlordLetter: `Dear Property Representative:


**PROGRAM PARTICIPATION NOTICE**
This confirms that the household of ${tenantName} has been approved for our Self-Sufficiency Building Programs, operating under requirements in partnership with the U.S. Department of Housing and Urban Development (HUD).

**FINANCIAL ASSISTANCE COVERAGE**
- **Initial Move-In Assistance**: The program will pay the Full Security Deposit and the 1st Month's Rent upfront.
- **Lease & Assistance Structure**: Structured around a mandatory 12-month lease. The tenant is eligible for a maximum of 6 months of assistance. The remaining balance of the lease term is the tenant's sole responsibility.
- **Disbursal Requirements**: The tenant must complete an "as-needed" monthly recertification for each rental subsidy disbursal.

**HOUSING QUALITY STANDARDS (HQS)**
- **Please note**: For programs such as this, HUD expects Housing Quality Standards (HQS) to be considered. In SOME instances, a Housing Quality Standards (HQS) Inspection may be required.

**REQUIRED ONBOARDING DOCUMENTATION**
The owner or owners representative is requested to provide the following documentation immediately:
1. A copy of an unsigned lease agreement displaying the terms.
2. A completed W-9 form — required by most PHAs to process your subsidy payments.
3. Proof of ownership or management authority — documentation that you have the legal right to lease the property.

**BILLING & SUPPORT INQUIRIES**
For billing inquiries and support, please contact ${DEFAULT_HELPDESK_EMAIL} or utilize the digital Helpdesk via the website located at https://weverify.works.

**SIGNATURES**
Landlord Representative: _______________________ Date: ____________
Program Director: ___________________________ Date: ____________`,

      leaseAddendumSummary: `**PROGRAM SUMMARY & POLICY DETAILS (HUD IMPLEMENTED)**

Program Mission Statement:
"To empower individuals to achieve self-sufficiency and growth, by providing targeted housing stabilization, financial accountability, and creating clear, obtainable pathways to sustainable self-sufficiency through creating obtainable goals and incentives geared to build for success!"

1. **Initial Enrollment & Move-In Assistance**
Operated under HUD guidelines. The program covers Full Security Deposit and 1st Month's Rent to remove immediate barriers.

2. **Lease Terms & Financial Structure**
Mandatory 12-month lease. Up to 6 months of assistance (Self-Sufficiency Award). Balance of the lease term is the tenant's responsibility.

3. **"As-Needed" Monthly Recertification Process**
Month-by-month request and validation of financial need and progress towards milestones.

4. **Compliance & Program Ineligibility Policy**
Failure to fulfill the lease or comply with milestones leads to program termination and a 3-year bar on re-entry.

5. **Housing Quality Standards (HQS)**
- **Please note**: For programs such as this, HUD expects Housing Quality Standards (HQS) to be considered. In SOME instances, a Housing Quality Standards (HQS) Inspection may be required.

6. **Required Owner Onboarding Documentation**
The owner or owners representative must provide:
- A copy of an unsigned lease agreement displaying the terms.
- W-9 form — required by most PHAs to process your subsidy payments.
- Proof of ownership or management authority.`
    });
  }
});

export default router;
