import React, { useEffect, useRef } from 'react';
import { KeyRound, ShieldCheck, UserCheck, Wifi, WifiOff, X } from 'lucide-react';
import type { QuestCase } from '../data/quests';
import type { PlayerProfile, QuestProgressRecord, UserRole } from '../types/umlDomain';
import { archiveSyncClient } from '../services/archiveSyncClient';
import { playPaperClick } from '../utils/soundFx';
import { VintagePaperclip } from './ArchivalDateMarker';
import { ArchivalIdLoginPanel } from './departments/ArchivalIdLoginPanel';
import { StudentDepartment } from './departments/StudentDepartment';
import { TeacherDepartment } from './departments/TeacherDepartment';
import { HistorianDepartment } from './departments/HistorianDepartment';
import { AdminDepartment } from './departments/AdminDepartment';

interface CabinetAuthModalProps {
  isOpen: boolean;
  playerProfile: PlayerProfile;
  quests: QuestCase[];
  soundEnabled: boolean;
  onProfileUpdated: (nextProfile: PlayerProfile) => void;
  onProgressHydrated?: (progressByQuest: Record<string, QuestProgressRecord>) => void;
  onOpenCaseFolder: (questId: string) => void;
  onOpenPrivacy: () => void;
  onClose: () => void;
}

const DEPARTMENT_META: Record<UserRole, { tabLabel: string; heading: string; subtitle: string }> = {
  player: {
    tabLabel: 'Отдел ученика',
    heading: 'Личный кабинет ученика',
    subtitle:
      'Ваш учебный прогресс, знаки отличия, сертификаты эпох и контроль 30-дневной активности личного ID.',
  },
  curator: {
    tabLabel: 'Отдел учителя',
    heading: 'Кабинет учителя и выдача ID',
    subtitle:
      'Выпуск и переактивация ID учеников, контроль 30-дневного срока, классы, отчёты CSV и проверка сценариев.',
  },
  historian: {
    tabLabel: 'Отдел историка',
    heading: 'Мастерская историка-автора',
    subtitle:
      'Создание и редактирование новых исторических расследований с проверкой первоисточников, дат и координат.',
  },
  admin: {
    tabLabel: 'Отдел администратора · Высшая категория',
    heading: 'Отдел администратора высшей категории',
    subtitle:
      'Полный реестр ID всех отделов (учителя, историки, ученики, администраторы), модерация, аналитика и резервные копии.',
  },
};

export const CabinetAuthModal: React.FC<CabinetAuthModalProps> = ({
  isOpen,
  playerProfile,
  quests,
  soundEnabled,
  onProfileUpdated,
  onProgressHydrated,
  onOpenCaseFolder,
  onOpenPrivacy,
  onClose,
}) => {
  const backdropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    if (backdropRef.current) {
      backdropRef.current.scrollTop = 0;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const openDialogs = document.querySelectorAll('[role="dialog"]').length;
        if (openDialogs <= 1) {
          playPaperClick(soundEnabled);
          onClose();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, soundEnabled]);

  if (!isOpen) return null;

  const isServerOnline = archiveSyncClient.isConnected();
  const activeRole: UserRole = playerProfile.role || 'player';
  const deptMeta = DEPARTMENT_META[activeRole];

  const handleClose = () => {
    playPaperClick(soundEnabled);
    onClose();
  };

  return (
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-label="Авторизация и ролевой отдел ChronoQuest"
      onClick={handleClose}
      className="fixed inset-0 z-[60] case-folder-backdrop overflow-y-auto p-3 sm:p-5 lg:p-7 flex justify-center items-start"
    >
      <div className="w-full max-w-6xl my-auto pt-2" onClick={(e) => e.stopPropagation()}>
        {/* Protruding Top Kraft Folder Tab + Registration Status Strip */}
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 old-folder-tab border-2 border-b-0 border-[#7D623B] relative z-20 -mb-[2px]">
            <KeyRound className="w-4 h-4 text-[#8A1C17] shrink-0" aria-hidden="true" />
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#1D150E]">
              {playerProfile.isRegistered ? deptMeta.tabLabel : 'Вход по личному ID'}
            </span>
            {playerProfile.isRegistered && playerProfile.archiveIdCode && (
              <>
                <span aria-hidden="true" className="text-[#6E5636]">
                  ·
                </span>
                <span className="font-mono text-xs font-bold text-[#8A1C17]">
                  {playerProfile.archiveIdCode}
                </span>
              </>
            )}
          </div>

          <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 border-2 border-b-0 border-[#7D623B] bg-[#DFCAA0] relative z-20 -mb-[2px] text-[11px] font-mono text-[#1D150E]">
            {playerProfile.isRegistered ? (
              <>
                <UserCheck className="w-3.5 h-3.5 text-[#1C5436]" aria-hidden="true" />
                <span className="font-bold">{playerProfile.name}</span>
                {playerProfile.className && (
                  <>
                    <span aria-hidden="true" className="text-[#6E5636]">
                      ·
                    </span>
                    <span className="text-[#4A3D2F]">{playerProfile.className}</span>
                  </>
                )}
              </>
            ) : (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-[#8A1C17]" aria-hidden="true" />
                <span>Гостевая сессия · вход по ID, номеру и паролю</span>
              </>
            )}
          </div>
        </div>

        {/* Unfolded Physical Kraft Folder Spread */}
        <div className="case-folder-open-spread border-2 border-[#7D623B] p-4 sm:p-6 lg:p-7 relative">
          {/* Brass Corner Reinforcements */}
          <span
            className="absolute top-1.5 left-1.5 z-20 w-3.5 h-3.5 border-t-2 border-l-2 border-[#6B5028]/85 pointer-events-none"
            aria-hidden="true"
          />
          <span
            className="absolute top-1.5 right-1.5 z-20 w-3.5 h-3.5 border-t-2 border-r-2 border-[#6B5028]/85 pointer-events-none"
            aria-hidden="true"
          />
          <span
            className="absolute bottom-1.5 left-1.5 z-20 w-3.5 h-3.5 border-b-2 border-l-2 border-[#6B5028]/85 pointer-events-none"
            aria-hidden="true"
          />
          <span
            className="absolute bottom-1.5 right-1.5 z-20 w-3.5 h-3.5 border-b-2 border-r-2 border-[#6B5028]/85 pointer-events-none"
            aria-hidden="true"
          />

          {/* Top Open-Folder Masthead */}
          <div className="relative z-10 pb-4 mb-5 border-b-2 border-double border-[#8C7148] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="font-mono text-xs text-[#8A1C17] uppercase tracking-wider font-bold">
                {playerProfile.isRegistered
                  ? `${deptMeta.tabLabel} · CHRONOQUEST`
                  : 'ДОПУСК В АРХИВ · РАЗДЕЛ ОТДЕЛОВ · CHRONOQUEST'}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1D150E] leading-tight">
                {playerProfile.isRegistered
                  ? deptMeta.heading
                  : 'Авторизация по личному ID и паролю'}
              </h2>
              <p className="text-xs sm:text-sm text-[#4A3D2F] max-w-2xl leading-relaxed">
                {playerProfile.isRegistered
                  ? deptMeta.subtitle
                  : 'Войдите в свой отдел: ученик закрепляет выданный ID за своим именем (с автоматическим отзывом через 30 дней без входа), учитель, историк и администратор высшей категории работают в отдельных кабинетах.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="px-3 py-1.5 border border-[#8C7148] bg-[#EFE3C8] text-xs font-mono text-[#1D150E] tabular-nums inline-flex items-center gap-2 whitespace-nowrap">
                {isServerOnline ? (
                  <>
                    <Wifi className="w-3.5 h-3.5 text-[#1C5436]" aria-hidden="true" />
                    <span>Сервер: онлайн</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3.5 h-3.5 text-[#8A1C17]" aria-hidden="true" />
                    <span>Оффлайн-кэш</span>
                  </>
                )}
              </div>

              {playerProfile.isRegistered && (
                <div className="px-3 py-1.5 border border-[#8C7148] bg-[#EFE3C8] text-xs font-mono text-[#1D150E] tabular-nums inline-flex items-center gap-2 whitespace-nowrap">
                  <span>
                    XP: <strong className="text-[#8A1C17]">{playerProfile.xp}</strong>
                  </span>
                  <span aria-hidden="true" className="text-[#6E5636]">
                    ·
                  </span>
                  <span>Реп: {playerProfile.reputation}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleClose}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Закрыть</span>
              </button>
            </div>
          </div>

          {/* Inner Aged Paper Dossier Sheet rendering strictly ONE view by auth/role */}
          <div className="dossier-sheet dossier-in-view border border-[#A69270] p-5 sm:p-7 lg:p-8 relative z-10">
            <VintagePaperclip className="hidden sm:block absolute -top-3.5 right-8 z-20 rotate-[5deg]" />

            {!playerProfile.isRegistered ? (
              <ArchivalIdLoginPanel
                soundEnabled={soundEnabled}
                onAuthenticated={(nextProfile, progressByQuest) => {
                  onProfileUpdated(nextProfile);
                  if (progressByQuest && onProgressHydrated) {
                    onProgressHydrated(progressByQuest);
                  }
                }}
                onOpenPrivacy={onOpenPrivacy}
              />
            ) : activeRole === 'curator' ? (
              <TeacherDepartment
                playerProfile={playerProfile}
                soundEnabled={soundEnabled}
                onProfileUpdated={onProfileUpdated}
              />
            ) : activeRole === 'historian' ? (
              <HistorianDepartment
                playerProfile={playerProfile}
                soundEnabled={soundEnabled}
                onProfileUpdated={onProfileUpdated}
              />
            ) : activeRole === 'admin' ? (
              <AdminDepartment
                playerProfile={playerProfile}
                soundEnabled={soundEnabled}
                onProfileUpdated={onProfileUpdated}
              />
            ) : (
              <StudentDepartment
                playerProfile={playerProfile}
                quests={quests}
                soundEnabled={soundEnabled}
                onProfileUpdated={onProfileUpdated}
                onOpenCaseFolder={onOpenCaseFolder}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
