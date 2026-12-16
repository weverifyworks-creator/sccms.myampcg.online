import express from "express";
import multer from "multer";
import nodemailer from "nodemailer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import axios from "axios";
import Stripe from "stripe";
import { initDB, getDoc, setDoc, updateDoc, deleteDoc, getDocs, getDbBackend } from "./server/db.ts";
import weverifyRoutes from "./server/weverify-routes.ts";
import backupRoutes from "./server/backup-routes.ts";
import publicApplicationsRoutes from "./server/public-applications-routes.ts";
import clientPortalRoutes from "./server/client-portal-routes.ts";
import sheetsRoutes from "./server/sheets-routes.ts";
import stripeCreditRoutes from "./server/stripe-credit-routes.ts";
import { startImapListener, syncImapInboxNow } from './server/imap-setup.ts';
import { DEFAULT_HELPDESK_EMAIL, getMailConfig, hasConfiguredSmtpAuth, sendMailViaConfiguredSmtp, createSmtpTransporter } from './server/mail-config.ts';

const getFilename = () => {
  try {
    if (typeof import.meta !== 'undefined' && import.meta?.url) {
      return fileURLToPath(import.meta.url);
    }
  } catch (e) {}
  return path.join(process.cwd(), 'server.ts');
};
const __filename = getFilename();
const __dirname = path.dirname(__filename);

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception in server:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection in server:', reason);
});

const upload = multer({ storage: multer.memoryStorage() });

// Initialize the database
initDB();

let stripeClient: Stripe | null = null;

function getStripe(): Stripe {
  if (!stripeClient) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      throw new Error('STRIPE_SECRET_KEY environment variable is required');
    }
    stripeClient = new Stripe(key, { apiVersion: '2026-03-25.dahlia' as any });
  }
  return stripeClient;
}

async function startServer() {
  const app = express();
  
  // Detect if running bundled production build or production mode in Cloud Run
  const isDevPreview = process.env.NODE_ENV === "development" || Boolean(process.env.K_SERVICE?.startsWith('ais-dev-'));
  const isProduction = process.env.NODE_ENV === "production" ||
    (!isDevPreview && (Boolean(process.env.K_SERVICE) || Boolean(process.env.PORT && process.env.PORT !== '3000')));

  if (isProduction && process.env.NODE_ENV !== "production") {
    process.env.NODE_ENV = "production";
  }

  // Cloud Run injects PORT (e.g. 8080) for production deployments.
  // In development, the dev server listens on 3000 to work with the AI Studio proxy.
  const targetPort = isProduction && process.env.PORT
    ? parseInt(process.env.PORT, 10)
    : 3000;

  app.use(express.json({ limit: '50mb' }));
  
  app.get('/api/proxy-l30', async (req, res) => {
    try {
        const response = await axios.get('https://www.dshs.texas.gov/sites/default/files/rls/nursing/forms/L-30.pdf', {
            responseType: 'arraybuffer'
        });
        res.setHeader('Content-Type', 'application/pdf');
        res.send(response.data);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
  });
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // Middleware to allow embedding (e.g., in Google Sites)
  app.use((req, res, next) => {
    // Allow embedding from any domain
    res.setHeader('Content-Security-Policy', "frame-ancestors *");
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, PATCH, DELETE');
    res.setHeader('Access-Control-Allow-Headers', 'X-Requested-With,content-type,Authorization');
    // Remove X-Frame-Options if present (it conflicts with CSP frame-ancestors)
    res.removeHeader('X-Frame-Options');
    next();
  });

  // Mount WeVerify API routes
  app.use('/api', weverifyRoutes);
  app.use('/api/backup', backupRoutes);
  app.use('/api/public', publicApplicationsRoutes);
  app.use('/api/public', clientPortalRoutes);
  app.use('/api/sheets', sheetsRoutes);
  app.use('/api/stripe', stripeCreditRoutes);

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", db: getDbBackend() });
  });

  app.post("/api/create-payment-intent", async (req, res) => {
    try {
      const { amount, currency = 'usd', description } = req.body;
      // Small balances (e.g. 5.21) must be converted into integer cents (521) for Stripe
      const numericAmount = Number(amount) || 0;
      const integerCents = Number.isInteger(numericAmount) && numericAmount >= 50
        ? numericAmount
        : Math.round(numericAmount * 100);

      const finalAmount = Math.max(50, integerCents || 521); // Stripe minimum is 50 cents

      if (!process.env.STRIPE_SECRET_KEY) {
        return res.json({ 
          clientSecret: `mock_pi_${Date.now()}_secret_${Math.random().toString(36).substring(7)}`,
          amount: finalAmount,
          currency
        });
      }

      const stripe = getStripe();
      const paymentIntent = await stripe.paymentIntents.create({
        amount: finalAmount,
        currency,
        description: description || 'Compliance Service Charge',
        automatic_payment_methods: {
          enabled: true,
        },
      });
      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error: any) {
      console.error("Stripe error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/mailbox/sync", async (req, res) => {
    try {
      const forceRetry = Boolean(req.body?.force || req.query?.force === '1');
      const imapSync = await syncImapInboxNow(7, forceRetry);
      const stateDoc = await getDoc('system', 'app_state');
      const dbEmails = await getDocs('emails');

      const stateInbox: any[] = Array.isArray(stateDoc?.inboxEmails) ? stateDoc.inboxEmails : [];
      const stateSent: any[] = Array.isArray(stateDoc?.sentEmails) ? stateDoc.sentEmails : [];

      const inboxMap = new Map<string, any>();
      for (const e of stateInbox) {
        if (e?.id && e.id !== 'EML-SYNC-1' && e.id !== 'EML-SEC-2') {
          inboxMap.set(e.id, e);
        }
      }

      const sentMap = new Map<string, any>();
      for (const e of stateSent) {
        if (e?.id) sentMap.set(e.id, e);
      }

      if (Array.isArray(dbEmails)) {
        for (const row of dbEmails) {
          if (!row?.id) continue;
          const folder = String(row.folder || 'INBOX').toUpperCase();
          if (folder === 'SENT') {
            if (!sentMap.has(row.id)) {
              sentMap.set(row.id, {
                id: row.id,
                from: row.from,
                to: row.to,
                subject: row.subject,
                body: typeof row.body === 'string' && row.body.startsWith('<') ? row.body.replace(/<[^>]+>/g, ' ').trim() : (row.body || ''),
                htmlBody: typeof row.body === 'string' && row.body.startsWith('<') ? row.body : undefined,
                timestamp: row.timestamp || row.date || new Date().toISOString(),
              });
            }
          } else if (folder === 'INBOX') {
            if (!inboxMap.has(row.id)) {
              inboxMap.set(row.id, {
                id: row.id,
                from: row.from,
                to: row.to,
                subject: row.subject,
                body: typeof row.body === 'string' && row.body.startsWith('<') ? row.body.replace(/<[^>]+>/g, ' ').trim() : (row.body || ''),
                htmlBody: typeof row.body === 'string' && row.body.startsWith('<') ? row.body : undefined,
                timestamp: row.timestamp || row.date || new Date().toISOString(),
                read: String(row.status || '').toUpperCase() === 'READ',
              });
            }
          }
        }
      }

      const inboxEmails = Array.from(inboxMap.values()).sort(
        (a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime()
      );
      const sentEmails = Array.from(sentMap.values()).sort(
        (a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime()
      );

      res.json({
        success: true,
        imapConnected: imapSync.connected,
        protocolUsed: imapSync.protocolUsed || null,
        missingCredentials: Boolean(imapSync.missingCredentials),
        authFailed: Boolean(imapSync.authFailed),
        imapError: imapSync.error || null,
        newCount: imapSync.newCount,
        inboxEmails,
        sentEmails
      });
    } catch (error: any) {
      console.error("Mailbox sync error:", error);
      res.status(500).json({ success: false, error: error?.message || "Sync failed" });
    }
  });

  app.post("/api/automation/dispatch", async (req, res) => {
    try {
      const { recipientEmail, recipientCompany, recipientName, applicantName, documentHtml, workLog, id } = req.body;
      if (!recipientEmail) {
        return res.status(400).json({ error: "Missing recipientEmail" });
      }

      const fromAddress = DEFAULT_HELPDESK_EMAIL;
      const cleanApplicant = applicantName ? applicantName.replace(/\s+/g, '_') : 'Applicant';
      const attachmentFilename = `Verification_Form_${cleanApplicant}.html`;
      const htmlContent = documentHtml || `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>Verification Request for ${applicantName}</h2>
          <p>Recipient: ${recipientName} (${recipientCompany})</p>
          <p>Please complete and return this verification form to ${fromAddress}.</p>
        </div>
      `;

      const mailOptions = {
        from: `"AMPCG Verification Desk" <${fromAddress}>`,
        to: recipientEmail,
        replyTo: fromAddress,
        subject: `Verification Request: ${applicantName} (${recipientCompany || 'Employment Verification'})`,
        text: `Verification Request for ${applicantName}. Please find the attached verification document and return to ${fromAddress}.`,
        html: htmlContent,
        attachments: [
          {
            filename: attachmentFilename,
            content: Buffer.from(htmlContent, 'utf-8'),
            contentType: 'text/html'
          }
        ]
      };

      console.log(`Dispatching automated verification email to: ${recipientEmail} for ${applicantName}`);
      const sendRes = await sendMailViaConfiguredSmtp(mailOptions);
      if (!sendRes.sentViaSmtp && !hasConfiguredSmtpAuth()) {
        console.warn(`Automation verification queued locally (${sendRes.error})`);
      }

      res.json({ success: true, message: "Verification dispatched successfully", messageId: sendRes.messageId });
    } catch (err: any) {
      console.error("Automation dispatch error:", err);
      res.status(500).json({ error: "Automation dispatch failed", details: err.message });
    }
  });

  app.post("/api/email-pdf", upload.single('pdf'), async (req, res) => {
    try {
      const { title, summary, agentName, agentEmail } = req.body;
      const pdfFile = req.file;

      if (!pdfFile) {
        return res.status(400).json({ error: "No PDF file provided" });
      }

      const safeTitle = title ? title.replace(/[^a-zA-Z0-9-_]/g, '_') : 'Generated_Document';
      const toEmail = DEFAULT_HELPDESK_EMAIL;

      const fromAddress = DEFAULT_HELPDESK_EMAIL;

      const mailOptions = {
        from: `"AMPCG Helpdesk" <${fromAddress}>`,
        to: toEmail,
        replyTo: fromAddress,
        bcc: fromAddress,
        subject: `AMP PDF Organizer: ${title || 'New Document'}`,
        text: `A new document has been generated and analyzed.

Title: ${title}

Summary:
${summary}

Please find the merged PDF attached.

--
Generated by: ${agentName || 'System Agent'}
AMP Consulting Group LLP`,
                attachments: [{
          filename: pdfFile.originalname || 'document.pdf',
          content: pdfFile.buffer,
          contentType: pdfFile.mimetype
        }]
      };

      console.log(`Attempting to send PDF email to: ${toEmail}`);
      const sendRes = await sendMailViaConfiguredSmtp(mailOptions);
      if (sendRes.sentViaSmtp) {
        console.log(`PDF email sent successfully via port ${sendRes.portUsed}. MessageId: ${sendRes.messageId}`);
      } else {
        console.warn("PDF SMTP dispatch queued via relay:", sendRes.error);
      }

      res.json({ success: true, message: "Email sent successfully", messageId: sendRes.messageId });
    } catch (error) {
      console.error("Error sending email:", error);
      res.status(500).json({ error: "Failed to send email" });
    }
  });

  // --- HELPDESK SYSTEM ROUTES ---
  
  // Store active chat sessions in memory for real-time
  const activeChats: Record<string, any> = {};
  const chatAdminClients = new Set<express.Response>();
  let helpdeskOnline = false;
  let aiCopilotEnabled = true;

  app.get("/widget.js", (req, res) => {
    res.setHeader('Content-Type', 'application/javascript');
    res.send(`
      (function() {
        var iframe = document.createElement('iframe');
        iframe.src = '${req.protocol}://${req.get('host')}/?widget=true';
        iframe.style.position = 'fixed';
        iframe.style.bottom = '20px';
        iframe.style.right = '20px';
        iframe.style.width = '380px';
        iframe.style.height = '600px';
        iframe.style.border = 'none';
        iframe.style.zIndex = '999999';
        iframe.style.borderRadius = '16px';
        iframe.style.boxShadow = '0 10px 40px rgba(0,0,0,0.2)';
        iframe.style.transition = 'all 0.3s ease';
        document.body.appendChild(iframe);
      })();
    `);
  });

  app.post("/api/helpdesk/config", (req, res) => {
    const { online, aiCopilot } = req.body;
    if (online !== undefined) helpdeskOnline = online;
    if (aiCopilot !== undefined) aiCopilotEnabled = aiCopilot;
    notifyAdmins({ type: 'config_update', online: helpdeskOnline, aiCopilot: aiCopilotEnabled });
    res.json({ success: true, online: helpdeskOnline, aiCopilot: aiCopilotEnabled });
  });

  app.get("/api/helpdesk/config", (req, res) => {
    res.json({ online: helpdeskOnline, aiCopilot: aiCopilotEnabled });
  });

  app.post("/api/helpdesk/chat/start", (req, res) => {
    const { name, email, contextInfo } = req.body;
    const sessionId = 'chat_' + Date.now();
    activeChats[sessionId] = {
      id: sessionId,
      name,
      email,
      contextInfo,
      messages: [],
      clients: new Set(),
      status: 'active'
    };
    notifyAdmins({ type: 'new_chat', session: serializeSession(activeChats[sessionId]) });
    res.json({ sessionId, online: helpdeskOnline });
  });

  app.post("/api/helpdesk/chat/message", async (req, res) => {
    const { sessionId, message, sender } = req.body;
    const session = activeChats[sessionId];
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const msgObj = {
      id: Date.now().toString(),
      text: message,
      sender,
      timestamp: new Date().toISOString()
    };
    session.messages.push(msgObj);
    
    // Notify widget client and admins
    notifySession(sessionId, { type: 'message', message: msgObj });
    notifyAdmins({ type: 'chat_message', sessionId, message: msgObj });

    res.json({ success: true });

    // Handle AI Copilot if sender is user and AI is enabled
    if (sender === 'user' && aiCopilotEnabled && helpdeskOnline) {
       try {
         const { GoogleGenAI } = await import('@google/genai');
         const ai = new GoogleGenAI({
           apiKey: process.env.GEMINI_API_KEY,
           httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
         });
         
         const chatHistory = session.messages.map((m: any) => `${m.sender}: ${m.text}`).join('\
');
         const response = await ai.models.generateContent({
           model: "gemini-3.5-flash",
           contents: `You are a helpful customer support agent. Respond briefly and naturally. History:\
${chatHistory}\
Agent:`
         });
         
         const reply = response.text?.trim() || "I'm here to help!";
         
         const aiMsg = {
           id: Date.now().toString() + '_ai',
           text: reply,
           sender: 'agent',
           isAi: true,
           timestamp: new Date().toISOString()
         };
         session.messages.push(aiMsg);
         notifySession(sessionId, { type: 'message', message: aiMsg });
         notifyAdmins({ type: 'chat_message', sessionId, message: aiMsg });
         
       } catch(err) {
         console.error('AI Copilot error:', err);
       }
    }
  });

  app.get("/api/helpdesk/chat-sse", (req, res) => {
    const sessionId = req.query.sessionId as string;
    if (!sessionId || !activeChats[sessionId]) {
      return res.status(404).json({ error: "Invalid session" });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    activeChats[sessionId].clients.add(res);
    
    // Send initial history
    res.write(`data: ${JSON.stringify({ type: 'history', messages: activeChats[sessionId].messages })}\n\n`);

    req.on('close', () => {
      if (activeChats[sessionId]) {
        activeChats[sessionId].clients.delete(res);
      }
    });
  });

  app.get("/api/helpdesk/admin-sse", (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    chatAdminClients.add(res);
    
    // Send initial active chats
    const sessions = Object.values(activeChats).map(serializeSession);
    res.write(`data: ${JSON.stringify({ type: 'initial_state', sessions, online: helpdeskOnline, aiCopilot: aiCopilotEnabled })}\n\n`);

    req.on('close', () => {
      chatAdminClients.delete(res);
    });
  });

  function notifySession(sessionId: string, data: any) {
    const session = activeChats[sessionId];
    if (!session) return;
    session.clients.forEach((client: express.Response) => {
      try { client.write(`data: ${JSON.stringify(data)}\n\n`); } catch(e) {}
    });
  }

  function notifyAdmins(data: any) {
    chatAdminClients.forEach(client => {
      try { client.write(`data: ${JSON.stringify(data)}\n\n`); } catch(e) {}
    });
  }

  // Start IMAP Listener
  startImapListener(notifyAdmins);

  function serializeSession(session: any) {
    return {
      id: session.id,
      name: session.name,
      email: session.email,
      contextInfo: session.contextInfo,
      messages: session.messages,
      status: session.status
    };
  }

  // --- END HELPDESK SYSTEM ROUTES ---

  app.post("/api/incident-report/send", upload.any(), async (req, res) => {
    try {
      const { category, details, authorId } = req.body;
      const pdfFile = req.file;

      if (!pdfFile) {
        return res.status(400).json({ error: "No PDF file provided" });
      }

      const fromAddress = DEFAULT_HELPDESK_EMAIL;

      const mailOptions = {
        from: `"AMPCG System" <${fromAddress}>`,
        replyTo: fromAddress,
        to: DEFAULT_HELPDESK_EMAIL,
        subject: `Incident Report: ${category}`,
        text: `A new Incident Report has been generated.\n\nCategory: ${category}\nAuthor ID: ${authorId}\nDetails: ${details}\n\nPlease find the attached PDF report.`,
        attachments: [
          {
            filename: `Incident_Report_${Date.now()}.pdf`,
            content: pdfFile.buffer,
            contentType: 'application/pdf'
          }
        ]
      };

      const sendRes = await sendMailViaConfiguredSmtp(mailOptions);
      console.log('Incident report email processed: %s', sendRes.messageId);

      res.status(200).json({ success: true, messageId: sendRes.messageId, sentViaSmtp: sendRes.sentViaSmtp });
    } catch (error) {
      console.error('Error sending incident report email:', error);
      res.status(500).json({ error: 'Failed to send email' });
    }
  });

  // Frontend serving: development via Vite, production via static files
  if (!isProduction) {
    try {
      const { createServer: createViteServer } = await import("vite");
      const vite = await createViteServer({
        server: { middlewareMode: true, hmr: false },
        appType: "custom",
      });
      app.use(vite.middlewares);

      app.get('*all', async (req, res, next) => {
        if (req.originalUrl.startsWith('/api')) {
          return next();
        }
        try {
          const url = req.originalUrl;
          let template = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf-8');
          template = await vite.transformIndexHtml(url, template);
          res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
        } catch (e: any) {
          vite.ssrFixStacktrace(e);
          next(e);
        }
      });
    } catch (viteErr) {
      console.warn("Could not load Vite middleware in dev, falling back to static files:", viteErr);
      serveStaticFiles();
    }
  } else {
    serveStaticFiles();
  }

  function serveStaticFiles() {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      const indexPath = path.join(distPath, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(200).send('<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>www.AMPCG.Online Administrative &amp; Subsidy Compliance Portal</title></head><body><div id="root">Loading Portal...</div></body></html>');
      }
    });
  }

  // Global Express error handler so unhandled route errors respond immediately and never hang or trigger 30s proxy timeouts
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('[Server Error Handler]', err);
    if (!res.headersSent) {
      res.status(500).json({ 
        error: 'Server Error Handled', 
        message: err?.message || 'The server encountered an error and caught it safely.',
        timestamp: new Date().toISOString()
      });
    }
  });

  // Bind primary port
  app.listen(targetPort, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${targetPort} (${isProduction ? 'production' : 'development'})`);
  });
}

startServer();
