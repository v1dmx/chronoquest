import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Grip,
  LayoutPanelLeft,
  Maximize,
  Puzzle,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { QUEST_CASES, QuestCase } from '../data/quests';
import { QuestSessionController } from '../hooks/useQuestSessions';
import type { PlayerProfile } from '../types/umlDomain';
import { archiveSyncClient } from '../services/archiveSyncClient';
import { playPaperClick } from '../utils/soundFx';
import { CaseArchivalMediaPanel } from './CaseArchivalMediaPanel';
import { CrimsonPinDot } from './ArchivalDateMarker';

const FolderDeskWorkspace = lazy(() =>
  import('./FolderDeskWorkspace').then((m) => ({ default: m.FolderDeskWorkspace }))
);
const QuestWorkbench = lazy(() =>
  import('./QuestWorkbench').then((m) => ({ default: m.QuestWorkbench }))
);

type FolderViewMode = 'split_desk' | 'full_desk' | 'structured_media';

interface CaseFolderModalProps {
  isOpen: boolean;
  quest: QuestCase;
  quests?: QuestCase[];
  openNonce: number;
  controller: QuestSessionController;
  playerProfile: PlayerProfile;
  soundEnabled: boolean;
  onSwitchQuest?: (questId: string) => void;
  onProfileUpdated: (nextProfile: PlayerProfile) => void;
  onToggleSound: () => void;
  onReportFactError?: (questId: string, questTitle: string) => void;
  onClose: () => void;
}

export const CaseFolderModal: React.FC<CaseFolderModalProps> = ({
  isOpen,
  quest,
  quests = QUEST_CASES,
  openNonce,
  controller,
  playerProfile,
  soundEnabled,
  onSwitchQuest,
  onProfileUpdated,
  onToggleSound,
  onReportFactError,
  onClose,
}) => {
  const [viewMode, setViewMode] = useState<FolderViewMode>('split_desk');
  const backdropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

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

  useEffect(() => {
    if (isOpen) {
      if (backdropRef.current) {
        backdropRef.current.scrollTop = 0;
      }
      archiveSyncClient.recordTelemetry('artifact_opened', quest.id);
      archiveSyncClient.recordTelemetry('quest_started', quest.id);
    }
  }, [isOpen, quest.id, openNonce]);

  if (!isOpen) return null;

  const solvedCluesCount =
    (controller.session.mapSolved ? 1 : 0) +
    controller.session.verifiedFactIds.length +
    (controller.session.timelineSolved ? 1 : 0);

  const handleClose = () => {
    playPaperClick(soundEnabled);
    onClose();
  };

  const currentIdx = quests.findIndex((q) => q.id === quest.id);
  const handleStepCase = (delta: -1 | 1) => {
    if (!onSwitchQuest || currentIdx === -1) return;
    const nextIdx = (currentIdx + delta + quests.length) % quests.length;
    onSwitchQuest(quests[nextIdx].id);
  };

  return (
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Открытая папка дела: ${quest.title}`}
      onClick={handleClose}
      className="fixed inset-0 z-[60] case-folder-backdrop overflow-y-auto p-3 sm:p-5 lg:p-7 flex justify-center items-start"
    >
      <div className="w-full max-w-[1440px] my-auto pt-2" onClick={(e) => e.stopPropagation()}>
        {/* Protruding Top Kraft Folder Tab + Case Switcher */}
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 old-folder-tab border-2 border-b-0 border-[#7D623B] relative z-20 -mb-[2px]">
            <FolderOpen className="w-4 h-4 text-[#8A1C17] shrink-0" aria-hidden="true" />
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#1D150E]">
              ПАПКА ДЕЛА · {quest.caseNumber}
            </span>
            <span aria-hidden="true" className="text-[#6E5636]">
              ·
            </span>
            <span className="font-mono text-xs text-[#4A3D2F] tabular-nums">{quest.dateSpan}</span>
          </div>

          {onSwitchQuest && (
            <div className="inline-flex items-center border-2 border-b-0 border-[#7D623B] bg-[#DFCAA0] relative z-20 -mb-[2px]">
              <button
                type="button"
                onClick={() => handleStepCase(-1)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono text-[#1D150E] hover:bg-[#F7F0E0] transition-colors border-r border-[#8C7148] whitespace-nowrap cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Пред. дело</span>
              </button>
              <span className="px-2.5 py-1 text-[11px] font-mono text-[#4A3D2F] tabular-nums">
                {currentIdx + 1} / {quests.length}
              </span>
              <button
                type="button"
                onClick={() => handleStepCase(1)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono text-[#1D150E] hover:bg-[#F7F0E0] transition-colors border-l border-[#8C7148] whitespace-nowrap cursor-pointer"
              >
                <span>След. дело</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Unfolded Physical Kraft Manila Folder Spread */}
        <div className="case-folder-open-spread border-2 border-[#7D623B] p-4 sm:p-6 lg:p-7 relative overflow-hidden">
          {/* Animated Swinging Kraft Front Cover Flap on Folder Open */}
          <div
            key={`${quest.id}-${openNonce}`}
            className="case-folder-cover-flap flex flex-col items-center justify-center p-8 text-center"
            aria-hidden="true"
          >
            <div className="border-2 border-dashed border-[#6E522B]/70 px-6 py-5 bg-[#DFCAA0]/75 max-w-md space-y-2 shadow-sm">
              <div className="font-mono text-xs uppercase tracking-widest text-[#8A1C17] font-bold">
                ГЛАВНЫЙ АРХИВ ВРЕМЕНИ · ФОНД CQ
              </div>
              <div className="font-display text-2xl sm:text-3xl font-bold text-[#1D150E]">
                {quest.title}
              </div>
              <div className="font-mono text-xs text-[#4A3D2F]">
                {quest.caseNumber} · {quest.epochLabel} · {quest.dateSpan}
              </div>
            </div>
          </div>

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

          {/* Top Open-Folder Control Header */}
          <div className="relative z-10 pb-4 mb-5 border-b-2 border-double border-[#8C7148] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#4A3D2F]">
                <span className="font-bold text-[#8A1C17]">{quest.epochLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-bold text-[#1D150E] tabular-nums">
                  <CrimsonPinDot size="xs" />
                  <span>{quest.coordinates}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>{quest.region}</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1D150E] leading-tight">
                {quest.title}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="px-3 py-1.5 border border-[#8C7148] bg-[#EFE3C8] text-xs font-mono text-[#1D150E] tabular-nums inline-flex items-center gap-2">
                <span>
                  XP: <strong className="text-[#8A1C17]">{playerProfile.xp}</strong>
                </span>
                <span aria-hidden="true" className="text-[#6E5636]">
                  ·
                </span>
                <span>Реп: {playerProfile.reputation}</span>
              </div>

              <div className="px-3 py-1.5 border border-[#8C7148] bg-[#EFE3C8] text-xs font-mono text-[#1D150E] tabular-nums inline-flex items-center gap-1.5">
                {controller.session.timelineSolved ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1C5436]" aria-hidden="true" />
                    <span className="font-bold text-[#1C5436]">ДЕЛО ЗАКРЫТО</span>
                  </>
                ) : (
                  <span>
                    УЛИК: <strong className="text-[#8A1C17]">{solvedCluesCount}</strong> / 5
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={onToggleSound}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#8C7148] bg-[#F7F0E0] text-xs font-mono text-[#1D150E] hover:border-[#8A1C17] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-[#8A1C17]" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-[#5C4D3B]" aria-hidden="true" />
                )}
                <span>{soundEnabled ? 'ЗВУК: ВКЛ' : 'ЗВУК: ВЫКЛ'}</span>
              </button>

              <button
                type="button"
                onClick={handleClose}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Закрыть папку</span>
              </button>
            </div>
          </div>

          {/* Inside-Folder Mode Switcher: Drag-and-Drop Desk vs Split Spread vs Structured Gallery */}
          <div className="relative z-10 mb-5 flex flex-wrap items-center justify-between gap-3">
            <div
              className="flex flex-wrap items-center gap-1.5 p-1 bg-[#CBB183] border border-[#7D623B]"
              role="group"
              aria-label="Режим работы внутри папки"
            >
              <button
                type="button"
                onClick={() => {
                  playPaperClick(soundEnabled);
                  setViewMode('split_desk');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'split_desk'
                    ? 'bg-[#8A1C17] text-[#FBF6EA] font-bold'
                    : 'bg-[#F7F0E0] text-[#1D150E] hover:bg-[#EFE5CE]'
                }`}
              >
                <LayoutPanelLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Стол + этапы решения</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playPaperClick(soundEnabled);
                  setViewMode('full_desk');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'full_desk'
                    ? 'bg-[#8A1C17] text-[#FBF6EA] font-bold'
                    : 'bg-[#F7F0E0] text-[#1D150E] hover:bg-[#EFE5CE]'
                }`}
              >
                <Maximize className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Большой стол раскладки</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playPaperClick(soundEnabled);
                  setViewMode('structured_media');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'structured_media'
                    ? 'bg-[#8A1C17] text-[#FBF6EA] font-bold'
                    : 'bg-[#F7F0E0] text-[#1D150E] hover:bg-[#EFE5CE]'
                }`}
              >
                <Grip className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Опись материалов списком</span>
              </button>
            </div>

            {viewMode === 'split_desk' && (
              <div className="xl:hidden grid grid-cols-2 gap-2 w-full sm:w-auto">
                <a
                  href="#folder-pocket-media"
                  className="px-3 py-1.5 border border-[#8C7148] bg-[#EFE3C8] text-xs font-mono text-[#1D150E] inline-flex items-center justify-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5 text-[#8A1C17]" aria-hidden="true" />
                  <span>К столу материалов</span>
                </a>
                <a
                  href="#folder-workbench-sheets"
                  className="px-3 py-1.5 border border-[#8C7148] bg-[#F7F0E0] text-xs font-mono font-bold text-[#8A1C17] inline-flex items-center justify-center gap-1.5"
                >
                  <Puzzle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>К этапам дела</span>
                </a>
              </div>
            )}
          </div>

          {/* VIEW 1: SPLIT MODE — Physical Drag & Drop Desk on Left + Investigation Stages on Right */}
          {viewMode === 'split_desk' && (
            <div className="relative z-10 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div id="folder-pocket-media" className="xl:col-span-5">
                <Suspense
                  fallback={
                    <div className="p-6 border border-[#8C7148] bg-[#EFE3C8] font-mono text-xs text-[#4A3D2F]">
                      Раскладываем документы на столе…
                    </div>
                  }
                >
                  <FolderDeskWorkspace
                    quest={quest}
                    soundEnabled={soundEnabled}
                    expandedMode={false}
                  />
                </Suspense>
              </div>

              <div id="folder-workbench-sheets" className="xl:col-span-7 space-y-3">
                <div className="px-3 py-2 bg-[#EFE3C8]/85 border border-[#8C7148] flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#1D150E]">
                    Правый разворот · Полевые листы дознания (Этапы I–IV)
                  </span>
                  <span className="font-mono text-[10px] text-[#5C4D3B]">
                    Прогресс сохраняется автоматически
                  </span>
                </div>
                <Suspense
                  fallback={
                    <div className="p-6 border border-[#8C7148] bg-[#F7F0E0] font-mono text-xs text-[#4A3D2F]">
                      Открываем листы дознания…
                    </div>
                  }
                >
                  <QuestWorkbench
                    activeQuest={quest}
                    caseOpenNonce={openNonce}
                    controller={controller}
                    playerProfile={playerProfile}
                    soundEnabled={soundEnabled}
                    onProfileUpdated={onProfileUpdated}
                    onReportFactError={onReportFactError}
                    inOpenedFolder
                  />
                </Suspense>
              </div>
            </div>
          )}

          {/* VIEW 2: FULL-FOLDER DRAG & DROP DESK */}
          {viewMode === 'full_desk' && (
            <div className="relative z-10">
              <Suspense
                fallback={
                  <div className="p-6 border border-[#8C7148] bg-[#EFE3C8] font-mono text-xs text-[#4A3D2F]">
                    Разворачиваем большой стол раскладки…
                  </div>
                }
              >
                <FolderDeskWorkspace
                  quest={quest}
                  soundEnabled={soundEnabled}
                  expandedMode
                  onSwitchToSolver={() => {
                    playPaperClick(soundEnabled);
                    setViewMode('split_desk');
                  }}
                />
              </Suspense>
            </div>
          )}

          {/* VIEW 3: STRUCTURED ARCHIVAL GALLERY + SOLVER */}
          {viewMode === 'structured_media' && (
            <div className="relative z-10 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-4 space-y-3">
                <div className="px-3 py-2 bg-[#DFCAA0]/75 border border-[#8C7148] flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#1D150E]">
                    Вещественные доказательства
                  </span>
                  <span className="font-mono text-[10px] text-[#4A3D2F]">ПОДЛИННИКИ</span>
                </div>
                <CaseArchivalMediaPanel quest={quest} soundEnabled={soundEnabled} compact={false} />
              </div>

              <div className="xl:col-span-8 space-y-3">
                <div className="px-3 py-2 bg-[#EFE3C8]/85 border border-[#8C7148] flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#1D150E]">
                    Полевые листы дознания (Этапы I–IV)
                  </span>
                  <span className="font-mono text-[10px] text-[#5C4D3B]">
                    Прогресс сохраняется автоматически
                  </span>
                </div>
                <Suspense
                  fallback={
                    <div className="p-6 border border-[#8C7148] bg-[#F7F0E0] font-mono text-xs text-[#4A3D2F]">
                      Открываем листы дознания…
                    </div>
                  }
                >
                  <QuestWorkbench
                    activeQuest={quest}
                    caseOpenNonce={openNonce}
                    controller={controller}
                    playerProfile={playerProfile}
                    soundEnabled={soundEnabled}
                    onProfileUpdated={onProfileUpdated}
                    onReportFactError={onReportFactError}
                    inOpenedFolder
                  />
                </Suspense>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
