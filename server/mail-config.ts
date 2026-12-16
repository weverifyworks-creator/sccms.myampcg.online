import nodemailer from 'nodemailer';

export interface MailServerConfig {
  username: string;
  password: string;
  imap: {
    host: string;
    port: number;
    secure: boolean;
    securityLabel: string;
    username: string;
    password: string;
  };
  smtp: {
    host: string;
    port: number;
    fallbackPort: number;
    secure: boolean;
    requireTLS: boolean;
    securityLabel: string;
    username: string;
    password: string;
  };
  pop3: {
    host: string;
    port: number;
    secure: boolean;
    securityLabel: string;
    username: string;
    password: string;
  };
}

export const DEFAULT_HELPDESK_EMAIL = 'helpdesk@myampcg.online';
export const DEFAULT_MAIL_HOST = 'mail.spacemail.com';

export function sanitizeSmtpPort(portInput?: any): number {
  const p = parseInt(String(portInput || process.env.SMTP_PORT || '465'), 10);
  if (Number.isNaN(p) || p === 993 || p === 995) {
    if (p === 993 || p === 995) {
      console.warn(`[SMTP Config] Port ${p} is incoming mail. Routing outbound SMTP to port 465 (SSL).`);
    }
    return 465;
  }
  return p;
}

export function getMailConfig(): MailServerConfig {
  const smtpUser = (process.env.SMTP_USER || process.env.IMAP_USER || process.env.POP3_USER || DEFAULT_HELPDESK_EMAIL).trim();
  const smtpPass = (process.env.SMTP_PASS || process.env.IMAP_PASS || process.env.POP3_PASS || '').trim();
  const imapUser = (process.env.IMAP_USER || process.env.SMTP_USER || process.env.POP3_USER || DEFAULT_HELPDESK_EMAIL).trim();
  const imapPass = (process.env.IMAP_PASS || process.env.SMTP_PASS || process.env.POP3_PASS || '').trim();
  const pop3User = (process.env.POP3_USER || process.env.IMAP_USER || process.env.SMTP_USER || DEFAULT_HELPDESK_EMAIL).trim();
  const pop3Pass = (process.env.POP3_PASS || process.env.IMAP_PASS || process.env.SMTP_PASS || '').trim();

  const smtpHost = (process.env.SMTP_HOST || DEFAULT_MAIL_HOST).trim();
  const smtpPort = sanitizeSmtpPort(process.env.SMTP_PORT);
  const imapHost = (process.env.IMAP_HOST || DEFAULT_MAIL_HOST).trim();
  const imapPort = parseInt(String(process.env.IMAP_PORT || '993'), 10) || 993;
  const pop3Host = (process.env.POP3_HOST || DEFAULT_MAIL_HOST).trim();
  const pop3Port = parseInt(String(process.env.POP3_PORT || '995'), 10) || 995;

  return {
    username: smtpUser,
    password: smtpPass,
    imap: {
      host: imapHost,
      port: imapPort,
      secure: process.env.IMAP_SECURE !== 'false',
      securityLabel: 'SSL',
      username: imapUser,
      password: imapPass,
    },
    smtp: {
      host: smtpHost,
      port: smtpPort,
      fallbackPort: smtpPort === 465 ? 587 : 465,
      secure: smtpPort === 465,
      requireTLS: smtpPort === 587,
      securityLabel: 'SSL',
      username: smtpUser,
      password: smtpPass,
    },
    pop3: {
      host: pop3Host,
      port: pop3Port,
      secure: process.env.POP3_SECURE !== 'false',
      securityLabel: 'SSL',
      username: pop3User,
      password: pop3Pass,
    },
  };
}

export function hasConfiguredSmtpAuth(): boolean {
  const cfg = getMailConfig();
  return Boolean(cfg.smtp.host && cfg.smtp.username && (cfg.smtp.password || cfg.imap.password || cfg.pop3.password));
}

function getSmtpPasswordCandidates(cfg: MailServerConfig): string[] {
  const list: string[] = [];
  if (cfg.smtp.password) list.push(cfg.smtp.password);
  if (cfg.imap.password && cfg.imap.username.toLowerCase() === cfg.smtp.username.toLowerCase()) {
    list.push(cfg.imap.password);
  }
  if (cfg.pop3.password && cfg.pop3.username.toLowerCase() === cfg.smtp.username.toLowerCase()) {
    list.push(cfg.pop3.password);
  }
  return Array.from(new Set(list.filter(Boolean)));
}

export function createSmtpTransporter(portOverride?: number, passwordOverride?: string) {
  const cfg = getMailConfig();
  const port = portOverride ?? cfg.smtp.port;
  const isSsl = port === 465;

  // Spacemail TLS/SMTP greetings commonly take ~5s, so allow generous 15-20s timeouts
  return nodemailer.createTransport({
    host: cfg.smtp.host,
    port,
    secure: isSsl,
    requireTLS: port === 587,
    auth: {
      user: cfg.smtp.username,
      pass: passwordOverride ?? cfg.smtp.password,
    },
    tls: {
      rejectUnauthorized: false,
      servername: cfg.smtp.host,
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  });
}

export async function verifySmtpConnection(): Promise<{
  connected: boolean;
  portUsed: number;
  host: string;
  username: string;
  missingCredentials?: boolean;
  error?: string;
}> {
  const cfg = getMailConfig();
  const passwordCandidates = getSmtpPasswordCandidates(cfg);
  if (!cfg.smtp.host || !cfg.smtp.username || passwordCandidates.length === 0) {
    return {
      connected: false,
      portUsed: cfg.smtp.port,
      host: cfg.smtp.host,
      username: cfg.smtp.username,
      missingCredentials: true,
      error: 'Email password (SMTP_PASS) is not set in environment secrets.',
    };
  }

  const ports = Array.from(new Set([cfg.smtp.port, cfg.smtp.fallbackPort]));
  let lastError: any = null;

  for (const passCandidate of passwordCandidates) {
    for (const port of ports) {
      try {
        const transporter = createSmtpTransporter(port, passCandidate);
        await transporter.verify();
        return {
          connected: true,
          portUsed: port,
          host: cfg.smtp.host,
          username: cfg.smtp.username,
        };
      } catch (err: any) {
        lastError = err;
      }
    }
  }

  return {
    connected: false,
    portUsed: cfg.smtp.port,
    host: cfg.smtp.host,
    username: cfg.smtp.username,
    error: lastError?.message || 'SMTP verification failed',
  };
}

export async function sendMailViaConfiguredSmtp(mailOptions: nodemailer.SendMailOptions): Promise<{
  sentViaSmtp: boolean;
  messageId: string;
  portUsed: number;
  missingCredentials?: boolean;
  error?: string;
}> {
  const cfg = getMailConfig();
  const fallbackId = `relay-${Date.now()}`;
  const passwordCandidates = getSmtpPasswordCandidates(cfg);

  if (!cfg.smtp.host || !cfg.smtp.username || passwordCandidates.length === 0) {
    return {
      sentViaSmtp: false,
      messageId: fallbackId,
      portUsed: cfg.smtp.port,
      missingCredentials: true,
      error: 'Email account password (SMTP_PASS) not yet configured in environment secrets.',
    };
  }

  const normalizedOptions: nodemailer.SendMailOptions = {
    ...mailOptions,
    from: mailOptions.from || `"AMPCG Helpdesk" <${DEFAULT_HELPDESK_EMAIL}>`,
    replyTo: mailOptions.replyTo || DEFAULT_HELPDESK_EMAIL,
  };

  const ports = Array.from(new Set([cfg.smtp.port, cfg.smtp.fallbackPort]));
  let lastError: any = null;

  for (const passCandidate of passwordCandidates) {
    for (const port of ports) {
      try {
        const transporter = createSmtpTransporter(port, passCandidate);
        const info = await transporter.sendMail(normalizedOptions);
        return {
          sentViaSmtp: true,
          messageId: info.messageId || fallbackId,
          portUsed: port,
        };
      } catch (err: any) {
        lastError = err;
      }
    }
  }

  return {
    sentViaSmtp: false,
    messageId: fallbackId,
    portUsed: cfg.smtp.port,
    error: lastError?.message || 'SMTP connection error',
  };
}

export function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
