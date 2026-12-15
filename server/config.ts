import path from 'node:path';

export interface ServerConfig {
  nodeEnv: string;
  port: number;
  dbPath: string;
  sessionSecret: string;
  allowedOrigins: Set<string>;
  staffAccessPasscode: string;
  adminAccessPasscode: string;
  errorWebhookUrl: string;
  archiveIdInactivityDays: number;
}

export function loadServerConfig(overrides?: {
  dbPath?: string;
  sessionSecret?: string;
}): ServerConfig {
  const portRaw = Number(process.env.PORT ?? 3000);
  const port = Number.isFinite(portRaw) && portRaw > 0 ? portRaw : 3000;

  const configuredOrigins = (process.env.ALLOWED_ORIGIN ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const daysRaw = Number(process.env.CHRONO_ARCHIVE_ID_INACTIVITY_DAYS ?? 30);
  const archiveIdInactivityDays =
    Number.isFinite(daysRaw) && daysRaw > 0 ? Math.floor(daysRaw) : 30;

  return {
    nodeEnv: (process.env.NODE_ENV ?? 'development').trim() || 'development',
    port,
    dbPath:
      overrides?.dbPath ??
      (process.env.CHRONO_DB_PATH?.trim() ||
        path.resolve(process.cwd(), '.data', 'chronoquest.db')),
    sessionSecret: (overrides?.sessionSecret ?? process.env.CHRONO_SESSION_SECRET ?? '').trim(),
    allowedOrigins: new Set([
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      ...configuredOrigins,
    ]),
    staffAccessPasscode: (process.env.STAFF_ACCESS_PASSCODE ?? '').trim(),
    adminAccessPasscode: (process.env.ADMIN_ACCESS_PASSCODE ?? '').trim(),
    errorWebhookUrl: (process.env.ERROR_WEBHOOK_URL ?? '').trim(),
    archiveIdInactivityDays,
  };
}
