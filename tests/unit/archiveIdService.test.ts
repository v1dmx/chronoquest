import { describe, expect, it } from 'vitest';
import {
  DAY_MS,
  computeArchiveIdRemainingDays,
  doesInputNameMatchBoundId,
  formatArchiveIdCode,
  generateReadableIdPassword,
  normalizeArchiveCode,
} from '../../server/services/archiveIdService.ts';

describe('Unit: Archival ID Service (Formatting, Normalization, Binding & 30-Day Expiry)', () => {
  it('formats zero-padded archival IDs per role and clamps non-positive numbers to 1', () => {
    expect(formatArchiveIdCode('player', 1001)).toBe('UCH-1001');
    expect(formatArchiveIdCode('curator', 101)).toBe('TCH-0101');
    expect(formatArchiveIdCode('historian', 201)).toBe('HIS-0201');
    expect(formatArchiveIdCode('admin', 1)).toBe('ADM-0001');
    expect(formatArchiveIdCode('admin', 0)).toBe('ADM-0001');
  });

  it('normalizes numeric shorthand when roleHint is provided and standardizes dashed/dashless codes', () => {
    expect(normalizeArchiveCode('1001', 'player')).toBe('UCH-1001');
    expect(normalizeArchiveCode('  7 ', 'admin')).toBe('ADM-0007');
    expect(normalizeArchiveCode('tch101')).toBe('TCH-0101');
    expect(normalizeArchiveCode('his-205')).toBe('HIS-0205');
    expect(normalizeArchiveCode('custom_id')).toBe('CUSTOM_ID');
  });

  it('generates 6-digit numeric passwords for students and 8-char staff passwords', () => {
    const studentPass = generateReadableIdPassword('player');
    expect(studentPass).toMatch(/^\d{6}$/);

    const staffPass = generateReadableIdPassword('curator');
    expect(staffPass).toMatch(/^[A-Z2-9]{8}$/);
  });

  it('evaluates 30-day inactivity expiration accurately at 29d, 30d, and 31d boundaries', () => {
    const now = Date.UTC(2026, 11, 9, 12, 0, 0);

    const active29d = computeArchiveIdRemainingDays(
      new Date(now - 29 * DAY_MS).toISOString(),
      now,
      30
    );
    expect(active29d.isExpired).toBe(false);
    expect(active29d.daysRemaining).toBe(1);

    const exact30d = computeArchiveIdRemainingDays(
      new Date(now - 30 * DAY_MS).toISOString(),
      now,
      30
    );
    expect(exact30d.isExpired).toBe(true);
    expect(exact30d.daysRemaining).toBe(0);

    const stale31d = computeArchiveIdRemainingDays(
      new Date(now - 31 * DAY_MS).toISOString(),
      now,
      30
    );
    expect(stale31d.isExpired).toBe(true);
    expect(stale31d.daysRemaining).toBe(0);

    const missing = computeArchiveIdRemainingDays(null, now, 30);
    expect(missing.isExpired).toBe(false);
    expect(missing.daysRemaining).toBeNull();
  });

  it('enforces case-insensitive student name binding and rejects mismatched names', () => {
    expect(doesInputNameMatchBoundId('Артём Смирнов', 'артём смирнов')).toBe(true);
    expect(doesInputNameMatchBoundId('  АРТЁМ СМИРНОВ ', 'артём смирнов')).toBe(true);
    expect(doesInputNameMatchBoundId('', 'артём смирнов')).toBe(true);
    expect(doesInputNameMatchBoundId('Денис Волков', 'артём смирнов')).toBe(false);
  });
});
