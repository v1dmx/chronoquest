import type { EpochId } from '../data/quests.ts';

export type UserRole = 'player' | 'curator' | 'historian' | 'admin';

export type ArchiveLogCategory = 'map' | 'fact' | 'timeline' | 'scene_fact';

export interface ArchiveLogEntry {
  entryId: string;
  questId: string;
  eventKey: string;
  sequenceNumber: number;
  category: ArchiveLogCategory;
  title: string;
  detail: string;
  dateLabel?: string;
  milestonesSummary?: string[];
  recordedAt: string;
}

export interface ArchivalUser {
  id: string;
  name: string;
  role: UserRole;
  groupLabel: string;
  sessionToken: string;
}

export interface PlayerProfile extends ArchivalUser {
  xp: number;
  reputation: number;
  unlockedEpochs: Exclude<EpochId, 'all'>[];
  currentSessionId: string;
  completedSceneIds: string[];
  solvedQuestIds: string[];
  openedArtifactIds: string[];
  correctDecisions: number;
  totalDecisions: number;
  email?: string | null;
  classId?: string | null;
  className?: string | null;
  classInviteCode?: string | null;
  achievements?: string[];
  isRegistered?: boolean;
  archiveIdCode?: string | null;
  archiveIdNumber?: number | null;
  idLastLoginAt?: string | null;
  idExpiresAt?: string | null;
  idDaysRemaining?: number | null;
  archiveLogByQuest?: Record<string, ArchiveLogEntry[]>;
}

export type ArchiveIdStatus = 'available' | 'active' | 'revoked';

export interface ArchiveIdRecord {
  id: string;
  code: string;
  idNumber: number;
  role: UserRole;
  boundUserId: string | null;
  boundName: string | null;
  classId: string | null;
  className: string | null;
  issuedByUserId: string | null;
  issuedByName: string | null;
  status: ArchiveIdStatus;
  revokedReason: string | null;
  revokedFromName: string | null;
  claimedAt: string | null;
  lastLoginAt: string | null;
  expiresAt: string | null;
  daysRemaining: number | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface IssuedArchiveIdSlip {
  record: ArchiveIdRecord;
  initialPassword: string;
}

export interface ArchiveIdAuthStatus {
  adminExists: boolean;
  suggestedAdminCode: string;
  inactivityDaysLimit: number;
}

export interface QuestProgressRecord {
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
  mapFeedback?: string | null;
  solvedFactInsights?: Array<{ factId: string; causeId: string; insight: string }>;
  revealedMilestoneYears?: Record<string, string>;
  restoredTruth?: string | null;
  updatedAt?: string;
}

export interface MapVerifyResult {
  correct: boolean;
  xpAwarded: number;
  attempts: number;
  feedback: string;
  explanation: string;
  sourceTitle: string;
  sourceUrl: string;
  progress: QuestProgressRecord;
  profile: PlayerProfile;
}

export interface FactsVerifyResult {
  allCorrect: boolean;
  newlyVerifiedIds: string[];
  verifiedFactIds: string[];
  wrongFactTitles: string[];
  xpAwarded: number;
  attempts: number;
  feedback: string;
  explanations: Array<{ factId: string; title: string; detail: string }>;
  insights: Array<{ factId: string; causeId: string; insight: string }>;
  sourceTitle: string;
  sourceUrl: string;
  progress: QuestProgressRecord;
  profile: PlayerProfile;
}

export interface TimelineSealResult {
  verified: boolean;
  alreadySealed?: boolean;
  correctPositions?: number;
  total?: number;
  xpAwarded: number;
  attempts: number;
  error?: string;
  explanation?: string;
  restoredTruth?: string;
  revealedMilestoneYears?: Record<string, string>;
  sourceTitle?: string;
  sourceUrl?: string;
  progress?: QuestProgressRecord;
  profile: PlayerProfile;
}

export interface HistoricalFactCard {
  eventDate: string;
  realOutcome: string;
  mapUrl: string;
  imageUrl: string;
  sourceProvenance: string;
}

export interface SceneChoice {
  choiceId: string;
  label: string;
  hintNote: string;
  isOptimal: boolean;
  xpReward: number;
  reputationDelta: number;
  nextNodeId: string | null;
  outcomeNarrative: string;
}

export interface SceneNode {
  nodeId: string;
  questId: string;
  stepIndex: number;
  locationLabel: string;
  dateLabel: string;
  eventText: string;
  promptQuestion: string;
  choices: SceneChoice[];
  factCard: HistoricalFactCard;
}

export interface SceneChoicePublic {
  choiceId: string;
  label: string;
  xpReward: number;
}

export interface SceneNodePublic {
  nodeId: string;
  questId: string;
  stepIndex: number;
  locationLabel: string;
  dateLabel: string;
  eventText: string;
  promptQuestion: string;
  choices: SceneChoicePublic[];
  completedFactCard?: HistoricalFactCard;
}

export interface SceneEvaluationResult {
  nodeId: string;
  choiceId: string;
  isOptimal: boolean;
  xpAwarded: number;
  reputationDelta: number;
  outcomeNarrative: string;
  nextNodeId: string | null;
  factCard: HistoricalFactCard;
  profile: PlayerProfile;
  alreadyCompleted?: boolean;
  sourceUrl?: string;
  sourceTitle?: string;
  source: 'server' | 'offline-cache';
}

export interface ClassLeaderboardEntry {
  id: string;
  name: string;
  groupLabel: string;
  xp: number;
  reputation: number;
  solvedCount: number;
  accuracyPct: number;
  isCurrentUser?: boolean;
}

export interface ClassroomRecord {
  id: string;
  name: string;
  inviteCode: string;
  ownerUserId: string;
  studentCount: number;
  createdAt: string;
}

export interface ClassStudentProgress {
  userId: string;
  name: string;
  xp: number;
  reputation: number;
  solvedCount: number;
  solvedQuestIds: string[];
  completedScenesCount: number;
  accuracyPct: number;
  totalAttempts: number;
  lastActiveAt: string;
}

export interface ClassErrorHotspot {
  questId: string;
  questTitle: string;
  stage: 'map' | 'facts' | 'timeline' | 'scenes';
  stageLabel: string;
  wrongAttempts: number;
  totalAttempts: number;
  errorRatePct: number;
}

export interface ClassProgressReport {
  classroom: ClassroomRecord;
  students: ClassStudentProgress[];
  errorHotspots: ClassErrorHotspot[];
}

export interface SourceVerificationResult {
  verified: boolean;
  checks: {
    hasProvenance: boolean;
    hasDating: boolean;
    hasChoices: boolean;
    hasCoordinates: boolean;
  };
  message: string;
}

export type ScenarioModerationStatus = 'pending' | 'approved' | 'rejected';

export interface AuthoredScenarioRecord {
  id: string;
  title: string;
  epochId: Exclude<EpochId, 'all'>;
  epochLabel: string;
  dateSpan: string;
  coordinates: string;
  region: string;
  summary: string;
  historicalMyth: string;
  sourceProvenance: string;
  authorUserId?: string;
  authorName: string;
  completenessChecked: boolean;
  verifiedByArchive: boolean;
  moderationStatus: ScenarioModerationStatus;
  moderatedBy?: string | null;
  moderatorNote?: string | null;
  createdAt: string;
  nodes: SceneNode[];
}

export interface FunnelAnalytics {
  sessionsStarted: number;
  questsStarted: number;
  questsCompleted: number;
  returnVisits: number;
  stageCompletionPct: {
    map: number;
    facts: number;
    timeline: number;
    scenes: number;
  };
  questAccuracy: Array<{
    questId: string;
    questTitle: string;
    attempts: number;
    accuracyPct: number;
  }>;
  hypothesis: {
    statement: string;
    earlyUsersAccuracyPct: number;
    experiencedUsersAccuracyPct: number;
    earlySampleSize: number;
    experiencedSampleSize: number;
    supported: boolean;
  };
}

export interface AnalyticsSummary {
  totalScenesSolved: number;
  totalArtifactsOpened: number;
  totalQuestsSealed: number;
  avgAccuracyPct: number;
  completionRatePct: number;
  funnel?: FunnelAnalytics;
}

export type FeedbackReportType = 'fact_error' | 'bug' | 'feedback';

export interface FeedbackReportRecord {
  id: string;
  userId: string | null;
  userName: string;
  questId: string | null;
  reportType: FeedbackReportType;
  message: string;
  status: 'open' | 'resolved';
  adminNote?: string | null;
  createdAt: string;
}

export interface ServerErrorRecord {
  id: number;
  route: string;
  method: string;
  message: string;
  stackPreview?: string | null;
  createdAt: string;
}

export interface BackupFileInfo {
  filename: string;
  sizeBytes: number;
  createdAt: string;
}

export interface AdminOverview {
  users: Array<{
    id: string;
    name: string;
    email: string | null;
    archiveIdCode?: string | null;
    role: UserRole;
    className: string | null;
    xp: number;
    solvedCount: number;
    lastActiveAt: string | null;
  }>;
  classes: ClassroomRecord[];
  reports: FeedbackReportRecord[];
  errors: ServerErrorRecord[];
  backups: BackupFileInfo[];
  funnel: FunnelAnalytics;
}

export interface ISynchronize {
  connect(): Promise<boolean>;
  syncProgress(profile: PlayerProfile): Promise<PlayerProfile>;
  cacheOffline(snapshot: OfflineArchiveSnapshot): void;
}

export interface OfflineArchiveSnapshot {
  profile: PlayerProfile;
  scenesByQuest: Record<string, SceneNodePublic[]>;
  authoredScenarios: AuthoredScenarioRecord[];
  lastSyncedAt: string;
}
