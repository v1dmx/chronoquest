import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Film,
  FolderOpen,
  Map as MapIcon,
} from 'lucide-react';
import { EpochId, QUEST_CASES, QuestCase } from '../data/quests';
import { CASE_AUTHENTIC_MEDIA, EPOCH_FOLDER_ATTACHMENTS } from '../data/caseAuthenticMedia';
import { WaxSeal } from './WaxSeal';
import {
  CaseDescriptionWithDateMarkers,
  CrimsonPinDot,
  VintagePaperclip,
} from './ArchivalDateMarker';
import { playFolderOpenAmbient, playPaperClick } from '../utils/soundFx';

interface QuestCatalogProps {
  activeQuestId: string;
  solvedQuestIds: string[];
  soundEnabled?: boolean;
  onSelectQuest: (questId: string) => void;
}

interface EpochFilterMeta {
  id: EpochId;
  label: string;
  archiveCode: string;
  folderTitle: string;
  dateRange: string;
  shelfNote: string;
}

const EPOCH_FILTERS: EpochFilterMeta[] = [
  {
    id: 'all',
    label: 'Все эпохи',
    archiveCode: 'ФОНД № 00',
    folderTitle: 'Сводная опись всех эпох',
    dateRange: '490 до н.э. — 1945 н.э.',
    shelfNote: 'Полный каталог открытых исторических расследований.',
  },
  {
    id: 'antiquity',
    label: 'Античность',
    archiveCode: 'ФОНД № I · АНТИЧНОСТЬ',
    folderTitle: 'Папка: Средиземноморье и древние свитки',
    dateRange: '490 до н.э. – 391 н.э.',
    shelfNote: 'Папирусы Александрии, бронзовый вычислитель Родоса и декреты Афин.',
  },
  {
    id: 'medieval',
    label: 'Средневековье',
    archiveCode: 'ФОНД № II · СРЕДНЕВЕКОВЬЕ',
    folderTitle: 'Папка: Караваны и учёные Востока',
    dateRange: '630 – 1428 гг.',
    shelfNote: 'Бумажные мельницы Самарканда, алгебра Бухары и почта Памира.',
  },
  {
    id: 'age_of_discovery',
    label: 'Новое время',
    archiveCode: 'ФОНД № III · НОВОЕ ВРЕМЯ',
    folderTitle: 'Папка: Морские карты и проливы XVI века',
    dateRange: '1494 – 1569 гг.',
    shelfNote: 'Падрон Севильи, зимовка в Сан-Хулиане и прорыв к Тихому океану.',
  },
  {
    id: 'twentieth_century',
    label: 'Современность',
    archiveCode: 'ФОНД № IV · СОВРЕМЕННОСТЬ',
    folderTitle: 'Папка: Секретные депеши и шифры XX века',
    dateRange: '1931 – 1945 гг.',
    shelfNote: 'Курьеры Парижа, роторы «Энигмы» в Варшаве и лампы «Колосса».',
  },
];

const QuestDossierCard: React.FC<{
  quest: QuestCase;
  isActive: boolean;
  isSolved: boolean;
  compact?: boolean;
  onOpen: () => void;
}> = ({ quest, isActive, isSolved, compact = false, onOpen }) => {
  const [imgError, setImgError] = useState(false);
  const [mapThumbError, setMapThumbError] = useState(false);
  const media = CASE_AUTHENTIC_MEDIA[quest.id];
  const coverSrc = media?.folderCoverImage ?? quest.image;
  const coverAlt = media?.folderCoverAlt ?? quest.imageAlt;

  return (
    <article
      className={`group dossier-sheet catalog-doc-z relative flex flex-col justify-between border transition-colors duration-150 ${
        isActive
          ? 'border-[#8A1C17] ring-1 ring-[#8A1C17]/35'
          : 'border-[#A69270] hover:border-[#7A6648]'
      }`}
    >
      <div className="catalog-pin-z absolute -top-3 right-4 z-20 pointer-events-none">
        <VintagePaperclip className="-rotate-[7deg] scale-90" />
      </div>
      <div>
        {/* Document Folio Header Strip */}
        <div
          className={`${
            compact ? 'px-3.5 py-2' : 'px-4 py-2.5'
          } border-b border-[#B9A788] bg-[#EFE5CE] flex items-center justify-between gap-2 text-[11px] font-mono text-[#4A3D2F]`}
        >
          <span className="font-bold text-[#1D150E]">{quest.caseNumber}</span>
          <span className="tabular-nums truncate">{quest.coordinates}</span>
        </div>

        {/* Mounted Authentic Museum Plate + Tucked Antique Map Peek */}
        <div className={`${compact ? 'p-2' : 'p-2.5'} bg-[#F2E9D6] border-b border-[#B9A788]`}>
          <button
            type="button"
            onClick={onOpen}
            aria-label={`Открыть папку дела: ${quest.title}`}
            className={`archival-photo-mount catalog-plate-z relative block w-full text-left ${
              compact ? 'aspect-[16/9]' : 'aspect-[4/3]'
            } overflow-visible border border-[#8A7759] bg-[#E3D5BA] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#8A1C17]`}
          >
            <span className="archival-photo-corner-tl" aria-hidden="true" />
            <span className="archival-photo-corner-tr" aria-hidden="true" />
            <span className="archival-photo-corner-bl" aria-hidden="true" />
            <span className="archival-photo-corner-br" aria-hidden="true" />

            <div className="w-full h-full overflow-hidden">
              {!imgError ? (
                <img
                  src={coverSrc}
                  alt={coverAlt}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover sepia-[0.1] transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#EFE5CE]">
                  <Compass className="w-7 h-7 text-[#8A6220] mb-1.5" aria-hidden="true" />
                  <span className="font-display text-base text-[#1D150E]">{quest.title}</span>
                </div>
              )}
            </div>

            {isSolved && (
              <div className="catalog-pin-z absolute top-2 right-2">
                <WaxSeal label="ОК" size="sm" />
              </div>
            )}

            {/* Tucked Antique Historical Map Attachment */}
            {media && !mapThumbError && (
              <div className="catalog-map-peek absolute -bottom-2.5 right-2 z-20 w-[44%] max-w-[138px] border border-[#7D623B] bg-[#F7F0E0] p-1">
                <div className="aspect-[16/10] w-full overflow-hidden border border-[#A69270] bg-[#DFCAA0]">
                  <img
                    src={media.folderMapThumb}
                    alt={media.folderMapAlt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() => setMapThumbError(true)}
                    className="w-full h-full object-cover sepia-[0.14]"
                  />
                </div>
                <div className="mt-0.5 flex items-center gap-1 text-[9px] font-mono font-bold text-[#1D150E] truncate">
                  <MapIcon className="w-2.5 h-2.5 text-[#8A1C17] shrink-0" aria-hidden="true" />
                  <span className="truncate">{media.folderMapLabel}</span>
                </div>
              </div>
            )}
          </button>

          {media && (
            <div className="mt-3 flex items-center justify-between gap-2 text-[10px] font-mono text-[#4A3D2F]">
              <span className="truncate">{media.folderCoverCaption}</span>
            </div>
          )}
        </div>

        {/* Document Prose */}
        <div className={`${compact ? 'p-4 space-y-2' : 'p-5 space-y-2.5'}`}>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono text-[#4A3D2F]">
            <span className="font-bold text-[#8A1C17]">{quest.epochLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-bold text-[#1D150E] border-b border-dashed border-[#8A1C17]/55 tabular-nums">
              <CrimsonPinDot size="xs" />
              <span>{quest.dateSpan}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{quest.duration}</span>
          </div>

          <h3
            className={`font-display ${
              compact ? 'text-lg' : 'text-xl'
            } font-bold text-[#1D150E] leading-snug`}
          >
            {quest.title}
          </h3>

          <p className={`${compact ? 'text-xs' : 'text-sm'} text-[#2F251B] leading-relaxed`}>
            <CaseDescriptionWithDateMarkers text={quest.summary} />
          </p>

          {media && (
            <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-mono uppercase tracking-wide text-[#5C4D3B]">
              <span className="inline-flex items-center gap-1">
                <Camera className="w-3 h-3 text-[#8A1C17]" aria-hidden="true" />
                <span>{media.exhibits.length} подлинника и карты</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Film className="w-3 h-3 text-[#8A1C17]" aria-hidden="true" />
                <span>Кинохроника</span>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Document Footer Row */}
      <div
        className={`${
          compact ? 'px-4 py-2.5' : 'px-5 py-3.5'
        } border-t border-[#B9A788] bg-[#EFE5CE]/70 flex items-center justify-between gap-3`}
      >
        {isSolved ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#1C5436]">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>ПОДТВЕРЖДЕНО</span>
          </span>
        ) : (
          <span className="text-[11px] font-mono text-[#5C4D3B] truncate">{quest.region}</span>
        )}

        <button
          type="button"
          onClick={onOpen}
          className={`inline-flex items-center gap-1 ${
            compact ? 'px-3 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs'
          } border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] font-mono uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors cursor-pointer`}
        >
          <span>{isActive ? 'Открыть папку' : isSolved ? 'Открыть снова' : 'Открыть папку'}</span>
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
};

interface FolderSpineGaugeProps {
  solvedCount: number;
  totalCount: number;
  scopeLabel: string;
}

const FolderSpineGauge: React.FC<FolderSpineGaugeProps> = ({
  solvedCount,
  totalCount,
  scopeLabel,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const pct = totalCount > 0 ? Math.round((solvedCount / totalCount) * 100) : 0;

  useEffect(() => {
    if (trackRef.current) {
      trackRef.current.style.setProperty('--spine-fill', `${pct}%`);
    }
  }, [pct]);

  return (
    <>
      <div className="folder-spine-crease" aria-hidden="true" />
      <div
        ref={trackRef}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={totalCount}
        aria-valuenow={solvedCount}
        aria-label={`Прогресс раскрытия тайн (${scopeLabel}): ${solvedCount} из ${totalCount} (${pct}%)`}
        title={`Заполненность папки (${scopeLabel}): раскрыто ${solvedCount} из ${totalCount} тайн (${pct}%)`}
        data-complete={totalCount > 0 && solvedCount >= totalCount ? 'true' : 'false'}
        data-empty={solvedCount === 0 ? 'true' : 'false'}
        className="folder-spine-scale"
      >
        <div className="folder-spine-fill" />
      </div>
    </>
  );
};

export const QuestCatalog: React.FC<QuestCatalogProps> = ({
  activeQuestId,
  solvedQuestIds,
  soundEnabled = true,
  onSelectQuest,
}) => {
  const [selectedEpoch, setSelectedEpoch] = useState<EpochId>('all');
  const [folderExpanded, setFolderExpanded] = useState(true);

  const stageRef = useRef<HTMLDivElement>(null);
  const deskRafRef = useRef<number | null>(null);
  const cardRafRef = useRef<number | null>(null);
  const parallaxDisabledRef = useRef(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarsePointer = window.matchMedia('(pointer: coarse)');

    const syncCapability = () => {
      parallaxDisabledRef.current = reducedMotion.matches || coarsePointer.matches;
      if (parallaxDisabledRef.current && stageRef.current) {
        stageRef.current.style.setProperty('--desk-mx', '0');
        stageRef.current.style.setProperty('--desk-my', '0');
      }
    };

    syncCapability();
    reducedMotion.addEventListener('change', syncCapability);
    coarsePointer.addEventListener('change', syncCapability);

    return () => {
      reducedMotion.removeEventListener('change', syncCapability);
      coarsePointer.removeEventListener('change', syncCapability);
      if (deskRafRef.current !== null) cancelAnimationFrame(deskRafRef.current);
      if (cardRafRef.current !== null) cancelAnimationFrame(cardRafRef.current);
    };
  }, []);

  const handleStageMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (parallaxDisabledRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
    const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));

    if (deskRafRef.current !== null) cancelAnimationFrame(deskRafRef.current);
    deskRafRef.current = requestAnimationFrame(() => {
      if (!stageRef.current) return;
      stageRef.current.style.setProperty('--desk-mx', nx.toFixed(3));
      stageRef.current.style.setProperty('--desk-my', ny.toFixed(3));
    });
  }, []);

  const handleStageMouseLeave = useCallback(() => {
    if (deskRafRef.current !== null) cancelAnimationFrame(deskRafRef.current);
    if (stageRef.current) {
      stageRef.current.style.setProperty('--desk-mx', '0');
      stageRef.current.style.setProperty('--desk-my', '0');
    }
  }, []);

  const handleFolderMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (parallaxDisabledRef.current) return;
    const target = e.currentTarget;
    const rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const cx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
    const cy = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));

    if (cardRafRef.current !== null) cancelAnimationFrame(cardRafRef.current);
    cardRafRef.current = requestAnimationFrame(() => {
      target.style.setProperty('--card-mx', cx.toFixed(3));
      target.style.setProperty('--card-my', cy.toFixed(3));
    });
  }, []);

  const handleFolderMouseLeave = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (cardRafRef.current !== null) cancelAnimationFrame(cardRafRef.current);
    e.currentTarget.style.removeProperty('--card-mx');
    e.currentTarget.style.removeProperty('--card-my');
  }, []);

  const activeEpochMeta = EPOCH_FILTERS.find((f) => f.id === selectedEpoch) ?? EPOCH_FILTERS[0];

  const visibleCases =
    selectedEpoch === 'all' ? QUEST_CASES : QUEST_CASES.filter((q) => q.epochId === selectedEpoch);

  const scopeSolvedCount = visibleCases.filter((q) => solvedQuestIds.includes(q.id)).length;
  const scopeProgressPct =
    visibleCases.length > 0 ? Math.round((scopeSolvedCount / visibleCases.length) * 100) : 0;

  const handleSelectEpoch = (epochId: EpochId) => {
    setSelectedEpoch(epochId);
    setFolderExpanded(true);
    if (epochId === 'all') {
      playPaperClick(soundEnabled);
    } else {
      playFolderOpenAmbient(soundEnabled, 'epoch');
    }
  };

  const handleToggleFolderExpanded = (expand?: boolean) => {
    const next = expand !== undefined ? expand : !folderExpanded;
    setFolderExpanded(next);
    if (next) {
      playFolderOpenAmbient(soundEnabled, 'epoch');
    } else {
      playPaperClick(soundEnabled);
    }
  };

  const handleOpenCaseFromFolder = (questId: string) => {
    playFolderOpenAmbient(soundEnabled, 'dossier');
    onSelectQuest(questId);
  };

  return (
    <section id="cases">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          ref={stageRef}
          onMouseMove={handleStageMouseMove}
          onMouseLeave={handleStageMouseLeave}
          className="catalog-parallax-stage archival-paper-alt border border-[#A69270] p-6 sm:p-10 shadow-[0_8px_24px_rgba(38,25,12,0.1)]"
        >
          {/* Header Prose */}
          <div className="pb-6 mb-6 border-b-2 border-double border-[#A69270] flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-1.5">
              <p className="text-xs font-mono tracking-wider uppercase text-[#8A1C17]">
                Раздел III · Опись следственных фондов
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1D150E] [text-wrap:balance]">
                Архив открытых дел по эпохам
              </h2>
              <p className="text-sm sm:text-base text-[#362B20] leading-relaxed">
                Выберите эпоху на панели ниже, чтобы открыть архивную папку со всеми расследованиями
                периода.
              </p>
            </div>

            <div className="font-mono text-xs text-[#5C4D3B] whitespace-nowrap shrink-0 tabular-nums text-left md:text-right space-y-0.5">
              <div>
                Показано дел: <strong className="text-[#1D150E]">{visibleCases.length}</strong> /{' '}
                {QUEST_CASES.length}
              </div>
              <div>
                Тайн раскрыто: <strong className="text-[#8A1C17]">{scopeSolvedCount}</strong> /{' '}
                {visibleCases.length} ({scopeProgressPct}%)
              </div>
            </div>
          </div>

          {/* Dedicated Horizontal Epoch Filter Bar */}
          <div
            className="mb-7 p-1.5 bg-[#E3D5BA] border border-[#A69270] flex items-center gap-1.5 overflow-x-auto"
            role="group"
            aria-label="Горизонтальная панель фильтрации дел по историческим эпохам"
          >
            {EPOCH_FILTERS.map((filter) => {
              const active = selectedEpoch === filter.id;
              const count =
                filter.id === 'all'
                  ? QUEST_CASES.length
                  : QUEST_CASES.filter((q) => q.epochId === filter.id).length;

              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => handleSelectEpoch(filter.id)}
                  aria-pressed={active}
                  className={`px-3.5 py-2 text-xs font-mono uppercase tracking-wide border transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#8A1C17] border-[#5E110E] text-[#FBF6EA] font-bold shadow-sm'
                      : 'bg-[#F7F0E0] border-[#B9A788] text-[#1D150E] hover:border-[#8A1C17] hover:text-[#8A1C17]'
                  }`}
                >
                  <span>{filter.label}</span>
                  <span
                    className={`tabular-nums text-[11px] ${
                      active ? 'text-[#FBF6EA]/85' : 'text-[#5C4D3B]'
                    }`}
                  >
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>

          {/* When a specific epoch is selected: render compact Old Aged Archival Folders */}
          {selectedEpoch !== 'all' ? (
            <div key={selectedEpoch} className="pt-1 catalog-epoch-lift">
              {/* Compact Protruding Kraft Folder Tab */}
              <div className="inline-flex items-center gap-2 px-4 py-1.5 old-folder-tab border border-b-0 border-[#8C7148] relative z-10 -mb-[1px]">
                <FolderOpen className="w-3.5 h-3.5 text-[#8A1C17] shrink-0" aria-hidden="true" />
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#1D150E]">
                  {activeEpochMeta.archiveCode}
                </span>
                <span aria-hidden="true" className="text-[#6E5636]">
                  ·
                </span>
                <span className="font-mono text-[11px] text-[#4A3D2F] tabular-nums">
                  {activeEpochMeta.dateRange}
                </span>
              </div>

              {/* Compact Old Weathered Kraft Folder Container with Translucent Spine Progress Gauge */}
              <div className="old-archival-folder relative border-2 border-[#8C7148] p-4 pl-8 sm:p-5 sm:pl-9">
                <FolderSpineGauge
                  solvedCount={scopeSolvedCount}
                  totalCount={visibleCases.length}
                  scopeLabel={activeEpochMeta.label}
                />
                {/* Brass Corner Brackets */}
                <span
                  className="absolute top-1 left-1 z-20 w-3 h-3 border-t-2 border-l-2 border-[#6B5028]/80 pointer-events-none"
                  aria-hidden="true"
                />
                <span
                  className="absolute top-1 right-1 z-20 w-3 h-3 border-t-2 border-r-2 border-[#6B5028]/80 pointer-events-none"
                  aria-hidden="true"
                />
                <span
                  className="absolute bottom-1 left-1 z-20 w-3 h-3 border-b-2 border-l-2 border-[#6B5028]/80 pointer-events-none"
                  aria-hidden="true"
                />
                <span
                  className="absolute bottom-1 right-1 z-20 w-3 h-3 border-b-2 border-r-2 border-[#6B5028]/80 pointer-events-none"
                  aria-hidden="true"
                />

                {/* Compact Folder Header Strip */}
                <div className="relative z-10 pb-3.5 mb-4 border-b border-dashed border-[#7E633D] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-[#1B140E]">
                        {activeEpochMeta.folderTitle}
                      </h3>
                      <span className="ink-stamp px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider select-none tabular-nums">
                        ПАПКА · РАСКРЫТО {scopeSolvedCount}/{visibleCases.length}
                      </span>
                    </div>
                    <p className="text-xs text-[#362B20] leading-relaxed">
                      {activeEpochMeta.shelfNote}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleFolderExpanded()}
                    aria-expanded={folderExpanded}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#7E633D] bg-[#EFE3C8] hover:bg-[#F7F0E0] text-[11px] font-mono uppercase tracking-wide text-[#1D150E] whitespace-nowrap shrink-0 transition-colors cursor-pointer self-start sm:self-center"
                  >
                    <span>{folderExpanded ? 'Свернуть папку' : 'Раскрыть папку'}</span>
                    {folderExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Compact 3-Column Row of Old Case Folder Sleeves + Epoch Authentic Attachments */}
                {folderExpanded ? (
                  <div className="relative z-10 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                      {visibleCases.map((quest) => {
                        const isSolved = solvedQuestIds.includes(quest.id);
                        const isActive = quest.id === activeQuestId;
                        return (
                          <div
                            key={quest.id}
                            onMouseMove={handleFolderMouseMove}
                            onMouseLeave={handleFolderMouseLeave}
                            className="flex flex-col catalog-folder-lift"
                          >
                            {/* Compact Sub-folder Case Tab */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="old-case-tab inline-flex items-center gap-1.5 px-2.5 py-1 border border-b-0 border-[#8C7148] text-[10px] font-mono text-[#1D150E] relative z-10 -mb-[1px]">
                                <span className="font-bold">{quest.caseNumber}</span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums text-[#4A3D2F]">
                                  {quest.dateSpan}
                                </span>
                              </div>
                              <span className="text-[10px] font-mono uppercase text-[#4A3D2F] pr-1">
                                {isSolved ? 'Закрыто' : isActive ? 'В работе' : 'В папке'}
                              </span>
                            </div>

                            {/* Compact Old Kraft Case Sleeve framing the Dossier Sheet */}
                            <div className="old-case-sleeve border border-[#8C7148] p-2.5 relative flex-1 flex flex-col">
                              <div className="relative z-10 flex-1 flex flex-col">
                                <QuestDossierCard
                                  quest={quest}
                                  isActive={isActive}
                                  isSolved={isSolved}
                                  compact
                                  onOpen={() => handleOpenCaseFromFolder(quest.id)}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Authentic Epoch Museum Attachments Strip */}
                    {EPOCH_FOLDER_ATTACHMENTS[selectedEpoch] && (
                      <div className="pt-4 border-t border-dashed border-[#7E633D] space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#362B20]">
                          <span className="font-bold uppercase tracking-wider text-[#1D150E]">
                            Подлинные вложения фонда · карты, рукописи и артефакты эпохи
                          </span>
                          <span className="text-[#5C4D3B]">
                            Изучаются подробнее при открытии любого дела
                          </span>
                        </div>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                          {EPOCH_FOLDER_ATTACHMENTS[selectedEpoch].map((item) => (
                            <figure
                              key={item.title}
                              className="border border-[#8C7148] bg-[#F2E5C9] p-2 space-y-1.5"
                            >
                              <div className="archival-photo-mount relative aspect-[4/3] w-full overflow-hidden border border-[#8A7759] bg-[#DFCAA0]">
                                <span className="archival-photo-corner-tl" aria-hidden="true" />
                                <span className="archival-photo-corner-tr" aria-hidden="true" />
                                <span className="archival-photo-corner-bl" aria-hidden="true" />
                                <span className="archival-photo-corner-br" aria-hidden="true" />
                                <img
                                  src={item.src}
                                  alt={item.title}
                                  loading="lazy"
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover sepia-[0.08]"
                                />
                                <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-[#1D150E]/80 text-[#FBF6EA] font-mono text-[9px] font-bold tracking-wider">
                                  {item.kindLabel}
                                </span>
                              </div>
                              <figcaption className="space-y-0.5">
                                <div className="font-display text-xs font-bold text-[#1D150E] leading-tight">
                                  {item.title}
                                </div>
                                <div className="text-[10px] font-mono text-[#5C4D3B] leading-tight">
                                  {item.subtitle}
                                </div>
                              </figcaption>
                            </figure>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="relative z-10 py-4 px-4 border border-dashed border-[#7E633D] bg-[#DFCAA0]/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="font-mono text-xs font-bold uppercase text-[#1D150E]">
                        Папка завязана архивной тесьмой
                      </div>
                      <p className="text-xs text-[#362B20]">
                        Внутри дел: {visibleCases.length} (
                        {visibleCases.map((c) => c.title).join(', ')}).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleFolderExpanded(true)}
                      className="px-3.5 py-1.5 border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Развязать папку
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="relative border border-[#8C7148]/75 bg-[#E7D8B7]/35 p-4 pl-8 sm:p-5 sm:pl-9">
              <FolderSpineGauge
                solvedCount={scopeSolvedCount}
                totalCount={visibleCases.length}
                scopeLabel={activeEpochMeta.label}
              />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {visibleCases.map((quest) => (
                  <div
                    key={quest.id}
                    onMouseMove={handleFolderMouseMove}
                    onMouseLeave={handleFolderMouseLeave}
                    className="relative flex flex-col catalog-folder-lift pt-2 pl-2"
                  >
                    <div className="old-folder-rear-backing" aria-hidden="true" />
                    <div className="relative z-10 flex-1 flex flex-col">
                      <QuestDossierCard
                        quest={quest}
                        isActive={quest.id === activeQuestId}
                        isSolved={solvedQuestIds.includes(quest.id)}
                        compact
                        onOpen={() => handleOpenCaseFromFolder(quest.id)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
