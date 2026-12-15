import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Film,
  FolderOpen,
  Map as MapIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { EpochId, QUEST_CASES, QuestCase } from '../data/quests';
import { CASE_AUTHENTIC_MEDIA } from '../data/caseAuthenticMedia';
import { QuestSessionController } from '../hooks/useQuestSessions';
import { playPaperClick } from '../utils/soundFx';
import {
  CaseDescriptionWithDateMarkers,
  CrimsonPinDot,
  VintagePaperclip,
} from './ArchivalDateMarker';
import { WaxSeal } from './WaxSeal';

interface ArchivalExhibitionBoardProps {
  activeQuestId: string;
  solvedQuestIds: string[];
  soundEnabled: boolean;
  controller: QuestSessionController;
  onToggleSound: () => void;
  onSelectQuest: (questId: string) => void;
  onOpenCaseFolder: (questId: string) => void;
}

interface PinCoordinate {
  x: number;
  y: number;
  shortPlace: string;
}

// Calibrated pixel coordinates on 960x412 Diogo Ribero Carta Universal (1529)
const CASE_WORLD_COORDS: Record<string, PinCoordinate> = {
  marathon_athens: { x: 626, y: 95, shortPlace: 'Марафон · Афины' },
  antikythera: { x: 640, y: 118, shortPlace: 'О-в Антикитера' },
  alexandria: { x: 662, y: 136, shortPlace: 'Александрия' },
  khwarizmi_baghdad: { x: 722, y: 124, shortPlace: 'Багдад' },
  silkroad: { x: 778, y: 102, shortPlace: 'Самарканд' },
  kashgar_letters: { x: 836, y: 112, shortPlace: 'Кашгар · Дуньхуан' },
  magellan: { x: 325, y: 224, shortPlace: 'Тихий океан' },
  pacific_cape: { x: 416, y: 304, shortPlace: 'Магелланов пролив' },
  seville_padron: { x: 536, y: 105, shortPlace: 'Севилья' },
  paris_courier_1939: { x: 576, y: 78, shortPlace: 'Париж' },
  enigma: { x: 622, y: 63, shortPlace: 'Варшава' },
  bletchley_colossus: { x: 536, y: 58, shortPlace: 'Блетчли-Парк' },
};

const EPOCH_RIBBON: { id: EpochId; label: string }[] = [
  { id: 'all', label: 'Все 12 дел' },
  { id: 'antiquity', label: 'Античность' },
  { id: 'medieval', label: 'Средневековье' },
  { id: 'age_of_discovery', label: 'Новое время' },
  { id: 'twentieth_century', label: 'Современность' },
];

export const ArchivalExhibitionBoard: React.FC<ArchivalExhibitionBoardProps> = ({
  activeQuestId,
  solvedQuestIds,
  soundEnabled,
  controller,
  onToggleSound,
  onSelectQuest,
  onOpenCaseFolder,
}) => {
  const [filterEpoch, setFilterEpoch] = useState<EpochId>('all');
  const [hoveredQuestId, setHoveredQuestId] = useState<string | null>(null);
  const [mapImgError, setMapImgError] = useState(false);
  const [coverImgError, setCoverImgError] = useState(false);
  const [miniMapError, setMiniMapError] = useState(false);

  const visibleCases = useMemo(
    () =>
      filterEpoch === 'all' ? QUEST_CASES : QUEST_CASES.filter((q) => q.epochId === filterEpoch),
    [filterEpoch]
  );

  const spotlightId = hoveredQuestId ?? activeQuestId;
  const spotlightQuest: QuestCase = QUEST_CASES.find((q) => q.id === spotlightId) ?? QUEST_CASES[0];

  const spotlightMedia = CASE_AUTHENTIC_MEDIA[spotlightQuest.id];
  const spotlightSolved = solvedQuestIds.includes(spotlightQuest.id);
  const spotlightProgress = controller.getSolvedProgressForQuest(spotlightQuest.id);
  const spotlightCoord = CASE_WORLD_COORDS[spotlightQuest.id];

  // Connect pins of the currently spotlighted epoch with subtle crimson investigation threads
  const epochThreads = useMemo(() => {
    const epochCases = QUEST_CASES.filter((q) => q.epochId === spotlightQuest.epochId);
    const pairs: Array<{ from: PinCoordinate; to: PinCoordinate; key: string }> = [];
    for (let i = 0; i < epochCases.length - 1; i++) {
      const from = CASE_WORLD_COORDS[epochCases[i].id];
      const to = CASE_WORLD_COORDS[epochCases[i + 1].id];
      if (from && to) {
        pairs.push({
          from,
          to,
          key: `${epochCases[i].id}-${epochCases[i + 1].id}`,
        });
      }
    }
    return pairs;
  }, [spotlightQuest.epochId]);

  const handleFocusCase = (questId: string) => {
    playPaperClick(soundEnabled);
    setCoverImgError(false);
    setMiniMapError(false);
    onSelectQuest(questId);
  };

  const handleCycleCase = (direction: -1 | 1) => {
    const pool = visibleCases.length > 0 ? visibleCases : QUEST_CASES;
    const currentIdx = pool.findIndex((q) => q.id === spotlightQuest.id);
    const nextIdx = currentIdx === -1 ? 0 : (currentIdx + direction + pool.length) % pool.length;
    handleFocusCase(pool[nextIdx].id);
  };

  return (
    <section id="chronicle">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="archival-paper-alt border border-[#A69270] p-6 sm:p-8 lg:p-10 shadow-[0_8px_24px_rgba(38,25,12,0.1)] space-y-6">
          {/* Curatorial Section Masthead */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-5 border-b-2 border-double border-[#A69270]">
            <div className="max-w-2xl space-y-1.5">
              <p className="text-xs font-mono tracking-wider uppercase text-[#8A1C17]">
                Раздел I · Картографическая панорама фонда (490 до н.э. — 1945 н.э.)
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1D150E] [text-wrap:balance]">
                Глобальная карта тайн
              </h2>
              <p className="text-sm sm:text-base text-[#362B20] leading-relaxed">
                Выберите любую географическую точку на подлинной карте мира 1529 года и раскройте
                физическую папку дела, чтобы разложить улики на столе и решить загадки.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <span className="text-xs font-mono text-[#4A3D2F] tabular-nums">
                Раскрыто дел: <strong className="text-[#8A1C17]">{solvedQuestIds.length}</strong> /{' '}
                {QUEST_CASES.length}
              </span>
              <button
                type="button"
                onClick={onToggleSound}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#A69270] bg-[#F7F0E0] text-xs font-mono text-[#1D150E] hover:border-[#8A1C17] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-[#8A1C17]" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-[#5C4D3B]" aria-hidden="true" />
                )}
                <span>{soundEnabled ? 'ЗВУК: ВКЛ' : 'ЗВУК: ВЫКЛ'}</span>
              </button>
            </div>
          </div>

          {/* Interactive Epoch Filter Ribbon */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="flex flex-wrap items-center gap-1.5 p-1 bg-[#E3D5BA] border border-[#A69270]"
              role="group"
              aria-label="Фильтрация картографической панорамы по эпохам"
            >
              {EPOCH_RIBBON.map((ep) => {
                const isSelected = filterEpoch === ep.id;
                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => {
                      playPaperClick(soundEnabled);
                      setFilterEpoch(ep.id);
                      if (ep.id !== 'all') {
                        const first = QUEST_CASES.find((q) => q.epochId === ep.id);
                        if (first) {
                          setCoverImgError(false);
                          setMiniMapError(false);
                          onSelectQuest(first.id);
                        }
                      }
                    }}
                    className={`px-3 py-1.5 text-xs font-mono transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-[#8A1C17] text-[#FBF6EA] font-bold'
                        : 'text-[#362B20] hover:bg-[#EFE5CE] hover:text-[#1D150E]'
                    }`}
                  >
                    {ep.label}
                  </button>
                );
              })}
            </div>

            <div className="font-mono text-[11px] text-[#5C4D3B] tabular-nums">
              Carta Universal · Диогу Рибейру (Севилья, 1529 г.)
            </div>
          </div>

          {/* FULL-WIDTH LARGE AUTHENTIC 1529 WORLD MAP */}
          <div className="border-2 border-[#7D623B] bg-[#DFCAA0] p-2.5 sm:p-3 shadow-[0_8px_22px_rgba(32,18,6,0.18)] relative">
            <div className="relative aspect-[960/412] w-full overflow-hidden border border-[#6B5028] bg-[#C9B084]">
              {!mapImgError ? (
                <img
                  src="/archive-media/ribeiro_padron_1529.jpg"
                  alt="Подлинная старинная карта мира Диогу Рибейру 1529 года с нанесёнными узлами исторических расследований"
                  referrerPolicy="no-referrer"
                  onError={() => setMapImgError(true)}
                  className="w-full h-full object-cover sepia-[0.06] contrast-[1.04] select-none"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#E3D5BA]">
                  <Compass className="w-10 h-10 text-[#8A6220] mb-2" aria-hidden="true" />
                  <span className="font-display text-xl text-[#1D150E]">
                    Картографическая основа мира 1529 г.
                  </span>
                </div>
              )}

              {/* Subtle warm dark-bronze vignette for high-contrast brass/crimson pins */}
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#1D150E]/42 via-transparent to-[#1D150E]/12 pointer-events-none"
                aria-hidden="true"
              />

              {/* Interactive Vector Threads & 12 Geographic Pins */}
              <svg
                viewBox="0 0 960 412"
                className="absolute inset-0 w-full h-full"
                aria-label="Интерактивные точки расследований на карте мира 1529 года"
              >
                {/* Crimson Investigation Strings linking the active epoch */}
                {epochThreads.map((t) => {
                  const mx = (t.from.x + t.to.x) / 2;
                  const my = (t.from.y + t.to.y) / 2 + 20;
                  return (
                    <path
                      key={t.key}
                      d={`M ${t.from.x} ${t.from.y} Q ${mx} ${my} ${t.to.x} ${t.to.y}`}
                      fill="none"
                      stroke="#8A1C17"
                      strokeWidth="2.2"
                      strokeDasharray="6 4"
                      strokeOpacity="0.86"
                    />
                  );
                })}

                {/* Case Pins */}
                {QUEST_CASES.map((q) => {
                  const pos = CASE_WORLD_COORDS[q.id];
                  if (!pos) return null;
                  const isInEpochFilter = filterEpoch === 'all' || q.epochId === filterEpoch;
                  const isSpotlit = spotlightQuest.id === q.id;
                  const isSolved = solvedQuestIds.includes(q.id);

                  return (
                    <g
                      key={q.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${q.title} (${pos.shortPlace}, ${q.dateSpan})`}
                      onMouseEnter={() => setHoveredQuestId(q.id)}
                      onMouseLeave={() => setHoveredQuestId(null)}
                      onFocus={() => setHoveredQuestId(q.id)}
                      onBlur={() => setHoveredQuestId(null)}
                      onClick={() => handleFocusCase(q.id)}
                      onDoubleClick={() => onOpenCaseFolder(q.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleFocusCase(q.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                      opacity={isInEpochFilter || isSpotlit ? 1 : 0.35}
                    >
                      <circle cx={pos.x} cy={pos.y} r="19" fill="transparent" />

                      {isSpotlit && (
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r="16"
                          fill="#FBF6EA"
                          fillOpacity="0.34"
                          stroke="#8A1C17"
                          strokeWidth="2.2"
                        />
                      )}

                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={isSpotlit ? 9 : 7}
                        fill={isSpotlit ? '#8A1C17' : isSolved ? '#1C5436' : '#D8A648'}
                        stroke="#FBF6EA"
                        strokeWidth="2.2"
                      />

                      <circle cx={pos.x} cy={pos.y} r={isSpotlit ? 3.2 : 2.3} fill="#FBF6EA" />
                    </g>
                  );
                })}
              </svg>

              {/* Active Map Callout Legend Strip */}
              <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2 bg-[#1D150E]/88 text-[#FBF6EA] px-3.5 py-2 border border-[#8C7148]">
                <div className="flex items-center gap-2.5 min-w-0 text-xs font-mono">
                  <span className="font-bold text-[#E5C687] shrink-0">
                    {spotlightQuest.caseNumber}
                  </span>
                  <span className="truncate font-bold">{spotlightQuest.title}</span>
                  {spotlightCoord && (
                    <span className="hidden sm:inline text-[#D8C5A0] truncate">
                      · {spotlightCoord.shortPlace}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenCaseFolder(spotlightQuest.id)}
                  className="text-xs font-mono uppercase tracking-wider text-[#FBF6EA] hover:text-[#E5C687] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Открыть папку →
                </button>
              </div>
            </div>

            {/* Legend under enlarged world map frame */}
            <div className="pt-2.5 px-1 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#4A3D2F]">
              <span>Нажмите на любую метку на карте; двойной клик сразу раскроет папку дела</span>
              <span className="tabular-nums">
                Координаты узла:{' '}
                <strong className="text-[#1D150E]">{spotlightQuest.coordinates}</strong>
              </span>
            </div>
          </div>

          {/* COMPACT HORIZONTAL LEAD CASE SPOTLIGHT FOLIO */}
          <div className="dossier-sheet stacked-document border border-[#9E8B6B] p-5 sm:p-6 relative">
            <VintagePaperclip className="hidden sm:block absolute -top-3.5 right-10 z-20 -rotate-[6deg]" />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              {/* Left 5 columns: Mounted Museum Specimen + Tucked Antique Map */}
              <div className="lg:col-span-5">
                <button
                  type="button"
                  onClick={() => onOpenCaseFolder(spotlightQuest.id)}
                  aria-label={`Открыть папку дела ${spotlightQuest.title}`}
                  className="group relative block w-full text-left p-2 bg-[#F2E9D6] border border-[#A69270] hover:border-[#8A1C17] transition-colors cursor-pointer"
                >
                  <div className="archival-photo-mount relative aspect-[16/10] w-full overflow-visible border border-[#8A7759] bg-[#DFCAA0]">
                    <span className="archival-photo-corner-tl" aria-hidden="true" />
                    <span className="archival-photo-corner-tr" aria-hidden="true" />
                    <span className="archival-photo-corner-bl" aria-hidden="true" />
                    <span className="archival-photo-corner-br" aria-hidden="true" />

                    <div className="w-full h-full overflow-hidden">
                      {!coverImgError && spotlightMedia ? (
                        <img
                          src={spotlightMedia.folderCoverImage}
                          alt={spotlightMedia.folderCoverAlt}
                          referrerPolicy="no-referrer"
                          onError={() => setCoverImgError(true)}
                          className="w-full h-full object-cover sepia-[0.08] transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#EFE5CE]">
                          <Compass className="w-7 h-7 text-[#8A6220] mb-1" aria-hidden="true" />
                          <span className="font-display text-sm text-[#1D150E]">
                            {spotlightQuest.title}
                          </span>
                        </div>
                      )}
                    </div>

                    {spotlightMedia && !miniMapError && (
                      <div className="catalog-map-peek absolute -bottom-2.5 right-2 z-20 w-[40%] max-w-[144px] border border-[#7D623B] bg-[#F7F0E0] p-1">
                        <div className="aspect-[16/10] w-full overflow-hidden border border-[#A69270] bg-[#DFCAA0]">
                          <img
                            src={spotlightMedia.folderMapThumb}
                            alt={spotlightMedia.folderMapAlt}
                            referrerPolicy="no-referrer"
                            onError={() => setMiniMapError(true)}
                            className="w-full h-full object-cover sepia-[0.12]"
                          />
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 text-[9px] font-mono font-bold text-[#1D150E] truncate">
                          <MapIcon
                            className="w-2.5 h-2.5 text-[#8A1C17] shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{spotlightMedia.folderMapLabel}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {spotlightMedia && (
                    <div className="mt-3 text-[11px] font-mono text-[#4A3D2F] truncate">
                      {spotlightMedia.folderCoverCaption}
                    </div>
                  )}
                </button>
              </div>

              {/* Right 7 columns: Case Info, Progress & Folder Open Action */}
              <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
                <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#B9A788]">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-[#4A3D2F]">
                      <span className="font-bold text-[#8A1C17]">
                        Дело на столе · {spotlightQuest.caseNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{spotlightQuest.epochLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-bold text-[#1D150E] tabular-nums">
                        <CrimsonPinDot size="xs" />
                        <span>{spotlightQuest.dateSpan}</span>
                      </span>
                    </div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#1D150E] leading-snug">
                      {spotlightQuest.title}
                    </h3>
                  </div>

                  {spotlightSolved && (
                    <div className="shrink-0">
                      <WaxSeal label="ОК" size="sm" />
                    </div>
                  )}
                </div>

                <p className="text-sm sm:text-base text-[#292017] leading-relaxed">
                  <CaseDescriptionWithDateMarkers text={spotlightQuest.summary} />
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-dashed border-[#B9A788] text-xs font-mono text-[#4A3D2F]">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="inline-flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-[#8A1C17]" aria-hidden="true" />
                      <span>{spotlightMedia?.exhibits.length ?? 3} подлинных снимка и карт</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Film className="w-3.5 h-3.5 text-[#8A1C17]" aria-hidden="true" />
                      <span>Архивная видеохроника</span>
                    </span>
                  </div>
                  <span className="tabular-nums font-bold text-[#1D150E]">
                    {spotlightSolved
                      ? 'Дело закрыто (5/5)'
                      : `Улик приобщено: ${spotlightProgress} / 5`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleCycleCase(-1)}
                    aria-label="Предыдущее дело"
                    className="p-2.5 border border-[#A69270] bg-[#EFE5CE] hover:bg-[#E3D5BA] text-[#1D150E] transition-colors shrink-0 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenCaseFolder(spotlightQuest.id)}
                    className="flex-1 sm:flex-none px-6 py-2.5 border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <FolderOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{spotlightSolved ? 'Открыть папку дела' : 'Раскрыть папку дела'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCycleCase(1)}
                    aria-label="Следующее дело"
                    className="p-2.5 border border-[#A69270] bg-[#EFE5CE] hover:bg-[#E3D5BA] text-[#1D150E] transition-colors shrink-0 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
