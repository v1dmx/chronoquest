import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { QuestCaseFull } from '../src/data/quests.ts';
import type {
  ArchiveIdRecord,
  ArchiveIdStatus,
  AuthoredScenarioRecord,
  BackupFileInfo,
  ClassErrorHotspot,
  ClassLeaderboardEntry,
  ClassroomRecord,
  ClassStudentProgress,
  FeedbackReportRecord,
  FeedbackReportType,
  FunnelAnalytics,
  PlayerProfile,
  ScenarioModerationStatus,
  ServerErrorRecord,
  UserRole,
} from '../src/types/umlDomain.ts';

export const ARCHIVE_ID_INACTIVITY_DAYS = 30;
export const ARCHIVE_ID_INACTIVITY_MS = ARCHIVE_ID_INACTIVITY_DAYS * 24 * 60 * 60 * 1000;

export interface StoredArchiveIdFull extends ArchiveIdRecord {
  passwordHash: string;
  boundNameKey: string | null;
}

export interface AuthUserRecord {
  userId: string;
  email: string | null;
  passwordHash: string;
  studentNameKey: string | null;
  classId: string | null;
  resetCodeHash: string | null;
  resetExpiresAt: string | null;
  consentAcceptedAt: string;
  createdAt: string;
}

export interface StoredQuestProgressRow {
  userId: string;
  questId: string;
  mapSolved: boolean;
  selectedMapNode: string | null;
  mapAttempts: number;
  verifiedFactIds: string[];
  factLinks: Record<string, string>;
  factAttempts: number;
  timelineSolved: boolean;
  timelineOrder: string[];
  timelineAttempts: number;
  updatedAt: string;
}

export interface ArchiveDatabase {
  sqlite: DatabaseSync;
  getProfile: (userId: string) => PlayerProfile | null;
  upsertProfile: (profile: PlayerProfile) => void;
  deleteUserAccount: (userId: string) => void;
  createAuthUser: (record: AuthUserRecord) => void;
  getAuthUserByEmail: (email: string) => AuthUserRecord | null;
  getAuthUserByUserId: (userId: string) => AuthUserRecord | null;
  getAuthUserByClassAndName: (classId: string, nameKey: string) => AuthUserRecord | null;
  updateAuthPassword: (userId: string, passwordHash: string) => void;
  setPasswordResetCode: (userId: string, resetCodeHash: string, expiresAt: string) => void;
  createClassroom: (
    id: string,
    name: string,
    inviteCode: string,
    ownerUserId: string
  ) => ClassroomRecord;
  getClassroomById: (classId: string) => ClassroomRecord | null;
  getClassroomByInviteCode: (inviteCode: string) => ClassroomRecord | null;
  listClassroomsForOwner: (ownerUserId: string) => ClassroomRecord[];
  listAllClassrooms: () => ClassroomRecord[];
  listClassLeaderboard: (classId: string) => ClassLeaderboardEntry[];
  getClassStudentProgress: (
    classId: string,
    quests: QuestCaseFull[]
  ) => {
    students: ClassStudentProgress[];
    errorHotspots: ClassErrorHotspot[];
  };
  getQuestProgress: (userId: string, questId: string) => StoredQuestProgressRow | null;
  listQuestProgressForUser: (userId: string) => StoredQuestProgressRow[];
  upsertQuestProgress: (row: StoredQuestProgressRow) => void;
  listAuthoredScenarios: (
    viewer?: { userId: string; role: UserRole } | null
  ) => AuthoredScenarioRecord[];
  getAuthoredScenario: (id: string) => AuthoredScenarioRecord | null;
  insertAuthoredScenario: (record: AuthoredScenarioRecord) => void;
  updateScenarioModeration: (
    id: string,
    status: ScenarioModerationStatus,
    moderatorName: string,
    moderatorNote?: string
  ) => AuthoredScenarioRecord | null;
  listLeaderboardPeers: () => ClassLeaderboardEntry[];
  getAnalyticsCounters: () => {
    scenesSolved: number;
    artifactsOpened: number;
    questsSealed: number;
    totalDecisions: number;
    correctDecisions: number;
  };
  incrementAnalytics: (
    key:
      'scenesSolved' | 'artifactsOpened' | 'questsSealed' | 'totalDecisions' | 'correctDecisions',
    delta?: number
  ) => void;
  recordFunnelEvent: (params: {
    userId?: string | null;
    questId?: string | null;
    stage?: string | null;
    eventType:
      'session_started' | 'return_visit' | 'quest_started' | 'stage_attempt' | 'quest_completed';
    isCorrect?: boolean | null;
  }) => void;
  getFunnelAnalytics: (quests: QuestCaseFull[]) => FunnelAnalytics;
  createFeedbackReport: (params: {
    id: string;
    userId: string | null;
    userName: string;
    questId: string | null;
    reportType: FeedbackReportType;
    message: string;
  }) => FeedbackReportRecord;
  listFeedbackReports: () => FeedbackReportRecord[];
  resolveFeedbackReport: (
    id: string,
    status: 'open' | 'resolved',
    adminNote?: string
  ) => FeedbackReportRecord | null;
  recordServerError: (
    route: string,
    method: string,
    message: string,
    stackPreview?: string
  ) => void;
  listServerErrors: (limit?: number) => ServerErrorRecord[];
  listAllUsersSummary: () => Array<{
    id: string;
    name: string;
    email: string | null;
    archiveIdCode: string | null;
    role: UserRole;
    className: string | null;
    xp: number;
    solvedCount: number;
    lastActiveAt: string | null;
  }>;
  hasAnyAdminArchiveId: () => boolean;
  getNextArchiveIdNumber: (role: UserRole) => number;
  createArchiveId: (params: {
    id: string;
    code: string;
    idNumber: number;
    role: UserRole;
    passwordHash: string;
    classId?: string | null;
    issuedByUserId?: string | null;
    issuedByName?: string | null;
    boundUserId?: string | null;
    boundName?: string | null;
    status?: ArchiveIdStatus;
    claimedAt?: string | null;
    lastLoginAt?: string | null;
  }) => ArchiveIdRecord;
  getArchiveIdByCode: (code: string) => StoredArchiveIdFull | null;
  getArchiveIdById: (id: string) => StoredArchiveIdFull | null;
  listArchiveIds: (filter?: {
    role?: UserRole;
    issuedByUserId?: string;
    classIds?: string[];
  }) => ArchiveIdRecord[];
  claimArchiveId: (
    id: string,
    userId: string,
    boundName: string,
    nowIso: string
  ) => ArchiveIdRecord | null;
  touchArchiveIdLogin: (id: string, nowIso: string) => void;
  revokeArchiveId: (id: string, reason: string, nowIso?: string) => ArchiveIdRecord | null;
  reissueArchiveId: (
    id: string,
    passwordHash: string,
    resetBinding: boolean
  ) => ArchiveIdRecord | null;
  expireInactiveArchiveIds: (nowMs?: number) => {
    expiredCount: number;
    expiredCodes: string[];
  };
  createBackup: () => BackupFileInfo;
  listBackups: () => BackupFileInfo[];
  getConfigValue: (key: string) => string | null;
  setConfigValueOnce: (key: string, value: string) => boolean;
  close: () => void;
}

const SEED_PEERS: ClassLeaderboardEntry[] = [
  {
    id: 'peer-1',
    name: 'Алина Соколова',
    groupLabel: '10-А · Исторический профиль',
    xp: 390,
    reputation: 96,
    solvedCount: 9,
    accuracyPct: 92,
  },
  {
    id: 'peer-2',
    name: 'Тимур Рахимов',
    groupLabel: '10-А · Исторический профиль',
    xp: 315,
    reputation: 88,
    solvedCount: 7,
    accuracyPct: 86,
  },
  {
    id: 'peer-3',
    name: 'Егор Волков',
    groupLabel: '10-Б · Исследователи',
    xp: 265,
    reputation: 82,
    solvedCount: 6,
    accuracyPct: 83,
  },
];

const SEED_SCENARIO: AuthoredScenarioRecord = {
  id: 'author-rosetta-1799',
  title: 'Розеттский камень и ключ Шампольона',
  epochId: 'antiquity',
  epochLabel: 'Античность',
  dateSpan: '196 до н.э. · 1822 г.',
  coordinates: '31.40° N, 30.41° E',
  region: 'Египет · Дельта Нила',
  summary:
    'Три параллельных текста декрета Птолемея V (иероглифы, демотика и древнегреческий) позволили расшифровать письмо Древнего Египта.',
  historicalMyth:
    'Миф утверждает, что иероглифы выражали только мистические идеи без звуков, тогда как Шампольон доказал наличие фонетических знаков.',
  sourceProvenance: 'Британский музей (EA 24); Ж.-Ф. Шампольон, «Письмо г-ну Дасье» (1822)',
  authorUserId: 'seed-curator',
  authorName: 'Архивный редактор (образец)',
  completenessChecked: true,
  verifiedByArchive: true,
  moderationStatus: 'approved',
  moderatedBy: 'Редакция фонда CQ',
  moderatorNote: null,
  createdAt: '2026-10-12T10:00:00.000Z',
  nodes: [
    {
      nodeId: 'auth-ros-1',
      questId: 'author-rosetta-1799',
      stepIndex: 1,
      locationLabel: 'Рашид (Розетта), Египет — Париж',
      dateLabel: '1822 г.',
      eventText:
        'Жан-Франсуа Шампольон сопоставляет царские картуши «Птолемей» и «Клеопатра» в греческом и египетском текстах Розеттской плиты.',
      promptQuestion: 'Какой вывод перевернул египтологию в сентябре 1822 года?',
      choices: [
        {
          choiceId: 'ros-1-a',
          label: 'Египетские иероглифы сочетают фонетические звуки и смысловые определители.',
          hintNote: 'Опирается на картуши греческих и египетских царей.',
          isOptimal: true,
          xpReward: 25,
          reputationDelta: 6,
          nextNodeId: null,
          outcomeNarrative:
            'Верно! Прочитав имена Рамсеса и Тутмоса на копиях храмовых надписей, Шампольон доказал фонетико-идеографическую природу письма.',
        },
        {
          choiceId: 'ros-1-b',
          label: 'Иероглифы служили исключительно декоративным орнаментом жрецов.',
          hintNote: 'Три языка плиты передают точный юридический указ жрецов Мемфиса.',
          isOptimal: false,
          xpReward: 10,
          reputationDelta: -2,
          nextNodeId: null,
          outcomeNarrative:
            'Плита содержала официальный двуязычный декрет в трёх системах письма — греческом, демотике и иероглифике.',
        },
      ],
      factCard: {
        eventDate: '1799 / 1822 гг. · Дешифровка Розеттского камня',
        realOutcome:
          'Наличие греческого параллельного текста и владение коптским языком позволили Шампольону открыть ключ ко всем памятникам Древнего Египта.',
        mapUrl: '/archive-media/ptolemy_map_1482.jpg',
        imageUrl: '/archive-media/oxy_papyrus.jpg',
        sourceProvenance: 'Британский музей (EA 24); Национальная библиотека Франции',
      },
    },
  ],
};

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function addColumnIfMissing(
  sqlite: DatabaseSync,
  table: string,
  column: string,
  definitionSql: string
): void {
  const cols = sqlite.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) {
    sqlite.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definitionSql};`);
  }
}

function runMigrations(sqlite: DatabaseSync): void {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRows = sqlite.prepare('SELECT version FROM schema_migrations').all() as Array<{
    version: number;
  }>;
  const applied = new Set(appliedRows.map((r) => r.version));

  const migrations: Array<{ version: number; name: string; up: () => void }> = [
    {
      version: 1,
      name: 'baseline_schema',
      up: () => {
        sqlite.exec(`
          CREATE TABLE IF NOT EXISTS profiles (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            role TEXT NOT NULL,
            group_label TEXT NOT NULL,
            xp INTEGER NOT NULL DEFAULT 75,
            reputation INTEGER NOT NULL DEFAULT 64,
            unlocked_epochs_json TEXT NOT NULL,
            current_session_id TEXT NOT NULL,
            completed_scene_ids_json TEXT NOT NULL,
            solved_quest_ids_json TEXT NOT NULL,
            opened_artifact_ids_json TEXT NOT NULL,
            correct_decisions INTEGER NOT NULL DEFAULT 0,
            total_decisions INTEGER NOT NULL DEFAULT 0,
            updated_at TEXT NOT NULL
          );

          CREATE TABLE IF NOT EXISTS authored_scenarios (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            epoch_id TEXT NOT NULL,
            epoch_label TEXT NOT NULL,
            date_span TEXT NOT NULL,
            coordinates TEXT NOT NULL,
            region TEXT NOT NULL,
            summary TEXT NOT NULL,
            historical_myth TEXT NOT NULL,
            source_provenance TEXT NOT NULL,
            author_user_id TEXT,
            author_name TEXT NOT NULL,
            completeness_checked INTEGER NOT NULL DEFAULT 1,
            moderation_status TEXT NOT NULL DEFAULT 'pending',
            moderated_by TEXT,
            created_at TEXT NOT NULL,
            nodes_json TEXT NOT NULL
          );

          CREATE TABLE IF NOT EXISTS leaderboard_peers (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            group_label TEXT NOT NULL,
            xp INTEGER NOT NULL,
            reputation INTEGER NOT NULL,
            solved_count INTEGER NOT NULL,
            accuracy_pct INTEGER NOT NULL
          );

          CREATE TABLE IF NOT EXISTS analytics_counters (
            key TEXT PRIMARY KEY,
            value INTEGER NOT NULL DEFAULT 0
          );

          CREATE TABLE IF NOT EXISTS server_config (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
          );
        `);
      },
    },
    {
      version: 2,
      name: 'mvp_accounts_classes_progress_feedback_analytics_errors',
      up: () => {
        addColumnIfMissing(sqlite, 'profiles', 'email', 'TEXT');
        addColumnIfMissing(sqlite, 'profiles', 'class_id', 'TEXT');
        addColumnIfMissing(sqlite, 'profiles', 'achievements_json', "TEXT NOT NULL DEFAULT '[]'");
        addColumnIfMissing(sqlite, 'profiles', 'last_active_at', 'TEXT');
        addColumnIfMissing(sqlite, 'authored_scenarios', 'moderator_note', 'TEXT');

        sqlite.exec(`
          CREATE TABLE IF NOT EXISTS users_auth (
            user_id TEXT PRIMARY KEY,
            email TEXT UNIQUE,
            password_hash TEXT NOT NULL,
            student_name_key TEXT,
            class_id TEXT,
            reset_code_hash TEXT,
            reset_expires_at TEXT,
            consent_accepted_at TEXT NOT NULL,
            created_at TEXT NOT NULL
          );

          CREATE UNIQUE INDEX IF NOT EXISTS idx_users_auth_class_student
            ON users_auth(class_id, student_name_key)
            WHERE class_id IS NOT NULL AND student_name_key IS NOT NULL;

          CREATE TABLE IF NOT EXISTS classes (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            invite_code TEXT UNIQUE NOT NULL,
            owner_user_id TEXT NOT NULL,
            created_at TEXT NOT NULL
          );

          CREATE TABLE IF NOT EXISTS quest_progress (
            user_id TEXT NOT NULL,
            quest_id TEXT NOT NULL,
            map_solved INTEGER NOT NULL DEFAULT 0,
            selected_map_node TEXT,
            map_attempts INTEGER NOT NULL DEFAULT 0,
            verified_fact_ids_json TEXT NOT NULL DEFAULT '[]',
            fact_links_json TEXT NOT NULL DEFAULT '{}',
            fact_attempts INTEGER NOT NULL DEFAULT 0,
            timeline_solved INTEGER NOT NULL DEFAULT 0,
            timeline_order_json TEXT NOT NULL DEFAULT '[]',
            timeline_attempts INTEGER NOT NULL DEFAULT 0,
            updated_at TEXT NOT NULL,
            PRIMARY KEY (user_id, quest_id)
          );

          CREATE TABLE IF NOT EXISTS feedback_reports (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            user_name TEXT NOT NULL,
            quest_id TEXT,
            report_type TEXT NOT NULL,
            message TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'open',
            admin_note TEXT,
            created_at TEXT NOT NULL
          );

          CREATE TABLE IF NOT EXISTS funnel_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT,
            quest_id TEXT,
            stage TEXT,
            event_type TEXT NOT NULL,
            is_correct INTEGER,
            created_at TEXT NOT NULL
          );

          CREATE INDEX IF NOT EXISTS idx_funnel_event_type ON funnel_events(event_type, quest_id);

          CREATE TABLE IF NOT EXISTS server_errors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            route TEXT NOT NULL,
            method TEXT NOT NULL,
            message TEXT NOT NULL,
            stack_preview TEXT,
            created_at TEXT NOT NULL
          );
        `);
      },
    },
    {
      version: 3,
      name: 'archival_ids_and_departments',
      up: () => {
        addColumnIfMissing(sqlite, 'profiles', 'archive_id_code', 'TEXT');
        addColumnIfMissing(sqlite, 'profiles', 'archive_id_number', 'INTEGER');

        sqlite.exec(`
          CREATE TABLE IF NOT EXISTS archive_ids (
            id TEXT PRIMARY KEY,
            code TEXT UNIQUE NOT NULL,
            id_number INTEGER NOT NULL,
            role TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            bound_user_id TEXT UNIQUE,
            bound_name TEXT,
            bound_name_key TEXT,
            class_id TEXT,
            issued_by_user_id TEXT,
            issued_by_name TEXT,
            status TEXT NOT NULL DEFAULT 'available',
            revoked_reason TEXT,
            revoked_from_name TEXT,
            claimed_at TEXT,
            last_login_at TEXT,
            revoked_at TEXT,
            created_at TEXT NOT NULL
          );

          CREATE INDEX IF NOT EXISTS idx_archive_ids_role_status
            ON archive_ids(role, status);
          CREATE INDEX IF NOT EXISTS idx_archive_ids_class
            ON archive_ids(class_id);
        `);
      },
    },
  ];

  const insertMigration = sqlite.prepare(
    'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)'
  );
  for (const m of migrations) {
    if (!applied.has(m.version)) {
      m.up();
      insertMigration.run(m.version, m.name, new Date().toISOString());
    }
  }
}

export function openArchiveDatabase(dbPath?: string): ArchiveDatabase {
  const targetPath = dbPath || path.resolve(process.cwd(), '.data', 'chronoquest.db');
  const backupDir =
    targetPath === ':memory:'
      ? path.resolve(process.cwd(), '.data', 'backups-test')
      : path.resolve(path.dirname(targetPath), 'backups');

  if (targetPath !== ':memory:') {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }

  const sqlite = new DatabaseSync(targetPath);
  if (targetPath !== ':memory:') {
    sqlite.exec('PRAGMA journal_mode = WAL;');
  }
  sqlite.exec('PRAGMA foreign_keys = ON;');

  runMigrations(sqlite);

  // Seed peers if empty (only used when user is not in a real class yet)
  const peersCountRow = sqlite.prepare('SELECT COUNT(*) AS cnt FROM leaderboard_peers').get() as {
    cnt: number;
  };
  if (peersCountRow.cnt === 0) {
    const insertPeer = sqlite.prepare(
      `INSERT INTO leaderboard_peers (id, name, group_label, xp, reputation, solved_count, accuracy_pct)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const p of SEED_PEERS) {
      insertPeer.run(p.id, p.name, p.groupLabel, p.xp, p.reputation, p.solvedCount, p.accuracyPct);
    }
  }

  const analyticsDefaults: Record<string, number> = {
    scenesSolved: 0,
    artifactsOpened: 0,
    questsSealed: 0,
    totalDecisions: 0,
    correctDecisions: 0,
  };
  const insertCounter = sqlite.prepare(
    'INSERT OR IGNORE INTO analytics_counters (key, value) VALUES (?, ?)'
  );
  for (const [k, v] of Object.entries(analyticsDefaults)) {
    insertCounter.run(k, v);
  }

  const scenarioCountRow = sqlite
    .prepare('SELECT COUNT(*) AS cnt FROM authored_scenarios')
    .get() as { cnt: number };
  if (scenarioCountRow.cnt === 0) {
    sqlite
      .prepare(
        `INSERT INTO authored_scenarios (
          id, title, epoch_id, epoch_label, date_span, coordinates, region,
          summary, historical_myth, source_provenance, author_user_id, author_name,
          completeness_checked, moderation_status, moderated_by, moderator_note, created_at, nodes_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        SEED_SCENARIO.id,
        SEED_SCENARIO.title,
        SEED_SCENARIO.epochId,
        SEED_SCENARIO.epochLabel,
        SEED_SCENARIO.dateSpan,
        SEED_SCENARIO.coordinates,
        SEED_SCENARIO.region,
        SEED_SCENARIO.summary,
        SEED_SCENARIO.historicalMyth,
        SEED_SCENARIO.sourceProvenance,
        SEED_SCENARIO.authorUserId ?? null,
        SEED_SCENARIO.authorName,
        1,
        SEED_SCENARIO.moderationStatus,
        SEED_SCENARIO.moderatedBy ?? null,
        null,
        SEED_SCENARIO.createdAt,
        JSON.stringify(SEED_SCENARIO.nodes)
      );
  }

  function getClassroomById(classId: string): ClassroomRecord | null {
    const row = sqlite
      .prepare(
        `SELECT c.id, c.name, c.invite_code, c.owner_user_id, c.created_at,
                (SELECT COUNT(*) FROM profiles p WHERE p.class_id = c.id AND p.role = 'player') AS student_count
         FROM classes c WHERE c.id = ?`
      )
      .get(classId) as
      | {
          id: string;
          name: string;
          invite_code: string;
          owner_user_id: string;
          created_at: string;
          student_count: number;
        }
      | undefined;
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      inviteCode: row.invite_code,
      ownerUserId: row.owner_user_id,
      studentCount: row.student_count,
      createdAt: row.created_at,
    };
  }

  function getClassroomByInviteCode(inviteCode: string): ClassroomRecord | null {
    const clean = inviteCode.trim().toUpperCase();
    const row = sqlite
      .prepare(
        `SELECT c.id, c.name, c.invite_code, c.owner_user_id, c.created_at,
                (SELECT COUNT(*) FROM profiles p WHERE p.class_id = c.id AND p.role = 'player') AS student_count
         FROM classes c WHERE UPPER(c.invite_code) = ?`
      )
      .get(clean) as
      | {
          id: string;
          name: string;
          invite_code: string;
          owner_user_id: string;
          created_at: string;
          student_count: number;
        }
      | undefined;
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      inviteCode: row.invite_code,
      ownerUserId: row.owner_user_id,
      studentCount: row.student_count,
      createdAt: row.created_at,
    };
  }

  function createClassroom(
    id: string,
    name: string,
    inviteCode: string,
    ownerUserId: string
  ): ClassroomRecord {
    const createdAt = new Date().toISOString();
    sqlite
      .prepare(
        'INSERT INTO classes (id, name, invite_code, owner_user_id, created_at) VALUES (?, ?, ?, ?, ?)'
      )
      .run(id, name, inviteCode.toUpperCase(), ownerUserId, createdAt);
    return getClassroomById(id)!;
  }

  function listClassroomsForOwner(ownerUserId: string): ClassroomRecord[] {
    const rows = sqlite
      .prepare(
        `SELECT c.id, c.name, c.invite_code, c.owner_user_id, c.created_at,
                (SELECT COUNT(*) FROM profiles p WHERE p.class_id = c.id AND p.role = 'player') AS student_count
         FROM classes c WHERE c.owner_user_id = ? ORDER BY c.created_at DESC`
      )
      .all(ownerUserId) as Array<{
      id: string;
      name: string;
      invite_code: string;
      owner_user_id: string;
      created_at: string;
      student_count: number;
    }>;
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      inviteCode: row.invite_code,
      ownerUserId: row.owner_user_id,
      studentCount: row.student_count,
      createdAt: row.created_at,
    }));
  }

  function listAllClassrooms(): ClassroomRecord[] {
    const rows = sqlite
      .prepare(
        `SELECT c.id, c.name, c.invite_code, c.owner_user_id, c.created_at,
                (SELECT COUNT(*) FROM profiles p WHERE p.class_id = c.id AND p.role = 'player') AS student_count
         FROM classes c ORDER BY c.created_at DESC`
      )
      .all() as Array<{
      id: string;
      name: string;
      invite_code: string;
      owner_user_id: string;
      created_at: string;
      student_count: number;
    }>;
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      inviteCode: row.invite_code,
      ownerUserId: row.owner_user_id,
      studentCount: row.student_count,
      createdAt: row.created_at,
    }));
  }

  function getProfile(userId: string): PlayerProfile | null {
    const row = sqlite.prepare('SELECT * FROM profiles WHERE id = ?').get(userId) as
      | {
          id: string;
          name: string;
          role: UserRole;
          group_label: string;
          xp: number;
          reputation: number;
          unlocked_epochs_json: string;
          current_session_id: string;
          completed_scene_ids_json: string;
          solved_quest_ids_json: string;
          opened_artifact_ids_json: string;
          correct_decisions: number;
          total_decisions: number;
          email: string | null;
          class_id: string | null;
          achievements_json: string | null;
          archive_id_code: string | null;
          archive_id_number: number | null;
        }
      | undefined;

    if (!row) return null;

    const classroom = row.class_id ? getClassroomById(row.class_id) : null;
    const authRow = sqlite
      .prepare('SELECT user_id FROM users_auth WHERE user_id = ?')
      .get(row.id) as { user_id: string } | undefined;
    const archiveIdRow = sqlite
      .prepare(
        "SELECT code, id_number, last_login_at, role FROM archive_ids WHERE bound_user_id = ? AND status = 'active'"
      )
      .get(row.id) as
      { code: string; id_number: number; last_login_at: string | null; role: UserRole } | undefined;

    let idExpiresAt: string | null = null;
    let idDaysRemaining: number | null = null;
    if (archiveIdRow && archiveIdRow.role === 'player' && archiveIdRow.last_login_at) {
      const lastMs = Date.parse(archiveIdRow.last_login_at);
      if (Number.isFinite(lastMs)) {
        const expMs = lastMs + ARCHIVE_ID_INACTIVITY_MS;
        idExpiresAt = new Date(expMs).toISOString();
        idDaysRemaining = Math.max(0, Math.ceil((expMs - Date.now()) / (24 * 60 * 60 * 1000)));
      }
    }

    return {
      id: row.id,
      name: row.name,
      role: row.role,
      groupLabel: classroom ? classroom.name : row.group_label,
      sessionToken: '',
      xp: row.xp,
      reputation: row.reputation,
      unlockedEpochs: safeParseJson(row.unlocked_epochs_json, [
        'antiquity',
        'medieval',
        'age_of_discovery',
        'twentieth_century',
      ]),
      currentSessionId: row.current_session_id,
      completedSceneIds: safeParseJson<string[]>(row.completed_scene_ids_json, []),
      solvedQuestIds: safeParseJson<string[]>(row.solved_quest_ids_json, []),
      openedArtifactIds: safeParseJson<string[]>(row.opened_artifact_ids_json, []),
      correctDecisions: row.correct_decisions,
      totalDecisions: row.total_decisions,
      email: row.email ?? null,
      classId: row.class_id ?? null,
      className: classroom?.name ?? null,
      classInviteCode: classroom?.inviteCode ?? null,
      achievements: safeParseJson<string[]>(row.achievements_json, []),
      isRegistered: Boolean(authRow || archiveIdRow),
      archiveIdCode: archiveIdRow?.code ?? row.archive_id_code ?? null,
      archiveIdNumber: archiveIdRow?.id_number ?? row.archive_id_number ?? null,
      idLastLoginAt: archiveIdRow?.last_login_at ?? null,
      idExpiresAt,
      idDaysRemaining,
    };
  }

  function upsertProfile(profile: PlayerProfile): void {
    const nowIso = new Date().toISOString();
    sqlite
      .prepare(
        `INSERT INTO profiles (
          id, name, role, group_label, xp, reputation,
          unlocked_epochs_json, current_session_id,
          completed_scene_ids_json, solved_quest_ids_json, opened_artifact_ids_json,
          correct_decisions, total_decisions, email, class_id, achievements_json,
          archive_id_code, archive_id_number, last_active_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          role = excluded.role,
          group_label = excluded.group_label,
          xp = excluded.xp,
          reputation = excluded.reputation,
          unlocked_epochs_json = excluded.unlocked_epochs_json,
          current_session_id = excluded.current_session_id,
          completed_scene_ids_json = excluded.completed_scene_ids_json,
          solved_quest_ids_json = excluded.solved_quest_ids_json,
          opened_artifact_ids_json = excluded.opened_artifact_ids_json,
          correct_decisions = excluded.correct_decisions,
          total_decisions = excluded.total_decisions,
          email = excluded.email,
          class_id = excluded.class_id,
          achievements_json = excluded.achievements_json,
          archive_id_code = COALESCE(excluded.archive_id_code, profiles.archive_id_code),
          archive_id_number = COALESCE(excluded.archive_id_number, profiles.archive_id_number),
          last_active_at = excluded.last_active_at,
          updated_at = excluded.updated_at`
      )
      .run(
        profile.id,
        profile.name,
        profile.role,
        profile.groupLabel,
        profile.xp,
        profile.reputation,
        JSON.stringify(profile.unlockedEpochs),
        profile.currentSessionId,
        JSON.stringify(profile.completedSceneIds),
        JSON.stringify(profile.solvedQuestIds),
        JSON.stringify(profile.openedArtifactIds),
        profile.correctDecisions,
        profile.totalDecisions,
        profile.email ?? null,
        profile.classId ?? null,
        JSON.stringify(profile.achievements ?? []),
        profile.archiveIdCode ?? null,
        profile.archiveIdNumber ?? null,
        nowIso,
        nowIso
      );
  }

  function deleteUserAccount(userId: string): void {
    const nowIso = new Date().toISOString();
    sqlite
      .prepare(
        `UPDATE archive_ids
         SET status = 'revoked',
             revoked_reason = 'account_deleted',
             revoked_from_name = bound_name,
             bound_user_id = NULL,
             bound_name = NULL,
             bound_name_key = NULL,
             revoked_at = ?
         WHERE bound_user_id = ?`
      )
      .run(nowIso, userId);
    sqlite.prepare('DELETE FROM quest_progress WHERE user_id = ?').run(userId);
    sqlite.prepare('DELETE FROM funnel_events WHERE user_id = ?').run(userId);
    sqlite.prepare('DELETE FROM users_auth WHERE user_id = ?').run(userId);
    sqlite.prepare('UPDATE feedback_reports SET user_id = NULL WHERE user_id = ?').run(userId);
    sqlite.prepare('DELETE FROM profiles WHERE id = ?').run(userId);
  }

  function mapAuthRow(row: {
    user_id: string;
    email: string | null;
    password_hash: string;
    student_name_key: string | null;
    class_id: string | null;
    reset_code_hash: string | null;
    reset_expires_at: string | null;
    consent_accepted_at: string;
    created_at: string;
  }): AuthUserRecord {
    return {
      userId: row.user_id,
      email: row.email,
      passwordHash: row.password_hash,
      studentNameKey: row.student_name_key,
      classId: row.class_id,
      resetCodeHash: row.reset_code_hash,
      resetExpiresAt: row.reset_expires_at,
      consentAcceptedAt: row.consent_accepted_at,
      createdAt: row.created_at,
    };
  }

  function createAuthUser(record: AuthUserRecord): void {
    sqlite
      .prepare(
        `INSERT INTO users_auth (
          user_id, email, password_hash, student_name_key, class_id,
          reset_code_hash, reset_expires_at, consent_accepted_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        record.userId,
        record.email ? record.email.toLowerCase() : null,
        record.passwordHash,
        record.studentNameKey,
        record.classId,
        record.resetCodeHash,
        record.resetExpiresAt,
        record.consentAcceptedAt,
        record.createdAt
      );
  }

  function getAuthUserByEmail(email: string): AuthUserRecord | null {
    const row = sqlite
      .prepare('SELECT * FROM users_auth WHERE LOWER(email) = LOWER(?)')
      .get(email.trim()) as Parameters<typeof mapAuthRow>[0] | undefined;
    return row ? mapAuthRow(row) : null;
  }

  function getAuthUserByUserId(userId: string): AuthUserRecord | null {
    const row = sqlite.prepare('SELECT * FROM users_auth WHERE user_id = ?').get(userId) as
      Parameters<typeof mapAuthRow>[0] | undefined;
    return row ? mapAuthRow(row) : null;
  }

  function getAuthUserByClassAndName(classId: string, nameKey: string): AuthUserRecord | null {
    const row = sqlite
      .prepare('SELECT * FROM users_auth WHERE class_id = ? AND student_name_key = ?')
      .get(classId, nameKey) as Parameters<typeof mapAuthRow>[0] | undefined;
    return row ? mapAuthRow(row) : null;
  }

  function updateAuthPassword(userId: string, passwordHash: string): void {
    sqlite
      .prepare(
        'UPDATE users_auth SET password_hash = ?, reset_code_hash = NULL, reset_expires_at = NULL WHERE user_id = ?'
      )
      .run(passwordHash, userId);
  }

  function setPasswordResetCode(userId: string, resetCodeHash: string, expiresAt: string): void {
    sqlite
      .prepare('UPDATE users_auth SET reset_code_hash = ?, reset_expires_at = ? WHERE user_id = ?')
      .run(resetCodeHash, expiresAt, userId);
  }

  function listClassLeaderboard(classId: string): ClassLeaderboardEntry[] {
    const classroom = getClassroomById(classId);
    const rows = sqlite
      .prepare(
        `SELECT id, name, group_label, xp, reputation, solved_quest_ids_json, correct_decisions, total_decisions
         FROM profiles WHERE class_id = ? AND role = 'player' ORDER BY xp DESC, reputation DESC`
      )
      .all(classId) as Array<{
      id: string;
      name: string;
      group_label: string;
      xp: number;
      reputation: number;
      solved_quest_ids_json: string;
      correct_decisions: number;
      total_decisions: number;
    }>;

    return rows.map((r) => {
      const solved = safeParseJson<string[]>(r.solved_quest_ids_json, []);
      const acc =
        r.total_decisions > 0 ? Math.round((r.correct_decisions / r.total_decisions) * 100) : 100;
      return {
        id: r.id,
        name: r.name,
        groupLabel: classroom?.name ?? r.group_label,
        xp: r.xp,
        reputation: r.reputation,
        solvedCount: solved.length,
        accuracyPct: acc,
      };
    });
  }

  function getClassStudentProgress(
    classId: string,
    quests: QuestCaseFull[]
  ): {
    students: ClassStudentProgress[];
    errorHotspots: ClassErrorHotspot[];
  } {
    const rows = sqlite
      .prepare(
        `SELECT id, name, xp, reputation, solved_quest_ids_json, completed_scene_ids_json,
                correct_decisions, total_decisions, last_active_at, updated_at
         FROM profiles WHERE class_id = ? AND role = 'player' ORDER BY xp DESC, name ASC`
      )
      .all(classId) as Array<{
      id: string;
      name: string;
      xp: number;
      reputation: number;
      solved_quest_ids_json: string;
      completed_scene_ids_json: string;
      correct_decisions: number;
      total_decisions: number;
      last_active_at: string | null;
      updated_at: string;
    }>;

    const studentIds = rows.map((r) => r.id);
    const attemptCountByUser: Record<string, number> = {};
    const hotspotAgg = new Map<
      string,
      {
        questId: string;
        stage: 'map' | 'facts' | 'timeline' | 'scenes';
        wrong: number;
        total: number;
      }
    >();

    if (studentIds.length > 0) {
      const placeholders = studentIds.map(() => '?').join(',');
      const progRows = sqlite
        .prepare(
          `SELECT user_id, map_attempts, fact_attempts, timeline_attempts
           FROM quest_progress WHERE user_id IN (${placeholders})`
        )
        .all(...studentIds) as Array<{
        user_id: string;
        map_attempts: number;
        fact_attempts: number;
        timeline_attempts: number;
      }>;

      for (const p of progRows) {
        attemptCountByUser[p.user_id] =
          (attemptCountByUser[p.user_id] ?? 0) +
          p.map_attempts +
          p.fact_attempts +
          p.timeline_attempts;
      }

      const eventRows = sqlite
        .prepare(
          `SELECT quest_id, stage, is_correct
           FROM funnel_events
           WHERE event_type = 'stage_attempt' AND user_id IN (${placeholders}) AND quest_id IS NOT NULL AND stage IS NOT NULL`
        )
        .all(...studentIds) as Array<{
        quest_id: string;
        stage: 'map' | 'facts' | 'timeline' | 'scenes';
        is_correct: number | null;
      }>;

      for (const ev of eventRows) {
        const key = `${ev.quest_id}::${ev.stage}`;
        const cur = hotspotAgg.get(key) ?? {
          questId: ev.quest_id,
          stage: ev.stage,
          wrong: 0,
          total: 0,
        };
        cur.total += 1;
        if (ev.is_correct === 0) cur.wrong += 1;
        hotspotAgg.set(key, cur);
      }
    }

    const students: ClassStudentProgress[] = rows.map((r) => {
      const solvedQuestIds = safeParseJson<string[]>(r.solved_quest_ids_json, []);
      const completedScenes = safeParseJson<string[]>(r.completed_scene_ids_json, []);
      const accuracyPct =
        r.total_decisions > 0 ? Math.round((r.correct_decisions / r.total_decisions) * 100) : 100;
      return {
        userId: r.id,
        name: r.name,
        xp: r.xp,
        reputation: r.reputation,
        solvedCount: solvedQuestIds.length,
        solvedQuestIds,
        completedScenesCount: completedScenes.length,
        accuracyPct,
        totalAttempts: attemptCountByUser[r.id] ?? r.total_decisions,
        lastActiveAt: r.last_active_at || r.updated_at,
      };
    });

    const stageLabels: Record<'map' | 'facts' | 'timeline' | 'scenes', string> = {
      map: 'I. Карта',
      facts: 'II. Факты',
      timeline: 'III. Хронология',
      scenes: 'IV. Сцена',
    };

    const errorHotspots: ClassErrorHotspot[] = Array.from(hotspotAgg.values())
      .filter((h) => h.wrong > 0 && h.total > 0)
      .map((h) => {
        const q = quests.find((item) => item.id === h.questId);
        return {
          questId: h.questId,
          questTitle: q?.title ?? h.questId,
          stage: h.stage,
          stageLabel: stageLabels[h.stage] ?? h.stage,
          wrongAttempts: h.wrong,
          totalAttempts: h.total,
          errorRatePct: Math.round((h.wrong / h.total) * 100),
        };
      })
      .sort((a, b) => b.wrongAttempts - a.wrongAttempts || b.errorRatePct - a.errorRatePct)
      .slice(0, 8);

    return { students, errorHotspots };
  }

  function mapQuestProgressRow(row: {
    user_id: string;
    quest_id: string;
    map_solved: number;
    selected_map_node: string | null;
    map_attempts: number;
    verified_fact_ids_json: string;
    fact_links_json: string;
    fact_attempts: number;
    timeline_solved: number;
    timeline_order_json: string;
    timeline_attempts: number;
    updated_at: string;
  }): StoredQuestProgressRow {
    return {
      userId: row.user_id,
      questId: row.quest_id,
      mapSolved: Boolean(row.map_solved),
      selectedMapNode: row.selected_map_node,
      mapAttempts: row.map_attempts,
      verifiedFactIds: safeParseJson<string[]>(row.verified_fact_ids_json, []),
      factLinks: safeParseJson<Record<string, string>>(row.fact_links_json, {}),
      factAttempts: row.fact_attempts,
      timelineSolved: Boolean(row.timeline_solved),
      timelineOrder: safeParseJson<string[]>(row.timeline_order_json, []),
      timelineAttempts: row.timeline_attempts,
      updatedAt: row.updated_at,
    };
  }

  function getQuestProgress(userId: string, questId: string): StoredQuestProgressRow | null {
    const row = sqlite
      .prepare('SELECT * FROM quest_progress WHERE user_id = ? AND quest_id = ?')
      .get(userId, questId) as Parameters<typeof mapQuestProgressRow>[0] | undefined;
    return row ? mapQuestProgressRow(row) : null;
  }

  function listQuestProgressForUser(userId: string): StoredQuestProgressRow[] {
    const rows = sqlite
      .prepare('SELECT * FROM quest_progress WHERE user_id = ?')
      .all(userId) as Parameters<typeof mapQuestProgressRow>[0][];
    return rows.map(mapQuestProgressRow);
  }

  function upsertQuestProgress(row: StoredQuestProgressRow): void {
    sqlite
      .prepare(
        `INSERT INTO quest_progress (
          user_id, quest_id, map_solved, selected_map_node, map_attempts,
          verified_fact_ids_json, fact_links_json, fact_attempts,
          timeline_solved, timeline_order_json, timeline_attempts, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, quest_id) DO UPDATE SET
          map_solved = excluded.map_solved,
          selected_map_node = excluded.selected_map_node,
          map_attempts = excluded.map_attempts,
          verified_fact_ids_json = excluded.verified_fact_ids_json,
          fact_links_json = excluded.fact_links_json,
          fact_attempts = excluded.fact_attempts,
          timeline_solved = excluded.timeline_solved,
          timeline_order_json = excluded.timeline_order_json,
          timeline_attempts = excluded.timeline_attempts,
          updated_at = excluded.updated_at`
      )
      .run(
        row.userId,
        row.questId,
        row.mapSolved ? 1 : 0,
        row.selectedMapNode,
        row.mapAttempts,
        JSON.stringify(row.verifiedFactIds),
        JSON.stringify(row.factLinks),
        row.factAttempts,
        row.timelineSolved ? 1 : 0,
        JSON.stringify(row.timelineOrder),
        row.timelineAttempts,
        row.updatedAt || new Date().toISOString()
      );
  }

  function mapScenarioRow(row: {
    id: string;
    title: string;
    epoch_id: AuthoredScenarioRecord['epochId'];
    epoch_label: string;
    date_span: string;
    coordinates: string;
    region: string;
    summary: string;
    historical_myth: string;
    source_provenance: string;
    author_user_id: string | null;
    author_name: string;
    completeness_checked: number;
    moderation_status: ScenarioModerationStatus;
    moderated_by: string | null;
    moderator_note: string | null;
    created_at: string;
    nodes_json: string;
  }): AuthoredScenarioRecord {
    return {
      id: row.id,
      title: row.title,
      epochId: row.epoch_id,
      epochLabel: row.epoch_label,
      dateSpan: row.date_span,
      coordinates: row.coordinates,
      region: row.region,
      summary: row.summary,
      historicalMyth: row.historical_myth,
      sourceProvenance: row.source_provenance,
      authorUserId: row.author_user_id ?? undefined,
      authorName: row.author_name,
      completenessChecked: Boolean(row.completeness_checked),
      verifiedByArchive: row.moderation_status === 'approved',
      moderationStatus: row.moderation_status,
      moderatedBy: row.moderated_by,
      moderatorNote: row.moderator_note,
      createdAt: row.created_at,
      nodes: safeParseJson(row.nodes_json, []),
    };
  }

  function listAuthoredScenarios(
    viewer?: { userId: string; role: UserRole } | null
  ): AuthoredScenarioRecord[] {
    const rows = sqlite
      .prepare('SELECT * FROM authored_scenarios ORDER BY created_at DESC')
      .all() as Parameters<typeof mapScenarioRow>[0][];
    const all = rows.map(mapScenarioRow);
    if (viewer?.role === 'curator' || viewer?.role === 'admin') {
      return all;
    }
    return all.filter(
      (s) => s.moderationStatus === 'approved' || (viewer && s.authorUserId === viewer.userId)
    );
  }

  function getAuthoredScenario(id: string): AuthoredScenarioRecord | null {
    const row = sqlite.prepare('SELECT * FROM authored_scenarios WHERE id = ?').get(id) as
      Parameters<typeof mapScenarioRow>[0] | undefined;
    return row ? mapScenarioRow(row) : null;
  }

  function insertAuthoredScenario(record: AuthoredScenarioRecord): void {
    sqlite
      .prepare(
        `INSERT INTO authored_scenarios (
          id, title, epoch_id, epoch_label, date_span, coordinates, region,
          summary, historical_myth, source_provenance, author_user_id, author_name,
          completeness_checked, moderation_status, moderated_by, moderator_note, created_at, nodes_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        record.id,
        record.title,
        record.epochId,
        record.epochLabel,
        record.dateSpan,
        record.coordinates,
        record.region,
        record.summary,
        record.historicalMyth,
        record.sourceProvenance,
        record.authorUserId ?? null,
        record.authorName,
        record.completenessChecked ? 1 : 0,
        record.moderationStatus,
        record.moderatedBy ?? null,
        record.moderatorNote ?? null,
        record.createdAt,
        JSON.stringify(record.nodes)
      );
  }

  function updateScenarioModeration(
    id: string,
    status: ScenarioModerationStatus,
    moderatorName: string,
    moderatorNote?: string
  ): AuthoredScenarioRecord | null {
    const res = sqlite
      .prepare(
        'UPDATE authored_scenarios SET moderation_status = ?, moderated_by = ?, moderator_note = ? WHERE id = ?'
      )
      .run(status, moderatorName, moderatorNote ?? null, id);
    if (res.changes === 0) return null;
    return getAuthoredScenario(id);
  }

  function listLeaderboardPeers(): ClassLeaderboardEntry[] {
    const rows = sqlite.prepare('SELECT * FROM leaderboard_peers ORDER BY xp DESC').all() as Array<{
      id: string;
      name: string;
      group_label: string;
      xp: number;
      reputation: number;
      solved_count: number;
      accuracy_pct: number;
    }>;

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      groupLabel: r.group_label,
      xp: r.xp,
      reputation: r.reputation,
      solvedCount: r.solved_count,
      accuracyPct: r.accuracy_pct,
    }));
  }

  function getAnalyticsCounters() {
    const rows = sqlite.prepare('SELECT key, value FROM analytics_counters').all() as Array<{
      key: string;
      value: number;
    }>;
    const map: Record<string, number> = {};
    for (const r of rows) map[r.key] = r.value;
    return {
      scenesSolved: map.scenesSolved ?? 0,
      artifactsOpened: map.artifactsOpened ?? 0,
      questsSealed: map.questsSealed ?? 0,
      totalDecisions: map.totalDecisions ?? 0,
      correctDecisions: map.correctDecisions ?? 0,
    };
  }

  function incrementAnalytics(
    key:
      'scenesSolved' | 'artifactsOpened' | 'questsSealed' | 'totalDecisions' | 'correctDecisions',
    delta = 1
  ): void {
    sqlite.prepare('UPDATE analytics_counters SET value = value + ? WHERE key = ?').run(delta, key);
  }

  function recordFunnelEvent(params: {
    userId?: string | null;
    questId?: string | null;
    stage?: string | null;
    eventType:
      'session_started' | 'return_visit' | 'quest_started' | 'stage_attempt' | 'quest_completed';
    isCorrect?: boolean | null;
  }): void {
    sqlite
      .prepare(
        `INSERT INTO funnel_events (user_id, quest_id, stage, event_type, is_correct, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        params.userId ?? null,
        params.questId ?? null,
        params.stage ?? null,
        params.eventType,
        params.isCorrect === undefined || params.isCorrect === null
          ? null
          : params.isCorrect
            ? 1
            : 0,
        new Date().toISOString()
      );
  }

  function getFunnelAnalytics(quests: QuestCaseFull[]): FunnelAnalytics {
    const countEvent = (type: string) => {
      const row = sqlite
        .prepare('SELECT COUNT(*) AS cnt FROM funnel_events WHERE event_type = ?')
        .get(type) as { cnt: number };
      return row.cnt;
    };

    const sessionsStarted = countEvent('session_started');
    const questsStarted = countEvent('quest_started');
    const questsCompleted = countEvent('quest_completed');
    const returnVisits = countEvent('return_visit');

    const totalStarted = Math.max(1, questsStarted || sessionsStarted);
    const mapSolvedRows = (
      sqlite.prepare('SELECT COUNT(*) AS cnt FROM quest_progress WHERE map_solved = 1').get() as {
        cnt: number;
      }
    ).cnt;
    const timelineSolvedRows = (
      sqlite
        .prepare('SELECT COUNT(*) AS cnt FROM quest_progress WHERE timeline_solved = 1')
        .get() as { cnt: number }
    ).cnt;

    const allProgress = sqlite
      .prepare('SELECT quest_id, verified_fact_ids_json FROM quest_progress')
      .all() as Array<{ quest_id: string; verified_fact_ids_json: string }>;
    const factsSolvedCount = allProgress.filter(
      (p) => safeParseJson<string[]>(p.verified_fact_ids_json, []).length >= 3
    ).length;

    const totalProfiles = (
      sqlite.prepare('SELECT COUNT(*) AS cnt FROM profiles').get() as { cnt: number }
    ).cnt;
    const profilesWithScenes = (
      sqlite
        .prepare("SELECT COUNT(*) AS cnt FROM profiles WHERE completed_scene_ids_json != '[]'")
        .get() as { cnt: number }
    ).cnt;

    const stageCompletionPct = {
      map: Math.min(100, Math.round((mapSolvedRows / totalStarted) * 100)),
      facts: Math.min(100, Math.round((factsSolvedCount / totalStarted) * 100)),
      timeline: Math.min(100, Math.round((timelineSolvedRows / totalStarted) * 100)),
      scenes:
        totalProfiles > 0
          ? Math.min(100, Math.round((profilesWithScenes / totalProfiles) * 100))
          : 0,
    };

    const questAttemptsRows = sqlite
      .prepare(
        `SELECT quest_id,
                COUNT(*) AS attempts,
                SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) AS correct_cnt
         FROM funnel_events
         WHERE event_type = 'stage_attempt' AND quest_id IS NOT NULL
         GROUP BY quest_id`
      )
      .all() as Array<{ quest_id: string; attempts: number; correct_cnt: number }>;

    const questAccuracy = questAttemptsRows.map((r) => {
      const q = quests.find((item) => item.id === r.quest_id);
      return {
        questId: r.quest_id,
        questTitle: q?.title ?? r.quest_id,
        attempts: r.attempts,
        accuracyPct: r.attempts > 0 ? Math.round((r.correct_cnt / r.attempts) * 100) : 0,
      };
    });

    // MVP Hypothesis check: Compare decision accuracy of early explorers (0-2 solved cases) vs experienced (3+ solved cases)
    const profileAccRows = sqlite
      .prepare(
        'SELECT solved_quest_ids_json, correct_decisions, total_decisions FROM profiles WHERE total_decisions > 0'
      )
      .all() as Array<{
      solved_quest_ids_json: string;
      correct_decisions: number;
      total_decisions: number;
    }>;

    let earlyCorrect = 0;
    let earlyTotal = 0;
    let earlySampleSize = 0;
    let expCorrect = 0;
    let expTotal = 0;
    let experiencedSampleSize = 0;

    for (const p of profileAccRows) {
      const solvedLen = safeParseJson<string[]>(p.solved_quest_ids_json, []).length;
      if (solvedLen >= 3) {
        expCorrect += p.correct_decisions;
        expTotal += p.total_decisions;
        experiencedSampleSize += 1;
      } else {
        earlyCorrect += p.correct_decisions;
        earlyTotal += p.total_decisions;
        earlySampleSize += 1;
      }
    }

    const earlyUsersAccuracyPct =
      earlyTotal > 0 ? Math.round((earlyCorrect / earlyTotal) * 100) : 0;
    const experiencedUsersAccuracyPct =
      expTotal > 0 ? Math.round((expCorrect / expTotal) * 100) : 0;

    return {
      sessionsStarted,
      questsStarted,
      questsCompleted,
      returnVisits,
      stageCompletionPct,
      questAccuracy,
      hypothesis: {
        statement:
          'Гипотеза MVP: после разбора 3 и более дел точность причинно-следственных связей у исследователей растёт по сравнению со стартом (0–2 дела).',
        earlyUsersAccuracyPct,
        experiencedUsersAccuracyPct,
        earlySampleSize,
        experiencedSampleSize,
        supported:
          experiencedSampleSize > 0 && experiencedUsersAccuracyPct >= earlyUsersAccuracyPct,
      },
    };
  }

  function createFeedbackReport(params: {
    id: string;
    userId: string | null;
    userName: string;
    questId: string | null;
    reportType: FeedbackReportType;
    message: string;
  }): FeedbackReportRecord {
    const createdAt = new Date().toISOString();
    sqlite
      .prepare(
        `INSERT INTO feedback_reports (id, user_id, user_name, quest_id, report_type, message, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`
      )
      .run(
        params.id,
        params.userId,
        params.userName,
        params.questId,
        params.reportType,
        params.message,
        createdAt
      );
    return {
      id: params.id,
      userId: params.userId,
      userName: params.userName,
      questId: params.questId,
      reportType: params.reportType,
      message: params.message,
      status: 'open',
      adminNote: null,
      createdAt,
    };
  }

  function listFeedbackReports(): FeedbackReportRecord[] {
    const rows = sqlite
      .prepare('SELECT * FROM feedback_reports ORDER BY created_at DESC LIMIT 100')
      .all() as Array<{
      id: string;
      user_id: string | null;
      user_name: string;
      quest_id: string | null;
      report_type: FeedbackReportType;
      message: string;
      status: 'open' | 'resolved';
      admin_note: string | null;
      created_at: string;
    }>;
    return rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      userName: r.user_name,
      questId: r.quest_id,
      reportType: r.report_type,
      message: r.message,
      status: r.status,
      adminNote: r.admin_note,
      createdAt: r.created_at,
    }));
  }

  function resolveFeedbackReport(
    id: string,
    status: 'open' | 'resolved',
    adminNote?: string
  ): FeedbackReportRecord | null {
    const res = sqlite
      .prepare('UPDATE feedback_reports SET status = ?, admin_note = ? WHERE id = ?')
      .run(status, adminNote ?? null, id);
    if (res.changes === 0) return null;
    const r = sqlite.prepare('SELECT * FROM feedback_reports WHERE id = ?').get(id) as
      | {
          id: string;
          user_id: string | null;
          user_name: string;
          quest_id: string | null;
          report_type: FeedbackReportType;
          message: string;
          status: 'open' | 'resolved';
          admin_note: string | null;
          created_at: string;
        }
      | undefined;
    if (!r) return null;
    return {
      id: r.id,
      userId: r.user_id,
      userName: r.user_name,
      questId: r.quest_id,
      reportType: r.report_type,
      message: r.message,
      status: r.status,
      adminNote: r.admin_note,
      createdAt: r.created_at,
    };
  }

  function recordServerError(
    route: string,
    method: string,
    message: string,
    stackPreview?: string
  ): void {
    sqlite
      .prepare(
        'INSERT INTO server_errors (route, method, message, stack_preview, created_at) VALUES (?, ?, ?, ?, ?)'
      )
      .run(
        route,
        method,
        message.slice(0, 500),
        (stackPreview ?? '').slice(0, 800),
        new Date().toISOString()
      );
  }

  function listServerErrors(limit = 40): ServerErrorRecord[] {
    const rows = sqlite
      .prepare('SELECT * FROM server_errors ORDER BY id DESC LIMIT ?')
      .all(limit) as Array<{
      id: number;
      route: string;
      method: string;
      message: string;
      stack_preview: string | null;
      created_at: string;
    }>;
    return rows.map((r) => ({
      id: r.id,
      route: r.route,
      method: r.method,
      message: r.message,
      stackPreview: r.stack_preview,
      createdAt: r.created_at,
    }));
  }

  function listAllUsersSummary() {
    const rows = sqlite
      .prepare(
        `SELECT p.id, p.name, p.email, p.archive_id_code, p.role, c.name AS class_name, p.xp,
                p.solved_quest_ids_json, p.last_active_at, p.updated_at
         FROM profiles p
         LEFT JOIN classes c ON p.class_id = c.id
         ORDER BY p.updated_at DESC LIMIT 200`
      )
      .all() as Array<{
      id: string;
      name: string;
      email: string | null;
      archive_id_code: string | null;
      role: UserRole;
      class_name: string | null;
      xp: number;
      solved_quest_ids_json: string;
      last_active_at: string | null;
      updated_at: string;
    }>;
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      archiveIdCode: r.archive_id_code,
      role: r.role,
      className: r.class_name,
      xp: r.xp,
      solvedCount: safeParseJson<string[]>(r.solved_quest_ids_json, []).length,
      lastActiveAt: r.last_active_at ?? r.updated_at,
    }));
  }

  function mapArchiveIdRow(row: {
    id: string;
    code: string;
    id_number: number;
    role: UserRole;
    password_hash: string;
    bound_user_id: string | null;
    bound_name: string | null;
    bound_name_key: string | null;
    class_id: string | null;
    issued_by_user_id: string | null;
    issued_by_name: string | null;
    status: ArchiveIdStatus;
    revoked_reason: string | null;
    revoked_from_name: string | null;
    claimed_at: string | null;
    last_login_at: string | null;
    revoked_at: string | null;
    created_at: string;
  }): StoredArchiveIdFull {
    const classroom = row.class_id ? getClassroomById(row.class_id) : null;
    let expiresAt: string | null = null;
    let daysRemaining: number | null = null;
    if (row.role === 'player' && row.status === 'active' && row.last_login_at) {
      const lastMs = Date.parse(row.last_login_at);
      if (Number.isFinite(lastMs)) {
        const expMs = lastMs + ARCHIVE_ID_INACTIVITY_MS;
        expiresAt = new Date(expMs).toISOString();
        daysRemaining = Math.max(0, Math.ceil((expMs - Date.now()) / (24 * 60 * 60 * 1000)));
      }
    }
    return {
      id: row.id,
      code: row.code,
      idNumber: row.id_number,
      role: row.role,
      passwordHash: row.password_hash,
      boundUserId: row.bound_user_id,
      boundName: row.bound_name,
      boundNameKey: row.bound_name_key,
      classId: row.class_id,
      className: classroom?.name ?? null,
      issuedByUserId: row.issued_by_user_id,
      issuedByName: row.issued_by_name,
      status: row.status,
      revokedReason: row.revoked_reason,
      revokedFromName: row.revoked_from_name,
      claimedAt: row.claimed_at,
      lastLoginAt: row.last_login_at,
      expiresAt,
      daysRemaining,
      revokedAt: row.revoked_at,
      createdAt: row.created_at,
    };
  }

  function stripArchiveIdSecret(full: StoredArchiveIdFull): ArchiveIdRecord {
    const { passwordHash: _ph, boundNameKey: _bnk, ...publicRec } = full;
    return publicRec;
  }

  function hasAnyAdminArchiveId(): boolean {
    const row = sqlite
      .prepare(
        "SELECT COUNT(*) AS cnt FROM archive_ids WHERE role = 'admin' AND status != 'revoked'"
      )
      .get() as { cnt: number };
    return row.cnt > 0;
  }

  function getNextArchiveIdNumber(role: UserRole): number {
    const startBase =
      role === 'admin' ? 1 : role === 'curator' ? 101 : role === 'historian' ? 201 : 1001;
    const row = sqlite
      .prepare('SELECT COALESCE(MAX(id_number), 0) AS max_num FROM archive_ids WHERE role = ?')
      .get(role) as { max_num: number };
    return Math.max(startBase, row.max_num + 1);
  }

  function createArchiveId(params: {
    id: string;
    code: string;
    idNumber: number;
    role: UserRole;
    passwordHash: string;
    classId?: string | null;
    issuedByUserId?: string | null;
    issuedByName?: string | null;
    boundUserId?: string | null;
    boundName?: string | null;
    status?: ArchiveIdStatus;
    claimedAt?: string | null;
    lastLoginAt?: string | null;
  }): ArchiveIdRecord {
    const createdAt = new Date().toISOString();
    const cleanBoundName = params.boundName?.trim() || null;
    sqlite
      .prepare(
        `INSERT INTO archive_ids (
          id, code, id_number, role, password_hash,
          bound_user_id, bound_name, bound_name_key,
          class_id, issued_by_user_id, issued_by_name,
          status, claimed_at, last_login_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        params.id,
        params.code.trim().toUpperCase(),
        params.idNumber,
        params.role,
        params.passwordHash,
        params.boundUserId ?? null,
        cleanBoundName,
        cleanBoundName ? cleanBoundName.toLowerCase() : null,
        params.classId ?? null,
        params.issuedByUserId ?? null,
        params.issuedByName ?? null,
        params.status ?? 'available',
        params.claimedAt ?? null,
        params.lastLoginAt ?? null,
        createdAt
      );
    return stripArchiveIdSecret(getArchiveIdById(params.id)!);
  }

  function getArchiveIdByCode(code: string): StoredArchiveIdFull | null {
    const row = sqlite
      .prepare('SELECT * FROM archive_ids WHERE UPPER(code) = UPPER(?)')
      .get(code.trim()) as Parameters<typeof mapArchiveIdRow>[0] | undefined;
    return row ? mapArchiveIdRow(row) : null;
  }

  function getArchiveIdById(id: string): StoredArchiveIdFull | null {
    const row = sqlite.prepare('SELECT * FROM archive_ids WHERE id = ?').get(id) as
      Parameters<typeof mapArchiveIdRow>[0] | undefined;
    return row ? mapArchiveIdRow(row) : null;
  }

  function listArchiveIds(filter?: {
    role?: UserRole;
    issuedByUserId?: string;
    classIds?: string[];
  }): ArchiveIdRecord[] {
    const rows = sqlite
      .prepare('SELECT * FROM archive_ids ORDER BY created_at DESC, id_number DESC')
      .all() as Parameters<typeof mapArchiveIdRow>[0][];
    return rows
      .map(mapArchiveIdRow)
      .filter((rec) => {
        if (filter?.role && rec.role !== filter.role) return false;
        if (filter?.issuedByUserId || filter?.classIds) {
          const matchesIssuer =
            Boolean(filter.issuedByUserId) && rec.issuedByUserId === filter.issuedByUserId;
          const matchesClass =
            Boolean(filter.classIds?.length) &&
            Boolean(rec.classId && filter.classIds!.includes(rec.classId));
          if (!matchesIssuer && !matchesClass) return false;
        }
        return true;
      })
      .map(stripArchiveIdSecret);
  }

  function claimArchiveId(
    id: string,
    userId: string,
    boundName: string,
    nowIso: string
  ): ArchiveIdRecord | null {
    const cleanName = boundName.trim();
    const res = sqlite
      .prepare(
        `UPDATE archive_ids
         SET status = 'active',
             bound_user_id = ?,
             bound_name = ?,
             bound_name_key = ?,
             claimed_at = COALESCE(claimed_at, ?),
             last_login_at = ?,
             revoked_reason = NULL,
             revoked_at = NULL
         WHERE id = ?`
      )
      .run(userId, cleanName, cleanName.toLowerCase(), nowIso, nowIso, id);
    if (res.changes === 0) return null;
    const found = getArchiveIdById(id);
    return found ? stripArchiveIdSecret(found) : null;
  }

  function touchArchiveIdLogin(id: string, nowIso: string): void {
    sqlite.prepare('UPDATE archive_ids SET last_login_at = ? WHERE id = ?').run(nowIso, id);
  }

  function revokeArchiveId(
    id: string,
    reason: string,
    nowIso = new Date().toISOString()
  ): ArchiveIdRecord | null {
    const existing = getArchiveIdById(id);
    if (!existing) return null;
    sqlite
      .prepare(
        `UPDATE archive_ids
         SET status = 'revoked',
             revoked_reason = ?,
             revoked_from_name = COALESCE(bound_name, revoked_from_name),
             bound_user_id = NULL,
             bound_name = NULL,
             bound_name_key = NULL,
             revoked_at = ?
         WHERE id = ?`
      )
      .run(reason, nowIso, id);
    if (existing.boundUserId) {
      sqlite
        .prepare(
          'UPDATE profiles SET archive_id_code = NULL, archive_id_number = NULL WHERE id = ?'
        )
        .run(existing.boundUserId);
    }
    const updated = getArchiveIdById(id);
    return updated ? stripArchiveIdSecret(updated) : null;
  }

  function reissueArchiveId(
    id: string,
    passwordHash: string,
    resetBinding: boolean
  ): ArchiveIdRecord | null {
    const existing = getArchiveIdById(id);
    if (!existing) return null;
    if (resetBinding) {
      if (existing.boundUserId) {
        sqlite
          .prepare(
            'UPDATE profiles SET archive_id_code = NULL, archive_id_number = NULL WHERE id = ?'
          )
          .run(existing.boundUserId);
      }
      sqlite
        .prepare(
          `UPDATE archive_ids
           SET password_hash = ?,
               status = 'available',
               bound_user_id = NULL,
               bound_name = NULL,
               bound_name_key = NULL,
               claimed_at = NULL,
               last_login_at = NULL,
               revoked_reason = NULL,
               revoked_at = NULL
           WHERE id = ?`
        )
        .run(passwordHash, id);
    } else {
      sqlite
        .prepare(
          `UPDATE archive_ids
           SET password_hash = ?,
               status = CASE WHEN bound_user_id IS NOT NULL THEN 'active' ELSE 'available' END,
               last_login_at = ?,
               revoked_reason = NULL,
               revoked_at = NULL
           WHERE id = ?`
        )
        .run(passwordHash, new Date().toISOString(), id);
    }
    const updated = getArchiveIdById(id);
    return updated ? stripArchiveIdSecret(updated) : null;
  }

  function expireInactiveArchiveIds(nowMs = Date.now()): {
    expiredCount: number;
    expiredCodes: string[];
  } {
    const activePlayers = sqlite
      .prepare(
        `SELECT id, code, bound_user_id, bound_name, last_login_at
         FROM archive_ids
         WHERE role = 'player' AND status = 'active' AND last_login_at IS NOT NULL`
      )
      .all() as Array<{
      id: string;
      code: string;
      bound_user_id: string | null;
      bound_name: string | null;
      last_login_at: string;
    }>;

    const expiredCodes: string[] = [];
    const nowIso = new Date(nowMs).toISOString();

    for (const row of activePlayers) {
      const lastMs = Date.parse(row.last_login_at);
      if (Number.isFinite(lastMs) && nowMs - lastMs > ARCHIVE_ID_INACTIVITY_MS) {
        revokeArchiveId(row.id, 'inactivity_30d', nowIso);
        expiredCodes.push(row.code);
      }
    }

    return { expiredCount: expiredCodes.length, expiredCodes };
  }

  function createBackup(): BackupFileInfo {
    fs.mkdirSync(backupDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `chronoquest-backup-${stamp}.db`;
    const fullPath = path.join(backupDir, filename);
    const safeEscaped = fullPath.replace(/'/g, "''");
    sqlite.exec(`VACUUM INTO '${safeEscaped}';`);
    const stat = fs.statSync(fullPath);
    return {
      filename,
      sizeBytes: stat.size,
      createdAt: stat.mtime.toISOString(),
    };
  }

  function listBackups(): BackupFileInfo[] {
    if (!fs.existsSync(backupDir)) return [];
    const files = fs
      .readdirSync(backupDir)
      .filter((f) => f.endsWith('.db'))
      .map((filename) => {
        const stat = fs.statSync(path.join(backupDir, filename));
        return {
          filename,
          sizeBytes: stat.size,
          createdAt: stat.mtime.toISOString(),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return files;
  }

  function getConfigValue(key: string): string | null {
    const row = sqlite.prepare('SELECT value FROM server_config WHERE key = ?').get(key) as
      { value: string } | undefined;
    return row ? row.value : null;
  }

  function setConfigValueOnce(key: string, value: string): boolean {
    const res = sqlite
      .prepare('INSERT OR IGNORE INTO server_config (key, value) VALUES (?, ?)')
      .run(key, value);
    return Number(res.changes) > 0;
  }

  return {
    sqlite,
    getProfile,
    upsertProfile,
    deleteUserAccount,
    createAuthUser,
    getAuthUserByEmail,
    getAuthUserByUserId,
    getAuthUserByClassAndName,
    updateAuthPassword,
    setPasswordResetCode,
    createClassroom,
    getClassroomById,
    getClassroomByInviteCode,
    listClassroomsForOwner,
    listAllClassrooms,
    listClassLeaderboard,
    getClassStudentProgress,
    getQuestProgress,
    listQuestProgressForUser,
    upsertQuestProgress,
    listAuthoredScenarios,
    getAuthoredScenario,
    insertAuthoredScenario,
    updateScenarioModeration,
    listLeaderboardPeers,
    getAnalyticsCounters,
    incrementAnalytics,
    recordFunnelEvent,
    getFunnelAnalytics,
    createFeedbackReport,
    listFeedbackReports,
    resolveFeedbackReport,
    recordServerError,
    listServerErrors,
    listAllUsersSummary,
    hasAnyAdminArchiveId,
    getNextArchiveIdNumber,
    createArchiveId,
    getArchiveIdByCode,
    getArchiveIdById,
    listArchiveIds,
    claimArchiveId,
    touchArchiveIdLogin,
    revokeArchiveId,
    reissueArchiveId,
    expireInactiveArchiveIds,
    createBackup,
    listBackups,
    getConfigValue,
    setConfigValueOnce,
    close: () => sqlite.close(),
  };
}
