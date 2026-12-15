import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  Flag,
  KeyRound,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import type {
  AdminOverview,
  ArchiveIdRecord,
  AuthoredScenarioRecord,
  IssuedArchiveIdSlip,
  PlayerProfile,
  UserRole,
} from '../../types/umlDomain';
import { archiveSyncClient } from '../../services/archiveSyncClient';
import { playBrassChime, playErrorTone, playPaperClick } from '../../utils/soundFx';

interface AdminDepartmentProps {
  playerProfile: PlayerProfile;
  soundEnabled: boolean;
  onProfileUpdated: (nextProfile: PlayerProfile) => void;
}

type AdminTab = 'ids_master' | 'moderation' | 'system';

const ROLE_DISPLAY: Record<UserRole, string> = {
  player: 'Ученик',
  curator: 'Учитель',
  historian: 'Историк',
  admin: 'Администратор',
};

export const AdminDepartment: React.FC<AdminDepartmentProps> = ({
  playerProfile,
  soundEnabled,
  onProfileUpdated,
}) => {
  const [subTab, setSubTab] = useState<AdminTab>('ids_master');
  const [loading, setLoading] = useState(false);

  // Master ID management
  const [allIds, setAllIds] = useState<ArchiveIdRecord[]>([]);
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [issueRole, setIssueRole] = useState<UserRole>('curator');
  const [issueCount, setIssueCount] = useState<number>(1);
  const [issueClassId, setIssueClassId] = useState<string>('');
  const [issuePassword, setIssuePassword] = useState<string>('');
  const [issueBoundName, setIssueBoundName] = useState<string>('');
  const [issuedSlips, setIssuedSlips] = useState<IssuedArchiveIdSlip[]>([]);
  const [copiedSlips, setCopiedSlips] = useState(false);
  const [actionNotice, setActionNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Overview, scenarios & feedback
  const [adminData, setAdminData] = useState<AdminOverview | null>(null);
  const [scenarios, setScenarios] = useState<AuthoredScenarioRecord[]>([]);
  const [moderatorNotes, setModeratorNotes] = useState<Record<string, string>>({});

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [idsRes, overviewRes, authoredRes] = await Promise.all([
        archiveSyncClient.listArchiveIds(),
        archiveSyncClient.fetchAdminOverview(),
        archiveSyncClient.fetchAuthoredScenarios(),
      ]);
      if (idsRes) setAllIds(idsRes.ids);
      if (overviewRes) setAdminData(overviewRes);
      setScenarios(authoredRes);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadAdminData();
    });
    return () => {
      active = false;
    };
  }, [loadAdminData]);

  const handleIssueIds = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionNotice(null);
    setBusyKey('issue');
    try {
      const res = await archiveSyncClient.issueArchiveIds({
        role: issueRole,
        count: issueCount,
        classId: issueRole === 'player' ? issueClassId || null : null,
        password: issuePassword.trim() || undefined,
        boundName: issueCount === 1 && issueBoundName.trim() ? issueBoundName.trim() : undefined,
      });

      if (!res.ok || !res.issued) {
        playErrorTone(soundEnabled);
        setActionNotice({ ok: false, text: res.error || 'Не удалось выпустить ID.' });
        return;
      }

      playBrassChime(soundEnabled);
      setIssuedSlips(res.issued);
      setIssuePassword('');
      setIssueBoundName('');
      setActionNotice({
        ok: true,
        text: `Выпущено ID (${ROLE_DISPLAY[issueRole]}): ${res.issued.length}. Сохраните выданные пароли.`,
      });
      await loadAdminData();
    } finally {
      setBusyKey(null);
    }
  };

  const handleSweepInactive = async () => {
    setBusyKey('sweep');
    setActionNotice(null);
    try {
      const res = await archiveSyncClient.sweepInactiveArchiveIds();
      if (!res.ok) {
        playErrorTone(soundEnabled);
        setActionNotice({ ok: false, text: 'Не удалось выполнить проверку сроков.' });
        return;
      }
      playPaperClick(soundEnabled);
      if (res.ids) setAllIds(res.ids);
      setActionNotice({
        ok: true,
        text:
          res.expiredCount && res.expiredCount > 0
            ? `Забрано просроченных (>30 дн.) ученических ID: ${res.expiredCount} (${res.expiredCodes?.join(', ')})`
            : 'Проверка выполнена: просроченных (>30 дней) активных ученических ID не обнаружено.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleReissue = async (item: ArchiveIdRecord, resetBinding: boolean) => {
    setBusyKey(item.id);
    setActionNotice(null);
    try {
      const res = await archiveSyncClient.reissueArchiveId(item.id, { resetBinding });
      if (!res.ok || !res.record) {
        playErrorTone(soundEnabled);
        setActionNotice({ ok: false, text: res.error || 'Не удалось переактивировать ID.' });
        return;
      }
      playBrassChime(soundEnabled);
      if (res.newPassword) {
        setIssuedSlips([{ record: res.record, initialPassword: res.newPassword }]);
      }
      setActionNotice({
        ok: true,
        text: `ID ${item.code} обновлён. Новый пароль: ${res.newPassword}`,
      });
      await loadAdminData();
    } finally {
      setBusyKey(null);
    }
  };

  const handleRevoke = async (item: ArchiveIdRecord) => {
    setBusyKey(item.id);
    setActionNotice(null);
    try {
      const res = await archiveSyncClient.revokeArchiveId(item.id);
      if (!res.ok) {
        playErrorTone(soundEnabled);
        setActionNotice({ ok: false, text: res.error || 'Не удалось отозвать ID.' });
        return;
      }
      playPaperClick(soundEnabled);
      setActionNotice({ ok: true, text: `ID ${item.code} отозван.` });
      await loadAdminData();
    } finally {
      setBusyKey(null);
    }
  };

  const handleCopySlips = async () => {
    if (issuedSlips.length === 0) return;
    const text = issuedSlips
      .map(
        (s) =>
          `${ROLE_DISPLAY[s.record.role]} | ID: ${s.record.code} | Пароль: ${s.initialPassword}`
      )
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSlips(true);
      setTimeout(() => setCopiedSlips(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleModerate = async (scenarioId: string, status: 'approved' | 'rejected') => {
    setBusyKey(scenarioId);
    try {
      const res = await archiveSyncClient.moderateScenario(
        scenarioId,
        status,
        moderatorNotes[scenarioId]
      );
      if (res.ok) {
        playBrassChime(soundEnabled);
        await loadAdminData();
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleResolveReport = async (reportId: string, status: 'open' | 'resolved') => {
    setBusyKey(reportId);
    try {
      const res = await archiveSyncClient.resolveFeedbackReport(reportId, status);
      if (res.ok) {
        playPaperClick(soundEnabled);
        await loadAdminData();
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleCreateBackup = async () => {
    setBusyKey('backup');
    try {
      const res = await archiveSyncClient.createAdminBackup();
      if (res.ok) {
        playBrassChime(soundEnabled);
        setActionNotice({ ok: true, text: 'Резервная копия базы данных SQLite создана.' });
        await loadAdminData();
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleReloadContent = async () => {
    setBusyKey('reload');
    try {
      const res = await archiveSyncClient.reloadAdminContent();
      if (res.ok) {
        playBrassChime(soundEnabled);
        setActionNotice({
          ok: true,
          text: `Контент архива перечитан из JSON (${res.questsCount ?? 0} дел).`,
        });
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleLogout = async () => {
    playPaperClick(soundEnabled);
    const next = await archiveSyncClient.logout();
    onProfileUpdated(next);
  };

  const filteredIds =
    roleFilter === 'all' ? allIds : allIds.filter((item) => item.role === roleFilter);

  return (
    <div className="space-y-6">
      {/* Supreme Category Header Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-dashed border-[#A69270]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-1.5 border border-[#5E110E] bg-[#8A1C17] text-[#FBF6EA] font-mono text-xs inline-flex items-center gap-2">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              Администратор высшей категории · <strong>{playerProfile.name}</strong>
            </span>
          </div>
          {playerProfile.archiveIdCode && (
            <div className="px-3 py-1.5 border border-[#8C7148] bg-[#FBF6EA] font-mono text-xs text-[#8A1C17] font-bold">
              ID: {playerProfile.archiveIdCode}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAdminData()}
            disabled={loading}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 border border-[#A69270] bg-[#F7F0E0] hover:bg-[#EFE5CE] text-xs font-mono text-[#1D150E] cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Обновить</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#A69270] bg-[#EFE5CE] hover:bg-[#E7D9BC] text-xs font-mono uppercase text-[#1D150E] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Выйти</span>
          </button>
        </div>
      </div>

      {/* Sub-Tabs inside Admin Department */}
      <div
        className="flex flex-wrap gap-1.5 p-1 bg-[#EAE0C8] border border-[#A69270] w-fit max-w-full"
        role="tablist"
        aria-label="Подразделы администратора"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'ids_master'}
          onClick={() => {
            playPaperClick(soundEnabled);
            setSubTab('ids_master');
          }}
          className={`min-h-[44px] px-4 py-2 text-xs font-mono uppercase tracking-wider cursor-pointer ${
            subTab === 'ids_master'
              ? 'bg-[#8A1C17] text-[#FBF6EA] font-bold'
              : 'bg-[#F7F0E0] text-[#1D150E] hover:bg-[#EFE5CE]'
          }`}
        >
          Реестр ID всех уровней ({allIds.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'moderation'}
          onClick={() => {
            playPaperClick(soundEnabled);
            setSubTab('moderation');
          }}
          className={`min-h-[44px] px-4 py-2 text-xs font-mono uppercase tracking-wider cursor-pointer ${
            subTab === 'moderation'
              ? 'bg-[#8A1C17] text-[#FBF6EA] font-bold'
              : 'bg-[#F7F0E0] text-[#1D150E] hover:bg-[#EFE5CE]'
          }`}
        >
          Модерация и обращения
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'system'}
          onClick={() => {
            playPaperClick(soundEnabled);
            setSubTab('system');
          }}
          className={`min-h-[44px] px-4 py-2 text-xs font-mono uppercase tracking-wider cursor-pointer ${
            subTab === 'system'
              ? 'bg-[#8A1C17] text-[#FBF6EA] font-bold'
              : 'bg-[#F7F0E0] text-[#1D150E] hover:bg-[#EFE5CE]'
          }`}
        >
          Аналитика, бэкапы и журнал
        </button>
      </div>

      {actionNotice && (
        <div
          className={`p-3 border text-xs font-mono flex items-start gap-2 ${
            actionNotice.ok
              ? 'bg-[#E4EDE4] border-[#1C5436]/55 text-[#143D27]'
              : 'bg-[#F7E6E4] border-[#8A1C17]/55 text-[#5C1410]'
          }`}
        >
          {actionNotice.ok ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span>{actionNotice.text}</span>
        </div>
      )}

      {/* SUB-TAB 1: Supreme ID Issuance across ALL roles */}
      {subTab === 'ids_master' && (
        <div className="space-y-5">
          <form
            onSubmit={handleIssueIds}
            className="p-5 border border-[#A69270] bg-[#EFE5CE]/75 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-dashed border-[#A69270]">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase font-bold text-[#8A1C17]">
                <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Выдать ID для любой роли (Учитель, Историк, Ученик, Администратор)</span>
              </div>

              <button
                type="button"
                disabled={busyKey === 'sweep'}
                onClick={() => void handleSweepInactive()}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1 border border-[#8C7148] bg-[#FBF6EA] hover:bg-[#EAE0C8] text-[11px] font-mono uppercase text-[#1D150E] cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5 text-[#8A1C17]" aria-hidden="true" />
                <span>Проверить 30-дневный срок</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">Отдел / Права</span>
                <select
                  value={issueRole}
                  onChange={(e) => setIssueRole(e.target.value as UserRole)}
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                >
                  <option value="curator">Учитель (TCH-*)</option>
                  <option value="historian">Историк (HIS-*)</option>
                  <option value="player">Ученик (UCH-*)</option>
                  <option value="admin">Администратор (ADM-*)</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">Количество</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={issueCount}
                  onChange={(e) =>
                    setIssueCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))
                  }
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm font-mono text-[#1D150E]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">
                  Пароль (или авто)
                </span>
                <input
                  type="text"
                  value={issuePassword}
                  onChange={(e) => setIssuePassword(e.target.value)}
                  placeholder="Пусто = случайный"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm font-mono text-[#1D150E]"
                />
              </label>

              {issueRole === 'player' ? (
                <label className="block space-y-1">
                  <span className="text-xs font-mono uppercase text-[#4A3D2F]">
                    Класс (необяз.)
                  </span>
                  <select
                    value={issueClassId}
                    onChange={(e) => setIssueClassId(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                  >
                    <option value="">Без привязки к классу</option>
                    {adminData?.classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <label className="block space-y-1">
                  <span className="text-xs font-mono uppercase text-[#4A3D2F]">
                    Имя (если 1 ID)
                  </span>
                  <input
                    type="text"
                    disabled={issueCount > 1}
                    value={issueBoundName}
                    onChange={(e) => setIssueBoundName(e.target.value)}
                    placeholder="Укажет сам при входе"
                    className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E] disabled:opacity-60"
                  />
                </label>
              )}
            </div>

            <button
              type="submit"
              disabled={busyKey === 'issue'}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Выпустить ID</span>
            </button>
          </form>

          {issuedSlips.length > 0 && (
            <div className="p-4 border-2 border-[#1C5436]/60 bg-[#E4EDE4]/70 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-mono uppercase font-bold text-[#143D27]">
                  Выпущенные учётные карточки (сохраните пароли сейчас)
                </div>
                <button
                  type="button"
                  onClick={handleCopySlips}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1 border border-[#1C5436] bg-[#1C5436] text-[#FBF6EA] text-xs font-mono uppercase cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copiedSlips ? 'Скопировано' : 'Копировать'}</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {issuedSlips.map((slip) => (
                  <div
                    key={slip.record.id}
                    className="p-3 border border-[#8C7148] bg-[#FBF6EA] font-mono text-xs space-y-1"
                  >
                    <div className="text-[11px] uppercase text-[#5C4D3B]">
                      {ROLE_DISPLAY[slip.record.role]}
                    </div>
                    <div className="font-bold text-[#8A1C17]">ID: {slip.record.code}</div>
                    <div className="text-[#1D150E]">
                      Пароль: <strong className="select-all">{slip.initialPassword}</strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            {(['all', 'curator', 'historian', 'player', 'admin'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`min-h-[38px] px-3 py-1 border cursor-pointer ${
                  roleFilter === r
                    ? 'border-[#5E110E] bg-[#8A1C17] text-[#FBF6EA] font-bold'
                    : 'border-[#A69270] bg-[#F7F0E0] text-[#1D150E]'
                }`}
              >
                {r === 'all' ? 'Все отделы' : ROLE_DISPLAY[r]}
              </button>
            ))}
          </div>

          {/* Master ID Table */}
          <div className="border border-[#A69270] bg-[#FBF6EA] overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#A69270] bg-[#EFE5CE] font-mono uppercase text-[#4A3D2F]">
                  <th className="py-2.5 px-3">ID</th>
                  <th className="py-2.5 px-3">Роль</th>
                  <th className="py-2.5 px-3">Закреплён за</th>
                  <th className="py-2.5 px-3">Статус</th>
                  <th className="py-2.5 px-3 text-right">Управление</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C4B08D]">
                {filteredIds.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 px-3 font-mono font-bold text-[#8A1C17] whitespace-nowrap">
                      {item.code}
                    </td>
                    <td className="py-2.5 px-3 font-mono">{ROLE_DISPLAY[item.role]}</td>
                    <td className="py-2.5 px-3">
                      {item.boundName ? (
                        <strong>{item.boundName}</strong>
                      ) : item.revokedFromName ? (
                        <span className="font-mono text-[#5C1410]">
                          Ранее: {item.revokedFromName}
                        </span>
                      ) : (
                        <span className="font-mono text-[#5C4D3B]">Свободен</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono">
                      {item.status === 'active'
                        ? item.role === 'player'
                          ? `Активен · ост. ${item.daysRemaining ?? 30} дн.`
                          : 'Активен'
                        : item.status === 'available'
                          ? 'Ожидает входа'
                          : item.revokedReason === 'inactivity_30d'
                            ? 'Забран (>30 дн.)'
                            : 'Отозван'}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        disabled={busyKey === item.id}
                        onClick={() => void handleReissue(item, item.role === 'player')}
                        className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 border border-[#1C5436] bg-[#E4EDE4] hover:bg-[#D2E2D2] text-[#143D27] text-[11px] font-mono uppercase cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>Сброс / Перевыдача</span>
                      </button>
                      {item.status !== 'revoked' && item.boundUserId !== playerProfile.id && (
                        <button
                          type="button"
                          disabled={busyKey === item.id}
                          onClick={() => void handleRevoke(item)}
                          className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 border border-[#8A1C17] bg-[#F7E6E4] hover:bg-[#EAD0CD] text-[#5C1410] text-[11px] font-mono uppercase cursor-pointer"
                        >
                          <span>Отозвать</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: Moderation & User Reports */}
      {subTab === 'moderation' && (
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="text-xs font-mono uppercase font-bold text-[#8A1C17]">
              Модерация сценариев от историков ({scenarios.length})
            </div>
            {scenarios.map((sc) => (
              <div key={sc.id} className="p-4 border border-[#A69270] bg-[#FBF6EA] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-display text-lg font-bold text-[#1D150E]">{sc.title}</div>
                    <div className="text-xs font-mono text-[#5C4D3B]">
                      {sc.epochLabel} · {sc.dateSpan} · Автор: {sc.authorName}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyKey === sc.id}
                      onClick={() => void handleModerate(sc.id, 'approved')}
                      className="min-h-[38px] px-3 py-1 bg-[#1C5436] text-[#FBF6EA] text-xs font-mono uppercase cursor-pointer"
                    >
                      Одобрить
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === sc.id}
                      onClick={() => void handleModerate(sc.id, 'rejected')}
                      className="min-h-[38px] px-3 py-1 border border-[#8A1C17] text-[#8A1C17] bg-[#F7F0E0] text-xs font-mono uppercase cursor-pointer"
                    >
                      Отклонить
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={moderatorNotes[sc.id] ?? ''}
                  onChange={(e) =>
                    setModeratorNotes((prev) => ({ ...prev, [sc.id]: e.target.value }))
                  }
                  placeholder="Комментарий администратора…"
                  className="w-full min-h-[38px] px-3 py-1 border border-[#C4B08D] bg-[#F7F0E0] text-xs font-mono"
                />
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase font-bold text-[#8A1C17]">
              <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Обращения и сообщения об ошибках ({adminData?.reports.length ?? 0})</span>
            </div>
            {adminData?.reports.length ? (
              adminData.reports.map((rep) => (
                <div
                  key={rep.id}
                  className="p-4 border border-[#A69270] bg-[#FBF6EA] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 text-xs">
                    <div className="font-mono text-[#5C4D3B]">
                      {rep.reportType} · {rep.userName} ·{' '}
                      <strong
                        className={rep.status === 'resolved' ? 'text-[#1C5436]' : 'text-[#8A1C17]'}
                      >
                        {rep.status === 'resolved' ? 'Решено' : 'Открыто'}
                      </strong>
                    </div>
                    <p className="text-[#1D150E]">{rep.message}</p>
                  </div>
                  {rep.status === 'open' && (
                    <button
                      type="button"
                      disabled={busyKey === rep.id}
                      onClick={() => void handleResolveReport(rep.id, 'resolved')}
                      className="min-h-[40px] px-3 py-1.5 bg-[#1C5436] text-[#FBF6EA] text-xs font-mono uppercase whitespace-nowrap cursor-pointer"
                    >
                      Отметить решённым
                    </button>
                  )}
                </div>
              ))
            ) : (
              <p className="text-xs font-mono text-[#5C4D3B]">Обращений пока нет.</p>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: Analytics, Backups & Error Logs */}
      {subTab === 'system' && adminData && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busyKey === 'backup'}
              onClick={() => void handleCreateBackup()}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 border border-[#1C5436] bg-[#1C5436] hover:bg-[#144029] text-[#FBF6EA] text-xs font-mono uppercase cursor-pointer"
            >
              <Database className="w-4 h-4" aria-hidden="true" />
              <span>Создать резервную копию SQLite</span>
            </button>

            <button
              type="button"
              disabled={busyKey === 'reload'}
              onClick={() => void handleReloadContent()}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 border border-[#A69270] bg-[#EFE5CE] hover:bg-[#E7D9BC] text-[#1D150E] text-xs font-mono uppercase cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Перечитать JSON дел</span>
            </button>
          </div>

          {/* Funnel & Hypothesis */}
          <div className="p-4 border border-[#A69270] bg-[#EFE5CE]/70 space-y-2 text-xs font-mono">
            <div className="inline-flex items-center gap-2 text-[#8A1C17] uppercase font-bold">
              <Activity className="w-4 h-4" aria-hidden="true" />
              <span>Воронка MVP</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                Сессий: <strong>{adminData.funnel.sessionsStarted}</strong>
              </div>
              <div>
                Начато дел: <strong>{adminData.funnel.questsStarted}</strong>
              </div>
              <div>
                Завершено дел: <strong>{adminData.funnel.questsCompleted}</strong>
              </div>
              <div>
                Повторных входов: <strong>{adminData.funnel.returnVisits}</strong>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-4 border border-[#A69270] bg-[#F7F0E0] space-y-3">
              <div className="text-xs font-mono uppercase font-bold text-[#8A1C17]">
                Активные профили ({adminData.users.length})
              </div>
              <div className="max-h-56 overflow-y-auto border border-[#C4B08D] bg-[#FBF6EA]">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-[#EFE5CE] border-b border-[#C4B08D] font-mono">
                      <th className="p-2">Имя</th>
                      <th className="p-2">ID</th>
                      <th className="p-2">Роль</th>
                      <th className="p-2 text-right">XP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4D7BE]">
                    {adminData.users.slice(0, 30).map((u) => (
                      <tr key={u.id}>
                        <td className="p-2 font-bold">{u.name}</td>
                        <td className="p-2 font-mono">{u.archiveIdCode || '—'}</td>
                        <td className="p-2 font-mono">{ROLE_DISPLAY[u.role]}</td>
                        <td className="p-2 text-right font-mono tabular-nums">{u.xp}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-4 border border-[#A69270] bg-[#F7F0E0] space-y-3">
              <div className="text-xs font-mono uppercase font-bold text-[#8A1C17]">
                Резервные копии ({adminData.backups.length}) и ошибки сервера (
                {adminData.errors.length})
              </div>
              <div className="space-y-1.5 text-xs font-mono">
                {adminData.backups.slice(0, 4).map((b) => (
                  <div
                    key={b.filename}
                    className="p-2 border border-[#C4B08D] bg-[#FBF6EA] flex justify-between gap-2"
                  >
                    <span className="truncate">{b.filename}</span>
                    <span className="shrink-0">{Math.round(b.sizeBytes / 1024)} КБ</span>
                  </div>
                ))}
              </div>
              {adminData.errors.length > 0 && (
                <div className="max-h-36 overflow-y-auto space-y-1 text-[11px] font-mono text-[#5C1410]">
                  {adminData.errors.slice(0, 5).map((err) => (
                    <div key={err.id} className="p-2 border border-[#8A1C17]/40 bg-[#F7E6E4]">
                      [{err.createdAt.slice(11, 19)}] {err.method} {err.route}: {err.message}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
