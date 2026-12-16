import crypto from 'crypto';
import tls from 'tls';
import imaps from 'imap-simple';
import { simpleParser } from 'mailparser';
import { getDoc, setDoc } from './db.ts';
import { getMailConfig, type MailServerConfig } from './mail-config.ts';

export interface SyncedEmailItem {
  id: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  htmlBody?: string;
  timestamp: string;
  read: boolean;
  attachments?: Array<{ filename: string; content: string; mimeType: string }>;
  attachment?: { filename: string; content: string; mimeType: string };
}

interface ImapAuthFailureState {
  credentialFingerprint: string;
  message: string;
  timestamp: number;
}

let imapAuthFailureState: ImapAuthFailureState | null = null;
let verifiedImapPasswordCache: { fingerprint: string; password: string } | null = null;
let verifiedPop3PasswordCache: { fingerprint: string; password: string } | null = null;

function computeImapCredentialFingerprint(cfg: MailServerConfig): string {
  return crypto
    .createHash('sha256')
    .update(
      `${cfg.imap.host}:${cfg.imap.port}:${cfg.imap.username}:${cfg.imap.password}:${cfg.smtp.username}:${cfg.smtp.password}:${cfg.pop3.password}`
    )
    .digest('hex');
}

function getPasswordCandidates(
  primaryPassword: string,
  cfg: MailServerConfig,
  cached?: { fingerprint: string; password: string } | null
): string[] {
  const fingerprint = computeImapCredentialFingerprint(cfg);
  const rawList: string[] = [];
  if (cached && cached.fingerprint === fingerprint && cached.password) {
    rawList.push(cached.password);
  }
  if (primaryPassword) rawList.push(primaryPassword);
  if (cfg.smtp.password && cfg.smtp.username.toLowerCase() === cfg.imap.username.toLowerCase()) {
    rawList.push(cfg.smtp.password);
  }
  if (cfg.imap.password) rawList.push(cfg.imap.password);
  if (cfg.pop3.password && cfg.pop3.username.toLowerCase() === cfg.imap.username.toLowerCase()) {
    rawList.push(cfg.pop3.password);
  }
  return Array.from(new Set(rawList.filter(Boolean)));
}

function isImapAuthError(err: any): boolean {
  if (!err) return false;
  if (String(err?.source || '').toLowerCase() === 'authentication') return true;
  const msg = String(err?.message || err?.textCode || err || '');
  return /authentication failed|authenticationfailed|invalid credentials|password_mismatch|login failed|invalid login|-err.*auth|\b535\b/i.test(
    msg
  );
}

function formatImapAuthPauseMessage(cfg: MailServerConfig, rawErr?: string): string {
  const reason = rawErr || 'Authentication failed.';
  return `IMAP authentication failed for ${cfg.imap.username} at ${cfg.imap.host}:${cfg.imap.port} (${reason}). Update IMAP_PASS / SMTP_PASS in Secrets and retest.`;
}

function getPausedAuthMessage(cfg: MailServerConfig): string | null {
  if (!imapAuthFailureState) return null;
  if (imapAuthFailureState.credentialFingerprint !== computeImapCredentialFingerprint(cfg)) {
    imapAuthFailureState = null;
    return null;
  }
  return imapAuthFailureState.message;
}

function recordImapAuthFailure(cfg: MailServerConfig, rawErr: any, contextLabel: string): string {
  const fingerprint = computeImapCredentialFingerprint(cfg);
  const rawMessage = String(rawErr?.message || rawErr || 'Authentication failed.');
  const alreadyRecordedForSameCreds =
    imapAuthFailureState?.credentialFingerprint === fingerprint;
  const friendlyMessage = formatImapAuthPauseMessage(cfg, rawMessage);

  imapAuthFailureState = {
    credentialFingerprint: fingerprint,
    message: friendlyMessage,
    timestamp: Date.now(),
  };

  if (!alreadyRecordedForSameCreds) {
    console.warn(`[${contextLabel}] ${friendlyMessage}`);
  }
  return friendlyMessage;
}

function clearImapAuthFailure() {
  imapAuthFailureState = null;
}

function buildImapConnectionConfig(passwordOverride?: string) {
  const cfg = getMailConfig();
  return {
    imap: {
      user: cfg.imap.username,
      password: passwordOverride ?? cfg.imap.password,
      host: cfg.imap.host,
      port: cfg.imap.port,
      tls: cfg.imap.secure,
      connTimeout: 15000,
      authTimeout: 15000,
      tlsOptions: {
        rejectUnauthorized: false,
        servername: cfg.imap.host,
      },
    },
  };
}

async function connectImapWithFallback(cfg: MailServerConfig): Promise<any> {
  const fingerprint = computeImapCredentialFingerprint(cfg);
  const candidates = getPasswordCandidates(cfg.imap.password, cfg, verifiedImapPasswordCache);
  if (candidates.length === 0) {
    throw new Error('IMAP_PASS (or SMTP_PASS) is not set in environment secrets.');
  }

  let lastErr: any = null;
  for (const candidatePass of candidates) {
    let conn: any = null;
    try {
      conn = await imaps.connect(buildImapConnectionConfig(candidatePass));
      await conn.openBox('INBOX');
      verifiedImapPasswordCache = { fingerprint, password: candidatePass };
      clearImapAuthFailure();
      return conn;
    } catch (err: any) {
      lastErr = err;
      try {
        if (conn) conn.end();
      } catch {}
      if (!isImapAuthError(err)) {
        throw err;
      }
    }
  }
  throw lastErr || new Error('IMAP authentication failed.');
}

// --- Native POP3 over SSL (Port 995) Fallback Client ---

class Pop3SslClient {
  private socket: tls.TLSSocket | null = null;
  private buffer = Buffer.alloc(0);
  private waitResolve: ((chunk: Buffer) => void) | null = null;
  private waitReject: ((err: Error) => void) | null = null;

  async connect(host: string, port: number, secure: boolean): Promise<string> {
    return new Promise((resolve, reject) => {
      const socket = tls.connect(
        {
          host,
          port,
          rejectUnauthorized: false,
          servername: host,
          timeout: 15000,
        },
        () => {}
      );
      this.socket = socket;

      const onError = (err: Error) => {
        if (this.waitReject) {
          const rej = this.waitReject;
          this.waitResolve = null;
          this.waitReject = null;
          rej(err);
        } else {
          reject(err);
        }
      };

      socket.on('error', onError);
      socket.on('timeout', () => onError(new Error('POP3 connection timed out')));
      socket.on('data', (chunk: Buffer) => {
        this.buffer = Buffer.concat([this.buffer, chunk]);
        if (this.waitResolve) {
          const res = this.waitResolve;
          this.waitResolve = null;
          this.waitReject = null;
          res(this.buffer);
        }
      });

      this.readLine()
        .then((greeting) => {
          if (!greeting.startsWith('+OK')) {
            reject(new Error(`POP3 unexpected greeting: ${greeting}`));
          } else {
            resolve(greeting);
          }
        })
        .catch(reject);
    });
  }

  private async waitForData(): Promise<void> {
    if (!this.socket) throw new Error('POP3 socket closed');
    await new Promise<Buffer>((resolve, reject) => {
      this.waitResolve = resolve;
      this.waitReject = reject;
    });
  }

  private async readLine(): Promise<string> {
    while (true) {
      const idx = this.buffer.indexOf('\r\n');
      if (idx >= 0) {
        const line = this.buffer.subarray(0, idx).toString('utf8');
        this.buffer = this.buffer.subarray(idx + 2);
        return line;
      }
      await this.waitForData();
    }
  }

  private async readMultiline(): Promise<string> {
    const firstLine = await this.readLine();
    if (!firstLine.startsWith('+OK')) {
      throw new Error(firstLine || 'POP3 error response');
    }
    while (true) {
      const str = this.buffer.toString('utf8');
      const endMatch = str.indexOf('\r\n.\r\n');
      if (endMatch >= 0) {
        const payload = str.slice(0, endMatch);
        const byteConsumed = Buffer.byteLength(str.slice(0, endMatch + 5), 'utf8');
        this.buffer = this.buffer.subarray(byteConsumed);
        return payload.replace(/\r\n\.\./g, '\r\n.');
      }
      if (str.startsWith('.\r\n')) {
        this.buffer = this.buffer.subarray(3);
        return '';
      }
      await this.waitForData();
    }
  }

  async command(cmd: string, multiline = false): Promise<string> {
    if (!this.socket) throw new Error('POP3 socket not connected');
    this.socket.write(`${cmd}\r\n`);
    if (multiline) {
      return this.readMultiline();
    }
    const line = await this.readLine();
    if (!line.startsWith('+OK')) {
      throw new Error(line || `POP3 command failed: ${cmd.split(' ')[0]}`);
    }
    return line;
  }

  close() {
    try {
      this.socket?.write('QUIT\r\n');
    } catch {}
    try {
      this.socket?.end();
      this.socket?.destroy();
    } catch {}
    this.socket = null;
  }
}

async function connectPop3WithFallback(cfg: MailServerConfig): Promise<Pop3SslClient> {
  const fingerprint = computeImapCredentialFingerprint(cfg);
  const candidates = getPasswordCandidates(cfg.pop3.password, cfg, verifiedPop3PasswordCache);
  if (candidates.length === 0) {
    throw new Error('POP3_PASS (or SMTP_PASS) is not set in environment secrets.');
  }

  let lastErr: any = null;
  for (const candidatePass of candidates) {
    const client = new Pop3SslClient();
    try {
      await client.connect(cfg.pop3.host, cfg.pop3.port, cfg.pop3.secure);
      await client.command(`USER ${cfg.pop3.username}`);
      await client.command(`PASS ${candidatePass}`);
      verifiedPop3PasswordCache = { fingerprint, password: candidatePass };
      return client;
    } catch (err: any) {
      lastErr = err;
      client.close();
      if (!isImapAuthError(err)) {
        throw err;
      }
    }
  }
  throw lastErr || new Error('POP3 authentication failed.');
}

export async function verifyPop3Connection(): Promise<{
  connected: boolean;
  host: string;
  port: number;
  username: string;
  missingCredentials?: boolean;
  authFailed?: boolean;
  error?: string;
}> {
  const cfg = getMailConfig();
  const candidates = getPasswordCandidates(cfg.pop3.password, cfg, verifiedPop3PasswordCache);
  if (candidates.length === 0) {
    return {
      connected: false,
      host: cfg.pop3.host,
      port: cfg.pop3.port,
      username: cfg.pop3.username,
      missingCredentials: true,
      error: 'POP3_PASS (or SMTP_PASS) is not set in environment secrets.',
    };
  }

  let client: Pop3SslClient | null = null;
  try {
    client = await connectPop3WithFallback(cfg);
    await client.command('STAT');
    return {
      connected: true,
      host: cfg.pop3.host,
      port: cfg.pop3.port,
      username: cfg.pop3.username,
    };
  } catch (err: any) {
    const authFailed = isImapAuthError(err);
    return {
      connected: false,
      host: cfg.pop3.host,
      port: cfg.pop3.port,
      username: cfg.pop3.username,
      authFailed,
      error: err?.message || 'POP3 connection failed',
    };
  } finally {
    client?.close();
  }
}

async function fetchPop3RecentEmails(cfg: MailServerConfig, maxCount = 20): Promise<SyncedEmailItem[]> {
  const client = await connectPop3WithFallback(cfg);
  try {
    const statLine = await client.command('STAT');
    const match = statLine.match(/\+OK\s+(\d+)/i);
    const total = match ? parseInt(match[1], 10) : 0;
    if (!total) return [];

    const startMsg = Math.max(1, total - maxCount + 1);
    const items: SyncedEmailItem[] = [];

    for (let msgNum = total; msgNum >= startMsg; msgNum--) {
      try {
        const raw = await client.command(`RETR ${msgNum}`, true);
        const parsed = await simpleParser(raw);
        const cleanMsgId = (parsed.messageId || '')
          .replace(/[^a-zA-Z0-9._-]/g, '')
          .slice(0, 64);
        const stableId = cleanMsgId ? `POP3-${cleanMsgId}` : `POP3-${msgNum}-${parsed.date?.getTime() || Date.now()}`;
        const attachmentsList = (parsed.attachments || [])
          .filter((att) => !att.contentDisposition || att.contentDisposition !== 'inline' || att.filename)
          .slice(0, 10)
          .map((att) => ({
            filename: att.filename || 'attachment',
            content: Buffer.isBuffer(att.content) ? att.content.toString('base64') : '',
            mimeType: att.contentType || 'application/octet-stream',
          }))
          .filter((att) => Boolean(att.content));

        const fromText = (parsed.from as any)?.text || (parsed.from as any)?.value?.[0]?.address || 'Unknown Sender';
        const toText = (parsed.to as any)?.text || (parsed.to as any)?.value?.[0]?.address || cfg.pop3.username;
        const htmlContent = typeof parsed.html === 'string' ? parsed.html : undefined;
        const textContent = (parsed.text || '').trim() || (htmlContent ? htmlContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '');

        items.push({
          id: stableId,
          from: fromText,
          to: toText,
          subject: parsed.subject || '(No Subject)',
          body: textContent || '(Empty message)',
          htmlBody: htmlContent,
          timestamp: parsed.date ? parsed.date.toISOString() : new Date().toISOString(),
          read: false,
          attachments: attachmentsList.length > 0 ? attachmentsList : undefined,
          attachment: attachmentsList.length > 0 ? attachmentsList[0] : undefined,
        });
      } catch (msgErr) {
        console.warn(`[POP3] Failed to parse message #${msgNum}:`, msgErr);
      }
    }
    return items;
  } finally {
    client.close();
  }
}

function getRawEmailBuffer(item: any): Buffer | string {
  const fullPart = item?.parts?.find((p: any) => p.which === '' || p.which === 'TEXT');
  if (fullPart?.body) {
    if (Buffer.isBuffer(fullPart.body)) return fullPart.body;
    if (typeof fullPart.body === 'string') return fullPart.body;
  }
  const headerPart = item?.parts?.find((p: any) => String(p.which || '').startsWith('HEADER'));
  const textPart = item?.parts?.find((p: any) => p.which === 'TEXT');
  return `${headerPart?.body || ''}\r\n${textPart?.body || ''}`;
}

async function parseImapMessage(item: any, defaultRecipient: string, isSeenFlag: boolean): Promise<SyncedEmailItem | null> {
  try {
    const uid = item?.attributes?.uid;
    const raw = getRawEmailBuffer(item);
    if (!raw || (typeof raw === 'string' && !raw.trim())) return null;

    const parsed = await simpleParser(raw);
    const cleanMsgId = (parsed.messageId || '')
      .replace(/[^a-zA-Z0-9._-]/g, '')
      .slice(0, 64);
    const stableId = uid ? `IMAP-${uid}` : (cleanMsgId ? `IMAP-MSG-${cleanMsgId}` : `IMAP-${Date.now()}`);

    const attachmentsList = (parsed.attachments || [])
      .filter((att) => !att.contentDisposition || att.contentDisposition !== 'inline' || att.filename)
      .slice(0, 10)
      .map((att) => ({
        filename: att.filename || 'attachment',
        content: Buffer.isBuffer(att.content) ? att.content.toString('base64') : '',
        mimeType: att.contentType || 'application/octet-stream',
      }))
      .filter((att) => Boolean(att.content));

    const fromText = (parsed.from as any)?.text || (parsed.from as any)?.value?.[0]?.address || 'Unknown Sender';
    const toText = (parsed.to as any)?.text || (parsed.to as any)?.value?.[0]?.address || defaultRecipient;
    const htmlContent = typeof parsed.html === 'string' ? parsed.html : undefined;
    const textContent = (parsed.text || '').trim() || (htmlContent ? htmlContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '');

    return {
      id: stableId,
      from: fromText,
      to: toText,
      subject: parsed.subject || '(No Subject)',
      body: textContent || '(Empty message)',
      htmlBody: htmlContent,
      timestamp: parsed.date ? parsed.date.toISOString() : new Date().toISOString(),
      read: isSeenFlag,
      attachments: attachmentsList.length > 0 ? attachmentsList : undefined,
      attachment: attachmentsList.length > 0 ? attachmentsList[0] : undefined,
    };
  } catch (err) {
    console.warn('[IMAP] Failed to parse message:', err);
    return null;
  }
}

async function mergeSyncedInboxIntoAppState(fetchedEmails: SyncedEmailItem[]): Promise<number> {
  if (!fetchedEmails.length) return 0;

  let addedCount = 0;
  try {
    const stateDoc = (await getDoc('system', 'app_state')) || { inboxEmails: [], sentEmails: [] };
    const existingInbox: any[] = Array.isArray(stateDoc.inboxEmails) ? stateDoc.inboxEmails : [];

    // Drop placeholder seed items once genuine IMAP/POP3 emails arrive
    const cleanedExisting = existingInbox.filter(
      (e) => e?.id !== 'EML-SYNC-1' && e?.id !== 'EML-SEC-2'
    );
    const existingIds = new Set(cleanedExisting.map((e) => e.id));

    const newEntries: SyncedEmailItem[] = [];
    for (const email of fetchedEmails) {
      if (!existingIds.has(email.id)) {
        existingIds.add(email.id);
        newEntries.push(email);
        addedCount++;
      }
    }

    if (newEntries.length > 0 || cleanedExisting.length !== existingInbox.length) {
      const merged = [...newEntries, ...cleanedExisting].sort(
        (a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime()
      );
      stateDoc.inboxEmails = merged.slice(0, 200);
      await setDoc('system', 'app_state', stateDoc);
    }
  } catch (err) {
    console.warn('[IMAP] Failed merging synced emails into app_state:', err);
  }
  return addedCount;
}

export async function verifyImapConnection(): Promise<{
  connected: boolean;
  host: string;
  port: number;
  username: string;
  missingCredentials?: boolean;
  authFailed?: boolean;
  error?: string;
}> {
  const cfg = getMailConfig();
  const candidates = getPasswordCandidates(cfg.imap.password, cfg, verifiedImapPasswordCache);
  if (candidates.length === 0) {
    return {
      connected: false,
      host: cfg.imap.host,
      port: cfg.imap.port,
      username: cfg.imap.username,
      missingCredentials: true,
      error: 'IMAP_PASS (or SMTP_PASS) is not set in environment secrets.',
    };
  }

  let connection: any = null;
  try {
    connection = await connectImapWithFallback(cfg);
    return {
      connected: true,
      host: cfg.imap.host,
      port: cfg.imap.port,
      username: cfg.imap.username,
    };
  } catch (err: any) {
    const authFailed = isImapAuthError(err);
    const errorMsg = authFailed
      ? recordImapAuthFailure(cfg, err, 'IMAP Verify')
      : (err?.message || 'IMAP connection failed');
    return {
      connected: false,
      host: cfg.imap.host,
      port: cfg.imap.port,
      username: cfg.imap.username,
      authFailed,
      error: errorMsg,
    };
  } finally {
    try {
      if (connection) connection.end();
    } catch {}
  }
}

let activeSyncPromise: Promise<{
  connected: boolean;
  protocolUsed?: 'imap' | 'pop3';
  fetchedCount: number;
  newCount: number;
  missingCredentials?: boolean;
  authFailed?: boolean;
  error?: string;
}> | null = null;

export async function syncImapInboxNow(daysBack = 7, forceRetry = false): Promise<{
  connected: boolean;
  protocolUsed?: 'imap' | 'pop3';
  fetchedCount: number;
  newCount: number;
  missingCredentials?: boolean;
  authFailed?: boolean;
  error?: string;
}> {
  if (activeSyncPromise) return activeSyncPromise;

  activeSyncPromise = (async () => {
    const cfg = getMailConfig();
    const candidates = getPasswordCandidates(cfg.imap.password, cfg, verifiedImapPasswordCache);
    if (candidates.length === 0) {
      return {
        connected: false,
        fetchedCount: 0,
        newCount: 0,
        missingCredentials: true,
        error: 'IMAP_PASS (or SMTP_PASS) is not configured in environment secrets.',
      };
    }

    if (forceRetry) {
      clearImapAuthFailure();
    } else {
      const pausedError = getPausedAuthMessage(cfg);
      if (pausedError) {
        return {
          connected: false,
          fetchedCount: 0,
          newCount: 0,
          authFailed: true,
          error: pausedError,
        };
      }
    }

    let connection: any = null;
    try {
      connection = await connectImapWithFallback(cfg);

      const since = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000);
      const searchCriteria = [['SINCE', since]];
      const fetchOptions = { bodies: [''], struct: true, markSeen: false };

      const rawMessages = await connection.search(searchCriteria, fetchOptions);
      const recentMessages = rawMessages.slice(-30);
      const parsedList: SyncedEmailItem[] = [];

      for (const item of recentMessages) {
        const flags: string[] = Array.isArray(item?.attributes?.flags) ? item.attributes.flags : [];
        const isSeen = flags.some((f) => String(f).toLowerCase() === '\\seen');
        const parsedEmail = await parseImapMessage(item, cfg.imap.username, isSeen);
        if (parsedEmail) {
          parsedList.push(parsedEmail);
          await setDoc('emails', parsedEmail.id, {
            id: parsedEmail.id,
            from: parsedEmail.from,
            to: parsedEmail.to,
            subject: parsedEmail.subject,
            body: parsedEmail.htmlBody || parsedEmail.body,
            timestamp: parsedEmail.timestamp,
            folder: 'INBOX',
            status: parsedEmail.read ? 'READ' : 'UNREAD',
            ownerId: 'local-user-id',
          });
        }
      }

      const newCount = await mergeSyncedInboxIntoAppState(parsedList);
      return {
        connected: true,
        protocolUsed: 'imap',
        fetchedCount: parsedList.length,
        newCount,
      };
    } catch (imapErr: any) {
      // Try POP3 SSL (995) automatically if IMAP fails
      try {
        const pop3List = await fetchPop3RecentEmails(cfg, 20);
        for (const parsedEmail of pop3List) {
          await setDoc('emails', parsedEmail.id, {
            id: parsedEmail.id,
            from: parsedEmail.from,
            to: parsedEmail.to,
            subject: parsedEmail.subject,
            body: parsedEmail.htmlBody || parsedEmail.body,
            timestamp: parsedEmail.timestamp,
            folder: 'INBOX',
            status: parsedEmail.read ? 'READ' : 'UNREAD',
            ownerId: 'local-user-id',
          });
        }
        const newCount = await mergeSyncedInboxIntoAppState(pop3List);
        clearImapAuthFailure();
        return {
          connected: true,
          protocolUsed: 'pop3',
          fetchedCount: pop3List.length,
          newCount,
        };
      } catch (pop3Err: any) {
        if (isImapAuthError(imapErr)) {
          const friendlyMsg = recordImapAuthFailure(cfg, imapErr, 'IMAP Sync');
          return {
            connected: false,
            fetchedCount: 0,
            newCount: 0,
            authFailed: true,
            error: friendlyMsg,
          };
        }
        console.warn('[IMAP/POP3 Sync Notice]:', imapErr?.message || pop3Err?.message || imapErr);
        return {
          connected: false,
          fetchedCount: 0,
          newCount: 0,
          authFailed: false,
          error: imapErr?.message || pop3Err?.message || 'Inbound mailbox sync failed',
        };
      }
    } finally {
      try {
        if (connection) connection.end();
      } catch {}
    }
  })();

  try {
    return await activeSyncPromise;
  } finally {
    activeSyncPromise = null;
  }
}

export async function startImapListener(notifyAdminsCallback: (data: any) => void) {
  const cfg = getMailConfig();
  const candidates = getPasswordCandidates(cfg.imap.password, cfg, verifiedImapPasswordCache);
  if (candidates.length === 0) {
    console.log('[IMAP] No IMAP_PASS/SMTP_PASS provided; IMAP background polling idle until secret is set.');
    return;
  }

  const pollInterval = 25000;

  async function checkUnseenEmails() {
    const activeCfg = getMailConfig();
    if (
      getPasswordCandidates(activeCfg.imap.password, activeCfg, verifiedImapPasswordCache).length === 0 ||
      getPausedAuthMessage(activeCfg)
    ) {
      return;
    }

    let connection: any = null;
    try {
      connection = await connectImapWithFallback(activeCfg);

      const searchCriteria = ['UNSEEN'];
      const fetchOptions = { bodies: [''], struct: true, markSeen: true };
      const messages = await connection.search(searchCriteria, fetchOptions);

      const newlyReceived: SyncedEmailItem[] = [];

      for (const item of messages.slice(-20)) {
        const parsedEmail = await parseImapMessage(item, activeCfg.imap.username, false);
        if (!parsedEmail) continue;

        newlyReceived.push(parsedEmail);

        await setDoc('emails', parsedEmail.id, {
          id: parsedEmail.id,
          from: parsedEmail.from,
          to: parsedEmail.to,
          subject: parsedEmail.subject,
          body: parsedEmail.htmlBody || parsedEmail.body,
          timestamp: parsedEmail.timestamp,
          folder: 'INBOX',
          status: 'UNREAD',
          ownerId: 'local-user-id',
        });

        const ticketId = 'TKT-' + Math.random().toString(36).substring(2, 8).toUpperCase();
        const ticketData = {
          id: ticketId,
          subject: parsedEmail.subject,
          requester: parsedEmail.from,
          status: 'OPEN',
          priority: 'MEDIUM',
          category: 'General',
          assignedTo: 'Unassigned',
          createdAt: parsedEmail.timestamp,
          messages: [
            {
              id: Date.now().toString(),
              sender: parsedEmail.from,
              text: parsedEmail.body,
              timestamp: parsedEmail.timestamp,
            },
          ],
        };
        await setDoc('helpdesk_tickets', ticketData.id, ticketData);

        if (notifyAdminsCallback) {
          notifyAdminsCallback({ type: 'new_email', email: parsedEmail });
          notifyAdminsCallback({ type: 'new_ticket', ticket: ticketData });
        }
      }

      if (newlyReceived.length > 0) {
        await mergeSyncedInboxIntoAppState(newlyReceived);
      }
    } catch (err: any) {
      if (isImapAuthError(err)) {
        recordImapAuthFailure(activeCfg, err, 'IMAP Poller');
      } else {
        console.warn('[IMAP Poller] Transient check notice:', err?.message || err);
      }
    } finally {
      try {
        if (connection) connection.end();
      } catch {}
    }
  }

  console.log(`[IMAP] Poller started for ${cfg.imap.username} (${cfg.imap.host}:${cfg.imap.port})...`);
  setInterval(checkUnseenEmails, pollInterval);
  checkUnseenEmails();
}
