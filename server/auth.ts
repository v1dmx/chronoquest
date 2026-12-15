import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { ArchiveDatabase } from './db.ts';
import type { PlayerProfile, UserRole } from '../src/types/umlDomain.ts';

export const SESSION_COOKIE_NAME = 'cq_session';
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

export interface AuthenticatedRequest extends Request {
  authProfile?: PlayerProfile;
  authSource?: 'bearer' | 'cookie';
}

interface TokenPayload {
  uid: string;
  sid: string;
  iat: number;
  exp: number;
}

export function createAuthService(db: ArchiveDatabase, explicitSecret?: string) {
  const runtimeFallbackSecret = crypto.randomBytes(32).toString('hex');

  function getSigningSecret(): string {
    const envSecret = (explicitSecret ?? process.env.CHRONO_SESSION_SECRET ?? '').trim();
    return envSecret.length > 0 ? envSecret : runtimeFallbackSecret;
  }

  function signSessionToken(userId: string, sessionId: string): string {
    const now = Date.now();
    const payload: TokenPayload = {
      uid: userId,
      sid: sessionId,
      iat: now,
      exp: now + TOKEN_TTL_MS,
    };
    const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto
      .createHmac('sha256', getSigningSecret())
      .update(encodedPayload)
      .digest('base64url');
    return `${encodedPayload}.${sig}`;
  }

  function verifySessionToken(token: string): TokenPayload | null {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encodedPayload, sig] = parts;
    if (!encodedPayload || !sig) return null;

    const expectedSig = crypto
      .createHmac('sha256', getSigningSecret())
      .update(encodedPayload)
      .digest();
    let providedSig: Buffer;
    try {
      providedSig = Buffer.from(sig, 'base64url');
    } catch {
      return null;
    }

    if (providedSig.length !== expectedSig.length) return null;
    if (!crypto.timingSafeEqual(providedSig, expectedSig)) return null;

    try {
      const parsed = JSON.parse(
        Buffer.from(encodedPayload, 'base64url').toString('utf8')
      ) as TokenPayload;
      if (!parsed.uid || !parsed.exp || Date.now() > parsed.exp) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
    if (!cookieHeader) return {};
    const out: Record<string, string> = {};
    for (const pair of cookieHeader.split(';')) {
      const idx = pair.indexOf('=');
      if (idx === -1) continue;
      const k = pair.slice(0, idx).trim();
      const v = pair.slice(idx + 1).trim();
      if (k) {
        try {
          out[k] = decodeURIComponent(v);
        } catch {
          out[k] = v;
        }
      }
    }
    return out;
  }

  function extractTokenFromRequest(
    req: Request
  ): { token: string; source: 'bearer' | 'cookie' } | null {
    const authHeader = req.get('authorization');
    if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
      const token = authHeader.slice(7).trim();
      if (token) return { token, source: 'bearer' };
    }

    const cookies = parseCookieHeader(req.get('cookie'));
    if (cookies[SESSION_COOKIE_NAME]) {
      return { token: cookies[SESSION_COOKIE_NAME], source: 'cookie' };
    }

    return null;
  }

  function setSessionCookie(req: Request, res: Response, token: string): void {
    const isHttps = req.secure || req.get('x-forwarded-proto') === 'https';
    const maxAgeSec = Math.floor(TOKEN_TTL_MS / 1000);
    const parts = [
      `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
      'Path=/',
      `Max-Age=${maxAgeSec}`,
      'HttpOnly',
    ];
    if (isHttps) {
      parts.push('SameSite=None', 'Secure', 'Partitioned');
    } else {
      parts.push('SameSite=Lax');
    }
    res.setHeader('Set-Cookie', parts.join('; '));
  }

  function clearSessionCookie(req: Request, res: Response): void {
    const isHttps = req.secure || req.get('x-forwarded-proto') === 'https';
    const parts = [`${SESSION_COOKIE_NAME}=`, 'Path=/', 'Max-Age=0', 'HttpOnly'];
    if (isHttps) {
      parts.push('SameSite=None', 'Secure', 'Partitioned');
    } else {
      parts.push('SameSite=Lax');
    }
    res.setHeader('Set-Cookie', parts.join('; '));
  }

  function hashSecret(secret: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
    return `scrypt:${salt}:${derived}`;
  }

  function verifySecretHash(secret: string, stored: string): boolean {
    const parts = stored.split(':');
    if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
    const [, salt, hexDigest] = parts;
    if (!salt || !hexDigest) return false;
    try {
      const expected = Buffer.from(hexDigest, 'hex');
      const actual = crypto.scryptSync(secret, salt, 64);
      if (actual.length !== expected.length) return false;
      return crypto.timingSafeEqual(actual, expected);
    } catch {
      return false;
    }
  }

  function hashResetCode(code: string): string {
    return crypto.createHash('sha256').update(code.trim().toUpperCase()).digest('hex');
  }

  function getEnvPasscode(): string {
    return (process.env.STAFF_ACCESS_PASSCODE ?? '').trim();
  }

  function getEnvAdminPasscode(): string {
    return (process.env.ADMIN_ACCESS_PASSCODE ?? '').trim();
  }

  function getPasscodeStatus() {
    const envPasscode = getEnvPasscode();
    const storedHash = db.getConfigValue('staff_passcode_hash');
    const envConfigured = envPasscode.length > 0;
    const passcodeConfigured = envConfigured || Boolean(storedHash);

    const envAdmin = getEnvAdminPasscode();
    const storedAdmin = db.getConfigValue('admin_passcode_hash');
    const adminConfigured = envAdmin.length > 0 || Boolean(storedAdmin);

    return {
      envConfigured,
      passcodeConfigured,
      canClaimFirstRun: !passcodeConfigured,
      adminConfigured,
      canClaimAdminFirstRun: !adminConfigured,
    };
  }

  function verifyStaffPasscode(passcode: string): boolean {
    const envPasscode = getEnvPasscode();
    if (envPasscode.length > 0) {
      const a = crypto.createHash('sha256').update(passcode).digest();
      const b = crypto.createHash('sha256').update(envPasscode).digest();
      return crypto.timingSafeEqual(a, b);
    }
    const storedHash = db.getConfigValue('staff_passcode_hash');
    if (!storedHash) return false;
    return verifySecretHash(passcode, storedHash);
  }

  function verifyAdminPasscode(passcode: string): boolean {
    const envPasscode = getEnvAdminPasscode();
    if (envPasscode.length > 0) {
      const a = crypto.createHash('sha256').update(passcode).digest();
      const b = crypto.createHash('sha256').update(envPasscode).digest();
      return crypto.timingSafeEqual(a, b);
    }
    const storedHash = db.getConfigValue('admin_passcode_hash');
    if (!storedHash) return false;
    return verifySecretHash(passcode, storedHash);
  }

  function hasValidOriginOrHeader(req: Request): boolean {
    const method = req.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;

    const authHeader = req.get('authorization');
    if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
      return true;
    }

    if (req.get('x-requested-with') === 'ChronoQuest') {
      return true;
    }

    const origin = req.get('origin');
    const host = req.get('host');
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost === host) return true;
      } catch {
        return false;
      }
    }

    const referer = req.get('referer');
    if (referer && host) {
      try {
        const refHost = new URL(referer).host;
        if (refHost === host) return true;
      } catch {
        return false;
      }
    }

    if (!origin && !referer) {
      return true;
    }

    return false;
  }

  function csrfGuard(req: Request, res: Response, next: NextFunction): void {
    if (!hasValidOriginOrHeader(req)) {
      res.status(403).json({ error: 'Запрос отклонён проверкой источника (CSRF).' });
      return;
    }
    next();
  }

  function resolveOptionalAuth(req: AuthenticatedRequest): PlayerProfile | null {
    const extracted = extractTokenFromRequest(req);
    if (!extracted) return null;
    const payload = verifySessionToken(extracted.token);
    if (!payload) return null;
    const profile = db.getProfile(payload.uid);
    if (!profile) return null;
    req.authProfile = profile;
    req.authSource = extracted.source;
    return profile;
  }

  function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    const profile = resolveOptionalAuth(req);
    if (!profile) {
      res.status(401).json({ error: 'Требуется активная сессия исследователя.' });
      return;
    }
    next();
  }

  function requireRole(...allowedRoles: UserRole[]) {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
      if (!req.authProfile) {
        res.status(401).json({ error: 'Требуется активная сессия исследователя.' });
        return;
      }
      if (!allowedRoles.includes(req.authProfile.role)) {
        res.status(403).json({
          error: 'Недостаточно прав доступа для этой операции. Подтвердите роль в кабинете.',
        });
        return;
      }
      next();
    };
  }

  return {
    signSessionToken,
    verifySessionToken,
    setSessionCookie,
    clearSessionCookie,
    hashPasscode: hashSecret,
    verifyPasscodeHash: verifySecretHash,
    hashPassword: hashSecret,
    verifyPassword: verifySecretHash,
    hashResetCode,
    getPasscodeStatus,
    verifyStaffPasscode,
    verifyAdminPasscode,
    csrfGuard,
    resolveOptionalAuth,
    requireAuth,
    requireRole,
  };
}
