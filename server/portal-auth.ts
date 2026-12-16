import crypto from 'crypto';
import type { Request } from 'express';

// Process-scoped HMAC secret: uses CLIENT_PORTAL_SESSION_SECRET if set,
// otherwise generates a strong random in-memory secret on startup.
const PORTAL_SESSION_SECRET =
  process.env.CLIENT_PORTAL_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

export function hashPortalPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPortalPassword(password: string, storedHash: unknown): boolean {
  if (typeof storedHash !== 'string' || !storedHash.startsWith('scrypt:')) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3) return false;
  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

export interface PortalTokenPayload {
  email: string;
  iat: number;
  exp: number;
}

export function issuePortalToken(email: string): string {
  const normalizedEmail = email.trim().toLowerCase();
  const payload: PortalTokenPayload = {
    email: normalizedEmail,
    iat: Date.now(),
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', PORTAL_SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

export function verifyPortalToken(req: Request): PortalTokenPayload | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;

  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  if (!payloadB64 || !sigB64) return null;

  try {
    const expectedSig = crypto
      .createHmac('sha256', PORTAL_SESSION_SECRET)
      .update(payloadB64)
      .digest();
    const providedSig = Buffer.from(sigB64, 'base64url');
    if (expectedSig.length !== providedSig.length) return null;
    if (!crypto.timingSafeEqual(expectedSig, providedSig)) return null;

    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as PortalTokenPayload;
    if (!decoded?.email || typeof decoded.exp !== 'number' || Date.now() > decoded.exp) {
      return null;
    }
    return {
      email: String(decoded.email).trim().toLowerCase(),
      iat: decoded.iat,
      exp: decoded.exp,
    };
  } catch {
    return null;
  }
}

export function stripSensitiveApplicationFields<T extends Record<string, any>>(record: T): T {
  if (!record || typeof record !== 'object') return record;
  const { portalPasswordHash, ...safe } = record;
  return {
    ...safe,
    portalPasswordSet: Boolean(portalPasswordHash || record.portalPasswordSet),
    portalAccessEnabled: record.portalAccessEnabled !== false,
  } as unknown as T;
}

export function getNormalizedEmailsForRecord(record: any): string[] {
  const emails = new Set<string>();
  const add = (val: unknown) => {
    if (typeof val === 'string' && val.trim().includes('@')) {
      emails.add(val.trim().toLowerCase());
    }
  };
  add(record?.email);
  add(record?.ticData?.email);
  add(record?.submitterInfo?.submitterEmail);
  add(record?.ticData?.submitterInfo?.submitterEmail);
  if (Array.isArray(record?.ticData?.householdMembers)) {
    for (const m of record.ticData.householdMembers) {
      add(m?.email);
    }
  }
  return Array.from(emails);
}

export function doesClientOwnRecord(record: any, clientEmail: string): boolean {
  const normalized = clientEmail.trim().toLowerCase();
  if (!normalized) return false;
  return getNormalizedEmailsForRecord(record).includes(normalized);
}
