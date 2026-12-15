import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  FolderOpen,
  KeyRound,
  LogOut,
  Sparkles,
  Trash2,
  Trophy,
  UserCheck,
} from 'lucide-react';
import type { QuestCase } from '../../data/quests';
import type { PlayerProfile } from '../../types/umlDomain';
import { archiveSyncClient } from '../../services/archiveSyncClient';
import {
  ACHIEVEMENT_DEFINITIONS,
  EXPLORER_LEVELS,
  computeEarnedAchievements,
  computeEpochCertificates,
  computeExplorerLevel,
  type EpochCertificateInfo,
} from '../../utils/progression';
import { playPaperClick } from '../../utils/soundFx';
import { EpochCertificateModal } from '../EpochCertificateModal';

interface StudentDepartmentProps {
  playerProfile: PlayerProfile;
  quests: QuestCase[];
  soundEnabled: boolean;
  onProfileUpdated: (nextProfile: PlayerProfile) => void;
  onOpenCaseFolder: (questId: string) => void;
}

type StudentTab = 'profile' | 'awards' | 'cases';

export const StudentDepartment: React.FC<StudentDepartmentProps> = ({
  playerProfile,
  quests,
  soundEnabled,
  onProfileUpdated,
  onOpenCaseFolder,
}) => {
  const [subTab, setSubTab] = useState<StudentTab>('profile');
  const [activeCertificate, setActiveCertificate] = useState<EpochCertificateInfo | null>(null);
  const [deleteSecret, setDeleteSecret] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const explorerLevel = computeExplorerLevel(playerProfile.xp);
  const computedAchievements = Array.from(
    new Set([
      ...(playerProfile.achievements ?? []),
      ...computeEarnedAchievements(playerProfile, quests),
    ])
  );
  const earnedSet = new Set(computedAchievements);
  const certificates = computeEpochCertificates(playerProfile, quests);

  const handleLogout = async () => {
    playPaperClick(soundEnabled);
    setBusy(true);
    try {
      const next = await archiveSyncClient.logout();
      onProfileUpdated(next);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const res = await archiveSyncClient.deleteAccount(deleteSecret.trim() || undefined);
      if (!res.ok) {
        setNotice(res.error || 'Не удалось удалить аккаунт.');
        return;
      }
      const next = await archiveSyncClient.logout();
      onProfileUpdated(next);
    } finally {
      setBusy(false);
    }
  };

  const daysRemaining = playerProfile.idDaysRemaining ?? 30;

  return (
    <div className="space-y-6">
      {/* Department Header & Sub-Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-dashed border-[#A69270]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-1.5 border border-[#8C7148] bg-[#EFE5CE] font-mono text-xs text-[#1D150E] inline-flex items-center gap-2">
            <KeyRound className="w-3.5 h-3.5 text-[#8A1C17]" aria-hidden="true" />
            <span>
              Личный ID:{' '}
              <strong className="text-[#8A1C17]">
                {playerProfile.archiveIdCode || 'Локальный'}
              </strong>
            </span>
          </div>
          <div className="px-3 py-1.5 border border-[#8C7148] bg-[#FBF6EA] font-mono text-xs text-[#1D150E] inline-flex items-center gap-2">
            <UserCheck className="w-3.5 h-3.5 text-[#1C5436]" aria-hidden="true" />
            <span>
              Закреплён за: <strong>{playerProfile.name}</strong>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={busy}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#A69270] bg-[#EFE5CE] hover:bg-[#E7D9BC] text-xs font-mono uppercase text-[#1D150E] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Выйти из ID</span>
        </button>
      </div>

      {/* Sub-Tabs inside Student Department */}
      <div
        className="flex flex-wrap gap-1.5 p-1 bg-[#EAE0C8] border border-[#A69270] w-fit max-w-full"
        role="tablist"
        aria-label="Подразделы ученика"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'profile'}
          onClick={() => {
            playPaperClick(soundEnabled);
            setSubTab('profile');
          }}
          className={`min-h-[44px] px-4 py-2 text-xs font-mono uppercase tracking-wider cursor-pointer ${
            subTab === 'profile'
              ? 'bg-[#8A1C17] text-[#FBF6EA] font-bold'
              : 'bg-[#F7F0E0] text-[#1D150E] hover:bg-[#EFE5CE]'
          }`}
        >
          Профиль и срок ID
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'awards'}
          onClick={() => {
            playPaperClick(soundEnabled);
            setSubTab('awards');
          }}
          className={`min-h-[44px] px-4 py-2 text-xs font-mono uppercase tracking-wider cursor-pointer ${
            subTab === 'awards'
              ? 'bg-[#8A1C17] text-[#FBF6EA] font-bold'
              : 'bg-[#F7F0E0] text-[#1D150E] hover:bg-[#EFE5CE]'
          }`}
        >
          Грамоты и достижения
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'cases'}
          onClick={() => {
            playPaperClick(soundEnabled);
            setSubTab('cases');
          }}
          className={`min-h-[44px] px-4 py-2 text-xs font-mono uppercase tracking-wider cursor-pointer ${
            subTab === 'cases'
              ? 'bg-[#8A1C17] text-[#FBF6EA] font-bold'
              : 'bg-[#F7F0E0] text-[#1D150E] hover:bg-[#EFE5CE]'
          }`}
        >
          Дела для прохождения ({quests.length})
        </button>
      </div>

      {/* SUB-TAB 1: Profile & 30-Day Activity Rule */}
      {subTab === 'profile' && (
        <div className="space-y-5">
          {/* Tabular KPI Ledger */}
          <div className="border border-[#A69270] bg-[#EFE5CE]/65 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-dashed divide-[#B9A788]">
            <div className="p-4">
              <div className="text-[11px] font-mono uppercase text-[#5C4D3B]">Опыт</div>
              <div className="font-display text-2xl font-bold text-[#8A1C17] mt-1 tabular-nums">
                {playerProfile.xp} XP
              </div>
            </div>
            <div className="p-4">
              <div className="text-[11px] font-mono uppercase text-[#5C4D3B]">Репутация</div>
              <div className="font-display text-2xl font-bold text-[#1D150E] mt-1 tabular-nums">
                {playerProfile.reputation} / 100
              </div>
            </div>
            <div className="p-4">
              <div className="text-[11px] font-mono uppercase text-[#5C4D3B]">Сцен завершено</div>
              <div className="font-display text-2xl font-bold text-[#1D150E] mt-1 tabular-nums">
                {playerProfile.completedSceneIds.length}
              </div>
            </div>
            <div className="p-4">
              <div className="text-[11px] font-mono uppercase text-[#5C4D3B]">Дел скреплено</div>
              <div className="font-display text-2xl font-bold text-[#1C5436] mt-1 tabular-nums">
                {playerProfile.solvedQuestIds.length} / {quests.length}
              </div>
            </div>
          </div>

          {/* 30-day inactivity notice card */}
          {playerProfile.archiveIdCode && (
            <div className="p-4 border border-[#8C7148] bg-[#FBF6EA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase font-bold text-[#8A1C17]">
                  <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Контроль активности ID ({playerProfile.archiveIdCode})</span>
                </div>
                <p className="text-xs text-[#3A2E23] leading-relaxed">
                  Счётчик обновляется при каждом входе. Если не заходить больше 30 дней, ID
                  забирается автоматически и потребуется новый у учителя.
                </p>
              </div>
              <div className="px-3.5 py-2 border border-[#A69270] bg-[#EFE5CE] font-mono text-xs text-center shrink-0">
                <div className="text-[10px] uppercase text-[#5C4D3B]">Активен ещё</div>
                <div className="font-bold text-[#1C5436] text-base tabular-nums">
                  {daysRemaining} дн.
                </div>
              </div>
            </div>
          )}

          {/* Explorer Level Bar */}
          <div className="p-4 border border-[#A69270] bg-[#EFE5CE]/80 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <div className="inline-flex items-center gap-2 text-[#1D150E] font-bold">
                <Sparkles className="w-4 h-4 text-[#8A1C17]" aria-hidden="true" />
                <span>
                  Ранг {explorerLevel.level} / 4 · {explorerLevel.title}
                </span>
              </div>
              <span className="text-[#5C4D3B] tabular-nums">
                {explorerLevel.nextXp !== null
                  ? `До ранга «${EXPLORER_LEVELS.find((l) => l.level === explorerLevel.level + 1)?.title ?? 'Следующий ранг'}»: ${Math.max(0, explorerLevel.nextXp - playerProfile.xp)} XP`
                  : 'Высший ранг исследователя достигнут'}
              </span>
            </div>
            <div className="h-2.5 w-full bg-[#DFD2B7] border border-[#A69270] overflow-hidden">
              <div
                className="h-full bg-[#1C5436] transition-all duration-300"
                style={{ width: `${explorerLevel.progressPct}%` }}
              />
            </div>
          </div>

          {/* Class info + Account deletion */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border border-[#C4B08D] bg-[#F2E9D6] text-xs font-mono">
            <div>
              <span className="text-[#5C4D3B]">Группа / Класс: </span>
              <strong className="text-[#1D150E]">
                {playerProfile.className || playerProfile.groupLabel}
              </strong>
            </div>

            {!showDeleteConfirm ? (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="inline-flex items-center gap-1.5 text-[#8A1C17] hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Удалить карточку ученика</span>
              </button>
            ) : (
              <form onSubmit={handleDeleteAccount} className="flex flex-wrap items-center gap-2">
                <input
                  type="password"
                  value={deleteSecret}
                  onChange={(e) => setDeleteSecret(e.target.value)}
                  placeholder="Пароль от ID"
                  className="min-h-[38px] px-2.5 py-1 border border-[#A69270] bg-[#FBF6EA] text-xs"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[38px] px-3 py-1 bg-[#8A1C17] text-[#FBF6EA] text-xs uppercase cursor-pointer"
                >
                  Удалить
                </button>
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="min-h-[38px] px-2.5 py-1 border border-[#A69270] bg-[#F7F0E0] text-xs cursor-pointer"
                >
                  Отмена
                </button>
              </form>
            )}
          </div>

          {notice && (
            <p className="p-3 border border-[#8A1C17]/50 bg-[#F7E6E4] text-xs font-mono text-[#5C1410]">
              {notice}
            </p>
          )}
        </div>
      )}

      {/* SUB-TAB 2: Achievements & Epoch Certificates */}
      {subTab === 'awards' && (
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase font-bold text-[#8A1C17]">
              <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Знаки отличия ({computedAchievements.length} / {ACHIEVEMENT_DEFINITIONS.length})
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {ACHIEVEMENT_DEFINITIONS.map((ach) => {
                const earned = earnedSet.has(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`p-3.5 border space-y-1 ${
                      earned
                        ? 'border-[#1C5436]/60 bg-[#E4EDE4]/70 text-[#1D150E]'
                        : 'border-[#C4B08D] bg-[#F7F0E0]/60 text-[#5C4D3B] opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">{ach.title}</span>
                      {earned && (
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-[#1C5436] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <p className="text-[11px] leading-snug">{ach.description}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase font-bold text-[#8A1C17]">
              <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Сертификаты эпох</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {certificates.map((cert) => (
                <div
                  key={cert.epochId}
                  className="p-4 border border-[#A69270] bg-[#EFE5CE]/75 flex items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="font-display text-base font-bold text-[#1D150E]">
                      {cert.epochLabel}
                    </div>
                    <div className="text-xs font-mono text-[#5C4D3B] tabular-nums">
                      Закрыто дел: {cert.solvedQuests} / {cert.totalQuests}
                    </div>
                  </div>
                  {cert.completed ? (
                    <button
                      type="button"
                      onClick={() => setActiveCertificate(cert)}
                      className="min-h-[40px] px-3 py-1.5 border border-[#1C5436] bg-[#1C5436] hover:bg-[#144029] text-[#FBF6EA] text-xs font-mono uppercase whitespace-nowrap cursor-pointer"
                    >
                      Открыть грамоту
                    </button>
                  ) : (
                    <span className="text-[11px] font-mono text-[#6E5636]">
                      Завершите все дела эпохи
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: Quick Cases Launcher */}
      {subTab === 'cases' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {quests.map((q) => {
            const solved = playerProfile.solvedQuestIds.includes(q.id);
            return (
              <div
                key={q.id}
                className="p-4 border border-[#A69270] bg-[#FBF6EA] flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-[11px] font-mono uppercase text-[#8A1C17]">
                    {q.caseNumber} · {q.epochLabel}
                  </div>
                  <div className="font-display text-base font-bold text-[#1D150E] truncate">
                    {q.title}
                  </div>
                  <div className="text-xs font-mono text-[#5C4D3B]">{q.dateSpan}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenCaseFolder(q.id)}
                  className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 border text-xs font-mono uppercase whitespace-nowrap shrink-0 cursor-pointer ${
                    solved
                      ? 'border-[#1C5436] bg-[#E4EDE4] text-[#143D27] hover:bg-[#D4E4D4]'
                      : 'border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA]'
                  }`}
                >
                  <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{solved ? 'Повторить' : 'Открыть'}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      <EpochCertificateModal
        certificate={activeCertificate}
        explorerName={playerProfile.name}
        groupLabel={playerProfile.className || playerProfile.groupLabel}
        xp={playerProfile.xp}
        onClose={() => setActiveCertificate(null)}
      />
    </div>
  );
};
