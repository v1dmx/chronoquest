import React from 'react';
import { BookMarked, ExternalLink } from 'lucide-react';
import { QuestCase } from '../data/quests';
import { CaseDescriptionWithDateMarkers, CrimsonPinDot } from './ArchivalDateMarker';

interface HistoricalBriefSectionProps {
  activeQuest: QuestCase;
}

const TILT_CLASSES = [
  'historical-note-tilt-0',
  'historical-note-tilt-1',
  'historical-note-tilt-2',
] as const;

export const HistoricalBriefSection: React.FC<HistoricalBriefSectionProps> = ({ activeQuest }) => {
  if (!activeQuest.historicalFacts.length) return null;

  return (
    <section
      aria-labelledby="historical-brief-heading"
      className="mt-8 pt-6 border-t-2 border-double border-[#A69270] space-y-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider font-bold text-[#8A1C17]">
            <BookMarked className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              Приложение к закрытому делу · {activeQuest.caseNumber} · {activeQuest.epochLabel}
            </span>
          </div>
          <h3
            id="historical-brief-heading"
            className="font-display text-2xl sm:text-3xl font-bold text-[#1D150E] mt-1"
          >
            Историческая справка
          </h3>
        </div>

        <p className="text-xs font-mono text-[#4A3D2F] tabular-nums">
          Подтверждённые факты архива · {activeQuest.dateSpan}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
        {activeQuest.historicalFacts.map((fact, idx) => {
          const tiltClass = TILT_CLASSES[idx % TILT_CLASSES.length];
          return (
            <article
              key={fact.id}
              className={`margin-sticky-note ${tiltClass} border border-[#B08E48] pl-9 pr-4 pt-5 pb-4 text-[#23190E] flex flex-col justify-between`}
            >
              <div className="margin-sticky-tape" aria-hidden="true" />

              <div>
                <div className="pb-2 mb-2.5 border-b border-dashed border-[#8C6A2E]/45">
                  <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#8A1C17] tabular-nums">
                    <CrimsonPinDot size="xs" />
                    <span>
                      Факт 0{idx + 1} · {fact.sourceOrPeriod}
                    </span>
                  </div>
                  <h4 className="font-display text-lg font-bold text-[#1D150E] leading-snug mt-1">
                    {fact.title}
                  </h4>
                </div>

                <p className="font-serif text-base leading-relaxed text-[#23190E]">
                  <CaseDescriptionWithDateMarkers text={fact.detail} />
                </p>
              </div>
            </article>
          );
        })}
      </div>

      <div className="pt-3 border-t border-dashed border-[#B9A788] flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-[#4A3D2F]">
        <a
          href={activeQuest.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[#8A1C17] hover:underline underline-offset-4"
        >
          <span>Первоисточник: {activeQuest.sourceTitle}</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </a>
        <span>Лицензия материалов: {activeQuest.licenseNote}</span>
      </div>
    </section>
  );
};
