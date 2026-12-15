import type { QuestCase } from '../data/quests';
import { QUEST_CASES } from '../data/quests';
import { SCENARIO_NODES_BY_QUEST } from '../data/scenarioNodes';
import type { ServerMarginHint } from '../../server/contentStore';
import type {
  AdminOverview,
  AnalyticsSummary,
  ArchiveIdAuthStatus,
  ArchiveIdRecord,
  AuthoredScenarioRecord,
  BackupFileInfo,
  IssuedArchiveIdSlip,
  ClassLeaderboardEntry,
  ClassProgressReport,
  ClassroomRecord,
  FactsVerifyResult,
  FeedbackReportRecord,
  FeedbackReportType,
  ISynchronize,
  MapVerifyResult,
  OfflineArchiveSnapshot,
  PlayerProfile,
  QuestProgressRecord,
  ScenarioModerationStatus,
  SceneEvaluationResult,
  SceneNodePublic,
  SourceVerificationResult,
  TimelineSealResult,
  UserRole,
} from '../types/umlDomain';

const OFFLINE_CACHE_KEY = 'chronoquest_offline_cache_v1';

export interface ElevationStatus {
  envConfigured: boolean;
  passcodeConfigured: boolean;
  canClaimFirstRun: boolean;
  adminConfigured?: boolean;
  canClaimAdminFirstRun?: boolean;
  currentRole: UserRole;
}

export function createInitialOfflineProfile(solvedQuestIds: string[] = []): PlayerProfile {
  return {
    id: 'agent-local-01',
    name: 'Следователь архива',
    role: 'player',
    groupLabel: 'Свободный исследователь',
    sessionToken: '',
    xp: 75,
    reputation: 64,
    unlockedEpochs: ['antiquity', 'medieval', 'age_of_discovery', 'twentieth_century'],
    currentSessionId: `local-${Date.now()}`,
    completedSceneIds: [],
    solvedQuestIds,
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
}

export class ArchiveSyncClient implements ISynchronize {
  private online = false;
  private sessionToken: string | null = null;
  private connectPromise: Promise<boolean> | null = null;
  private hydratedProgress: Record<string, QuestProgressRecord> = {};

  isConnected(): boolean {
    return this.online;
  }

  getHydratedProgress(): Record<string, QuestProgressRecord> {
    return this.hydratedProgress;
  }

  private buildHeaders(withJson = true): Record<string, string> {
    const headers: Record<string, string> = {
      'X-Requested-With': 'ChronoQuest',
    };
    if (withJson) {
      headers['Content-Type'] = 'application/json';
    }
    if (this.sessionToken) {
      headers['Authorization'] = `Bearer ${this.sessionToken}`;
    }
    return headers;
  }

  private async fetchWithAuth(url: string, init: RequestInit, withJson = true): Promise<Response> {
    if (!this.sessionToken) {
      await this.connect();
    }
    let res = await fetch(url, {
      ...init,
      credentials: 'include',
      headers: {
        ...this.buildHeaders(withJson),
        ...((init.headers as Record<string, string> | undefined) ?? {}),
      },
    });
    if (res.status === 401) {
      this.sessionToken = null;
      const reconnected = await this.connect();
      if (reconnected) {
        res = await fetch(url, {
          ...init,
          credentials: 'include',
          headers: {
            ...this.buildHeaders(withJson),
            ...((init.headers as Record<string, string> | undefined) ?? {}),
          },
        });
      }
    }
    return res;
  }

  readOfflineSnapshot(): OfflineArchiveSnapshot | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(OFFLINE_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as OfflineArchiveSnapshot;
      if (parsed?.profile) {
        parsed.profile.sessionToken = '';
      }
      return parsed;
    } catch {
      return null;
    }
  }

  cacheOffline(snapshot: OfflineArchiveSnapshot): void {
    if (typeof window === 'undefined') return;
    try {
      const sanitized: OfflineArchiveSnapshot = {
        ...snapshot,
        profile: {
          ...snapshot.profile,
          sessionToken: '',
        },
      };
      window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignore quota errors cleanly
    }
  }

  private updateCachedProfile(profile: PlayerProfile): void {
    const existing = this.readOfflineSnapshot();
    this.cacheOffline({
      profile: { ...profile, sessionToken: '' },
      scenesByQuest: existing?.scenesByQuest || SCENARIO_NODES_BY_QUEST,
      authoredScenarios: existing?.authoredScenarios || [],
      lastSyncedAt: new Date().toISOString(),
    });
  }

  async connect(): Promise<boolean> {
    if (this.connectPromise) {
      return this.connectPromise;
    }
    this.connectPromise = (async () => {
      try {
        const cached = this.readOfflineSnapshot();
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          credentials: 'include',
          headers: this.buildHeaders(true),
          body: JSON.stringify({
            name: cached?.profile.name || 'Следователь архива',
            groupLabel: cached?.profile.groupLabel || 'Свободный исследователь',
          }),
        });
        if (!res.ok) throw new Error('Session endpoint failed');
        const data = (await res.json()) as {
          profile: PlayerProfile;
          sessionToken?: string;
          progressByQuest?: Record<string, QuestProgressRecord>;
        };
        if (data.sessionToken) {
          this.sessionToken = data.sessionToken;
        }
        if (data.progressByQuest) {
          this.hydratedProgress = data.progressByQuest;
        }
        this.online = true;
        this.updateCachedProfile(data.profile);
        return true;
      } catch {
        this.online = false;
        return false;
      } finally {
        this.connectPromise = null;
      }
    })();
    return this.connectPromise;
  }

  async fetchPublicQuests(): Promise<QuestCase[]> {
    try {
      const res = await fetch('/api/quests', { credentials: 'include' });
      if (!res.ok) return QUEST_CASES;
      const data = (await res.json()) as { quests: QuestCase[] };
      return Array.isArray(data.quests) && data.quests.length > 0 ? data.quests : QUEST_CASES;
    } catch {
      return QUEST_CASES;
    }
  }

  async fetchAllProgress(): Promise<{
    profile: PlayerProfile;
    progressByQuest: Record<string, QuestProgressRecord>;
  } | null> {
    try {
      const res = await this.fetchWithAuth('/api/progress', { method: 'GET' }, false);
      if (!res.ok) return null;
      const data = (await res.json()) as {
        profile: PlayerProfile;
        progressByQuest: Record<string, QuestProgressRecord>;
      };
      this.online = true;
      this.hydratedProgress = data.progressByQuest;
      this.updateCachedProfile(data.profile);
      return data;
    } catch {
      this.online = false;
      return null;
    }
  }

  async registerEmail(payload: {
    email: string;
    password: string;
    name: string;
    role: 'player' | 'curator';
    className?: string;
    inviteCode?: string;
    consentAccepted: boolean;
  }): Promise<{
    ok: boolean;
    profile?: PlayerProfile;
    progressByQuest?: Record<string, QuestProgressRecord>;
    error?: string;
  }> {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        credentials: 'include',
        headers: this.buildHeaders(true),
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        profile?: PlayerProfile;
        sessionToken?: string;
        progressByQuest?: Record<string, QuestProgressRecord>;
        error?: string;
      };
      if (!res.ok || !data.profile) {
        return { ok: false, error: data.error || 'Не удалось завершить регистрацию.' };
      }
      if (data.sessionToken) this.sessionToken = data.sessionToken;
      if (data.progressByQuest) this.hydratedProgress = data.progressByQuest;
      this.online = true;
      this.updateCachedProfile(data.profile);
      return { ok: true, profile: data.profile, progressByQuest: data.progressByQuest };
    } catch {
      this.online = false;
      return { ok: false, error: 'Сервер недоступен для регистрации.' };
    }
  }

  async loginEmail(
    email: string,
    password: string
  ): Promise<{
    ok: boolean;
    profile?: PlayerProfile;
    progressByQuest?: Record<string, QuestProgressRecord>;
    error?: string;
  }> {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: this.buildHeaders(true),
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        profile?: PlayerProfile;
        sessionToken?: string;
        progressByQuest?: Record<string, QuestProgressRecord>;
        error?: string;
      };
      if (!res.ok || !data.profile) {
        return { ok: false, error: data.error || 'Неверный email или пароль.' };
      }
      if (data.sessionToken) this.sessionToken = data.sessionToken;
      if (data.progressByQuest) this.hydratedProgress = data.progressByQuest;
      this.online = true;
      this.updateCachedProfile(data.profile);
      return { ok: true, profile: data.profile, progressByQuest: data.progressByQuest };
    } catch {
      this.online = false;
      return { ok: false, error: 'Сервер недоступен для входа.' };
    }
  }

  async studentEnterClass(payload: {
    inviteCode: string;
    name: string;
    pin: string;
    consentAccepted: boolean;
  }): Promise<{
    ok: boolean;
    profile?: PlayerProfile;
    progressByQuest?: Record<string, QuestProgressRecord>;
    isNewAccount?: boolean;
    error?: string;
  }> {
    try {
      const res = await fetch('/api/auth/student-enter', {
        method: 'POST',
        credentials: 'include',
        headers: this.buildHeaders(true),
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        profile?: PlayerProfile;
        sessionToken?: string;
        progressByQuest?: Record<string, QuestProgressRecord>;
        isNewAccount?: boolean;
        error?: string;
      };
      if (!res.ok || !data.profile) {
        return { ok: false, error: data.error || 'Не удалось войти в класс.' };
      }
      if (data.sessionToken) this.sessionToken = data.sessionToken;
      if (data.progressByQuest) this.hydratedProgress = data.progressByQuest;
      this.online = true;
      this.updateCachedProfile(data.profile);
      return {
        ok: true,
        profile: data.profile,
        progressByQuest: data.progressByQuest,
        isNewAccount: data.isNewAccount,
      };
    } catch {
      this.online = false;
      return { ok: false, error: 'Сервер недоступен для входа в класс.' };
    }
  }

  async getArchiveIdAuthStatus(): Promise<ArchiveIdAuthStatus | null> {
    try {
      const res = await fetch('/api/auth/id-status', {
        credentials: 'include',
        headers: this.buildHeaders(false),
      });
      if (!res.ok) return null;
      this.online = true;
      return (await res.json()) as ArchiveIdAuthStatus;
    } catch {
      return null;
    }
  }

  async bootstrapAdminId(payload: { name: string; password: string; idCode?: string }): Promise<{
    ok: boolean;
    profile?: PlayerProfile;
    archiveId?: ArchiveIdRecord;
    progressByQuest?: Record<string, QuestProgressRecord>;
    error?: string;
  }> {
    try {
      const res = await fetch('/api/auth/bootstrap-admin', {
        method: 'POST',
        credentials: 'include',
        headers: this.buildHeaders(true),
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        profile?: PlayerProfile;
        archiveId?: ArchiveIdRecord;
        sessionToken?: string;
        progressByQuest?: Record<string, QuestProgressRecord>;
        error?: string;
      };
      if (!res.ok || !data.profile) {
        return { ok: false, error: data.error || 'Не удалось создать главный ID администратора.' };
      }
      if (data.sessionToken) this.sessionToken = data.sessionToken;
      if (data.progressByQuest) this.hydratedProgress = data.progressByQuest;
      this.online = true;
      this.updateCachedProfile(data.profile);
      return {
        ok: true,
        profile: data.profile,
        archiveId: data.archiveId,
        progressByQuest: data.progressByQuest,
      };
    } catch {
      this.online = false;
      return { ok: false, error: 'Сервер недоступен.' };
    }
  }

  async loginWithArchiveId(payload: {
    code: string;
    password: string;
    name?: string;
    roleHint?: UserRole;
    consentAccepted?: boolean;
  }): Promise<{
    ok: boolean;
    profile?: PlayerProfile;
    progressByQuest?: Record<string, QuestProgressRecord>;
    isFirstClaim?: boolean;
    revokedReason?: string;
    error?: string;
  }> {
    try {
      const res = await fetch('/api/auth/id-login', {
        method: 'POST',
        credentials: 'include',
        headers: this.buildHeaders(true),
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        profile?: PlayerProfile;
        sessionToken?: string;
        progressByQuest?: Record<string, QuestProgressRecord>;
        isFirstClaim?: boolean;
        revokedReason?: string;
        error?: string;
      };
      if (!res.ok || !data.profile) {
        return {
          ok: false,
          revokedReason: data.revokedReason,
          error: data.error || 'Не удалось войти по архивному ID.',
        };
      }
      if (data.sessionToken) this.sessionToken = data.sessionToken;
      if (data.progressByQuest) this.hydratedProgress = data.progressByQuest;
      this.online = true;
      this.updateCachedProfile(data.profile);
      return {
        ok: true,
        profile: data.profile,
        progressByQuest: data.progressByQuest,
        isFirstClaim: data.isFirstClaim,
      };
    } catch {
      this.online = false;
      return { ok: false, error: 'Сервер недоступен для входа по ID.' };
    }
  }

  async listArchiveIds(): Promise<{ ids: ArchiveIdRecord[]; inactivityDaysLimit: number } | null> {
    try {
      const res = await this.fetchWithAuth('/api/archive-ids', { method: 'GET' }, false);
      if (!res.ok) return null;
      return (await res.json()) as { ids: ArchiveIdRecord[]; inactivityDaysLimit: number };
    } catch {
      return null;
    }
  }

  async issueArchiveIds(payload: {
    role: UserRole;
    count: number;
    classId?: string | null;
    password?: string;
    boundName?: string;
  }): Promise<{ ok: boolean; issued?: IssuedArchiveIdSlip[]; error?: string }> {
    try {
      const res = await this.fetchWithAuth(
        '/api/archive-ids/issue',
        { method: 'POST', body: JSON.stringify(payload) },
        true
      );
      const data = (await res.json()) as { issued?: IssuedArchiveIdSlip[]; error?: string };
      if (!res.ok || !data.issued) {
        return { ok: false, error: data.error || 'Не удалось выпустить ID.' };
      }
      return { ok: true, issued: data.issued };
    } catch {
      return { ok: false, error: 'Сервер недоступен.' };
    }
  }

  async reissueArchiveId(
    id: string,
    payload: { password?: string; resetBinding?: boolean }
  ): Promise<{ ok: boolean; record?: ArchiveIdRecord; newPassword?: string; error?: string }> {
    try {
      const res = await this.fetchWithAuth(
        `/api/archive-ids/${encodeURIComponent(id)}/reissue`,
        { method: 'POST', body: JSON.stringify(payload) },
        true
      );
      const data = (await res.json()) as {
        record?: ArchiveIdRecord;
        newPassword?: string;
        error?: string;
      };
      if (!res.ok || !data.record) {
        return { ok: false, error: data.error || 'Не удалось переактивировать ID.' };
      }
      return { ok: true, record: data.record, newPassword: data.newPassword };
    } catch {
      return { ok: false, error: 'Сервер недоступен.' };
    }
  }

  async revokeArchiveId(
    id: string
  ): Promise<{ ok: boolean; record?: ArchiveIdRecord; error?: string }> {
    try {
      const res = await this.fetchWithAuth(
        `/api/archive-ids/${encodeURIComponent(id)}/revoke`,
        { method: 'POST', body: JSON.stringify({}) },
        true
      );
      const data = (await res.json()) as { record?: ArchiveIdRecord; error?: string };
      if (!res.ok || !data.record) {
        return { ok: false, error: data.error || 'Не удалось отозвать ID.' };
      }
      return { ok: true, record: data.record };
    } catch {
      return { ok: false, error: 'Сервер недоступен.' };
    }
  }

  async sweepInactiveArchiveIds(): Promise<{
    ok: boolean;
    expiredCount?: number;
    expiredCodes?: string[];
    ids?: ArchiveIdRecord[];
  }> {
    try {
      const res = await this.fetchWithAuth(
        '/api/admin/archive-ids/sweep-inactive',
        { method: 'POST', body: JSON.stringify({}) },
        true
      );
      const data = (await res.json()) as {
        expiredCount?: number;
        expiredCodes?: string[];
        ids?: ArchiveIdRecord[];
      };
      if (!res.ok) return { ok: false };
      return {
        ok: true,
        expiredCount: data.expiredCount,
        expiredCodes: data.expiredCodes,
        ids: data.ids,
      };
    } catch {
      return { ok: false };
    }
  }

  async logout(): Promise<PlayerProfile> {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: this.buildHeaders(true),
        body: JSON.stringify({}),
      });
    } catch {
      // Ignore network errors on logout
    }
    this.sessionToken = null;
    this.hydratedProgress = {};
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(OFFLINE_CACHE_KEY);
      window.localStorage.removeItem('chronoquest_case_sessions_v1');
      window.localStorage.removeItem('chronoquest_solved_timelines_v1');
    }
    await this.connect();
    return this.readOfflineSnapshot()?.profile ?? createInitialOfflineProfile([]);
  }

  async requestPasswordReset(email: string): Promise<{
    ok: boolean;
    resetCodePreview?: string;
    message?: string;
    error?: string;
  }> {
    try {
      const res = await fetch('/api/auth/request-reset', {
        method: 'POST',
        credentials: 'include',
        headers: this.buildHeaders(true),
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        resetCodePreview?: string;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        return { ok: false, error: data.error || 'Ошибка запроса сброса пароля.' };
      }
      return { ok: true, resetCodePreview: data.resetCodePreview, message: data.message };
    } catch {
      return { ok: false, error: 'Сервер недоступен.' };
    }
  }

  async resetPassword(
    email: string,
    resetCode: string,
    newPassword: string
  ): Promise<{ ok: boolean; message?: string; error?: string }> {
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        credentials: 'include',
        headers: this.buildHeaders(true),
        body: JSON.stringify({ email, resetCode, newPassword }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        return { ok: false, error: data.error || 'Не удалось обновить пароль.' };
      }
      return { ok: true, message: data.message };
    } catch {
      return { ok: false, error: 'Сервер недоступен.' };
    }
  }

  async deleteAccount(passwordOrPin?: string): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await this.fetchWithAuth(
        '/api/auth/account',
        {
          method: 'DELETE',
          body: JSON.stringify({ passwordOrPin }),
        },
        true
      );
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        return { ok: false, error: data.error || 'Не удалось удалить аккаунт.' };
      }
      this.sessionToken = null;
      this.hydratedProgress = {};
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(OFFLINE_CACHE_KEY);
        window.localStorage.removeItem('chronoquest_case_sessions_v1');
        window.localStorage.removeItem('chronoquest_solved_timelines_v1');
      }
      await this.connect();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Сервер недоступен.' };
    }
  }

  async signInProfile(
    name: string,
    groupLabel: string,
    currentProfile: PlayerProfile
  ): Promise<PlayerProfile> {
    const cleanName = name.trim() || currentProfile.name;
    const cleanGroup = groupLabel.trim() || currentProfile.groupLabel;

    try {
      const res = await this.fetchWithAuth(
        '/api/sync',
        {
          method: 'POST',
          body: JSON.stringify({ name: cleanName, groupLabel: cleanGroup }),
        },
        true
      );
      if (!res.ok) throw new Error('Sign in failed');
      const data = (await res.json()) as { profile: PlayerProfile };
      this.online = true;
      this.updateCachedProfile(data.profile);
      return data.profile;
    } catch {
      this.online = false;
      const updated: PlayerProfile = {
        ...currentProfile,
        name: cleanName,
        groupLabel: cleanGroup,
      };
      this.updateCachedProfile(updated);
      return updated;
    }
  }

  async syncProgress(profile: PlayerProfile): Promise<PlayerProfile> {
    try {
      const res = await this.fetchWithAuth(
        '/api/sync',
        {
          method: 'POST',
          body: JSON.stringify({ name: profile.name, groupLabel: profile.groupLabel }),
        },
        true
      );
      if (!res.ok) throw new Error('Sync failed');
      const data = (await res.json()) as { profile: PlayerProfile };
      this.online = true;
      this.updateCachedProfile(data.profile);
      return data.profile;
    } catch {
      this.online = false;
      this.updateCachedProfile(profile);
      return profile;
    }
  }

  async getElevationStatus(): Promise<ElevationStatus | null> {
    try {
      const res = await this.fetchWithAuth('/api/auth/elevation-status', { method: 'GET' }, false);
      if (!res.ok) return null;
      this.online = true;
      return (await res.json()) as ElevationStatus;
    } catch {
      this.online = false;
      return null;
    }
  }

  async claimStaffPasscode(
    targetRole: 'curator' | 'historian' | 'admin',
    passcode: string
  ): Promise<{ ok: boolean; profile?: PlayerProfile; error?: string }> {
    try {
      const res = await this.fetchWithAuth(
        '/api/auth/claim-staff-passcode',
        {
          method: 'POST',
          body: JSON.stringify({ targetRole, passcode }),
        },
        true
      );
      const data = (await res.json()) as { profile?: PlayerProfile; error?: string };
      if (!res.ok || !data.profile) {
        return { ok: false, error: data.error || 'Не удалось задать код доступа.' };
      }
      this.online = true;
      this.updateCachedProfile(data.profile);
      return { ok: true, profile: data.profile };
    } catch {
      this.online = false;
      return { ok: false, error: 'Сервер недоступен для настройки кода доступа.' };
    }
  }

  async elevateRole(
    targetRole: 'curator' | 'historian' | 'admin',
    passcode: string
  ): Promise<{ ok: boolean; profile?: PlayerProfile; error?: string }> {
    try {
      const res = await this.fetchWithAuth(
        '/api/auth/elevate',
        {
          method: 'POST',
          body: JSON.stringify({ targetRole, passcode }),
        },
        true
      );
      const data = (await res.json()) as { profile?: PlayerProfile; error?: string };
      if (!res.ok || !data.profile) {
        return { ok: false, error: data.error || 'Неверный код доступа.' };
      }
      this.online = true;
      this.updateCachedProfile(data.profile);
      return { ok: true, profile: data.profile };
    } catch {
      this.online = false;
      return { ok: false, error: 'Сервер недоступен для проверки кода доступа.' };
    }
  }

  async demoteToPlayer(): Promise<PlayerProfile | null> {
    try {
      const res = await this.fetchWithAuth(
        '/api/auth/demote',
        {
          method: 'POST',
          body: JSON.stringify({}),
        },
        true
      );
      if (!res.ok) return null;
      const data = (await res.json()) as { profile: PlayerProfile };
      this.updateCachedProfile(data.profile);
      return data.profile;
    } catch {
      return null;
    }
  }

  // Server-verified Stage I: Map
  async verifyMapNode(questId: string, nodeId: string): Promise<MapVerifyResult> {
    const res = await this.fetchWithAuth(
      `/api/quests/${encodeURIComponent(questId)}/verify-map`,
      {
        method: 'POST',
        body: JSON.stringify({ nodeId }),
      },
      true
    );
    const data = (await res.json()) as MapVerifyResult & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Не удалось проверить координатный узел.');
    }
    this.online = true;
    this.hydratedProgress[questId] = data.progress;
    this.updateCachedProfile(data.profile);
    return data;
  }

  // Server-verified Stage II: Facts
  async verifyFactLinks(
    questId: string,
    factLinks: Record<string, string>
  ): Promise<FactsVerifyResult> {
    const res = await this.fetchWithAuth(
      `/api/quests/${encodeURIComponent(questId)}/verify-facts`,
      {
        method: 'POST',
        body: JSON.stringify({ factLinks }),
      },
      true
    );
    const data = (await res.json()) as FactsVerifyResult & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Не удалось проверить связи фактов.');
    }
    this.online = true;
    this.hydratedProgress[questId] = data.progress;
    this.updateCachedProfile(data.profile);
    return data;
  }

  // Server-verified Stage III: Timeline Wax Seal
  async sealTimelineOnServer(
    profile: PlayerProfile,
    questId: string,
    timelineOrder: string[]
  ): Promise<TimelineSealResult> {
    try {
      const res = await this.fetchWithAuth(
        `/api/quests/${encodeURIComponent(questId)}/seal-timeline`,
        {
          method: 'POST',
          body: JSON.stringify({ timelineOrder }),
        },
        true
      );
      const data = (await res.json()) as TimelineSealResult;
      if (data.profile) {
        this.updateCachedProfile(data.profile);
      }
      if (data.progress) {
        this.hydratedProgress[questId] = data.progress;
      }
      if (res.status === 422) {
        this.online = true;
        return {
          ...data,
          verified: false,
          profile: data.profile || profile,
        };
      }
      if (!res.ok) {
        return {
          verified: false,
          xpAwarded: 0,
          attempts: 0,
          error: data.error || 'Не удалось скрепить хронологию на сервере.',
          profile,
        };
      }
      this.online = true;
      return data;
    } catch {
      this.online = false;
      return {
        verified: false,
        xpAwarded: 0,
        attempts: 0,
        error: 'Нет связи с сервером архива для проверки хронологии.',
        profile,
      };
    }
  }

  // Server-generated margin hint
  async fetchMarginHint(params: {
    questId: string;
    stage: 'map' | 'facts' | 'timeline';
    selectedMapNode?: string | null;
    verifiedFactIds?: string[];
    timelineOrder?: string[];
  }): Promise<ServerMarginHint | null> {
    try {
      const res = await this.fetchWithAuth(
        `/api/quests/${encodeURIComponent(params.questId)}/hint`,
        {
          method: 'POST',
          body: JSON.stringify({
            stage: params.stage,
            selectedMapNode: params.selectedMapNode,
            verifiedFactIds: params.verifiedFactIds,
            timelineOrder: params.timelineOrder,
          }),
        },
        true
      );
      if (!res.ok) return null;
      const data = (await res.json()) as { hint: ServerMarginHint };
      return data.hint;
    } catch {
      return null;
    }
  }

  async fetchQuestScenes(
    questId: string,
    _completedSceneIds: string[] = []
  ): Promise<SceneNodePublic[]> {
    try {
      const res = await fetch(`/api/quests/${encodeURIComponent(questId)}/scenes`, {
        credentials: 'include',
        headers: this.buildHeaders(false),
      });
      if (!res.ok) throw new Error('Failed to load scenes');
      const data = (await res.json()) as { scenes: SceneNodePublic[] };
      this.online = true;
      const existing = this.readOfflineSnapshot();
      if (existing) {
        this.cacheOffline({
          ...existing,
          scenesByQuest: {
            ...existing.scenesByQuest,
            [questId]: data.scenes,
          },
        });
      }
      return data.scenes;
    } catch {
      this.online = false;
      const cached = this.readOfflineSnapshot();
      return cached?.scenesByQuest[questId] ?? [];
    }
  }

  async evaluateSceneChoice(
    _profile: PlayerProfile,
    questId: string,
    nodeId: string,
    choiceId: string
  ): Promise<SceneEvaluationResult> {
    const res = await this.fetchWithAuth(
      '/api/scenes/evaluate',
      {
        method: 'POST',
        body: JSON.stringify({ questId, nodeId, choiceId }),
      },
      true
    );
    if (!res.ok) {
      throw new Error('Для оценки сюжетного выбора требуется подключение к серверу архива.');
    }
    const data = (await res.json()) as SceneEvaluationResult;
    this.online = true;
    this.updateCachedProfile(data.profile);
    return data;
  }

  // Classrooms & Teacher Dashboard
  async createClassroom(name: string): Promise<{
    ok: boolean;
    classroom?: ClassroomRecord;
    profile?: PlayerProfile;
    error?: string;
  }> {
    try {
      const res = await this.fetchWithAuth(
        '/api/classes',
        {
          method: 'POST',
          body: JSON.stringify({ name }),
        },
        true
      );
      const data = (await res.json()) as {
        classroom?: ClassroomRecord;
        profile?: PlayerProfile;
        error?: string;
      };
      if (!res.ok || !data.classroom) {
        return { ok: false, error: data.error || 'Не удалось создать класс.' };
      }
      if (data.profile) this.updateCachedProfile(data.profile);
      return { ok: true, classroom: data.classroom, profile: data.profile };
    } catch {
      return { ok: false, error: 'Сервер недоступен.' };
    }
  }

  async fetchMyClasses(): Promise<{
    ownedClasses: ClassroomRecord[];
    joinedClass: ClassroomRecord | null;
  }> {
    try {
      const res = await this.fetchWithAuth('/api/classes/mine', { method: 'GET' }, false);
      if (!res.ok) return { ownedClasses: [], joinedClass: null };
      return (await res.json()) as {
        ownedClasses: ClassroomRecord[];
        joinedClass: ClassroomRecord | null;
      };
    } catch {
      return { ownedClasses: [], joinedClass: null };
    }
  }

  async joinClassroom(inviteCode: string): Promise<{
    ok: boolean;
    classroom?: ClassroomRecord;
    profile?: PlayerProfile;
    error?: string;
  }> {
    try {
      const res = await this.fetchWithAuth(
        '/api/classes/join',
        {
          method: 'POST',
          body: JSON.stringify({ inviteCode }),
        },
        true
      );
      const data = (await res.json()) as {
        classroom?: ClassroomRecord;
        profile?: PlayerProfile;
        error?: string;
      };
      if (!res.ok || !data.classroom) {
        return { ok: false, error: data.error || 'Не удалось присоединиться к классу.' };
      }
      if (data.profile) this.updateCachedProfile(data.profile);
      return { ok: true, classroom: data.classroom, profile: data.profile };
    } catch {
      return { ok: false, error: 'Сервер недоступен.' };
    }
  }

  async fetchClassProgress(classId: string): Promise<ClassProgressReport | null> {
    try {
      const res = await this.fetchWithAuth(
        `/api/classes/${encodeURIComponent(classId)}/progress`,
        { method: 'GET' },
        false
      );
      if (!res.ok) return null;
      return (await res.json()) as ClassProgressReport;
    } catch {
      return null;
    }
  }

  async downloadClassCsv(classId: string, filenamePrefix = 'chronoquest-class'): Promise<boolean> {
    try {
      const res = await this.fetchWithAuth(
        `/api/classes/${encodeURIComponent(classId)}/export.csv`,
        { method: 'GET' },
        false
      );
      if (!res.ok) return false;
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${filenamePrefix}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      return true;
    } catch {
      return false;
    }
  }

  async fetchLeaderboard(profile: PlayerProfile): Promise<{
    accessDenied?: boolean;
    entries: ClassLeaderboardEntry[];
    analytics: AnalyticsSummary | null;
  }> {
    try {
      const res = await this.fetchWithAuth('/api/curator/leaderboard', { method: 'GET' }, false);
      if (res.status === 401 || res.status === 403) {
        this.online = true;
        return { accessDenied: true, entries: [], analytics: null };
      }
      if (!res.ok) throw new Error('Leaderboard fetch failed');
      const data = (await res.json()) as {
        entries: ClassLeaderboardEntry[];
        analytics: AnalyticsSummary;
      };
      this.online = true;
      return data;
    } catch {
      this.online = false;
      if (profile.role !== 'curator' && profile.role !== 'admin') {
        return { accessDenied: true, entries: [], analytics: null };
      }
      return { entries: [], analytics: null };
    }
  }

  async fetchAuthoredScenarios(): Promise<AuthoredScenarioRecord[]> {
    try {
      const res = await fetch('/api/author/scenarios', {
        credentials: 'include',
        headers: this.buildHeaders(false),
      });
      if (!res.ok) throw new Error('Failed to load authored scenarios');
      const data = (await res.json()) as { scenarios: AuthoredScenarioRecord[] };
      this.online = true;
      const existing = this.readOfflineSnapshot();
      if (existing) {
        this.cacheOffline({
          ...existing,
          authoredScenarios: data.scenarios,
        });
      }
      return data.scenarios;
    } catch {
      this.online = false;
      return this.readOfflineSnapshot()?.authoredScenarios || [];
    }
  }

  async publishAuthoredScenario(
    payload: Omit<
      AuthoredScenarioRecord,
      'id' | 'completenessChecked' | 'verifiedByArchive' | 'moderationStatus' | 'createdAt'
    >
  ): Promise<{
    ok: boolean;
    scenario?: AuthoredScenarioRecord;
    verification: SourceVerificationResult;
  }> {
    try {
      const res = await this.fetchWithAuth(
        '/api/author/scenarios',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
        true
      );
      const data = (await res.json()) as {
        scenario?: AuthoredScenarioRecord;
        verification?: SourceVerificationResult;
        error?: string;
      } & Partial<SourceVerificationResult>;

      if (!res.ok) {
        return {
          ok: false,
          verification: {
            verified: false,
            checks: data.checks ?? {
              hasProvenance: false,
              hasDating: false,
              hasChoices: false,
              hasCoordinates: false,
            },
            message:
              data.error ??
              data.message ??
              'Недостаточно прав или не пройдена проверка полноты источников.',
          },
        };
      }

      this.online = true;
      return {
        ok: true,
        scenario: data.scenario,
        verification: data.verification ?? {
          verified: true,
          checks: {
            hasProvenance: true,
            hasDating: true,
            hasChoices: true,
            hasCoordinates: true,
          },
          message: 'Сценарий проверен и сохранён в архивный фонд.',
        },
      };
    } catch {
      this.online = false;
      return {
        ok: false,
        verification: {
          verified: false,
          checks: {
            hasProvenance: false,
            hasDating: false,
            hasChoices: false,
            hasCoordinates: false,
          },
          message: 'Сервер недоступен: публикация сценариев требует подключения к архиву.',
        },
      };
    }
  }

  async moderateScenario(
    scenarioId: string,
    status: ScenarioModerationStatus,
    moderatorNote?: string
  ): Promise<{ ok: boolean; scenario?: AuthoredScenarioRecord; error?: string }> {
    try {
      const res = await this.fetchWithAuth(
        `/api/curator/scenarios/${encodeURIComponent(scenarioId)}/moderate`,
        {
          method: 'POST',
          body: JSON.stringify({ status, moderatorNote }),
        },
        true
      );
      const data = (await res.json()) as {
        scenario?: AuthoredScenarioRecord;
        error?: string;
      };
      if (!res.ok || !data.scenario) {
        return { ok: false, error: data.error || 'Не удалось обновить статус сценария.' };
      }
      return { ok: true, scenario: data.scenario };
    } catch {
      return { ok: false, error: 'Сервер недоступен.' };
    }
  }

  async submitFeedback(payload: {
    questId?: string | null;
    reportType: FeedbackReportType;
    message: string;
  }): Promise<{ ok: boolean; report?: FeedbackReportRecord; error?: string }> {
    try {
      const res = await this.fetchWithAuth(
        '/api/feedback',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
        true
      );
      const data = (await res.json()) as { report?: FeedbackReportRecord; error?: string };
      if (!res.ok || !data.report) {
        return { ok: false, error: data.error || 'Не удалось отправить сообщение.' };
      }
      return { ok: true, report: data.report };
    } catch {
      return { ok: false, error: 'Сервер недоступен.' };
    }
  }

  async fetchAdminOverview(): Promise<AdminOverview | null> {
    try {
      const res = await this.fetchWithAuth('/api/admin/overview', { method: 'GET' }, false);
      if (!res.ok) return null;
      return (await res.json()) as AdminOverview;
    } catch {
      return null;
    }
  }

  async resolveFeedbackReport(
    reportId: string,
    status: 'open' | 'resolved',
    adminNote?: string
  ): Promise<{ ok: boolean; report?: FeedbackReportRecord }> {
    try {
      const res = await this.fetchWithAuth(
        `/api/admin/reports/${encodeURIComponent(reportId)}/resolve`,
        {
          method: 'POST',
          body: JSON.stringify({ status, adminNote }),
        },
        true
      );
      const data = (await res.json()) as { report?: FeedbackReportRecord };
      if (!res.ok || !data.report) return { ok: false };
      return { ok: true, report: data.report };
    } catch {
      return { ok: false };
    }
  }

  async createAdminBackup(): Promise<{
    ok: boolean;
    backup?: BackupFileInfo;
    backups?: BackupFileInfo[];
  }> {
    try {
      const res = await this.fetchWithAuth(
        '/api/admin/backup',
        { method: 'POST', body: JSON.stringify({}) },
        true
      );
      const data = (await res.json()) as { backup?: BackupFileInfo; backups?: BackupFileInfo[] };
      if (!res.ok) return { ok: false };
      return { ok: true, backup: data.backup, backups: data.backups };
    } catch {
      return { ok: false };
    }
  }

  async reloadAdminContent(): Promise<{ ok: boolean; questsCount?: number }> {
    try {
      const res = await this.fetchWithAuth(
        '/api/admin/reload-content',
        { method: 'POST', body: JSON.stringify({}) },
        true
      );
      const data = (await res.json()) as { ok?: boolean; questsCount?: number };
      return { ok: Boolean(res.ok && data.ok), questsCount: data.questsCount };
    } catch {
      return { ok: false };
    }
  }

  recordTelemetry(
    type: 'artifact_opened' | 'quest_sealed' | 'quest_started',
    questId?: string
  ): void {
    if (!this.online) return;
    fetch('/api/telemetry/event', {
      method: 'POST',
      credentials: 'include',
      headers: this.buildHeaders(true),
      body: JSON.stringify({ type, questId }),
    }).catch(() => {});
  }
}

export const archiveSyncClient = new ArchiveSyncClient();
