import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  GraduationCap,
  KeyRound,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import type {
  ArchiveIdRecord,
  AuthoredScenarioRecord,
  ClassProgressReport,
  ClassroomRecord,
  IssuedArchiveIdSlip,
  PlayerProfile,
} from '../../types/umlDomain';
import { archiveSyncClient } from '../../services/archiveSyncClient';
import { playBrassChime, playErrorTone, playPaperClick } from '../../utils/soundFx';

interface TeacherDepartmentProps {
  playerProfile: PlayerProfile;
  soundEnabled: boolean;
  onProfileUpdated: (nextProfile: PlayerProfile) => void;
}

type TeacherTab = 'ids' | 'classes' | 'moderation';

export const TeacherDepartment: React.FC<TeacherDepartmentProps> = ({
  playerProfile,
  soundEnabled,
  onProfileUpdated,
}) => {
  const [subTab, setSubTab] = useState<TeacherTab>('ids');
  const [loading, setLoading] = useState(false);

  // Student IDs state
  const [studentIds, setStudentIds] = useState<ArchiveIdRecord[]>([]);
  const [issueClassId, setIssueClassId] = useState<string>('');
  const [issueCount, setIssueCount] = useState<number>(3);
  const [issuePassword, setIssuePassword] = useState<string>('');
  const [issueBoundName, setIssueBoundName] = useState<string>('');
  const [issuedSlips, setIssuedSlips] = useState<IssuedArchiveIdSlip[]>([]);
  const [idNotice, setIdNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedSlips, setCopiedSlips] = useState(false);
  const [rowActionBusy, setRowActionBusy] = useState<string | null>(null);

  // Classrooms state
  const [ownedClasses, setOwnedClasses] = useState<ClassroomRecord[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [classReport, setClassReport] = useState<ClassProgressReport | null>(null);
  const [newClassName, setNewClassName] = useState('');
  const [creatingClass, setCreatingClass] = useState(false);

  // Scenarios moderation state
  const [scenarios, setScenarios] = useState<AuthoredScenarioRecord[]>([]);
  const [moderatorNotes, setModeratorNotes] = useState<Record<string, string>>({});

  const loadTeacherData = useCallback(async () => {
    setLoading(true);
    try {
      const [idsRes, classesRes, authoredRes] = await Promise.all([
        archiveSyncClient.listArchiveIds(),
        archiveSyncClient.fetchMyClasses(),
        archiveSyncClient.fetchAuthoredScenarios(),
      ]);

      if (idsRes) {
        setStudentIds(idsRes.ids);
      }
      setOwnedClasses(classesRes.ownedClasses);
      setScenarios(authoredRes);

      const activeClassId =
        selectedClassId && classesRes.ownedClasses.some((c) => c.id === selectedClassId)
          ? selectedClassId
          : (classesRes.ownedClasses[0]?.id ?? null);
      setSelectedClassId(activeClassId);
      if (!issueClassId && activeClassId) {
        setIssueClassId(activeClassId);
      }
      if (activeClassId) {
        const rep = await archiveSyncClient.fetchClassProgress(activeClassId);
        setClassReport(rep);
      } else {
        setClassReport(null);
      }
    } finally {
      setLoading(false);
    }
  }, [issueClassId, selectedClassId]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadTeacherData();
    });
    return () => {
      active = false;
    };
  }, [loadTeacherData]);

  const handleIssueStudentIds = async (e: React.FormEvent) => {
    e.preventDefault();
    setIdNotice(null);
    setRowActionBusy('issue');
    try {
      const res = await archiveSyncClient.issueArchiveIds({
        role: 'player',
        count: issueCount,
        classId: issueClassId || null,
        password: issuePassword.trim() || undefined,
        boundName: issueCount === 1 && issueBoundName.trim() ? issueBoundName.trim() : undefined,
      });

      if (!res.ok || !res.issued) {
        playErrorTone(soundEnabled);
        setIdNotice({ ok: false, text: res.error || 'Не удалось выпустить ID учеников.' });
        return;
      }

      playBrassChime(soundEnabled);
      setIssuedSlips(res.issued);
      setIssuePassword('');
      setIssueBoundName('');
      setIdNotice({
        ok: true,
        text: `Выпущено ученических ID: ${res.issued.length}. Сохраните или скопируйте пароли для передачи ученикам.`,
      });
      await loadTeacherData();
    } finally {
      setRowActionBusy(null);
    }
  };

  const handleCopySlips = async () => {
    if (issuedSlips.length === 0) return;
    const text = issuedSlips
      .map(
        (s) =>
          `ID: ${s.record.code} (№ ${s.record.idNumber}) | Пароль: ${s.initialPassword}${
            s.record.className ? ` | Класс: ${s.record.className}` : ''
          }`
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

  const handleReissueId = async (item: ArchiveIdRecord, resetBinding: boolean) => {
    setRowActionBusy(item.id);
    setIdNotice(null);
    try {
      const res = await archiveSyncClient.reissueArchiveId(item.id, { resetBinding });
      if (!res.ok || !res.record) {
        playErrorTone(soundEnabled);
        setIdNotice({ ok: false, text: res.error || 'Не удалось переактивировать ID.' });
        return;
      }
      playBrassChime(soundEnabled);
      if (res.newPassword) {
        setIssuedSlips([{ record: res.record, initialPassword: res.newPassword }]);
      }
      setIdNotice({
        ok: true,
        text: `ID ${item.code} переактивирован. Новый пароль: ${res.newPassword}`,
      });
      await loadTeacherData();
    } finally {
      setRowActionBusy(null);
    }
  };

  const handleRevokeId = async (item: ArchiveIdRecord) => {
    setRowActionBusy(item.id);
    setIdNotice(null);
    try {
      const res = await archiveSyncClient.revokeArchiveId(item.id);
      if (!res.ok) {
        playErrorTone(soundEnabled);
        setIdNotice({ ok: false, text: res.error || 'Не удалось отозвать ID.' });
        return;
      }
      playPaperClick(soundEnabled);
      setIdNotice({ ok: true, text: `ID ${item.code} отозван.` });
      await loadTeacherData();
    } finally {
      setRowActionBusy(null);
    }
  };

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newClassName.trim().length < 2) return;
    setCreatingClass(true);
    try {
      const res = await archiveSyncClient.createClassroom(newClassName.trim());
      if (res.ok && res.classroom) {
        playBrassChime(soundEnabled);
        setNewClassName('');
        setSelectedClassId(res.classroom.id);
        setIssueClassId(res.classroom.id);
        if (res.profile) onProfileUpdated(res.profile);
        await loadTeacherData();
      }
    } finally {
      setCreatingClass(false);
    }
  };

  const handleModerate = async (scenarioId: string, status: 'approved' | 'rejected') => {
    setRowActionBusy(scenarioId);
    try {
      const res = await archiveSyncClient.moderateScenario(
        scenarioId,
        status,
        moderatorNotes[scenarioId]
      );
      if (res.ok) {
        playBrassChime(soundEnabled);
        await loadTeacherData();
      }
    } finally {
      setRowActionBusy(null);
    }
  };

  const handleLogout = async () => {
    playPaperClick(soundEnabled);
    const next = await archiveSyncClient.logout();
    onProfileUpdated(next);
  };

  return (
    <div className="space-y-6">
      {/* Teacher Identity Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-dashed border-[#A69270]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-1.5 border border-[#8C7148] bg-[#EFE5CE] font-mono text-xs text-[#1D150E] inline-flex items-center gap-2">
            <GraduationCap className="w-3.5 h-3.5 text-[#8A1C17]" aria-hidden="true" />
            <span>
              Отдел учителя · <strong>{playerProfile.name}</strong>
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
            onClick={() => void loadTeacherData()}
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

      {/* Sub-Tabs inside Teacher Department */}
      <div
        className="flex flex-wrap gap-1.5 p-1 bg-[#EAE0C8] border border-[#A69270] w-fit max-w-full"
        role="tablist"
        aria-label="Подразделы отдела учителя"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'ids'}
          onClick={() => {
            playPaperClick(soundEnabled);
            setSubTab('ids');
          }}
          className={`min-h-[44px] px-4 py-2 text-xs font-mono uppercase tracking-wider cursor-pointer ${
            subTab === 'ids'
              ? 'bg-[#8A1C17] text-[#FBF6EA] font-bold'
              : 'bg-[#F7F0E0] text-[#1D150E] hover:bg-[#EFE5CE]'
          }`}
        >
          Выдача ID ученикам ({studentIds.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'classes'}
          onClick={() => {
            playPaperClick(soundEnabled);
            setSubTab('classes');
          }}
          className={`min-h-[44px] px-4 py-2 text-xs font-mono uppercase tracking-wider cursor-pointer ${
            subTab === 'classes'
              ? 'bg-[#8A1C17] text-[#FBF6EA] font-bold'
              : 'bg-[#F7F0E0] text-[#1D150E] hover:bg-[#EFE5CE]'
          }`}
        >
          Классы и CSV ({ownedClasses.length})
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
          Проверка сценариев ({scenarios.length})
        </button>
      </div>

      {/* SUB-TAB 1: Student ID Issuance & 30-Day Monitoring */}
      {subTab === 'ids' && (
        <div className="space-y-5">
          <form
            onSubmit={handleIssueStudentIds}
            className="p-5 border border-[#A69270] bg-[#EFE5CE]/75 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-dashed border-[#A69270]">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase font-bold text-[#8A1C17]">
                <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Выпустить ID и пароли для учеников</span>
              </div>
              <span className="text-[11px] font-mono text-[#5C4D3B]">
                Авто-отзыв при неактивности &gt; 30 дн.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">Класс</span>
                <select
                  value={issueClassId}
                  onChange={(e) => setIssueClassId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                >
                  <option value="">Без привязки к классу</option>
                  {ownedClasses.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">Количество ID</span>
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={issueCount}
                  onChange={(e) =>
                    setIssueCount(Math.max(1, Math.min(15, Number(e.target.value) || 1)))
                  }
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm font-mono text-[#1D150E]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">
                  Пароль (или авто-генерация)
                </span>
                <input
                  type="text"
                  value={issuePassword}
                  onChange={(e) => setIssuePassword(e.target.value)}
                  placeholder="Пусто = 6 цифр случайно"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm font-mono text-[#1D150E]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">
                  Имя заранее (если 1 шт.)
                </span>
                <input
                  type="text"
                  disabled={issueCount > 1}
                  value={issueBoundName}
                  onChange={(e) => setIssueBoundName(e.target.value)}
                  placeholder={issueCount > 1 ? 'Только для 1 ID' : 'Ученик введёт сам'}
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E] disabled:opacity-60"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={rowActionBusy === 'issue'}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Сформировать ID учеников</span>
            </button>
          </form>

          {idNotice && (
            <div
              className={`p-3 border text-xs font-mono flex items-start gap-2 ${
                idNotice.ok
                  ? 'bg-[#E4EDE4] border-[#1C5436]/50 text-[#143D27]'
                  : 'bg-[#F7E6E4] border-[#8A1C17]/50 text-[#5C1410]'
              }`}
            >
              {idNotice.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span>{idNotice.text}</span>
            </div>
          )}

          {/* Newly Issued Slips */}
          {issuedSlips.length > 0 && (
            <div className="p-4 border-2 border-[#1C5436]/60 bg-[#E4EDE4]/70 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-mono uppercase font-bold text-[#143D27]">
                  Карточки для выдачи ученикам (сохраните пароли сейчас)
                </div>
                <button
                  type="button"
                  onClick={handleCopySlips}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1 border border-[#1C5436] bg-[#1C5436] text-[#FBF6EA] text-xs font-mono uppercase cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copiedSlips ? 'Скопировано' : 'Копировать список'}</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {issuedSlips.map((slip) => (
                  <div
                    key={slip.record.id}
                    className="p-3 border border-[#8C7148] bg-[#FBF6EA] font-mono text-xs space-y-1"
                  >
                    <div className="font-bold text-[#8A1C17]">
                      ID: {slip.record.code} (№ {slip.record.idNumber})
                    </div>
                    <div className="text-[#1D150E]">
                      Пароль: <strong className="select-all">{slip.initialPassword}</strong>
                    </div>
                    {slip.record.className && (
                      <div className="text-[#5C4D3B] text-[11px]">
                        Класс: {slip.record.className}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Roster Table */}
          <div className="border border-[#A69270] bg-[#FBF6EA] overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#A69270] bg-[#EFE5CE] font-mono uppercase text-[#4A3D2F]">
                  <th className="py-2.5 px-3">ID / №</th>
                  <th className="py-2.5 px-3">Ученик (закреплён)</th>
                  <th className="py-2.5 px-3">Класс</th>
                  <th className="py-2.5 px-3">Статус и срок 30 дн.</th>
                  <th className="py-2.5 px-3 text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C4B08D]">
                {studentIds.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-5 px-3 text-center font-mono text-[#5C4D3B]">
                      Вы ещё не выпустили ни одного ученического ID. Нажмите «Сформировать ID
                      учеников» выше.
                    </td>
                  </tr>
                ) : (
                  studentIds.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 px-3 font-mono font-bold text-[#8A1C17] whitespace-nowrap">
                        {item.code}
                      </td>
                      <td className="py-2.5 px-3">
                        {item.boundName ? (
                          <strong className="text-[#1D150E]">{item.boundName}</strong>
                        ) : item.status === 'revoked' && item.revokedFromName ? (
                          <span className="text-[#5C1410] font-mono">
                            Забран у: {item.revokedFromName}
                          </span>
                        ) : (
                          <span className="text-[#5C4D3B] font-mono">Свободен (ожидает имени)</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-[#4A3D2F]">{item.className || '—'}</td>
                      <td className="py-2.5 px-3 font-mono">
                        {item.status === 'active' && (
                          <span className="text-[#1C5436] font-bold">
                            Активен · ост. {item.daysRemaining ?? 30} дн.
                          </span>
                        )}
                        {item.status === 'available' && (
                          <span className="text-[#5C4D3B]">Ожидает первого входа</span>
                        )}
                        {item.status === 'revoked' && (
                          <span className="text-[#8A1C17] font-bold">
                            {item.revokedReason === 'inactivity_30d'
                              ? 'Отозван (>30 дн. без входа)'
                              : 'Отозван вручную'}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          disabled={rowActionBusy === item.id}
                          onClick={() => void handleReissueId(item, true)}
                          className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 border border-[#1C5436] bg-[#E4EDE4] hover:bg-[#D2E2D2] text-[#143D27] text-[11px] font-mono uppercase cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          <span>Перевыдать</span>
                        </button>
                        {item.status !== 'revoked' && (
                          <button
                            type="button"
                            disabled={rowActionBusy === item.id}
                            onClick={() => void handleRevokeId(item)}
                            className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 border border-[#8A1C17] bg-[#F7E6E4] hover:bg-[#EAD0CD] text-[#5C1410] text-[11px] font-mono uppercase cursor-pointer"
                          >
                            <ShieldAlert className="w-3 h-3" aria-hidden="true" />
                            <span>Забрать</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: Classrooms, Progress & CSV */}
      {subTab === 'classes' && (
        <div className="space-y-5">
          <div className="p-5 border border-[#A69270] bg-[#EFE5CE]/75 space-y-4">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-3 border-b border-dashed border-[#B9A788]">
              <form onSubmit={handleCreateClassroom} className="flex flex-wrap items-end gap-2">
                <label className="space-y-1">
                  <span className="block text-[11px] font-mono uppercase font-bold text-[#8A1C17]">
                    Создать новый учебный класс
                  </span>
                  <input
                    type="text"
                    value={newClassName}
                    onChange={(e) => setNewClassName(e.target.value)}
                    placeholder="Например: 8-А · История"
                    className="min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                  />
                </label>
                <button
                  type="submit"
                  disabled={creatingClass}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] text-xs font-mono uppercase cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Создать класс</span>
                </button>
              </form>

              {ownedClasses.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedClassId ?? ''}
                    onChange={async (e) => {
                      const cid = e.target.value;
                      setSelectedClassId(cid);
                      const rep = await archiveSyncClient.fetchClassProgress(cid);
                      setClassReport(rep);
                    }}
                    aria-label="Выбор класса"
                    className="min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                  >
                    {ownedClasses.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name} (Код: {cls.inviteCode})
                      </option>
                    ))}
                  </select>

                  {selectedClassId && (
                    <button
                      type="button"
                      onClick={() =>
                        archiveSyncClient.downloadClassCsv(
                          selectedClassId,
                          `chronoquest-${selectedClassId}`
                        )
                      }
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 border border-[#1C5436] bg-[#1C5436] hover:bg-[#144029] text-[#FBF6EA] text-xs font-mono uppercase cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Выгрузить CSV</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {classReport ? (
              <div className="space-y-4">
                <div className="border border-[#A69270] bg-[#FBF6EA] overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#A69270] bg-[#EFE5CE] font-mono uppercase text-[#4A3D2F]">
                        <th className="py-2.5 px-3">Ученик</th>
                        <th className="py-2.5 px-3 text-right">Дел</th>
                        <th className="py-2.5 px-3 text-right">Сцен</th>
                        <th className="py-2.5 px-3 text-right">Попыток</th>
                        <th className="py-2.5 px-3 text-right">Точность</th>
                        <th className="py-2.5 px-3 text-right">XP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#C4B08D]">
                      {classReport.students.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="py-4 px-3 text-center font-mono text-[#5C4D3B]"
                          >
                            В этом классе пока нет активных учеников. Выдайте им ID во вкладке
                            «Выдача ID ученикам».
                          </td>
                        </tr>
                      ) : (
                        classReport.students.map((st) => (
                          <tr key={st.userId}>
                            <td className="py-2.5 px-3 font-bold text-[#1D150E]">{st.name}</td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {st.solvedCount}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {st.completedScenesCount}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {st.totalAttempts}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {st.accuracyPct}%
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold text-[#8A1C17] tabular-nums">
                              {st.xp} XP
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {classReport.errorHotspots.length > 0 && (
                  <div className="p-3.5 border border-[#8A1C17]/40 bg-[#F7E6E4]/65 space-y-2">
                    <div className="text-[11px] font-mono uppercase font-bold text-[#8A1C17]">
                      Где ученики ошибаются чаще всего:
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                      {classReport.errorHotspots.slice(0, 6).map((h, i) => (
                        <div
                          key={`${h.questId}-${h.stage}-${i}`}
                          className="p-2 border border-[#C4B08D] bg-[#FBF6EA]"
                        >
                          <div className="font-bold text-[#1D150E]">{h.questTitle}</div>
                          <div className="font-mono text-[11px] text-[#5C4D3B]">
                            {h.stageLabel} · ошибок:{' '}
                            <strong className="text-[#8A1C17]">{h.wrongAttempts}</strong> (
                            {h.errorRatePct}%)
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 border border-dashed border-[#A69270] bg-[#FBF6EA] text-xs font-mono text-[#5C4D3B] flex items-center gap-2">
                <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  Создайте первый класс, чтобы видеть журнал успеваемости и выгружать CSV.
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: Scenario Moderation Queue */}
      {subTab === 'moderation' && (
        <div className="space-y-3">
          {scenarios.length === 0 ? (
            <p className="text-xs font-mono text-[#5C4D3B] p-4 border border-[#A69270] bg-[#FBF6EA]">
              Пока нет сценариев от историков-авторов.
            </p>
          ) : (
            scenarios.map((sc) => (
              <div key={sc.id} className="p-4 border border-[#A69270] bg-[#FBF6EA] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="font-display text-lg font-bold text-[#1D150E]">{sc.title}</div>
                    <div className="text-xs font-mono text-[#5C4D3B]">
                      {sc.epochLabel} · {sc.dateSpan} · Автор: {sc.authorName}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2.5 py-1 border text-[11px] font-mono uppercase font-bold ${
                        sc.moderationStatus === 'approved'
                          ? 'border-[#1C5436] bg-[#E4EDE4] text-[#143D27]'
                          : sc.moderationStatus === 'rejected'
                            ? 'border-[#8A1C17] bg-[#F7E6E4] text-[#5C1410]'
                            : 'border-[#8A6220] bg-[#F5ECD5] text-[#6B4A14]'
                      }`}
                    >
                      {sc.moderationStatus === 'approved'
                        ? 'Одобрен'
                        : sc.moderationStatus === 'rejected'
                          ? 'Отклонён'
                          : 'На проверке'}
                    </span>

                    {sc.moderationStatus !== 'approved' && (
                      <button
                        type="button"
                        disabled={rowActionBusy === sc.id}
                        onClick={() => void handleModerate(sc.id, 'approved')}
                        className="min-h-[40px] px-3 py-1 bg-[#1C5436] hover:bg-[#144029] text-[#FBF6EA] text-xs font-mono uppercase cursor-pointer"
                      >
                        Одобрить
                      </button>
                    )}
                    {sc.moderationStatus !== 'rejected' && (
                      <button
                        type="button"
                        disabled={rowActionBusy === sc.id}
                        onClick={() => void handleModerate(sc.id, 'rejected')}
                        className="min-h-[40px] px-3 py-1 border border-[#8A1C17] bg-[#F7F0E0] hover:bg-[#8A1C17] hover:text-[#FBF6EA] text-[#8A1C17] text-xs font-mono uppercase cursor-pointer"
                      >
                        Отклонить
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  value={moderatorNotes[sc.id] ?? ''}
                  onChange={(e) =>
                    setModeratorNotes((prev) => ({ ...prev, [sc.id]: e.target.value }))
                  }
                  placeholder="Комментарий рецензента (необязательно)…"
                  className="w-full min-h-[40px] px-3 py-1.5 border border-[#C4B08D] bg-[#F7F0E0] text-xs font-mono text-[#1D150E]"
                />
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
