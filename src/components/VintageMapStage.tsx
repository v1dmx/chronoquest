import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  ExternalLink,
  MapPin,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MapNode } from '../data/quests';

interface VintageMapStageProps {
  mapRegion: 'mediterranean' | 'central_asia' | 'atlantic_magellan' | 'europe';
  mapImage: string;
  nodes: MapNode[];
  selectedNodeId: string | null;
  selectionCorrect: boolean | null;
  isSolved: boolean;
  mapFeedback?: string | null;
  sourceTitle?: string;
  sourceUrl?: string;
  isVerifying?: boolean;
  highlightThreads?: boolean;
  onSelectNode: (nodeId: string) => void;
}

const REGION_TITLES: Record<VintageMapStageProps['mapRegion'], string> = {
  mediterranean: 'Лист I · Карта Восточного Средиземноморья',
  central_asia: 'Лист II · Карта Трансоксианы и Шёлкового пути',
  atlantic_magellan: 'Лист III · Навигационная карта Атлантики и Патагонии',
  europe: 'Лист IV · Карта сообщений Европы (1939 г.)',
};

const ROUTE_CURVES: Record<VintageMapStageProps['mapRegion'], string> = {
  mediterranean: 'M 164 105 Q 198 85 232 84 Q 252 114 264 147 Q 288 202 304 255',
  central_asia: 'M 156 168 Q 174 162 192 159 Q 210 132 224 108 Q 282 118 336 138',
  atlantic_magellan: 'M 296 42 Q 275 62 256 81 Q 165 162 76 252 Q 66 266 56 279',
  europe: 'M 264 120 Q 236 120 208 120 Q 162 138 116 159 Q 104 142 92 126',
};

const SECONDARY_THREADS: Record<VintageMapStageProps['mapRegion'], string[]> = {
  mediterranean: ['M 304 255 Q 245 182 232 84', 'M 164 105 Q 236 184 304 255'],
  central_asia: ['M 336 138 Q 262 166 192 159', 'M 156 168 Q 186 132 224 108'],
  atlantic_magellan: ['M 296 42 Q 180 156 76 252', 'M 256 81 Q 158 188 56 279'],
  europe: ['M 264 120 Q 178 96 92 126', 'M 264 120 Q 190 154 116 159'],
};

export const VintageMapStage: React.FC<VintageMapStageProps> = ({
  mapRegion,
  mapImage,
  nodes,
  selectedNodeId,
  selectionCorrect,
  isSolved,
  mapFeedback,
  sourceTitle,
  sourceUrl,
  isVerifying = false,
  highlightThreads = false,
  onSelectNode,
}) => {
  const [imgError, setImgError] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;
  const routePath = ROUTE_CURVES[mapRegion];
  const secondaryThreads = SECONDARY_THREADS[mapRegion];
  const resolvedCorrect =
    selectionCorrect !== null ? selectionCorrect : isSolved && Boolean(selectedNodeId);

  return (
    <div className="space-y-3">
      <div className="border border-[#A69270] bg-[#F7F0E0] overflow-hidden">
        {/* Archival Map Plate Header */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#B9A788] bg-[#EFE5CE] text-[#362B20]">
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="w-3.5 h-3.5 text-[#8A1C17] shrink-0" aria-hidden="true" />
            <span className="text-[11px] font-mono tracking-wide uppercase truncate">
              {REGION_TITLES[mapRegion]}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            className="inline-flex items-center gap-1 px-2 py-1 border border-[#A69270] bg-[#F7F0E0] hover:bg-[#EAE0C8] text-[11px] font-mono text-[#1D150E] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            aria-pressed={zoomed}
          >
            {zoomed ? (
              <>
                <ZoomOut className="w-3 h-3" aria-hidden="true" />
                <span>Обзор</span>
              </>
            ) : (
              <>
                <ZoomIn className="w-3 h-3" aria-hidden="true" />
                <span>Крупнее</span>
              </>
            )}
          </button>
        </div>

        {/* High-Resolution Vintage Map Plate + Interactive Coordinate Pins */}
        <div className="relative w-full aspect-[4/3] overflow-auto bg-[#EFE7D6]">
          <div
            className={`relative w-full h-full transition-transform duration-200 origin-center ${
              zoomed ? 'scale-[1.35]' : 'scale-100'
            }`}
          >
            {!imgError ? (
              <img
                src={mapImage}
                alt={REGION_TITLES[mapRegion]}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover select-none pointer-events-none"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#F1E9D8]">
                <Compass className="w-8 h-8 text-[#8A6220] mb-2" aria-hidden="true" />
                <span className="font-serif text-base text-[#1B1713]">
                  {REGION_TITLES[mapRegion]}
                </span>
              </div>
            )}

            {/* Animated SVG historical red threads linking key locations */}
            <svg
              viewBox="0 0 400 300"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              {secondaryThreads.map((threadD, idx) => (
                <path
                  key={`${mapRegion}-sec-${idx}`}
                  d={threadD}
                  fill="none"
                  className={`vintage-red-thread-secondary ${
                    highlightThreads ? 'vintage-red-thread-secondary--active' : ''
                  }`}
                />
              ))}
              <path
                d={routePath}
                fill="none"
                stroke="#8C1D18"
                strokeWidth="1.8"
                strokeDasharray="6 5"
                strokeOpacity={highlightThreads ? '0.96' : '0.52'}
                className={`vintage-red-thread ${
                  highlightThreads ? 'vintage-red-thread--active' : ''
                }`}
              />
              {nodes.map((n) => (
                <circle
                  key={`${n.id}-knot`}
                  cx={n.x}
                  cy={n.y}
                  r="4.2"
                  fill="#8A1C17"
                  stroke="#FBF6EA"
                  strokeWidth="1.2"
                  className={`vintage-thread-knot ${
                    highlightThreads ? 'vintage-thread-knot--active' : ''
                  }`}
                />
              ))}
              {selectedNode && (
                <g opacity="0.55">
                  <line
                    x1={selectedNode.x}
                    y1="0"
                    x2={selectedNode.x}
                    y2="300"
                    stroke="#8C1D18"
                    strokeWidth="0.7"
                    strokeDasharray="2 3"
                  />
                  <line
                    x1="0"
                    y1={selectedNode.y}
                    x2="400"
                    y2={selectedNode.y}
                    stroke="#8C1D18"
                    strokeWidth="0.7"
                    strokeDasharray="2 3"
                  />
                </g>
              )}
            </svg>

            {/* Accessible interactive geographic pin buttons */}
            {nodes.map((node) => {
              const isSelected = node.id === selectedNodeId;
              const isCorrectSelection = isSelected && resolvedCorrect;
              const isWrongSelection = isSelected && !resolvedCorrect && !isVerifying;

              const leftPct = (node.x / 400) * 100;
              const topPct = (node.y / 300) * 100;

              return (
                <button
                  key={node.id}
                  type="button"
                  disabled={isVerifying}
                  onClick={() => onSelectNode(node.id)}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] px-1.5 py-1 flex flex-col items-center justify-center rounded transition-transform duration-150 cursor-pointer disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-[#8C1D18] ${
                    isSelected ? 'scale-105 z-20' : 'hover:scale-105 z-10'
                  }`}
                  aria-pressed={isSelected}
                >
                  <span
                    className={`inline-flex items-center justify-center w-6 h-6 rounded-full border shadow-sm transition-all duration-200 ${
                      isCorrectSelection
                        ? 'bg-[#1C5436] border-[#0F3520] text-[#FFFDF9]'
                        : isWrongSelection
                          ? 'bg-[#8C1D18] border-[#4A0D0A] text-[#FFFDF9]'
                          : highlightThreads
                            ? 'bg-[#FFFDF9] border-[#8C1D18] text-[#8C1D18] ring-2 ring-[#8A1C17]/35 scale-110'
                            : 'bg-[#FFFDF9] border-[#1B1713] text-[#1B1713] hover:bg-[#8C1D18] hover:text-[#FFFDF9] hover:border-[#8C1D18]'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <span
                    className={`mt-0.5 px-1.5 py-0.5 text-[11px] font-mono font-bold leading-tight whitespace-nowrap shadow-sm border ${
                      isCorrectSelection
                        ? 'bg-[#1C5436] border-[#0F3520] text-[#FBF6EA]'
                        : isWrongSelection
                          ? 'bg-[#8A1C17] border-[#4A0D0A] text-[#FBF6EA]'
                          : 'bg-[#F7F0E0]/95 border-[#A69270] text-[#1D150E]'
                    }`}
                  >
                    {node.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Node Inspection Footnote */}
      {selectedNode ? (
        <div
          className={`p-3 border text-sm transition-colors ${
            resolvedCorrect
              ? 'bg-[#E4EDE4] border-[#1C5436]/50 text-[#143D27]'
              : 'bg-[#F7E6E4] border-[#8A1C17]/50 text-[#5C1410]'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {resolvedCorrect ? (
              <CheckCircle2 className="w-4 h-4 text-[#1C5436] mt-0.5 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle
                className="w-4 h-4 text-[#8C1D18] mt-0.5 shrink-0"
                aria-hidden="true"
              />
            )}
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-xs font-mono uppercase tracking-wide">
                <span className="font-semibold">{selectedNode.name}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{selectedNode.coordsLabel}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {isVerifying
                    ? 'Сверка с архивом…'
                    : resolvedCorrect
                      ? 'Координаты подтверждены'
                      : 'Не соответствует ориентиру'}
                </span>
              </div>
              <p className="text-xs leading-relaxed">
                {!resolvedCorrect && mapFeedback ? mapFeedback : selectedNode.note}
              </p>
              {!resolvedCorrect && sourceUrl && (
                <a
                  href={sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-mono underline underline-offset-2 text-[#8A1C17] hover:text-[#5E110E]"
                >
                  <span>Первоисточник: {sourceTitle || 'Архивная справка'}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      ) : (
        <p className="text-xs text-[#544B40] italic">
          Нажмите на отметку на гравированной карте выше, чтобы сверить её координаты с архивным
          донесением.
        </p>
      )}
    </div>
  );
};
