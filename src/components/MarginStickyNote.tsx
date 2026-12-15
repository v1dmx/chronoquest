import React from 'react';
import { Feather, X } from 'lucide-react';

export type PlayroomStageKey = 'map' | 'facts' | 'timeline';

export interface MarginHintData {
  stageLabel: string;
  headline: string;
  body: string;
  actionTip: string;
}

interface MarginStickyNoteProps {
  hint: MarginHintData;
  onDismiss: () => void;
}

export const MarginStickyNote: React.FC<MarginStickyNoteProps> = ({ hint, onDismiss }) => {
  return (
    <div
      role="note"
      aria-live="polite"
      aria-label="Записка на полях с подсказкой по текущему этапу"
      className="margin-sticky-note border border-[#B08E48] pl-9 pr-4 pt-5 pb-4 text-[#23190E]"
    >
      <div className="margin-sticky-tape" aria-hidden="true" />

      <div className="flex items-start justify-between gap-2 pb-2 mb-2 border-b border-dashed border-[#8C6A2E]/45">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider font-bold text-[#8A1C17]">
            <Feather className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>{hint.stageLabel}</span>
          </div>
          <h4 className="font-display text-base font-bold text-[#1D150E] leading-snug mt-0.5">
            {hint.headline}
          </h4>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Скрыть записку на полях"
          className="p-1.5 -mr-1 -mt-1 border border-transparent hover:border-[#8C6A2E]/50 text-[#5C4422] hover:text-[#1D150E] transition-colors cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <p className="font-serif text-base leading-snug text-[#23190E]">{hint.body}</p>

      <p className="mt-2 pt-2 border-t border-[#8C6A2E]/25 text-xs font-mono text-[#523B1B] leading-relaxed">
        {hint.actionTip}
      </p>
    </div>
  );
};
