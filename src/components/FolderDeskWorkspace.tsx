import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Camera,
  Compass,
  FileText,
  Film,
  GripVertical,
  LayoutGrid,
  Map as MapIcon,
  Maximize2,
  RotateCw,
  ScrollText,
  Shuffle,
  StickyNote,
  X,
} from 'lucide-react';
import { AuthenticArchivalExhibit, CASE_AUTHENTIC_MEDIA } from '../data/caseAuthenticMedia';
import { QuestCase } from '../data/quests';
import { CaseDescriptionWithDateMarkers, VintagePaperclip } from './ArchivalDateMarker';
import { playPaperClick } from '../utils/soundFx';

interface DeskCardTransform {
  x: number;
  y: number;
  rotation: number;
  z: number;
}

type DeskItemKind = 'exhibit' | 'summary' | 'myth' | 'video';

interface DeskCardSpec {
  id: string;
  kind: DeskItemKind;
  exhibit?: AuthenticArchivalExhibit;
}

interface FolderDeskWorkspaceProps {
  quest: QuestCase;
  soundEnabled: boolean;
  expandedMode?: boolean;
  onSwitchToSolver?: () => void;
}

const ROTATION_STEPS = [-5, -2, 0, 3, 6];

function buildInitialSpread(
  items: DeskCardSpec[],
  surfaceWidth: number,
  surfaceHeight: number
): Record<string, DeskCardTransform> {
  const safeW = Math.max(surfaceWidth, 380);
  const safeH = Math.max(surfaceHeight, 560);
  const cols = safeW >= 820 ? 3 : safeW >= 410 ? 2 : 1;
  const cardApproxW = cols === 3 ? 255 : cols === 2 ? 215 : 240;
  const colSpan = Math.max(
    cardApproxW - 18,
    Math.floor((safeW - 28 - cardApproxW) / Math.max(1, cols - 1))
  );
  const rows = Math.max(1, Math.ceil(items.length / cols));
  const usableH = Math.max(200, safeH - 220);
  const rowSpan = rows > 1 ? Math.min(255, Math.floor(usableH / (rows - 1))) : 0;

  const baseRotations = [-3, 2.5, -1.8, 3.2, -2.6, 1.8];
  const jitterX = [8, 16, 10, 18, 12, 14];
  const jitterY = [10, 18, 12, 16, 20, 12];

  const layout: Record<string, DeskCardTransform> = {};
  items.forEach((item, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const maxAllowedX = Math.max(10, safeW - cardApproxW - 10);
    const maxAllowedY = Math.max(10, safeH - 205);
    const x = Math.min(maxAllowedX, 12 + col * colSpan + (jitterX[idx % jitterX.length] ?? 10));
    const y = Math.min(maxAllowedY, 12 + row * rowSpan + (jitterY[idx % jitterY.length] ?? 12));
    layout[item.id] = {
      x,
      y,
      rotation: baseRotations[idx % baseRotations.length] ?? 0,
      z: idx + 1,
    };
  });
  return layout;
}

function buildNeatGrid(
  items: DeskCardSpec[],
  surfaceWidth: number,
  surfaceHeight: number
): Record<string, DeskCardTransform> {
  const safeW = Math.max(surfaceWidth, 380);
  const safeH = Math.max(surfaceHeight, 560);
  const cols = safeW >= 820 ? 3 : safeW >= 410 ? 2 : 1;
  const cardApproxW = cols === 3 ? 255 : cols === 2 ? 215 : 240;
  const colSpan = Math.max(
    cardApproxW - 12,
    Math.floor((safeW - 24 - cardApproxW) / Math.max(1, cols - 1))
  );
  const rows = Math.max(1, Math.ceil(items.length / cols));
  const usableH = Math.max(200, safeH - 215);
  const rowSpan = rows > 1 ? Math.min(248, Math.floor(usableH / (rows - 1))) : 0;

  const layout: Record<string, DeskCardTransform> = {};
  items.forEach((item, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const maxAllowedX = Math.max(10, safeW - cardApproxW - 10);
    const maxAllowedY = Math.max(10, safeH - 200);
    layout[item.id] = {
      x: Math.min(maxAllowedX, 12 + col * colSpan),
      y: Math.min(maxAllowedY, 12 + row * rowSpan),
      rotation: 0,
      z: idx + 1,
    };
  });
  return layout;
}

interface DraggableDeskNodeProps {
  itemId: string;
  transform: DeskCardTransform;
  isDragging: boolean;
  widthClass: string;
  ariaLabel: string;
  onPointerDown: (itemId: string, e: React.PointerEvent<HTMLDivElement>) => void;
  onNudge: (itemId: string, dx: number, dy: number) => void;
  registerEl: (itemId: string, el: HTMLDivElement | null) => void;
  children: React.ReactNode;
}

const DraggableDeskNode: React.FC<DraggableDeskNodeProps> = ({
  itemId,
  transform,
  isDragging,
  widthClass,
  ariaLabel,
  onPointerDown,
  onNudge,
  registerEl,
  children,
}) => {
  const nodeRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = nodeRef.current;
    if (!el) return;
    el.style.setProperty('--item-x', `${Math.round(transform.x)}px`);
    el.style.setProperty('--item-y', `${Math.round(transform.y)}px`);
    el.style.setProperty('--item-r', `${transform.rotation}deg`);
    el.style.setProperty('--item-z', `${transform.z}`);
  }, [transform.x, transform.y, transform.rotation, transform.z]);

  return (
    <div
      ref={(el) => {
        nodeRef.current = el;
        registerEl(itemId, el);
      }}
      tabIndex={0}
      aria-label={`${ariaLabel}. Перетащите мышью или используйте стрелки для перемещения по столу`}
      data-dragging={isDragging ? 'true' : 'false'}
      onPointerDown={(e) => onPointerDown(itemId, e)}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 32 : 16;
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          onNudge(itemId, -step, 0);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          onNudge(itemId, step, 0);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          onNudge(itemId, 0, -step);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          onNudge(itemId, 0, step);
        }
      }}
      className={`desk-draggable-item ${widthClass} cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-[#8A1C17]`}
    >
      {children}
    </div>
  );
};

export const FolderDeskWorkspace: React.FC<FolderDeskWorkspaceProps> = ({
  quest,
  soundEnabled,
  expandedMode = false,
  onSwitchToSolver,
}) => {
  const bundle = CASE_AUTHENTIC_MEDIA[quest.id];
  const surfaceRef = useRef<HTMLDivElement>(null);
  const itemElsRef = useRef<Record<string, HTMLDivElement | null>>({});
  const dragSessionRef = useRef<{
    itemId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    maxW: number;
    maxH: number;
  } | null>(null);

  const [layoutsByQuest, setLayoutsByQuest] = useState<
    Record<string, Record<string, DeskCardTransform>>
  >({});
  const dirtyByQuestRef = useRef<Record<string, boolean>>({});
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [activeExhibitState, setActiveExhibitState] = useState<{
    questId: string;
    exhibit: AuthenticArchivalExhibit;
  } | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [videoErrorQuestId, setVideoErrorQuestId] = useState<string | null>(null);

  const activeExhibit =
    activeExhibitState?.questId === quest.id ? activeExhibitState.exhibit : null;
  const videoError = videoErrorQuestId === quest.id;

  const items: DeskCardSpec[] = React.useMemo(() => {
    const list: DeskCardSpec[] = [];
    if (bundle) {
      bundle.exhibits.forEach((exhibit) => {
        list.push({ id: `exhibit-${exhibit.id}`, kind: 'exhibit', exhibit });
      });
    }
    list.push({ id: `doc-summary-${quest.id}`, kind: 'summary' });
    list.push({ id: `doc-myth-${quest.id}`, kind: 'myth' });
    if (bundle) {
      list.push({ id: `doc-video-${quest.id}`, kind: 'video' });
    }
    return list;
  }, [bundle, quest.id]);

  // Initialize or re-fit desk arrangement when opening a quest or switching desk width (unless manually moved)
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const surface = surfaceRef.current;
      const width = surface?.clientWidth || (expandedMode ? 1180 : 500);
      const height = surface?.clientHeight || (expandedMode ? 680 : 760);

      setLayoutsByQuest((prev) => {
        if (prev[quest.id] && dirtyByQuestRef.current[quest.id]) return prev;
        return {
          ...prev,
          [quest.id]: buildInitialSpread(items, width, height),
        };
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [quest.id, items, expandedMode]);

  // Clamp coordinates cleanly on viewport/mode resize
  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface || typeof ResizeObserver === 'undefined') return;

    const ro = new ResizeObserver(() => {
      const sw = surface.clientWidth;
      const sh = surface.clientHeight;
      if (!sw || !sh) return;

      setLayoutsByQuest((prev) => {
        const curr = prev[quest.id];
        if (!curr) return prev;
        let changed = false;
        const nextQuestLayout: Record<string, DeskCardTransform> = { ...curr };
        Object.keys(nextQuestLayout).forEach((id) => {
          const el = itemElsRef.current[id];
          const iw = el?.offsetWidth ?? 250;
          const ih = el?.offsetHeight ?? 210;
          const clampedX = Math.max(8, Math.min(nextQuestLayout[id].x, Math.max(8, sw - iw - 8)));
          const clampedY = Math.max(8, Math.min(nextQuestLayout[id].y, Math.max(8, sh - ih - 8)));
          if (clampedX !== nextQuestLayout[id].x || clampedY !== nextQuestLayout[id].y) {
            nextQuestLayout[id] = {
              ...nextQuestLayout[id],
              x: clampedX,
              y: clampedY,
            };
            changed = true;
          }
        });
        return changed ? { ...prev, [quest.id]: nextQuestLayout } : prev;
      });
    });

    ro.observe(surface);
    return () => ro.disconnect();
  }, [quest.id]);

  // Escape closes photo lightbox first
  useEffect(() => {
    if (!activeExhibit) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setActiveExhibitState(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [activeExhibit]);

  const currentLayout: Record<string, DeskCardTransform> = React.useMemo(() => {
    const saved = layoutsByQuest[quest.id];
    if (saved) return saved;
    return buildInitialSpread(items, expandedMode ? 1180 : 520, expandedMode ? 620 : 600);
  }, [layoutsByQuest, quest.id, items, expandedMode]);

  const getMaxZ = (layout: Record<string, DeskCardTransform>) =>
    Object.values(layout).reduce((max, item) => Math.max(max, item.z), 1);

  const bringToFront = useCallback(
    (itemId: string) => {
      setLayoutsByQuest((prev) => {
        const curr = prev[quest.id] ?? currentLayout;
        const maxZ = getMaxZ(curr);
        if (curr[itemId]?.z === maxZ) return prev;
        return {
          ...prev,
          [quest.id]: {
            ...curr,
            [itemId]: {
              ...curr[itemId],
              z: maxZ + 1,
            },
          },
        };
      });
    },
    [quest.id, currentLayout]
  );

  const handleCardPointerDown = useCallback(
    (itemId: string, e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, a, video, input, select, [data-no-drag="true"]')) {
        return;
      }

      const surface = surfaceRef.current;
      const cardEl = itemElsRef.current[itemId];
      if (!surface || !cardEl) return;

      e.preventDefault();
      dirtyByQuestRef.current[quest.id] = true;
      bringToFront(itemId);
      playPaperClick(soundEnabled);

      const pos = currentLayout[itemId] ?? { x: 16, y: 16, rotation: 0, z: 10 };
      const maxW = Math.max(8, surface.clientWidth - cardEl.offsetWidth - 8);
      const maxH = Math.max(8, surface.clientHeight - cardEl.offsetHeight - 8);

      dragSessionRef.current = {
        itemId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: pos.x,
        origY: pos.y,
        maxW,
        maxH,
      };
      setDraggingId(itemId);
    },
    [bringToFront, currentLayout, quest.id, soundEnabled]
  );

  useEffect(() => {
    if (!draggingId) return;

    const handlePointerMove = (e: PointerEvent) => {
      const ds = dragSessionRef.current;
      if (!ds) return;

      const dx = e.clientX - ds.startClientX;
      const dy = e.clientY - ds.startClientY;
      const nextX = Math.max(8, Math.min(ds.maxW, ds.origX + dx));
      const nextY = Math.max(8, Math.min(ds.maxH, ds.origY + dy));

      setLayoutsByQuest((prev) => {
        const curr = prev[quest.id];
        if (!curr || !curr[ds.itemId]) return prev;
        return {
          ...prev,
          [quest.id]: {
            ...curr,
            [ds.itemId]: {
              ...curr[ds.itemId],
              x: nextX,
              y: nextY,
            },
          },
        };
      });
    };

    const handlePointerUp = () => {
      dragSessionRef.current = null;
      setDraggingId(null);
      playPaperClick(soundEnabled);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [draggingId, quest.id, soundEnabled]);

  const handleNudgeItem = useCallback(
    (itemId: string, dx: number, dy: number) => {
      const surface = surfaceRef.current;
      const cardEl = itemElsRef.current[itemId];
      const maxW =
        surface && cardEl ? Math.max(8, surface.clientWidth - cardEl.offsetWidth - 8) : 900;
      const maxH =
        surface && cardEl ? Math.max(8, surface.clientHeight - cardEl.offsetHeight - 8) : 600;

      setLayoutsByQuest((prev) => {
        const curr = prev[quest.id] ?? currentLayout;
        const item = curr[itemId];
        if (!item) return prev;
        const maxZ = getMaxZ(curr);
        return {
          ...prev,
          [quest.id]: {
            ...curr,
            [itemId]: {
              ...item,
              x: Math.max(8, Math.min(maxW, item.x + dx)),
              y: Math.max(8, Math.min(maxH, item.y + dy)),
              z: item.z === maxZ ? maxZ : maxZ + 1,
            },
          },
        };
      });
    },
    [quest.id, currentLayout]
  );

  const handleCycleRotation = (itemId: string) => {
    playPaperClick(soundEnabled);
    setLayoutsByQuest((prev) => {
      const curr = prev[quest.id] ?? currentLayout;
      const item = curr[itemId];
      if (!item) return prev;
      const idx = ROTATION_STEPS.indexOf(item.rotation);
      const nextAngle = ROTATION_STEPS[(idx + 1) % ROTATION_STEPS.length];
      return {
        ...prev,
        [quest.id]: {
          ...curr,
          [itemId]: {
            ...item,
            rotation: nextAngle,
            z: getMaxZ(curr) + 1,
          },
        },
      };
    });
  };

  const handleArrangePreset = (mode: 'spread' | 'grid') => {
    playPaperClick(soundEnabled);
    dirtyByQuestRef.current[quest.id] = mode === 'grid';
    const surface = surfaceRef.current;
    const width = surface?.clientWidth || (expandedMode ? 1180 : 500);
    const height = surface?.clientHeight || (expandedMode ? 680 : 760);
    setLayoutsByQuest((prev) => ({
      ...prev,
      [quest.id]:
        mode === 'grid'
          ? buildNeatGrid(items, width, height)
          : buildInitialSpread(items, width, height),
    }));
  };

  const renderKindIcon = (kind: AuthenticArchivalExhibit['kind']) => {
    if (kind === 'map')
      return <MapIcon className="w-3 h-3 text-[#8A1C17] shrink-0" aria-hidden="true" />;
    if (kind === 'manuscript')
      return <ScrollText className="w-3 h-3 text-[#8A1C17] shrink-0" aria-hidden="true" />;
    return <Camera className="w-3 h-3 text-[#8A1C17] shrink-0" aria-hidden="true" />;
  };

  return (
    <div className="space-y-3">
      {/* Desk Toolbar */}
      <div className="px-3 py-2 bg-[#EFE3C8] border border-[#8C7148] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-mono text-[#1D150E]">
          <GripVertical className="w-4 h-4 text-[#8A1C17] shrink-0" aria-hidden="true" />
          <span className="font-bold uppercase tracking-wider">
            Свободный стол раскладки ({items.length} материалов)
          </span>
          <span className="hidden sm:inline text-[#5C4D3B]">
            · перетаскивайте фото, карты и документы
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleArrangePreset('spread')}
            className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#8C7148] bg-[#F7F0E0] hover:bg-[#EAE0C8] text-[11px] font-mono text-[#1D150E] transition-colors cursor-pointer"
          >
            <Shuffle className="w-3 h-3 text-[#8A1C17]" aria-hidden="true" />
            <span>Веером</span>
          </button>
          <button
            type="button"
            onClick={() => handleArrangePreset('grid')}
            className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#8C7148] bg-[#F7F0E0] hover:bg-[#EAE0C8] text-[11px] font-mono text-[#1D150E] transition-colors cursor-pointer"
          >
            <LayoutGrid className="w-3 h-3 text-[#8A1C17]" aria-hidden="true" />
            <span>По сетке</span>
          </button>
          {expandedMode && onSwitchToSolver && (
            <button
              type="button"
              onClick={onSwitchToSolver}
              className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[11px] font-mono text-[#FBF6EA] transition-colors cursor-pointer"
            >
              <span>К решению этапов</span>
            </button>
          )}
        </div>
      </div>

      {/* Physical Drafting / Kraft Desk Mat Surface */}
      <div
        ref={surfaceRef}
        aria-label="Рабочая поверхность для раскладки документов, фотографий и карт дела"
        className={`folder-desk-surface w-full overflow-hidden border-2 border-[#7D623B] ${
          expandedMode ? 'h-[700px] sm:h-[680px]' : 'h-[680px] xl:h-[760px]'
        }`}
      >
        {/* Brass Desk Blotter Corners */}
        <span
          className="absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#594122]/70 pointer-events-none"
          aria-hidden="true"
        />
        <span
          className="absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#594122]/70 pointer-events-none"
          aria-hidden="true"
        />
        <span
          className="absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#594122]/70 pointer-events-none"
          aria-hidden="true"
        />
        <span
          className="absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#594122]/70 pointer-events-none"
          aria-hidden="true"
        />

        {items.map((item) => {
          const transform = currentLayout[item.id] ?? { x: 16, y: 16, rotation: 0, z: 1 };
          const isDragging = draggingId === item.id;

          if (item.kind === 'exhibit' && item.exhibit) {
            const exhibit = item.exhibit;
            const imgFailed = !!failedImages[exhibit.id];

            return (
              <DraggableDeskNode
                key={item.id}
                itemId={item.id}
                transform={transform}
                isDragging={isDragging}
                widthClass={expandedMode ? 'w-[225px] sm:w-[250px]' : 'w-[195px] sm:w-[216px]'}
                ariaLabel={`${exhibit.kindLabel}: ${exhibit.title}`}
                onPointerDown={handleCardPointerDown}
                onNudge={handleNudgeItem}
                registerEl={(id, el) => {
                  itemElsRef.current[id] = el;
                }}
              >
                <div className="border border-[#7D623B] bg-[#F7F0E0]">
                  {/* Top Grip & Controls Strip */}
                  <div className="px-2 py-1 border-b border-[#B9A788] bg-[#EAE0C8] flex items-center justify-between gap-1 text-[10px] font-mono text-[#4A3D2F]">
                    <span className="inline-flex items-center gap-1 font-bold text-[#1D150E] truncate">
                      {renderKindIcon(exhibit.kind)}
                      <span className="truncate">{exhibit.kindLabel}</span>
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        data-no-drag="true"
                        onClick={() => handleCycleRotation(item.id)}
                        aria-label={`Повернуть: ${exhibit.title}`}
                        title="Наклонить документ"
                        className="p-0.5 hover:text-[#8A1C17] transition-colors cursor-pointer"
                      >
                        <RotateCw className="w-3 h-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        data-no-drag="true"
                        onClick={() => {
                          playPaperClick(soundEnabled);
                          setActiveExhibitState({ questId: quest.id, exhibit });
                        }}
                        aria-label={`Увеличить: ${exhibit.title}`}
                        title="Рассмотреть крупно"
                        className="p-0.5 hover:text-[#8A1C17] transition-colors cursor-pointer"
                      >
                        <Maximize2 className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Mounted Image */}
                  <div className="p-1.5 bg-[#FAF4E6]">
                    <div className="archival-photo-mount relative aspect-[4/3] w-full overflow-hidden border border-[#8A7759] bg-[#DFCAA0]">
                      <span className="archival-photo-corner-tl" aria-hidden="true" />
                      <span className="archival-photo-corner-tr" aria-hidden="true" />
                      <span className="archival-photo-corner-bl" aria-hidden="true" />
                      <span className="archival-photo-corner-br" aria-hidden="true" />
                      {!imgFailed ? (
                        <img
                          src={exhibit.src}
                          alt={exhibit.title}
                          loading="lazy"
                          draggable={false}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [exhibit.id]: true }))
                          }
                          className="w-full h-full object-cover sepia-[0.08] pointer-events-none select-none"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center">
                          <Compass className="w-5 h-5 text-[#8A6220] mb-1" aria-hidden="true" />
                          <span className="font-display text-[11px] text-[#1D150E]">
                            {exhibit.title}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-2 pb-2 pt-0.5 space-y-0.5">
                    <div className="font-display text-xs font-bold text-[#1D150E] leading-tight line-clamp-2">
                      {exhibit.title}
                    </div>
                    <div className="text-[10px] font-mono text-[#5C4D3B] truncate">
                      {exhibit.year} · {exhibit.provenance}
                    </div>
                  </div>
                </div>
              </DraggableDeskNode>
            );
          }

          if (item.kind === 'summary') {
            return (
              <DraggableDeskNode
                key={item.id}
                itemId={item.id}
                transform={transform}
                isDragging={isDragging}
                widthClass={expandedMode ? 'w-[245px] sm:w-[275px]' : 'w-[210px] sm:w-[232px]'}
                ariaLabel={`Документ дела: ${quest.title}`}
                onPointerDown={handleCardPointerDown}
                onNudge={handleNudgeItem}
                registerEl={(id, el) => {
                  itemElsRef.current[id] = el;
                }}
              >
                <div className="relative border border-[#8C7148] bg-[#FBF6EA] p-3 space-y-2">
                  <VintagePaperclip className="absolute -top-3 right-5 z-10 scale-75 -rotate-6 pointer-events-none" />
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-dashed border-[#B9A788] text-[10px] font-mono text-[#8A1C17] font-bold">
                    <span className="inline-flex items-center gap-1">
                      <FileText className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>ОПИСЬ · {quest.caseNumber}</span>
                    </span>
                    <button
                      type="button"
                      data-no-drag="true"
                      onClick={() => handleCycleRotation(item.id)}
                      aria-label="Наклонить лист описи"
                      className="text-[#4A3D2F] hover:text-[#8A1C17] cursor-pointer"
                    >
                      <RotateCw className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="font-display text-sm font-bold text-[#1D150E] leading-snug">
                    {quest.title}
                  </div>
                  <p className="text-xs text-[#2F251B] leading-relaxed">{quest.summary}</p>
                  <div className="pt-1 text-[10px] font-mono text-[#5C4D3B] tabular-nums">
                    {quest.coordinates} · {quest.dateSpan}
                  </div>
                </div>
              </DraggableDeskNode>
            );
          }

          if (item.kind === 'myth') {
            return (
              <DraggableDeskNode
                key={item.id}
                itemId={item.id}
                transform={transform}
                isDragging={isDragging}
                widthClass={expandedMode ? 'w-[225px] sm:w-[255px]' : 'w-[198px] sm:w-[224px]'}
                ariaLabel="Заметка о противоречиях и мифе"
                onPointerDown={handleCardPointerDown}
                onNudge={handleNudgeItem}
                registerEl={(id, el) => {
                  itemElsRef.current[id] = el;
                }}
              >
                <div className="border border-[#A48B50] bg-[#EFE3B8] p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 pb-1 border-b border-dashed border-[#947A42] text-[10px] font-mono font-bold text-[#6E1713]">
                    <span className="inline-flex items-center gap-1">
                      <StickyNote className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>ВЕРСИЯ ПРОТИВ ФАКТОВ</span>
                    </span>
                    <button
                      type="button"
                      data-no-drag="true"
                      onClick={() => handleCycleRotation(item.id)}
                      aria-label="Наклонить заметку"
                      className="text-[#4A3D2F] hover:text-[#8A1C17] cursor-pointer"
                    >
                      <RotateCw className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="text-xs text-[#2F2417] leading-relaxed italic">
                    {quest.historicalMyth}
                  </p>
                </div>
              </DraggableDeskNode>
            );
          }

          if (item.kind === 'video' && bundle) {
            return (
              <DraggableDeskNode
                key={item.id}
                itemId={item.id}
                transform={transform}
                isDragging={isDragging}
                widthClass={expandedMode ? 'w-[255px] sm:w-[295px]' : 'w-[218px] sm:w-[246px]'}
                ariaLabel={`Кинохроника дела: ${bundle.video.title}`}
                onPointerDown={handleCardPointerDown}
                onNudge={handleNudgeItem}
                registerEl={(id, el) => {
                  itemElsRef.current[id] = el;
                }}
              >
                <div className="border border-[#59442B] bg-[#F2E9D6] p-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono font-bold text-[#8A1C17]">
                    <span className="inline-flex items-center gap-1 truncate">
                      <Film className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{bundle.video.duration}</span>
                    </span>
                    <button
                      type="button"
                      data-no-drag="true"
                      onClick={() => handleCycleRotation(item.id)}
                      aria-label="Наклонить плёнку"
                      className="text-[#4A3D2F] hover:text-[#8A1C17] shrink-0 cursor-pointer"
                    >
                      <RotateCw className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="archival-film-frame">
                    {!videoError ? (
                      <video
                        key={bundle.video.src}
                        controls
                        playsInline
                        preload="metadata"
                        poster={bundle.video.poster}
                        onError={() => setVideoErrorQuestId(quest.id)}
                        className="w-full aspect-video bg-[#120D08] object-contain block"
                      >
                        <source src={bundle.video.src} type="video/webm" />
                      </video>
                    ) : (
                      <div className="w-full aspect-video relative overflow-hidden bg-[#1D150E] flex items-center justify-center p-3 text-center">
                        <img
                          src={bundle.video.poster}
                          alt={bundle.video.title}
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover opacity-35 sepia-[0.25]"
                        />
                        <span className="relative z-10 text-[10px] font-mono text-[#F7F0E0] bg-[#1D150E]/85 px-2.5 py-1 border border-[#8C7148]">
                          Архивная видеохроника ({bundle.video.provenance})
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="font-display text-xs font-bold text-[#1D150E] leading-tight">
                    {bundle.video.title}
                  </div>
                </div>
              </DraggableDeskNode>
            );
          }

          return null;
        })}
      </div>

      {/* High-Res Exhibit Lightbox Inspector */}
      {activeExhibit && (
        <div
          className="fixed inset-0 z-[90] case-folder-backdrop flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={activeExhibit.title}
          onClick={() => setActiveExhibitState(null)}
        >
          <div
            className="dossier-sheet stacked-document border-2 border-[#8C7148] max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-7 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#B9A788]">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider font-bold text-[#8A1C17]">
                  {renderKindIcon(activeExhibit.kind)}
                  <span>
                    {activeExhibit.kindLabel} · {activeExhibit.year}
                  </span>
                </div>
                <h4 className="font-display text-xl sm:text-2xl font-bold text-[#1D150E]">
                  {activeExhibit.title}
                </h4>
                <p className="text-xs font-mono text-[#5C4D3B]">{activeExhibit.provenance}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveExhibitState(null)}
                aria-label="Закрыть просмотр экспоната"
                className="p-2 border border-[#A69270] bg-[#EFE5CE] hover:bg-[#8A1C17] hover:text-[#FBF6EA] text-[#1D150E] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="bg-[#EFE5CE] border border-[#A69270] p-2 sm:p-3">
              <img
                src={activeExhibit.src}
                alt={activeExhibit.title}
                referrerPolicy="no-referrer"
                className="w-full max-h-[55vh] object-contain mx-auto block"
              />
            </div>

            <p className="text-sm sm:text-base text-[#23190E] leading-relaxed">
              <CaseDescriptionWithDateMarkers text={activeExhibit.caption} />
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
