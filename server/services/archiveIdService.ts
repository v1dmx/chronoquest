import crypto from 'node:crypto';
import type { UserRole } from '../../src/types/umlDomain.ts';

export const ARCHIVE_ROLE_PREFIX: Record<UserRole, string> = {
  player: 'UCH',
  curator: 'TCH',
  historian: 'HIS',
  admin: 'ADM',
};

export const ARCHIVE_ROLE_DISPLAY: Record<UserRole, string> = {
  player: 'Отдел ученика',
  curator: 'Отдел учителя',
  historian: 'Отдел историка',
  admin: 'Отдел администратора',
};

export const DEFAULT_ARCHIVE_INACTIVITY_DAYS = 30;
export const DAY_MS = 24 * 60 * 60 * 1000;

export function formatArchiveIdCode(role: UserRole, num: number): string {
  const safeNum = Math.max(1, Math.floor(num));
  return `${ARCHIVE_ROLE_PREFIX[role]}-${String(safeNum).padStart(4, '0')}`;
}

export function normalizeArchiveCode(rawCode: string, roleHint?: UserRole): string {
  const clean = rawCode.trim().toUpperCase().replace(/\s+/g, '');
  if (/^\d+$/.test(clean) && roleHint) {
    return formatArchiveIdCode(roleHint, Number(clean));
  }
  const match = clean.match(/^([A-ZА-Я]{2,5})-?(\d+)$/);
  if (match) {
    return `${match[1]}-${match[2].padStart(4, '0')}`;
  }
  return clean;
}

export function generateReadableIdPassword(role: UserRole): string {
  if (role === 'player') {
    return String(crypto.randomInt(100000, 999999));
  }
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let out = '';
  for (let i = 0; i < 8; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export function computeArchiveIdRemainingDays(
  lastLoginAtIso: string | null | undefined,
  nowMs: number = Date.now(),
  inactivityDays: number = DEFAULT_ARCHIVE_INACTIVITY_DAYS
): { expiresAtIso: string | null; daysRemaining: number | null; isExpired: boolean } {
  if (!lastLoginAtIso) {
    return { expiresAtIso: null, daysRemaining: null, isExpired: false };
  }
  const lastMs = Date.parse(lastLoginAtIso);
  if (!Number.isFinite(lastMs)) {
    return { expiresAtIso: null, daysRemaining: null, isExpired: false };
  }
  const limitMs = inactivityDays * DAY_MS;
  const expiresMs = lastMs + limitMs;
  const remainingMs = expiresMs - nowMs;
  return {
    expiresAtIso: new Date(expiresMs).toISOString(),
    daysRemaining: Math.max(0, Math.ceil(remainingMs / DAY_MS)),
    isExpired: remainingMs <= 0,
  };
}

export function doesInputNameMatchBoundId(
  inputName: string | undefined,
  boundNameKey: string | null | undefined
): boolean {
  const trimmed = (inputName ?? '').trim();
  if (trimmed.length === 0 || !boundNameKey) return true;
  return trimmed.toLowerCase() === boundNameKey;
}
