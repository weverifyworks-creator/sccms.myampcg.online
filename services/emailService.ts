import { User, Email } from '../types';

/**
 * =================================================================================
 * CRITICAL: UNIFIED GOOGLE APPS SCRIPT BACKEND (v8.1)
 * =================================================================================
 * If forms or emails are not sending, it's almost certainly due to an issue with this script.
 * Please follow these deployment instructions CAREFULLY.
 *
 * All portal backend operations (email, sheet logging, form submissions) are now
 * handled by a single, unified Google Apps Script.
 *
 * The full, up-to-date source code for this script is located in:
 *
 *   --> /google-apps-script/Code.gs <--
 *
 * --- DEPLOYMENT INSTRUCTIONS FOR SUPERVISOR ---
 *
 * **CRITICAL:** This script MUST be created from within your main Google Sheet.
 * This binds the script to the sheet, which is essential for logging functions.
 *
 * 1.  **Open the Google Sheet** that you use for portal logging (e.g., for IR Reports).
 * 2.  In the top menu, go to **Extensions > Apps Script**. This will open a new tab.
 * 3.  In the new Apps Script tab, **delete all existing code** in the editor.
 * 4.  Open the file `/google-apps-script/Code.gs` in the project, and **copy its entire contents**.
 * 5.  **Paste the new code** into the empty Apps Script editor.
 * 6.  Click the **Save project** icon (floppy disk).
 * 7.  Deploy the new version:
 *     - Click the blue `Deploy` button > `New deployment`.
 *     - Next to "Select type", click the gear icon and select **Web app**.
 *     - In the "Configuration" section:
 *       - **Description:** "AMPCG Portal Backend v8.1" (or similar)
 *       - **Execute as:** "Me" (your Google account)
 *       - **Who has access:** **"Anyone"** (This is a very common mistake. "Anyone with a Google account" will NOT work).
 *     - Click the `Deploy` button.
 *     - **Authorize access** when prompted by Google.
 *     - After deploying, a "Deployment details" window will appear. **Copy the "Web app URL"**. This is the URL you need.
 *
 * 8.  Paste the copied Web App URL into the "Main Backend Endpoint" field in the Supervisor Panel's System Configuration tab and save.
 *
 * This single script and its URL will now power all backend features correctly.
 * =================================================================================
 */
 
export interface EmailPayload {
  to: string;
  replyTo?: string;
  cc?: string;
  bcc?: string;
  subject: string;
  body: string; // Plain text fallback
  htmlBody?: string; // HTML version
  attachment?: {
    filename: string;
    content: string; // base64 encoded string, without data URI prefix
    mimeType: string;
  };
  attachments?: Array<{
    filename: string;
    content: string;
    mimeType: string;
  }>;
}

export const HEADER_LOGO_URL = 'https://ampcg-online-2.onrender.com/ampcgfoundationlogo.png';

export const generateSignature = (user: User): string => {
  const currentDate = new Date().toLocaleString();
  return `
    <table cellpadding="0" cellspacing="0" border="0" style="font-family: Arial, Helvetica, sans-serif; font-size: 12px; color: #1e293b; margin-top: 24px; border-top: 2px solid #e2e8f0; padding-top: 16px; max-width: 620px; width: 100%;">
      <tr>
        <td style="padding-right: 18px; vertical-align: middle; border-right: 2px solid #cbd5e1; width: 230px; text-align: center;">
          <img src="${HEADER_LOGO_URL}" alt="AMPCG Logo" width="220" style="width: 220px; max-width: 100%; height: auto; display: block; margin: 0 auto; border-radius: 4px;" />
        </td>
        <td style="padding-left: 18px; vertical-align: top; line-height: 1.5;">
          <div style="font-size: 14px; font-weight: 800; color: #0f172a; letter-spacing: -0.01em;">${user.name} <span style="font-size: 11px; font-weight: 600; color: #64748b; font-family: monospace;">(ID: ${user.empId})</span></div>
          <div style="font-size: 12px; font-weight: 700; color: #312e81; margin-top: 1px;">AMPCG &amp; Community Partners</div>
          <div style="font-size: 11px; color: #475569; font-weight: 500;">Client Support &amp; Operative Verification Relations</div>
          <div style="margin-top: 8px; font-size: 11px; color: #334155; line-height: 1.45; background-color: #f8fafc; padding: 8px 10px; border-radius: 6px; border: 1px solid #e2e8f0;">
            <strong style="color: #0f172a;">Official Correspondence &amp; Verification Helpdesk:</strong><br/>
            <strong>Web:</strong> <a href="https://www.ampcgfoundation.org" style="color: #2563eb; text-decoration: none; font-weight: 600;">www.ampcgfoundation.org</a><br/>
            <strong>Helpdesk &amp; Dispatch:</strong> <a href="mailto:helpdesk@myampcg.online" style="color: #2563eb; text-decoration: none; font-weight: 600;">helpdesk@myampcg.online</a>
          </div>
        </td>
      </tr>
      <tr>
        <td colspan="2" style="padding-top: 10px; font-size: 10px; color: #94a3b8; font-style: italic;">
          Dispatched via AMP Compliance Suite &bull; Certified Verification System &bull; Timestamp: ${currentDate}
        </td>
      </tr>
    </table>
  `;
};

export const generateFormSignature = (user: User): string => {
  const currentDate = new Date().toLocaleString();
  return `
    <div style="font-family: Arial, sans-serif; font-size: 12px; color: #1e293b; border-top: 2px solid #cbd5e1; padding-top: 16px; margin-top: 20px;">
      <table cellpadding="0" cellspacing="0" border="0" style="width: 100%; max-width: 600px;">
        <tr>
          <td style="width: 180px; vertical-align: middle; padding-right: 16px; border-right: 1px solid #cbd5e1; text-align: center;">
            <img src="${HEADER_LOGO_URL}" alt="AMPCG Logo" width="160" style="width: 160px; max-width: 100%; height: auto; display: block; margin: 0 auto;" />
          </td>
          <td style="padding-left: 16px; vertical-align: top;">
            <div style="font-size: 13px; font-weight: bold; color: #0f172a;">${user.name} (ID: ${user.empId})</div>
            <div style="font-size: 11px; color: #4338ca; font-weight: 600;">AMPCG Compliance &amp; Verification Operations</div>
            <div style="font-size: 10px; color: #64748b; margin-top: 2px;">Email: helpdesk@myampcg.online</div>
            <div style="font-size: 10px; color: #94a3b8; margin-top: 4px; font-style: italic;">Verified &amp; Certified on ${currentDate}</div>
          </td>
        </tr>
      </table>
    </div>
  `;
};

export const wrapHtmlEmail = (content: string, user?: User): string => {
  const signatureHtml = user ? generateSignature(user) : '';
  return `
    <div style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; color: #1e293b; line-height: 1.6; max-width: 650px; margin: 0 auto; background-color: #ffffff; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <div style="text-align: center; padding-bottom: 20px; border-bottom: 2px solid #e2e8f0; margin-bottom: 20px;">
        <img src="${HEADER_LOGO_URL}" alt="AMPCG Logo" width="220" style="width: 220px; max-width: 100%; height: auto; display: block; margin: 0 auto;" />
        <div style="font-size: 11px; font-weight: bold; color: #4338ca; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 6px;">
          Official Agency Correspondence &bull; Compliance &amp; Verification Suite
        </div>
      </div>
      <div>
        ${content}
      </div>
      ${signatureHtml}
    </div>
  `;
};

export const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      if (result) {
        // Strip the data URI prefix (e.g., "data:application/pdf;base64,")
        resolve(result.split(',')[1]);
      } else {
        reject(new Error("Failed to convert blob to base64."));
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

const LEGACY_APPS_SCRIPT_URL = 'AKfycbz7sfpipmVPJ7u6aDDQrvkGkAVywXax6D7zKBlnJKcXkJ5Or84aJY65UpiBbgNwwp7ubQ';

export async function sendEmail(endpoint: string, payload: EmailPayload): Promise<{ success: boolean; message: string; sentViaSmtp?: boolean; missingCredentials?: boolean }> {
  const sanitizeSingleAttachment = async (att?: { filename?: string; content?: string; mimeType?: string }): Promise<{ filename: string; content: string; mimeType: string } | undefined> => {
    if (!att || !att.content) return undefined;
    let clean = att.content;
    if (typeof clean === 'string') {
      if (clean.startsWith('blob:') || clean.startsWith('http://') || clean.startsWith('https://')) {
        try {
          const res = await fetch(clean);
          const blob = await res.blob();
          clean = await blobToBase64(blob);
        } catch (e) {
          console.warn("Failed to fetch blob URL for email attachment:", e);
          return undefined;
        }
      }
      if (clean.includes('base64,')) {
        clean = clean.split('base64,')[1];
      } else if (clean.includes(',')) {
        clean = clean.split(',')[1];
      }
      clean = clean.replace(/[\r\n\s]+/g, '');
    }
    if (!clean) return undefined;
    return {
      filename: att.filename || 'attachment.pdf',
      content: clean,
      mimeType: att.mimeType || 'application/pdf'
    };
  };

  const rawList = payload.attachments || (payload.attachment ? [payload.attachment] : []);
  const sanitizedPromises = rawList.map(a => sanitizeSingleAttachment(a));
  const sanitizedList = (await Promise.all(sanitizedPromises)).filter((a): a is { filename: string; content: string; mimeType: string } => !!a && !!a.content);

  const cleanAttachment = sanitizedList.length > 0 ? sanitizedList[0] : undefined;
  const cleanAttachmentsList = sanitizedList.length > 0 ? sanitizedList : undefined;

  const isLocalApi =
    !endpoint ||
    endpoint.startsWith('/') ||
    endpoint.includes('/api/') ||
    endpoint.includes(LEGACY_APPS_SCRIPT_URL) ||
    endpoint.includes('YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE');

  if (!isLocalApi) {
    const scriptPayload = {
      action: 'sendEmail',
      to: payload.to,
      replyTo: payload.replyTo || 'helpdesk@myampcg.online',
      bcc: payload.bcc,
      subject: payload.subject,
      body: payload.body || '',
      htmlBody: payload.htmlBody,
      attachment: cleanAttachment,
      attachments: cleanAttachmentsList,
    };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        mode: 'cors',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(scriptPayload),
        redirect: 'follow',
      });

      if (response.ok) {
        const responseText = await response.text();
        try {
          const result = JSON.parse(responseText);
          if (result && result.success) {
            return { success: true, message: result.message || 'Email sent successfully.' };
          }
          console.warn("External script returned non-success result, falling back to local server...", result);
        } catch {
          console.warn("External script returned non-JSON response:", responseText.slice(0, 100));
        }
      }
    } catch (error: any) {
      console.warn("External email service unreachable, falling back to local server...", error);
    }
  }

  // Spacemail SMTP server delivery (helpdesk@myampcg.online)
  try {
    const response = await fetch('/api/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: payload.to,
        replyTo: payload.replyTo || 'helpdesk@myampcg.online',
        cc: payload.cc,
        bcc: payload.bcc,
        subject: payload.subject,
        body: payload.body || '',
        text: payload.body || '',
        htmlBody: payload.htmlBody,
        html: payload.htmlBody,
        attachment: cleanAttachment,
        attachments: cleanAttachmentsList
      })
    });
    const text = await response.text();
    let result: any = {};
    try {
      result = JSON.parse(text);
    } catch {
      console.warn("Local email API returned non-JSON response:", text.slice(0, 100));
      return { success: false, message: 'Email server returned an invalid response.' };
    }
    const succeeded = Boolean(result.success);
    return {
      success: succeeded,
      message: result.message || (succeeded ? 'Email sent successfully.' : (result.error || 'Failed to send email.')),
      sentViaSmtp: result.sentViaSmtp,
      missingCredentials: Boolean(result.missingCredentials)
    };
  } catch (err: any) {
    console.warn("Local email API network error:", err?.message || err);
    return { success: false, message: `Email transmission failed: ${err?.message || 'Network error'}` };
  }
}

export async function syncLast7DaysEmails(endpoint: string, force = false): Promise<{
  success: boolean;
  inboxEmails?: Email[];
  sentEmails?: Email[];
  imapConnected?: boolean;
  protocolUsed?: 'imap' | 'pop3' | null;
  imapError?: string | null;
  authFailed?: boolean;
  missingCredentials?: boolean;
  message?: string;
}> {
  const isLocalApi =
    !endpoint ||
    endpoint.startsWith('/') ||
    endpoint.includes('/api/') ||
    endpoint.includes(LEGACY_APPS_SCRIPT_URL) ||
    endpoint.includes('YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE');

  if (!isLocalApi) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        mode: 'cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'syncEmails' }),
        redirect: 'follow',
      });

      if (response.ok) {
        const text = await response.text();
        try {
          const result = JSON.parse(text);
          if (result && result.success && (result.inboxEmails || result.sentEmails)) {
            return result;
          }
        } catch {
          console.warn("External email sync returned non-JSON response.");
        }
      }
    } catch (error: any) {
      console.warn("External email sync unreachable, falling back to local mailbox sync...", error);
    }
  }

  // Spacemail IMAP / POP3 mailbox sync
  try {
    const response = await fetch('/api/mailbox/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'helpdesk@myampcg.online', force })
    });
    if (response.ok) {
      const text = await response.text();
      try {
        const result = JSON.parse(text);
        return {
          success: true,
          inboxEmails: result.inboxEmails || [],
          sentEmails: result.sentEmails || [],
          imapConnected: Boolean(result.imapConnected),
          protocolUsed: result.protocolUsed || null,
          imapError: result.imapError || null,
          authFailed: Boolean(result.authFailed),
          missingCredentials: Boolean(result.missingCredentials)
        };
      } catch {
        console.warn("Local sync fallback returned non-JSON response:", text.slice(0, 100));
      }
    }
  } catch (err: any) {
    console.warn("Local sync fallback network error:", err?.message || err);
  }

  return { success: false, message: 'Mailbox sync currently unavailable.' };
}