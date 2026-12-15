import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import type { QuestCaseFull } from '../src/data/quests.ts';
import { computeEarnedAchievements } from '../src/utils/progression.ts';
import type {
  AnalyticsSummary,
  AuthoredScenarioRecord,
  ClassLeaderboardEntry,
  PlayerProfile,
  QuestProgressRecord,
  SceneNode,
} from '../src/types/umlDomain.ts';
import { createAuthService, type AuthenticatedRequest } from './auth.ts';
import { loadServerConfig } from './config.ts';
import { createContentStore } from './contentStore.ts';
import {
  ARCHIVE_ID_INACTIVITY_DAYS,
  openArchiveDatabase,
  type ArchiveDatabase,
  type StoredQuestProgressRow,
} from './db.ts';
import {
  ARCHIVE_ROLE_DISPLAY,
  doesInputNameMatchBoundId,
  formatArchiveIdCode,
  generateReadableIdPassword,
  normalizeArchiveCode,
} from './services/archiveIdService.ts';
import {
  escapeCsvCell,
  evaluateFactLinks,
  evaluateMapDecision,
  evaluateTimelineOrder,
} from './services/questScoringService.ts';
import {
  authoredScenarioInputSchema,
  bootstrapAdminIdSchema,
  checkScenarioCompleteness,
  claimPasscodeSchema,
  createClassSchema,
  deleteAccountSchema,
  elevateRoleSchema,
  evaluateSceneSchema,
  feedbackCreateSchema,
  feedbackResolveSchema,
  hintRequestSchema,
  idLoginSchema,
  issueArchiveIdsSchema,
  joinClassSchema,
  loginEmailSchema,
  moderateScenarioSchema,
  registerEmailSchema,
  reissueArchiveIdSchema,
  requestResetSchema,
  resetPasswordSchema,
  sealTimelineSchema,
  sessionInitSchema,
  studentEnterClassSchema,
  syncProfileSchema,
  telemetryEventSchema,
  verifyFactsSchema,
  verifyMapSchema,
} from './validation.ts';

export interface CreateAppOptions {
  dbPath?: string;
  sessionSecret?: string;
  disableRateLimit?: boolean;
}

export interface ChronoAppBundle {
  app: express.Express;
  db: ArchiveDatabase;
}

const EPOCH_LABELS: Record<Exclude<AuthoredScenarioRecord['epochId'], never>, string> = {
  antiquity: 'Античность',
  medieval: 'Средневековье',
  age_of_discovery: 'Великие открытия',
  twentieth_century: 'XX век',
};

function generateInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

function generateResetCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

function hydrateQuestProgressRecord(
  row: StoredQuestProgressRow,
  quest: QuestCaseFull
): QuestProgressRecord {
  const solvedFactInsights = row.verifiedFactIds
    .map((fid) => quest.factStage.solutions.find((s) => s.factId === fid))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  const revealedMilestoneYears: Record<string, string> | undefined = row.timelineSolved
    ? Object.fromEntries(quest.timelineStage.milestones.map((m) => [m.id, m.yearLabel]))
    : undefined;

  return {
    questId: row.questId,
    mapSolved: row.mapSolved,
    selectedMapNode: row.selectedMapNode,
    mapAttempts: row.mapAttempts,
    verifiedFactIds: row.verifiedFactIds,
    factLinks: row.factLinks,
    factAttempts: row.factAttempts,
    timelineSolved: row.timelineSolved,
    timelineOrder:
      row.timelineOrder.length === quest.timelineStage.milestones.length
        ? row.timelineOrder
        : [...quest.timelineStage.initialOrder],
    timelineAttempts: row.timelineAttempts,
    mapFeedback: row.mapSolved ? quest.mapStage.successFeedback : null,
    solvedFactInsights,
    revealedMilestoneYears,
    restoredTruth: row.timelineSolved ? quest.restoredTruth : null,
    updatedAt: row.updatedAt,
  };
}

function buildEmptyProgressRow(userId: string, quest: QuestCaseFull): StoredQuestProgressRow {
  return {
    userId,
    questId: quest.id,
    mapSolved: false,
    selectedMapNode: null,
    mapAttempts: 0,
    verifiedFactIds: [],
    factLinks: {},
    factAttempts: 0,
    timelineSolved: false,
    timelineOrder: [...quest.timelineStage.initialOrder],
    timelineAttempts: 0,
    updatedAt: new Date().toISOString(),
  };
}

function sendErrorWebhook(route: string, method: string, message: string): void {
  const webhookUrl = (process.env.ERROR_WEBHOOK_URL ?? '').trim();
  if (!webhookUrl) return;
  try {
    fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service: 'ChronoQuest',
        route,
        method,
        message,
        timestamp: new Date().toISOString(),
      }),
    }).catch(() => {});
  } catch {
    // Non-blocking alert
  }
}

export function createApp(options: CreateAppOptions = {}): ChronoAppBundle {
  const config = loadServerConfig({
    dbPath: options.dbPath,
    sessionSecret: options.sessionSecret,
  });
  const db = openArchiveDatabase(options.dbPath);
  const auth = createAuthService(db, config.sessionSecret || options.sessionSecret);
  const contentStore = createContentStore();
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      xFrameOptions: false,
      crossOriginEmbedderPolicy: false,
    })
  );

  const allowedOrigins = config.allowedOrigins;
  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.get('origin');
    const host = req.get('host');
    if (origin) {
      let isSameHost: boolean;
      try {
        isSameHost = Boolean(host && new URL(origin).host === host);
      } catch {
        isSameHost = false;
      }
      if (isSameHost || allowedOrigins.has(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
        res.setHeader(
          'Access-Control-Allow-Headers',
          'Content-Type, Authorization, X-Requested-With'
        );
      }
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: '512kb' }));

  const generalLimiter = options.disableRateLimit
    ? (_req: Request, _res: Response, next: NextFunction) => next()
    : rateLimit({
        windowMs: 60 * 1000,
        limit: 300,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        message: { error: 'Превышен лимит запросов к архиву. Повторите через минуту.' },
      });

  const elevationLimiter = options.disableRateLimit
    ? (_req: Request, _res: Response, next: NextFunction) => next()
    : rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 20,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        message: { error: 'Слишком много попыток входа или кода доступа. Повторите позже.' },
      });

  app.use('/api', generalLimiter);

  function buildProgressMapForUser(userId: string): Record<string, QuestProgressRecord> {
    const rows = db.listQuestProgressForUser(userId);
    const out: Record<string, QuestProgressRecord> = {};
    for (const row of rows) {
      const quest = contentStore.getQuestFull(row.questId);
      if (quest) {
        out[row.questId] = hydrateQuestProgressRecord(row, quest);
      }
    }
    return out;
  }

  function refreshProfileAchievements(profile: PlayerProfile): PlayerProfile {
    const publicQuests = contentStore.getPublicQuests();
    const achievements = computeEarnedAchievements(profile, publicQuests);
    return {
      ...profile,
      achievements,
    };
  }

  function getAccessibleScenesForQuest(
    questId: string,
    viewer: PlayerProfile | null
  ): SceneNode[] | null {
    const builtIn = contentStore.getScenesForQuest(questId);
    if (builtIn) return builtIn;
    const authored = db.getAuthoredScenario(questId);
    if (!authored) return null;
    if (
      authored.moderationStatus === 'approved' ||
      viewer?.role === 'curator' ||
      viewer?.role === 'admin' ||
      (viewer && authored.authorUserId === viewer.id)
    ) {
      return authored.nodes;
    }
    return null;
  }

  // Health Check
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      status: 'ready',
      storage: 'sqlite',
      questsLoaded: contentStore.getPublicQuests().length,
      timestamp: new Date().toISOString(),
    });
  });

  // Public Quests Catalog (stripped of answers!)
  app.get('/api/quests', (_req, res) => {
    res.json({ quests: contentStore.getPublicQuests() });
  });

  // 1. Auth & Session Bootstrap (Always issues player role for anonymous new sessions)
  app.post('/api/auth/session', auth.csrfGuard, (req: AuthenticatedRequest, res) => {
    const parsed = sessionInitSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Некорректные данные для открытия сессии.' });
      return;
    }

    const existing = auth.resolveOptionalAuth(req);
    if (existing) {
      const updated = refreshProfileAchievements({
        ...existing,
        name: existing.isRegistered ? existing.name : (parsed.data.name ?? existing.name),
        groupLabel: existing.className ?? parsed.data.groupLabel ?? existing.groupLabel,
      });
      db.upsertProfile(updated);
      db.recordFunnelEvent({ userId: updated.id, eventType: 'return_visit' });
      const token = auth.signSessionToken(updated.id, updated.currentSessionId);
      auth.setSessionCookie(req, res, token);
      res.json({
        profile: { ...updated, sessionToken: '' },
        sessionToken: token,
        progressByQuest: buildProgressMapForUser(updated.id),
      });
      return;
    }

    const userId = `usr-${crypto.randomUUID()}`;
    const sessionId = `sess-${crypto.randomUUID().slice(0, 8)}`;
    const newProfile: PlayerProfile = {
      id: userId,
      name: parsed.data.name ?? 'Следователь архива',
      role: 'player',
      groupLabel: parsed.data.groupLabel ?? 'Свободный исследователь',
      sessionToken: '',
      xp: 75,
      reputation: 64,
      unlockedEpochs: ['antiquity', 'medieval', 'age_of_discovery', 'twentieth_century'],
      currentSessionId: sessionId,
      completedSceneIds: [],
      solvedQuestIds: [],
      openedArtifactIds: [],
      correctDecisions: 0,
      totalDecisions: 0,
      email: null,
      classId: null,
      className: null,
      classInviteCode: null,
      achievements: [],
      isRegistered: false,
    };

    db.upsertProfile(newProfile);
    db.recordFunnelEvent({ userId: newProfile.id, eventType: 'session_started' });
    const token = auth.signSessionToken(newProfile.id, sessionId);
    auth.setSessionCookie(req, res, token);
    res.json({
      profile: newProfile,
      sessionToken: token,
      progressByQuest: {},
    });
  });

  // 1a. Email + Password Registration (persists account + creates classroom if curator)
  app.post(
    '/api/auth/register',
    elevationLimiter,
    auth.csrfGuard,
    (req: AuthenticatedRequest, res) => {
      const parsed = registerEmailSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({
          error:
            parsed.error.issues[0]?.message ||
            'Проверьте email, пароль (от 6 символов) и согласие.',
        });
        return;
      }

      const emailLower = parsed.data.email.trim().toLowerCase();
      if (db.getAuthUserByEmail(emailLower)) {
        res.status(409).json({ error: 'Аккаунт с таким email уже зарегистрирован.' });
        return;
      }

      const joinedClass = parsed.data.inviteCode
        ? db.getClassroomByInviteCode(parsed.data.inviteCode)
        : null;
      if (parsed.data.inviteCode && !joinedClass) {
        res.status(404).json({ error: 'Класс с таким инвайт-кодом не найден.' });
        return;
      }

      // Check if an existing guest session has progress we can preserve
      const guest = auth.resolveOptionalAuth(req);
      const reuseGuest = Boolean(guest && !guest.isRegistered);
      const userId = reuseGuest ? guest!.id : `usr-${crypto.randomUUID()}`;
      const sessionId = reuseGuest
        ? guest!.currentSessionId
        : `sess-${crypto.randomUUID().slice(0, 8)}`;

      let assignedClassId: string | null = joinedClass?.id ?? null;
      let groupLabel = joinedClass?.name ?? 'Самостоятельный исследователь';

      if (parsed.data.role === 'curator') {
        const classId = `cls-${crypto.randomUUID().slice(0, 8)}`;
        const inviteCode = generateInviteCode();
        const createdClass = db.createClassroom(
          classId,
          parsed.data.className?.trim() || `Класс (${parsed.data.name.trim()})`,
          inviteCode,
          userId
        );
        assignedClassId = createdClass.id;
        groupLabel = createdClass.name;
      }

      const nowIso = new Date().toISOString();
      db.createAuthUser({
        userId,
        email: emailLower,
        passwordHash: auth.hashPassword(parsed.data.password),
        studentNameKey: null,
        classId: assignedClassId,
        resetCodeHash: null,
        resetExpiresAt: null,
        consentAcceptedAt: nowIso,
        createdAt: nowIso,
      });

      const baseProfile: PlayerProfile = reuseGuest
        ? {
            ...guest!,
            name: parsed.data.name.trim(),
            role: parsed.data.role,
            groupLabel,
            email: emailLower,
            classId: assignedClassId,
            isRegistered: true,
          }
        : {
            id: userId,
            name: parsed.data.name.trim(),
            role: parsed.data.role,
            groupLabel,
            sessionToken: '',
            xp: 75,
            reputation: 64,
            unlockedEpochs: ['antiquity', 'medieval', 'age_of_discovery', 'twentieth_century'],
            currentSessionId: sessionId,
            completedSceneIds: [],
            solvedQuestIds: [],
            openedArtifactIds: [],
            correctDecisions: 0,
            totalDecisions: 0,
            email: emailLower,
            classId: assignedClassId,
            achievements: [],
            isRegistered: true,
          };

      const hydrated = refreshProfileAchievements(baseProfile);
      db.upsertProfile(hydrated);
      const saved = db.getProfile(userId)!;
      db.recordFunnelEvent({ userId, eventType: 'session_started' });

      const token = auth.signSessionToken(userId, sessionId);
      auth.setSessionCookie(req, res, token);
      res.status(201).json({
        profile: saved,
        sessionToken: token,
        progressByQuest: buildProgressMapForUser(userId),
      });
    }
  );

  // 1b. Email + Password Login
  app.post('/api/auth/login', elevationLimiter, auth.csrfGuard, (req, res) => {
    const parsed = loginEmailSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Введите корректный email и пароль.' });
      return;
    }

    const authUser = db.getAuthUserByEmail(parsed.data.email);
    if (!authUser || !auth.verifyPassword(parsed.data.password, authUser.passwordHash)) {
      res.status(401).json({ error: 'Неверный email или пароль.' });
      return;
    }

    const profile = db.getProfile(authUser.userId);
    if (!profile) {
      res.status(404).json({ error: 'Профиль пользователя не найден.' });
      return;
    }

    const token = auth.signSessionToken(profile.id, profile.currentSessionId);
    auth.setSessionCookie(req, res, token);
    db.recordFunnelEvent({ userId: profile.id, eventType: 'return_visit' });

    res.json({
      profile,
      sessionToken: token,
      progressByQuest: buildProgressMapForUser(profile.id),
    });
  });

  // 1c. Passwordless / Email-free Student Class Entry (Invite Code + Name + PIN)
  app.post('/api/auth/student-enter', elevationLimiter, auth.csrfGuard, (req, res) => {
    const parsed = studentEnterClassSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({
        error: 'Укажите код класса, имя ученика (от 2 символов) и личный PIN-код (от 4 символов).',
      });
      return;
    }

    const classroom = db.getClassroomByInviteCode(parsed.data.inviteCode);
    if (!classroom) {
      res.status(404).json({ error: 'Класс с таким инвайт-кодом не найден.' });
      return;
    }

    const cleanName = parsed.data.name.trim();
    const nameKey = cleanName.toLowerCase();
    const existingStudent = db.getAuthUserByClassAndName(classroom.id, nameKey);

    if (existingStudent) {
      if (!auth.verifyPassword(parsed.data.pin, existingStudent.passwordHash)) {
        res.status(401).json({
          error: 'Ученик с таким именем уже есть в классе, но PIN-код не совпадает.',
        });
        return;
      }
      const profile = db.getProfile(existingStudent.userId);
      if (!profile) {
        res.status(404).json({ error: 'Профиль ученика не найден.' });
        return;
      }
      const token = auth.signSessionToken(profile.id, profile.currentSessionId);
      auth.setSessionCookie(req, res, token);
      db.recordFunnelEvent({ userId: profile.id, eventType: 'return_visit' });
      res.json({
        profile,
        sessionToken: token,
        isNewAccount: false,
        progressByQuest: buildProgressMapForUser(profile.id),
      });
      return;
    }

    if (!parsed.data.consentAccepted) {
      res.status(400).json({
        error:
          'Для создания новой карточки ученика подтвердите согласие с политикой конфиденциальности.',
      });
      return;
    }

    const userId = `std-${crypto.randomUUID()}`;
    const sessionId = `sess-${crypto.randomUUID().slice(0, 8)}`;
    const nowIso = new Date().toISOString();

    db.createAuthUser({
      userId,
      email: null,
      passwordHash: auth.hashPassword(parsed.data.pin),
      studentNameKey: nameKey,
      classId: classroom.id,
      resetCodeHash: null,
      resetExpiresAt: null,
      consentAcceptedAt: nowIso,
      createdAt: nowIso,
    });

    const newProfile: PlayerProfile = {
      id: userId,
      name: cleanName,
      role: 'player',
      groupLabel: classroom.name,
      sessionToken: '',
      xp: 75,
      reputation: 64,
      unlockedEpochs: ['antiquity', 'medieval', 'age_of_discovery', 'twentieth_century'],
      currentSessionId: sessionId,
      completedSceneIds: [],
      solvedQuestIds: [],
      openedArtifactIds: [],
      correctDecisions: 0,
      totalDecisions: 0,
      email: null,
      classId: classroom.id,
      achievements: [],
      isRegistered: true,
    };

    db.upsertProfile(newProfile);
    const saved = db.getProfile(userId)!;
    db.recordFunnelEvent({ userId, eventType: 'session_started' });
    const token = auth.signSessionToken(userId, sessionId);
    auth.setSessionCookie(req, res, token);

    res.status(201).json({
      profile: saved,
      sessionToken: token,
      isNewAccount: true,
      progressByQuest: {},
    });
  });

  // 1d. Logout
  app.post('/api/auth/logout', auth.csrfGuard, (req, res) => {
    auth.clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // 1e. Password Reset Flow
  app.post('/api/auth/request-reset', elevationLimiter, auth.csrfGuard, (req, res) => {
    const parsed = requestResetSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Укажите корректный email.' });
      return;
    }

    const authUser = db.getAuthUserByEmail(parsed.data.email);
    if (!authUser) {
      res.json({
        ok: true,
        message: 'Если аккаунт с таким email существует, код восстановления сформирован.',
      });
      return;
    }

    const resetCode = generateResetCode();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    db.setPasswordResetCode(authUser.userId, auth.hashResetCode(resetCode), expiresAt);

    // Since external SMTP is not attached in standalone MVP, return the one-time recovery code safely in the response
    // so users can verify recovery immediately, while also keeping the 30-min expiry & hashed storage on server.
    res.json({
      ok: true,
      resetCodePreview: resetCode,
      expiresInMinutes: 30,
      message: 'Одноразовый код восстановления создан (действует 30 минут).',
    });
  });

  app.post('/api/auth/reset-password', elevationLimiter, auth.csrfGuard, (req, res) => {
    const parsed = resetPasswordSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res
        .status(400)
        .json({ error: 'Проверьте email, код восстановления и новый пароль (от 6 символов).' });
      return;
    }

    const authUser = db.getAuthUserByEmail(parsed.data.email);
    if (
      !authUser ||
      !authUser.resetCodeHash ||
      !authUser.resetExpiresAt ||
      new Date(authUser.resetExpiresAt).getTime() < Date.now()
    ) {
      res.status(400).json({ error: 'Код восстановления недействителен или истёк.' });
      return;
    }

    const providedHash = auth.hashResetCode(parsed.data.resetCode);
    const a = Buffer.from(providedHash, 'hex');
    const b = Buffer.from(authUser.resetCodeHash, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(403).json({ error: 'Неверный код восстановления.' });
      return;
    }

    db.updateAuthPassword(authUser.userId, auth.hashPassword(parsed.data.newPassword));
    res.json({ ok: true, message: 'Пароль обновлён. Теперь можно войти с новым паролем.' });
  });

  // 1f. Delete Account & Personal Data
  app.delete(
    '/api/auth/account',
    auth.csrfGuard,
    auth.requireAuth,
    (req: AuthenticatedRequest, res) => {
      const parsed = deleteAccountSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Некорректный запрос на удаление аккаунта.' });
        return;
      }

      const profile = req.authProfile!;
      const authUser = db.getAuthUserByUserId(profile.id);
      if (authUser) {
        const secret = parsed.data.passwordOrPin ?? '';
        if (!secret || !auth.verifyPassword(secret, authUser.passwordHash)) {
          res.status(403).json({
            error: 'Для удаления аккаунта подтвердите текущий пароль или PIN-код.',
          });
          return;
        }
      }

      db.deleteUserAccount(profile.id);
      auth.clearSessionCookie(req, res);
      res.json({ ok: true, deletedUserId: profile.id });
    }
  );

  // 1g. Staff / Admin Elevation Status & Passcode Flows
  app.get('/api/auth/elevation-status', auth.requireAuth, (req: AuthenticatedRequest, res) => {
    const status = auth.getPasscodeStatus();
    res.json({
      ...status,
      currentRole: req.authProfile!.role,
    });
  });

  app.post(
    '/api/auth/claim-staff-passcode',
    elevationLimiter,
    auth.csrfGuard,
    auth.requireAuth,
    (req: AuthenticatedRequest, res) => {
      const parsed = claimPasscodeSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({
          error: 'Код доступа должен содержать от 4 до 128 символов.',
        });
        return;
      }

      const status = auth.getPasscodeStatus();
      const isAdminTarget = parsed.data.targetRole === 'admin';
      if (isAdminTarget ? !status.canClaimAdminFirstRun : !status.canClaimFirstRun) {
        res.status(409).json({
          error: 'Код доступа уже задан. Используйте подтверждение действующего кода.',
        });
        return;
      }

      const configKey = isAdminTarget ? 'admin_passcode_hash' : 'staff_passcode_hash';
      const hash = auth.hashPasscode(parsed.data.passcode);
      const claimed = db.setConfigValueOnce(configKey, hash);
      if (!claimed) {
        res.status(409).json({ error: 'Код доступа уже был активирован.' });
        return;
      }

      const updated: PlayerProfile = {
        ...req.authProfile!,
        role: parsed.data.targetRole,
      };
      db.upsertProfile(updated);
      res.json({ profile: db.getProfile(updated.id) ?? updated, claimed: true });
    }
  );

  app.post(
    '/api/auth/elevate',
    elevationLimiter,
    auth.csrfGuard,
    auth.requireAuth,
    (req: AuthenticatedRequest, res) => {
      const parsed = elevateRoleSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Укажите целевую роль и код доступа.' });
        return;
      }

      const status = auth.getPasscodeStatus();
      const isAdminTarget = parsed.data.targetRole === 'admin';
      const configured = isAdminTarget ? status.adminConfigured : status.passcodeConfigured;

      if (!configured) {
        res.status(409).json({
          error: 'Код доступа ещё не задан. Задайте первый код доступа в кабинете.',
        });
        return;
      }

      const valid = isAdminTarget
        ? auth.verifyAdminPasscode(parsed.data.passcode)
        : auth.verifyStaffPasscode(parsed.data.passcode);

      if (!valid) {
        res.status(403).json({ error: 'Неверный код доступа.' });
        return;
      }

      const updated: PlayerProfile = {
        ...req.authProfile!,
        role: parsed.data.targetRole,
      };
      db.upsertProfile(updated);
      res.json({ profile: db.getProfile(updated.id) ?? updated });
    }
  );

  app.post(
    '/api/auth/demote',
    auth.csrfGuard,
    auth.requireAuth,
    (req: AuthenticatedRequest, res) => {
      const updated: PlayerProfile = {
        ...req.authProfile!,
        role: 'player',
      };
      db.upsertProfile(updated);
      res.json({ profile: db.getProfile(updated.id) ?? updated });
    }
  );

  // 1h. Archival ID Status, First-Run Admin Bootstrap & ID + Number + Password Login (with 30-day inactivity check)
  app.get('/api/auth/id-status', (_req, res) => {
    db.expireInactiveArchiveIds();
    const adminExists = db.hasAnyAdminArchiveId();
    res.json({
      adminExists,
      suggestedAdminCode: formatArchiveIdCode('admin', db.getNextArchiveIdNumber('admin')),
      inactivityDaysLimit: ARCHIVE_ID_INACTIVITY_DAYS,
    });
  });

  app.post(
    '/api/auth/bootstrap-admin',
    elevationLimiter,
    auth.csrfGuard,
    (req: AuthenticatedRequest, res) => {
      if (db.hasAnyAdminArchiveId()) {
        res.status(409).json({
          error: 'Главный ID администратора уже создан. Войдите по выданному ID администратора.',
        });
        return;
      }

      const parsed = bootstrapAdminIdSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({
          error: 'Укажите имя (от 2 символов) и пароль администратора (от 4 символов).',
        });
        return;
      }

      const idNumber = db.getNextArchiveIdNumber('admin');
      const code = parsed.data.idCode
        ? normalizeArchiveCode(parsed.data.idCode, 'admin')
        : formatArchiveIdCode('admin', idNumber);

      if (db.getArchiveIdByCode(code)) {
        res.status(409).json({ error: `ID ${code} уже занят.` });
        return;
      }

      const userId = `adm-${crypto.randomUUID()}`;
      const sessionId = `sess-${crypto.randomUUID().slice(0, 8)}`;
      const nowIso = new Date().toISOString();
      const cleanName = parsed.data.name.trim();

      const adminProfile: PlayerProfile = {
        id: userId,
        name: cleanName,
        role: 'admin',
        groupLabel: 'Администрация архива · Высшая категория',
        sessionToken: '',
        xp: 75,
        reputation: 100,
        unlockedEpochs: ['antiquity', 'medieval', 'age_of_discovery', 'twentieth_century'],
        currentSessionId: sessionId,
        completedSceneIds: [],
        solvedQuestIds: [],
        openedArtifactIds: [],
        correctDecisions: 0,
        totalDecisions: 0,
        email: null,
        classId: null,
        achievements: [],
        isRegistered: true,
        archiveIdCode: code,
        archiveIdNumber: idNumber,
      };

      db.upsertProfile(adminProfile);
      const createdId = db.createArchiveId({
        id: `aid-${crypto.randomUUID().slice(0, 10)}`,
        code,
        idNumber,
        role: 'admin',
        passwordHash: auth.hashPassword(parsed.data.password),
        issuedByUserId: userId,
        issuedByName: cleanName,
        boundUserId: userId,
        boundName: cleanName,
        status: 'active',
        claimedAt: nowIso,
        lastLoginAt: nowIso,
      });

      const saved = db.getProfile(userId)!;
      const token = auth.signSessionToken(userId, sessionId);
      auth.setSessionCookie(req, res, token);

      res.status(201).json({
        profile: saved,
        archiveId: createdId,
        sessionToken: token,
        progressByQuest: {},
      });
    }
  );

  app.post(
    '/api/auth/id-login',
    elevationLimiter,
    auth.csrfGuard,
    (req: AuthenticatedRequest, res) => {
      const parsed = idLoginSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Укажите ID (или номер) и пароль для входа.' });
        return;
      }

      // Enforce 1-month (30 days) inactivity rule before validating any login
      db.expireInactiveArchiveIds();

      const normalizedCode = normalizeArchiveCode(parsed.data.code, parsed.data.roleHint);
      let idRecord = db.getArchiveIdByCode(normalizedCode);
      if (!idRecord) {
        idRecord = db.getArchiveIdByCode(parsed.data.code.trim().toUpperCase());
      }

      if (!idRecord || !auth.verifyPassword(parsed.data.password, idRecord.passwordHash)) {
        res.status(401).json({ error: 'Неверный ID (номер) или пароль.' });
        return;
      }

      if (parsed.data.roleHint && idRecord.role !== parsed.data.roleHint) {
        res.status(403).json({
          error: `ID ${idRecord.code} относится к разделу «${ARCHIVE_ROLE_DISPLAY[idRecord.role]}». Переключитесь на соответствующую вкладку входа.`,
        });
        return;
      }

      if (idRecord.status === 'revoked') {
        const msg =
          idRecord.revokedReason === 'inactivity_30d'
            ? `ID ${idRecord.code} автоматически забран из-за отсутствия входа более 1 месяца (30 дней). Обратитесь к учителю для получения нового или переактивированного ID.`
            : `ID ${idRecord.code} отозван. Обратитесь к учителю или администратору за новым ID.`;
        res.status(403).json({ error: msg, revokedReason: idRecord.revokedReason });
        return;
      }

      const nowIso = new Date().toISOString();
      const inputName = (parsed.data.name ?? '').trim();

      if (idRecord.status === 'available' || !idRecord.boundUserId) {
        const targetName = inputName || idRecord.boundName || '';
        if (targetName.length < 2) {
          res.status(400).json({
            error: 'Для первого входа и закрепления ID за вами введите ваше имя (от 2 символов).',
          });
          return;
        }
        if (idRecord.role === 'player' && parsed.data.consentAccepted === false) {
          res.status(400).json({
            error: 'Подтвердите согласие с политикой конфиденциальности для активации ID.',
          });
          return;
        }

        const rolePrefix =
          idRecord.role === 'admin'
            ? 'adm'
            : idRecord.role === 'curator'
              ? 'tch'
              : idRecord.role === 'historian'
                ? 'his'
                : 'std';
        const userId = `${rolePrefix}-${crypto.randomUUID()}`;
        const sessionId = `sess-${crypto.randomUUID().slice(0, 8)}`;
        const classroom = idRecord.classId ? db.getClassroomById(idRecord.classId) : null;
        const defaultGroup =
          classroom?.name ??
          (idRecord.role === 'admin'
            ? 'Администрация архива · Высшая категория'
            : idRecord.role === 'curator'
              ? 'Учитель · Куратор архива'
              : idRecord.role === 'historian'
                ? 'Историк-автор фонда'
                : 'Ученик по архивному ID');

        const newProfile: PlayerProfile = {
          id: userId,
          name: targetName,
          role: idRecord.role,
          groupLabel: defaultGroup,
          sessionToken: '',
          xp: 75,
          reputation: idRecord.role === 'admin' ? 100 : 64,
          unlockedEpochs: ['antiquity', 'medieval', 'age_of_discovery', 'twentieth_century'],
          currentSessionId: sessionId,
          completedSceneIds: [],
          solvedQuestIds: [],
          openedArtifactIds: [],
          correctDecisions: 0,
          totalDecisions: 0,
          email: null,
          classId: idRecord.classId ?? null,
          achievements: [],
          isRegistered: true,
          archiveIdCode: idRecord.code,
          archiveIdNumber: idRecord.idNumber,
        };

        db.upsertProfile(newProfile);
        db.claimArchiveId(idRecord.id, userId, targetName, nowIso);
        const saved = db.getProfile(userId)!;
        db.recordFunnelEvent({ userId, eventType: 'session_started' });
        const token = auth.signSessionToken(userId, sessionId);
        auth.setSessionCookie(req, res, token);

        res.status(201).json({
          profile: saved,
          sessionToken: token,
          isFirstClaim: true,
          progressByQuest: {},
        });
        return;
      }

      // Already bound active ID: verify name binding if student typed a name
      if (!doesInputNameMatchBoundId(inputName, idRecord.boundNameKey)) {
        res.status(403).json({
          error: `ID ${idRecord.code} уже закреплён за другим именем (${idRecord.boundName}). Получите собственный ID у учителя.`,
        });
        return;
      }

      const existingProfile = db.getProfile(idRecord.boundUserId);
      if (!existingProfile) {
        res
          .status(404)
          .json({ error: 'Связанный профиль не найден. Обратитесь к администратору.' });
        return;
      }

      db.touchArchiveIdLogin(idRecord.id, nowIso);
      const refreshed = db.getProfile(existingProfile.id)!;
      db.upsertProfile(refreshed);
      db.recordFunnelEvent({ userId: refreshed.id, eventType: 'return_visit' });

      const token = auth.signSessionToken(refreshed.id, refreshed.currentSessionId);
      auth.setSessionCookie(req, res, token);
      res.json({
        profile: refreshed,
        sessionToken: token,
        isFirstClaim: false,
        progressByQuest: buildProgressMapForUser(refreshed.id),
      });
    }
  );

  // 1i. Role-Scoped Archival ID Management (Teacher issues Student IDs; Admin issues ALL roles)
  app.get(
    '/api/archive-ids',
    auth.requireAuth,
    auth.requireRole('curator', 'admin'),
    (req: AuthenticatedRequest, res) => {
      db.expireInactiveArchiveIds();
      const caller = req.authProfile!;
      if (caller.role === 'admin') {
        res.json({
          ids: db.listArchiveIds(),
          inactivityDaysLimit: ARCHIVE_ID_INACTIVITY_DAYS,
        });
        return;
      }

      const ownedClassIds = db.listClassroomsForOwner(caller.id).map((c) => c.id);
      const studentIds = db
        .listArchiveIds({
          role: 'player',
          issuedByUserId: caller.id,
          classIds: ownedClassIds,
        })
        .filter((item) => item.role === 'player');

      res.json({
        ids: studentIds,
        inactivityDaysLimit: ARCHIVE_ID_INACTIVITY_DAYS,
      });
    }
  );

  app.post(
    '/api/archive-ids/issue',
    auth.csrfGuard,
    auth.requireAuth,
    auth.requireRole('curator', 'admin'),
    (req: AuthenticatedRequest, res) => {
      const parsed = issueArchiveIdsSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Проверьте параметры выпуска ID.',
        });
        return;
      }

      const caller = req.authProfile!;
      const {
        role: targetRole,
        count,
        classId: requestedClassId,
        password,
        boundName,
      } = parsed.data;

      if (caller.role !== 'admin' && targetRole !== 'player') {
        res.status(403).json({
          error:
            'Выдавать служебные ID учителей, историков и администраторов может только Администратор высшей категории.',
        });
        return;
      }

      let resolvedClassId: string | null = requestedClassId ?? null;
      if (targetRole === 'player') {
        if (resolvedClassId) {
          const cls = db.getClassroomById(resolvedClassId);
          if (!cls) {
            res.status(404).json({ error: 'Выбранный класс не найден.' });
            return;
          }
          if (caller.role !== 'admin' && cls.ownerUserId !== caller.id) {
            res.status(403).json({ error: 'Вы можете выдавать ID только для своих классов.' });
            return;
          }
        } else if (caller.role === 'curator') {
          const owned = db.listClassroomsForOwner(caller.id);
          resolvedClassId = owned[0]?.id ?? null;
        }
      } else {
        resolvedClassId = null;
      }

      const issued: Array<{
        record: ReturnType<typeof db.createArchiveId>;
        initialPassword: string;
      }> = [];
      let nextNum = db.getNextArchiveIdNumber(targetRole);

      for (let i = 0; i < count; i += 1) {
        let code = formatArchiveIdCode(targetRole, nextNum);
        while (db.getArchiveIdByCode(code)) {
          nextNum += 1;
          code = formatArchiveIdCode(targetRole, nextNum);
        }
        const initialPassword = password || generateReadableIdPassword(targetRole);
        const created = db.createArchiveId({
          id: `aid-${crypto.randomUUID().slice(0, 10)}`,
          code,
          idNumber: nextNum,
          role: targetRole,
          passwordHash: auth.hashPassword(initialPassword),
          classId: resolvedClassId,
          issuedByUserId: caller.id,
          issuedByName: caller.name,
          boundName: count === 1 && boundName ? boundName : null,
          status: 'available',
        });
        issued.push({ record: created, initialPassword });
        nextNum += 1;
      }

      res.status(201).json({ issued });
    }
  );

  app.post(
    '/api/archive-ids/:id/reissue',
    auth.csrfGuard,
    auth.requireAuth,
    auth.requireRole('curator', 'admin'),
    (req: AuthenticatedRequest, res) => {
      const parsed = reissueArchiveIdSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Некорректные параметры переактивации ID.' });
        return;
      }

      const existing = db.getArchiveIdById(req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'Архивный ID не найден.' });
        return;
      }

      const caller = req.authProfile!;
      if (caller.role !== 'admin') {
        const ownedClassIds = db.listClassroomsForOwner(caller.id).map((c) => c.id);
        const ownsClass = Boolean(existing.classId && ownedClassIds.includes(existing.classId));
        if (existing.role !== 'player' || (existing.issuedByUserId !== caller.id && !ownsClass)) {
          res.status(403).json({ error: 'Нет прав для переактивации этого ID.' });
          return;
        }
      }

      const newPassword = parsed.data.password || generateReadableIdPassword(existing.role);
      const updated = db.reissueArchiveId(
        existing.id,
        auth.hashPassword(newPassword),
        parsed.data.resetBinding
      );
      res.json({ record: updated, newPassword });
    }
  );

  app.post(
    '/api/archive-ids/:id/revoke',
    auth.csrfGuard,
    auth.requireAuth,
    auth.requireRole('curator', 'admin'),
    (req: AuthenticatedRequest, res) => {
      const existing = db.getArchiveIdById(req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'Архивный ID не найден.' });
        return;
      }

      const caller = req.authProfile!;
      if (existing.boundUserId === caller.id) {
        res.status(400).json({ error: 'Нельзя отозвать собственный текущий ID.' });
        return;
      }

      if (caller.role !== 'admin') {
        const ownedClassIds = db.listClassroomsForOwner(caller.id).map((c) => c.id);
        const ownsClass = Boolean(existing.classId && ownedClassIds.includes(existing.classId));
        if (existing.role !== 'player' || (existing.issuedByUserId !== caller.id && !ownsClass)) {
          res.status(403).json({ error: 'Учитель может отзывать только ID своих учеников.' });
          return;
        }
      }

      const updated = db.revokeArchiveId(existing.id, 'manual_revoked');
      res.json({ record: updated });
    }
  );

  app.post(
    '/api/admin/archive-ids/sweep-inactive',
    auth.csrfGuard,
    auth.requireAuth,
    auth.requireRole('admin'),
    (_req, res) => {
      const result = db.expireInactiveArchiveIds();
      res.json({
        ...result,
        inactivityDaysLimit: ARCHIVE_ID_INACTIVITY_DAYS,
        ids: db.listArchiveIds(),
      });
    }
  );

  // 2. Profile Metadata Sync (strictly name & groupLabel — never xp/role/solvedQuestIds)
  app.post('/api/sync', auth.csrfGuard, auth.requireAuth, (req: AuthenticatedRequest, res) => {
    const parsed = syncProfileSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Укажите корректное имя и учебную группу.' });
      return;
    }

    const updated: PlayerProfile = {
      ...req.authProfile!,
      name: parsed.data.name,
      groupLabel: parsed.data.groupLabel,
    };
    db.upsertProfile(updated);
    res.json({ profile: db.getProfile(updated.id) ?? updated, syncedAt: new Date().toISOString() });
  });

  // 2b. Full Per-Quest Progress Sync Across Devices
  app.get('/api/progress', auth.requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({
      profile: req.authProfile!,
      progressByQuest: buildProgressMapForUser(req.authProfile!.id),
    });
  });

  // 3. Server-Verified Stage I (Map Node)
  app.post(
    '/api/quests/:questId/verify-map',
    auth.csrfGuard,
    auth.requireAuth,
    (req: AuthenticatedRequest, res) => {
      const quest = contentStore.getQuestFull(req.params.questId);
      if (!quest) {
        res.status(404).json({ error: 'Архивное дело не найдено.' });
        return;
      }

      const parsed = verifyMapSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Укажите выбранный узел карты.' });
        return;
      }

      const node = quest.mapStage.nodes.find((n) => n.id === parsed.data.nodeId);
      if (!node) {
        res.status(404).json({ error: 'Указанный узел отсутствует на этой карте.' });
        return;
      }

      const profile = req.authProfile!;
      const existing =
        db.getQuestProgress(profile.id, quest.id) ?? buildEmptyProgressRow(profile.id, quest);
      const wasSolvedBefore = existing.mapSolved;
      const nextAttempts = wasSolvedBefore ? existing.mapAttempts : existing.mapAttempts + 1;
      const mapEval = evaluateMapDecision({
        quest,
        nodeId: parsed.data.nodeId,
        attemptNumber: nextAttempts,
        wasSolvedBefore,
      });
      if (!mapEval) {
        res.status(404).json({ error: 'Указанный узел отсутствует на этой карте.' });
        return;
      }

      const updatedRow: StoredQuestProgressRow = {
        ...existing,
        selectedMapNode: parsed.data.nodeId,
        mapSolved: wasSolvedBefore || mapEval.correct,
        mapAttempts: nextAttempts,
        updatedAt: new Date().toISOString(),
      };
      db.upsertQuestProgress(updatedRow);

      let updatedProfile = profile;

      if (!wasSolvedBefore) {
        db.recordFunnelEvent({
          userId: profile.id,
          questId: quest.id,
          stage: 'map',
          eventType: 'stage_attempt',
          isCorrect: mapEval.correct,
        });
        db.incrementAnalytics('totalDecisions', 1);

        if (mapEval.correct) {
          db.incrementAnalytics('correctDecisions', 1);
          updatedProfile = refreshProfileAchievements({
            ...profile,
            xp: profile.xp + mapEval.xpAwarded,
            reputation: Math.min(100, profile.reputation + 2),
            totalDecisions: profile.totalDecisions + 1,
            correctDecisions: profile.correctDecisions + 1,
          });
        } else {
          updatedProfile = refreshProfileAchievements({
            ...profile,
            totalDecisions: profile.totalDecisions + 1,
          });
        }
        db.upsertProfile(updatedProfile);
      }

      res.json({
        correct: mapEval.correct,
        xpAwarded: mapEval.xpAwarded,
        attempts: nextAttempts,
        feedback: mapEval.feedback,
        explanation: mapEval.explanation,
        sourceTitle: quest.sourceTitle,
        sourceUrl: quest.sourceUrl,
        progress: hydrateQuestProgressRecord(updatedRow, quest),
        profile: db.getProfile(profile.id) ?? updatedProfile,
      });
    }
  );

  // 3b. Server-Verified Stage II (Fact & Cause Matching)
  app.post(
    '/api/quests/:questId/verify-facts',
    auth.csrfGuard,
    auth.requireAuth,
    (req: AuthenticatedRequest, res) => {
      const quest = contentStore.getQuestFull(req.params.questId);
      if (!quest) {
        res.status(404).json({ error: 'Архивное дело не найдено.' });
        return;
      }

      const parsed = verifyFactsSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Переданы некорректные связи фактов.' });
        return;
      }

      const profile = req.authProfile!;
      const existing =
        db.getQuestProgress(profile.id, quest.id) ?? buildEmptyProgressRow(profile.id, quest);
      const alreadyAllSolved = existing.verifiedFactIds.length === quest.factStage.facts.length;
      const submittedLinks = parsed.data.factLinks;

      if (Object.keys(submittedLinks).length < quest.factStage.facts.length) {
        res.status(400).json({ error: 'Соедините все три события с причинами перед проверкой.' });
        return;
      }

      const nextAttempts = alreadyAllSolved ? existing.factAttempts : existing.factAttempts + 1;
      const factEval = evaluateFactLinks({
        quest,
        submittedLinks,
        attemptNumber: nextAttempts,
        alreadyAllSolved,
      });

      const updatedRow: StoredQuestProgressRow = {
        ...existing,
        verifiedFactIds: factEval.matchedIds,
        factLinks: factEval.cleanedLinks,
        factAttempts: nextAttempts,
        updatedAt: new Date().toISOString(),
      };
      db.upsertQuestProgress(updatedRow);

      let updatedProfile = profile;

      if (!alreadyAllSolved) {
        db.recordFunnelEvent({
          userId: profile.id,
          questId: quest.id,
          stage: 'facts',
          eventType: 'stage_attempt',
          isCorrect: factEval.allCorrect,
        });
        db.incrementAnalytics('totalDecisions', 1);

        if (factEval.allCorrect) {
          db.incrementAnalytics('correctDecisions', 1);
          updatedProfile = refreshProfileAchievements({
            ...profile,
            xp: profile.xp + factEval.xpAwarded,
            reputation: Math.min(100, profile.reputation + 3),
            totalDecisions: profile.totalDecisions + 1,
            correctDecisions: profile.correctDecisions + 1,
          });
        } else {
          updatedProfile = refreshProfileAchievements({
            ...profile,
            totalDecisions: profile.totalDecisions + 1,
          });
        }
        db.upsertProfile(updatedProfile);
      }

      const insights = factEval.matchedIds
        .map((fid) => quest.factStage.solutions.find((s) => s.factId === fid))
        .filter((s): s is NonNullable<typeof s> => Boolean(s));

      res.json({
        allCorrect: factEval.allCorrect,
        newlyVerifiedIds: factEval.matchedIds,
        verifiedFactIds: factEval.matchedIds,
        wrongFactTitles: factEval.wrongFactTitles,
        xpAwarded: factEval.xpAwarded,
        attempts: nextAttempts,
        feedback: factEval.feedback,
        explanations: factEval.explanations,
        insights,
        sourceTitle: quest.sourceTitle,
        sourceUrl: quest.sourceUrl,
        progress: hydrateQuestProgressRecord(updatedRow, quest),
        profile: db.getProfile(profile.id) ?? updatedProfile,
      });
    }
  );

  // 3c. Server-Generated Margin Hint (zero answers exposed in client bundle)
  app.post(
    '/api/quests/:questId/hint',
    auth.csrfGuard,
    auth.requireAuth,
    (req: AuthenticatedRequest, res) => {
      const parsed = hintRequestSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Укажите этап для подсказки.' });
        return;
      }

      const progress = db.getQuestProgress(req.authProfile!.id, req.params.questId);
      const hint = contentStore.buildServerMarginHint({
        questId: req.params.questId,
        stage: parsed.data.stage,
        selectedMapNode: parsed.data.selectedMapNode ?? progress?.selectedMapNode,
        verifiedFactIds: parsed.data.verifiedFactIds ?? progress?.verifiedFactIds,
        timelineOrder: parsed.data.timelineOrder ?? progress?.timelineOrder,
      });

      if (!hint) {
        res.status(404).json({ error: 'Подсказка для данного этапа не найдена.' });
        return;
      }
      res.json({ hint });
    }
  );

  // 4. Public Scene Fetch (strips answer keys: isOptimal, outcomeNarrative, factCard)
  app.get('/api/quests/:questId/scenes', (req: AuthenticatedRequest, res) => {
    const viewer = auth.resolveOptionalAuth(req);
    const { questId } = req.params;
    const rawScenes = getAccessibleScenesForQuest(questId, viewer);
    if (!rawScenes) {
      res.status(404).json({ error: 'Сцены для указанного дела не найдены.' });
      return;
    }

    const publicScenes = contentStore.toPublicSceneNodes(
      rawScenes,
      viewer?.completedSceneIds ?? []
    );
    res.json({ questId, scenes: publicScenes });
  });

  // 4b. Evaluate Scene Choice (authenticated, server-authoritative XP & anti-cheat)
  app.post(
    '/api/scenes/evaluate',
    auth.csrfGuard,
    auth.requireAuth,
    (req: AuthenticatedRequest, res) => {
      const parsed = evaluateSceneSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Не переданы корректные questId, nodeId или choiceId.' });
        return;
      }

      const profile = req.authProfile!;
      const { questId, nodeId, choiceId } = parsed.data;
      const scenes = getAccessibleScenesForQuest(questId, profile);
      const node = scenes?.find((n) => n.nodeId === nodeId);
      if (!node) {
        res.status(404).json({ error: 'Узел сцены не найден в архиве.' });
        return;
      }

      const choice = node.choices.find((c) => c.choiceId === choiceId);
      if (!choice) {
        res.status(404).json({ error: 'Вариант решения не найден.' });
        return;
      }

      const alreadyCompleted = profile.completedSceneIds.includes(node.nodeId);
      const xpAwarded = alreadyCompleted ? 0 : choice.xpReward;
      const reputationDelta = alreadyCompleted ? 0 : choice.reputationDelta;

      const updatedProfile = refreshProfileAchievements({
        ...profile,
        xp: profile.xp + xpAwarded,
        reputation: Math.max(0, Math.min(100, profile.reputation + reputationDelta)),
        completedSceneIds: alreadyCompleted
          ? profile.completedSceneIds
          : [...profile.completedSceneIds, node.nodeId],
        totalDecisions: alreadyCompleted ? profile.totalDecisions : profile.totalDecisions + 1,
        correctDecisions: alreadyCompleted
          ? profile.correctDecisions
          : profile.correctDecisions + (choice.isOptimal ? 1 : 0),
      });

      db.upsertProfile(updatedProfile);

      if (!alreadyCompleted) {
        db.incrementAnalytics('scenesSolved', 1);
        db.incrementAnalytics('totalDecisions', 1);
        if (choice.isOptimal) {
          db.incrementAnalytics('correctDecisions', 1);
        }
        db.recordFunnelEvent({
          userId: profile.id,
          questId,
          stage: 'scenes',
          eventType: 'stage_attempt',
          isCorrect: choice.isOptimal,
        });
      }

      const quest = contentStore.getQuestFull(questId);

      res.json({
        nodeId: node.nodeId,
        choiceId: choice.choiceId,
        isOptimal: choice.isOptimal,
        xpAwarded,
        reputationDelta,
        outcomeNarrative: choice.outcomeNarrative,
        nextNodeId: choice.nextNodeId,
        factCard: node.factCard,
        profile: db.getProfile(profile.id) ?? updatedProfile,
        alreadyCompleted,
        sourceUrl: quest?.sourceUrl,
        sourceTitle: quest?.sourceTitle,
        source: 'server',
      });
    }
  );

  // 4c. Server-Verified Timeline Sealing (Diminishing XP + Year Reveal + Achievements)
  app.post(
    '/api/quests/:questId/seal-timeline',
    auth.csrfGuard,
    auth.requireAuth,
    (req: AuthenticatedRequest, res) => {
      const { questId } = req.params;
      const quest = contentStore.getQuestFull(questId);
      if (!quest) {
        res.status(404).json({ error: 'Архивное дело не найдено.' });
        return;
      }

      const parsed = sealTimelineSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Передана некорректная последовательность вех.' });
        return;
      }

      const profile = req.authProfile!;
      const existing =
        db.getQuestProgress(profile.id, quest.id) ?? buildEmptyProgressRow(profile.id, quest);
      const alreadySealed = profile.solvedQuestIds.includes(questId) || existing.timelineSolved;
      const submitted = parsed.data.timelineOrder;
      const nextAttempts = alreadySealed
        ? existing.timelineAttempts
        : existing.timelineAttempts + 1;

      const timelineEval = evaluateTimelineOrder({
        quest,
        submittedOrder: submitted,
        attemptNumber: nextAttempts,
        alreadySealed,
      });

      if (!timelineEval.isExact) {
        db.upsertQuestProgress({
          ...existing,
          timelineOrder: submitted,
          timelineAttempts: nextAttempts,
          updatedAt: new Date().toISOString(),
        });

        db.incrementAnalytics('totalDecisions', 1);
        db.recordFunnelEvent({
          userId: profile.id,
          questId,
          stage: 'timeline',
          eventType: 'stage_attempt',
          isCorrect: false,
        });
        const updatedFailProfile = refreshProfileAchievements({
          ...profile,
          totalDecisions: profile.totalDecisions + 1,
        });
        db.upsertProfile(updatedFailProfile);

        res.status(422).json({
          verified: false,
          correctPositions: timelineEval.correctPositions,
          total: timelineEval.total,
          xpAwarded: 0,
          attempts: nextAttempts,
          error: `На своём месте событий: ${timelineEval.correctPositions} из ${timelineEval.total}. ${timelineEval.explanation}`,
          explanation: timelineEval.explanation,
          sourceTitle: quest.sourceTitle,
          sourceUrl: quest.sourceUrl,
          profile: db.getProfile(profile.id) ?? updatedFailProfile,
        });
        return;
      }

      const updatedRow: StoredQuestProgressRow = {
        ...existing,
        timelineSolved: true,
        timelineOrder: timelineEval.expectedOrder,
        timelineAttempts: nextAttempts,
        updatedAt: new Date().toISOString(),
      };
      db.upsertQuestProgress(updatedRow);

      const xpAwarded = timelineEval.xpAwarded;
      let updatedProfile = profile;

      if (!alreadySealed) {
        updatedProfile = refreshProfileAchievements({
          ...profile,
          xp: profile.xp + xpAwarded,
          reputation: Math.min(100, profile.reputation + 4),
          solvedQuestIds: profile.solvedQuestIds.includes(questId)
            ? profile.solvedQuestIds
            : [...profile.solvedQuestIds, questId],
          totalDecisions: profile.totalDecisions + 1,
          correctDecisions: profile.correctDecisions + 1,
        });
        db.upsertProfile(updatedProfile);
        db.incrementAnalytics('questsSealed', 1);
        db.incrementAnalytics('totalDecisions', 1);
        db.incrementAnalytics('correctDecisions', 1);
        db.recordFunnelEvent({
          userId: profile.id,
          questId,
          stage: 'timeline',
          eventType: 'stage_attempt',
          isCorrect: true,
        });
        db.recordFunnelEvent({
          userId: profile.id,
          questId,
          eventType: 'quest_completed',
        });
      }

      const revealedMilestoneYears = Object.fromEntries(
        quest.timelineStage.milestones.map((m) => [m.id, m.yearLabel])
      );

      res.json({
        verified: true,
        alreadySealed,
        xpAwarded,
        attempts: nextAttempts,
        restoredTruth: quest.restoredTruth,
        revealedMilestoneYears,
        sourceTitle: quest.sourceTitle,
        sourceUrl: quest.sourceUrl,
        progress: hydrateQuestProgressRecord(updatedRow, quest),
        profile: db.getProfile(profile.id) ?? updatedProfile,
      });
    }
  );

  // 5. Classrooms & Teacher Dashboard
  app.post('/api/classes', auth.csrfGuard, auth.requireAuth, (req: AuthenticatedRequest, res) => {
    const parsed = createClassSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Укажите название класса (от 2 до 80 символов).' });
      return;
    }

    const profile = req.authProfile!;
    if (!profile.isRegistered && profile.role === 'player') {
      res.status(403).json({
        error:
          'Зарегистрируйтесь по email как учитель или подтвердите роль куратора в кабинете, чтобы создать класс.',
      });
      return;
    }

    const classId = `cls-${crypto.randomUUID().slice(0, 8)}`;
    const inviteCode = generateInviteCode();
    const classroom = db.createClassroom(classId, parsed.data.name, inviteCode, profile.id);

    const updatedProfile: PlayerProfile = {
      ...profile,
      role: profile.role === 'admin' ? 'admin' : 'curator',
      classId: profile.classId ?? classroom.id,
      groupLabel: classroom.name,
    };
    db.upsertProfile(updatedProfile);

    res.status(201).json({
      classroom,
      profile: db.getProfile(profile.id) ?? updatedProfile,
    });
  });

  app.get('/api/classes/mine', auth.requireAuth, (req: AuthenticatedRequest, res) => {
    const profile = req.authProfile!;
    const ownedClasses = db.listClassroomsForOwner(profile.id);
    const joinedClass = profile.classId ? db.getClassroomById(profile.classId) : null;
    res.json({ ownedClasses, joinedClass });
  });

  app.post(
    '/api/classes/join',
    auth.csrfGuard,
    auth.requireAuth,
    (req: AuthenticatedRequest, res) => {
      const parsed = joinClassSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Введите корректный инвайт-код класса.' });
        return;
      }

      const classroom = db.getClassroomByInviteCode(parsed.data.inviteCode);
      if (!classroom) {
        res.status(404).json({ error: 'Класс с таким инвайт-кодом не найден.' });
        return;
      }

      const updatedProfile: PlayerProfile = {
        ...req.authProfile!,
        classId: classroom.id,
        groupLabel: classroom.name,
      };
      db.upsertProfile(updatedProfile);
      res.json({
        classroom,
        profile: db.getProfile(updatedProfile.id) ?? updatedProfile,
      });
    }
  );

  app.get(
    '/api/classes/:classId/progress',
    auth.requireAuth,
    auth.requireRole('curator', 'admin'),
    (req: AuthenticatedRequest, res) => {
      const classroom = db.getClassroomById(req.params.classId);
      if (!classroom) {
        res.status(404).json({ error: 'Класс не найден.' });
        return;
      }
      if (req.authProfile!.role !== 'admin' && classroom.ownerUserId !== req.authProfile!.id) {
        res
          .status(403)
          .json({ error: 'Доступ к журналу прогресса есть только у учителя этого класса.' });
        return;
      }

      const report = db.getClassStudentProgress(classroom.id, contentStore.getAllQuestsFull());
      res.json({
        classroom,
        ...report,
      });
    }
  );

  app.get(
    '/api/classes/:classId/export.csv',
    auth.requireAuth,
    auth.requireRole('curator', 'admin'),
    (req: AuthenticatedRequest, res) => {
      const classroom = db.getClassroomById(req.params.classId);
      if (!classroom) {
        res.status(404).json({ error: 'Класс не найден.' });
        return;
      }
      if (req.authProfile!.role !== 'admin' && classroom.ownerUserId !== req.authProfile!.id) {
        res.status(403).json({ error: 'Экспорт доступен только владельцу класса.' });
        return;
      }

      const { students } = db.getClassStudentProgress(
        classroom.id,
        contentStore.getAllQuestsFull()
      );
      const header = [
        'Ученик',
        'Класс',
        'Закрыто дел',
        'Сцен пройдено',
        'Точность (%)',
        'XP',
        'Репутация',
        'Последняя активность',
      ];
      const lines = [
        header.map(escapeCsvCell).join(';'),
        ...students.map((s) =>
          [
            s.name,
            classroom.name,
            s.solvedCount,
            s.completedScenesCount,
            s.accuracyPct,
            s.xp,
            s.reputation,
            s.lastActiveAt,
          ]
            .map(escapeCsvCell)
            .join(';')
        ),
      ];

      const csvBody = '\uFEFF' + lines.join('\r\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="chronoquest-${classroom.inviteCode.toLowerCase()}.csv"`
      );
      res.send(csvBody);
    }
  );

  // 5b. Curator Class-Scoped Leaderboard & Funnel Analytics
  app.get(
    '/api/curator/leaderboard',
    auth.requireAuth,
    auth.requireRole('curator', 'admin'),
    (req: AuthenticatedRequest, res) => {
      const currentProfile = req.authProfile!;
      const owned = db.listClassroomsForOwner(currentProfile.id);
      const targetClassId = currentProfile.classId ?? owned[0]?.id ?? null;

      let entries: ClassLeaderboardEntry[];
      if (targetClassId) {
        entries = db.listClassLeaderboard(targetClassId).map((e) => ({
          ...e,
          isCurrentUser: e.id === currentProfile.id,
        }));
      } else {
        const accuracyPct =
          currentProfile.totalDecisions > 0
            ? Math.round((currentProfile.correctDecisions / currentProfile.totalDecisions) * 100)
            : 100;
        entries = [
          {
            id: currentProfile.id,
            name: `${currentProfile.name} (Вы)`,
            groupLabel: currentProfile.groupLabel,
            xp: currentProfile.xp,
            reputation: currentProfile.reputation,
            solvedCount: currentProfile.solvedQuestIds.length,
            accuracyPct,
            isCurrentUser: true,
          },
        ];
      }

      const counters = db.getAnalyticsCounters();
      const funnel = db.getFunnelAnalytics(contentStore.getAllQuestsFull());
      const questsCount = Math.max(1, contentStore.getPublicQuests().length);

      const summary: AnalyticsSummary = {
        totalScenesSolved: counters.scenesSolved,
        totalArtifactsOpened: counters.artifactsOpened,
        totalQuestsSealed: counters.questsSealed,
        avgAccuracyPct:
          counters.totalDecisions > 0
            ? Math.round((counters.correctDecisions / counters.totalDecisions) * 100)
            : 0,
        completionRatePct: Math.min(
          100,
          Math.round((currentProfile.solvedQuestIds.length / questsCount) * 100)
        ),
        funnel,
      };

      res.json({ entries, analytics: summary });
    }
  );

  // 5c. Curator / Admin Moderation of Authored Scenarios
  app.post(
    '/api/curator/scenarios/:id/moderate',
    auth.csrfGuard,
    auth.requireAuth,
    auth.requireRole('curator', 'admin'),
    (req: AuthenticatedRequest, res) => {
      const parsed = moderateScenarioSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res
          .status(400)
          .json({ error: 'Укажите допустимый статус модерации: approved или rejected.' });
        return;
      }

      const updated = db.updateScenarioModeration(
        req.params.id,
        parsed.data.status,
        req.authProfile!.name,
        parsed.data.moderatorNote
      );
      if (!updated) {
        res.status(404).json({ error: 'Сценарий не найден.' });
        return;
      }

      res.json({ scenario: updated });
    }
  );

  // 6. Authored Scenarios Repository & Historian Graph Authoring
  app.get('/api/author/scenarios', (req: AuthenticatedRequest, res) => {
    const viewer = auth.resolveOptionalAuth(req);
    const scenarios = db.listAuthoredScenarios(
      viewer ? { userId: viewer.id, role: viewer.role } : null
    );
    res.json({ scenarios });
  });

  app.post(
    '/api/author/scenarios/verify',
    auth.csrfGuard,
    auth.requireAuth,
    auth.requireRole('historian', 'curator', 'admin'),
    (req, res) => {
      const verification = checkScenarioCompleteness(
        (req.body ?? {}) as Partial<AuthoredScenarioRecord>
      );
      res.json(verification);
    }
  );

  app.post(
    '/api/author/scenarios',
    auth.csrfGuard,
    auth.requireAuth,
    auth.requireRole('historian', 'curator', 'admin'),
    (req: AuthenticatedRequest, res) => {
      const parsed = authoredScenarioInputSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        const verification = checkScenarioCompleteness(
          (req.body ?? {}) as Partial<AuthoredScenarioRecord>
        );
        res.status(422).json(verification);
        return;
      }

      const data = parsed.data;
      const verification = checkScenarioCompleteness(data as Partial<AuthoredScenarioRecord>);
      if (!verification.verified) {
        res.status(422).json(verification);
        return;
      }

      const id = `author-${crypto.randomUUID().slice(0, 8)}`;
      const normalizedNodes: SceneNode[] = data.nodes.map((n, idx) => ({
        ...n,
        nodeId: n.nodeId && n.nodeId.trim() ? n.nodeId.trim() : `${id}-node-${idx + 1}`,
        questId: id,
        stepIndex: idx + 1,
      }));

      const isCuratorOrAdmin =
        req.authProfile!.role === 'curator' || req.authProfile!.role === 'admin';
      const record: AuthoredScenarioRecord = {
        id,
        title: data.title,
        epochId: data.epochId,
        epochLabel: data.epochLabel || EPOCH_LABELS[data.epochId],
        dateSpan: data.dateSpan,
        coordinates: data.coordinates,
        region: data.region || 'Исторический архив',
        summary: data.summary || '',
        historicalMyth: data.historicalMyth || '',
        sourceProvenance: data.sourceProvenance,
        authorUserId: req.authProfile!.id,
        authorName: req.authProfile!.name,
        completenessChecked: true,
        verifiedByArchive: isCuratorOrAdmin,
        moderationStatus: isCuratorOrAdmin ? 'approved' : 'pending',
        moderatedBy: isCuratorOrAdmin ? req.authProfile!.name : null,
        moderatorNote: null,
        createdAt: new Date().toISOString(),
        nodes: normalizedNodes,
      };

      db.insertAuthoredScenario(record);
      res.status(201).json({ scenario: record, verification });
    }
  );

  // 7. Analytics Telemetry
  app.post(
    '/api/telemetry/event',
    auth.csrfGuard,
    auth.requireAuth,
    (req: AuthenticatedRequest, res) => {
      const parsed = telemetryEventSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Недопустимый тип события аналитики.' });
        return;
      }
      if (parsed.data.type === 'artifact_opened') {
        db.incrementAnalytics('artifactsOpened', 1);
      } else if (parsed.data.type === 'quest_started') {
        db.recordFunnelEvent({
          userId: req.authProfile!.id,
          questId: parsed.data.questId ?? null,
          eventType: 'quest_started',
        });
      }
      res.json({ ok: true });
    }
  );

  // 8. Feedback & Fact Error Reports
  app.post('/api/feedback', auth.csrfGuard, (req: AuthenticatedRequest, res) => {
    const parsed = feedbackCreateSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Опишите проблему или отзыв (минимум 6 символов).' });
      return;
    }

    const viewer = auth.resolveOptionalAuth(req);
    const report = db.createFeedbackReport({
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      userId: viewer?.id ?? null,
      userName: viewer?.name ?? 'Гость архива',
      questId: parsed.data.questId ?? null,
      reportType: parsed.data.reportType,
      message: parsed.data.message,
    });

    res.status(201).json({ report });
  });

  // 9. Admin Panel Endpoints (Users, Classes, Feedback, Errors, Backups, Content Reload)
  app.get('/api/admin/overview', auth.requireAuth, auth.requireRole('admin'), (_req, res) => {
    res.json({
      users: db.listAllUsersSummary(),
      classes: db.listAllClassrooms(),
      reports: db.listFeedbackReports(),
      errors: db.listServerErrors(40),
      backups: db.listBackups(),
      funnel: db.getFunnelAnalytics(contentStore.getAllQuestsFull()),
    });
  });

  app.post(
    '/api/admin/reports/:id/resolve',
    auth.csrfGuard,
    auth.requireAuth,
    auth.requireRole('admin'),
    (req, res) => {
      const parsed = feedbackResolveSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Укажите статус open или resolved.' });
        return;
      }

      const updated = db.resolveFeedbackReport(
        req.params.id,
        parsed.data.status,
        parsed.data.adminNote
      );
      if (!updated) {
        res.status(404).json({ error: 'Обращение не найдено.' });
        return;
      }
      res.json({ report: updated });
    }
  );

  app.post(
    '/api/admin/backup',
    auth.csrfGuard,
    auth.requireAuth,
    auth.requireRole('admin'),
    (_req, res) => {
      const backup = db.createBackup();
      res.status(201).json({ backup, backups: db.listBackups() });
    }
  );

  app.post(
    '/api/admin/reload-content',
    auth.csrfGuard,
    auth.requireAuth,
    auth.requireRole('admin'),
    (_req, res) => {
      const stats = contentStore.reloadContent();
      res.json({ ok: true, ...stats });
    }
  );

  app.get('/docs/QA_Report_ChronoQuest_v1.0.0.docx', (_req, res) => {
    const filePath = path.resolve(process.cwd(), 'docs', 'QA_Report_ChronoQuest_v1.0.0.docx');
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Отчёт ещё не сформирован.' });
      return;
    }
    res.download(filePath, 'QA_Report_ChronoQuest_v1.0.0.docx');
  });

  // Global Express error handler -> SQLite server_errors + optional webhook alert
  app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
    db.recordServerError(req.originalUrl, req.method, err.message, err.stack);
    sendErrorWebhook(req.originalUrl, req.method, err.message);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Внутренняя ошибка архива. Инцидент записан в журнал.' });
    }
  });

  return { app, db };
}
