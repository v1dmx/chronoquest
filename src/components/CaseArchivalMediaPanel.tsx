import React, { useEffect, useState } from 'react';
import { Camera, Compass, Film, Maximize2, Map as MapIcon, ScrollText, X } from 'lucide-react';
import { AuthenticArchivalExhibit, CASE_AUTHENTIC_MEDIA } from '../data/caseAuthenticMedia';
import { QuestCase } from '../data/quests';
import { CaseDescriptionWithDateMarkers } from './ArchivalDateMarker';
import { playPaperClick } from '../utils/soundFx';

interface CaseArchivalMediaPanelProps {
  quest: QuestCase;
  soundEnabled: boolean;
  compact?: boolean;
}

export const CaseArchivalMediaPanel: React.FC<CaseArchivalMediaPanelProps> = ({
  quest,
  soundEnabled,
  compact = false,
}) => {
  const bundle = CASE_AUTHENTIC_MEDIA[quest.id];
  const [activeExhibitState, setActiveExhibitState] = useState<{
    questId: string;
    exhibit: AuthenticArchivalExhibit;
  } | null>(null);
  const [videoErrorQuestId, setVideoErrorQuestId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const activeExhibit =
    activeExhibitState?.questId === quest.id ? activeExhibitState.exhibit : null;
  const videoError = videoErrorQuestId === quest.id;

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

  if (!bundle) return null;

  const renderKindIcon = (kind: AuthenticArchivalExhibit['kind']) => {
    if (kind === 'map')
      return <MapIcon className="w-3.5 h-3.5 text-[#8A1C17] shrink-0" aria-hidden="true" />;
    if (kind === 'manuscript')
      return <ScrollText className="w-3.5 h-3.5 text-[#8A1C17] shrink-0" aria-hidden="true" />;
    return <Camera className="w-3.5 h-3.5 text-[#8A1C17] shrink-0" aria-hidden="true" />;
  };

  return (
    <div className="space-y-4">
      {/* Archival Video Clip */}
      <div className="dossier-sheet border border-[#A69270] p-3.5 sm:p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-dashed border-[#B9A788]">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider font-bold text-[#8A1C17]">
            <Film className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Подлинная кинохроника и материалы</span>
          </div>
          <span className="text-[11px] font-mono text-[#5C4D3B]">{bundle.video.duration}</span>
        </div>

        <h4 className="font-display text-base sm:text-lg font-bold text-[#1D150E] leading-snug">
          {bundle.video.title}
        </h4>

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
              Ваш браузер не поддерживает воспроизведение WebM-видео.
            </video>
          ) : (
            <div className="w-full aspect-video relative overflow-hidden bg-[#1D150E] flex flex-col items-center justify-center p-4 text-center">
              <img
                src={bundle.video.poster}
                alt={bundle.video.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-35 sepia-[0.25]"
              />
              <div className="relative z-10 max-w-sm space-y-1.5 bg-[#1D150E]/85 px-4 py-3 border border-[#8C7148]">
                <Film className="w-5 h-5 text-[#E5C687] mx-auto" aria-hidden="true" />
                <p className="text-xs font-mono text-[#F7F0E0]">
                  Видеопоток временно недоступен в текущей сети
                </p>
                <p className="text-[11px] text-[#D8C5A0]">Источник: {bundle.video.provenance}</p>
              </div>
            </div>
          )}
        </div>

        <p className="text-xs text-[#362B20] leading-relaxed">
          <CaseDescriptionWithDateMarkers text={bundle.video.caption} />
        </p>
        <div className="text-[11px] font-mono text-[#5C4D3B]">
          Источник: {bundle.video.provenance}
        </div>
      </div>

      {/* Authentic Photos, Historical Maps & Manuscripts */}
      <div className="dossier-sheet border border-[#A69270] p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-dashed border-[#B9A788]">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider font-bold text-[#8A1C17]">
            <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Подлинные фото, карты и документы</span>
          </div>
          <span className="text-[11px] font-mono text-[#5C4D3B]">Нажмите для увеличения</span>
        </div>

        <div
          className={`grid grid-cols-1 ${
            compact ? 'sm:grid-cols-3' : 'sm:grid-cols-3 xl:grid-cols-1'
          } gap-3`}
        >
          {bundle.exhibits.map((exhibit) => {
            const imgFailed = !!failedImages[exhibit.id];
            return (
              <button
                key={exhibit.id}
                type="button"
                onClick={() => {
                  playPaperClick(soundEnabled);
                  setActiveExhibitState({ questId: quest.id, exhibit });
                }}
                className="group text-left border border-[#A69270] bg-[#F2E9D6] hover:border-[#8A1C17] transition-colors flex flex-col cursor-pointer"
              >
                <div className="px-2.5 py-1.5 border-b border-[#B9A788] bg-[#EAE0C8] flex items-center justify-between gap-1.5 text-[10px] font-mono text-[#4A3D2F]">
                  <span className="inline-flex items-center gap-1 font-bold text-[#1D150E] truncate">
                    {renderKindIcon(exhibit.kind)}
                    <span className="truncate">{exhibit.kindLabel}</span>
                  </span>
                  <span className="tabular-nums shrink-0">{exhibit.year}</span>
                </div>

                <div className="p-2 bg-[#F8F2E4]">
                  <div className="archival-photo-mount relative aspect-[4/3] w-full overflow-hidden border border-[#8A7759] bg-[#E3D5BA]">
                    <span className="archival-photo-corner-tl" aria-hidden="true" />
                    <span className="archival-photo-corner-tr" aria-hidden="true" />
                    <span className="archival-photo-corner-bl" aria-hidden="true" />
                    <span className="archival-photo-corner-br" aria-hidden="true" />

                    {!imgFailed ? (
                      <img
                        src={exhibit.src}
                        alt={exhibit.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() => setFailedImages((prev) => ({ ...prev, [exhibit.id]: true }))}
                        className="w-full h-full object-cover sepia-[0.08] transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center">
                        <Compass className="w-6 h-6 text-[#8A6220] mb-1" aria-hidden="true" />
                        <span className="font-display text-xs text-[#1D150E]">{exhibit.title}</span>
                      </div>
                    )}

                    <span className="absolute bottom-1.5 right-1.5 p-1 bg-[#1D150E]/80 text-[#FBF6EA] opacity-85 group-hover:opacity-100 transition-opacity">
                      <Maximize2 className="w-3 h-3" aria-hidden="true" />
                    </span>
                  </div>
                </div>

                <div className="px-2.5 pb-2.5 pt-1 space-y-1 flex-1 flex flex-col justify-between">
                  <div className="font-display text-sm font-bold text-[#1D150E] leading-snug">
                    {exhibit.title}
                  </div>
                  <div className="text-[11px] font-mono text-[#5C4D3B] leading-tight">
                    {exhibit.provenance}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Integrated Lightbox Inspector */}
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
