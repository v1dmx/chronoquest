import React from 'react';

interface CrimsonPinDotProps {
  size?: 'xs' | 'sm';
  className?: string;
}

/**
 * Static tactile crimson archival pin / red ink marker used inside .dossier-sheet
 * documents to flag important dates without pill enclosures or animations.
 */
export const CrimsonPinDot: React.FC<CrimsonPinDotProps> = ({ size = 'sm', className = '' }) => {
  const px = size === 'xs' ? 8 : 10;

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <circle cx="6" cy="6.4" r="4.8" fill="#3B1A0D" fillOpacity="0.22" />
      <circle cx="6" cy="5.8" r="4.5" fill="#8A1C17" stroke="#5E110E" strokeWidth="0.9" />
      <circle cx="4.6" cy="4.4" r="1.2" fill="#FBF6EA" fillOpacity="0.68" />
    </svg>
  );
};

interface VintagePaperclipProps {
  className?: string;
}

/**
 * Vintage oxidized-brass wire paperclip SVG for pinning .dossier-sheet records.
 */
export const VintagePaperclip: React.FC<VintagePaperclipProps> = ({ className = '' }) => {
  return (
    <svg
      width="22"
      height="46"
      viewBox="0 0 22 46"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none drop-shadow-[0_1px_1px_rgba(38,24,10,0.38)] ${className}`}
    >
      {/* Oxidized brass outer wire */}
      <path
        d="M7 13V34C7 38.4 10.1 41.5 13.8 41.5C17.5 41.5 20 38.4 20 34V10.5C20 5.5 16.5 2 11.8 2C7.1 2 3.5 5.6 3.5 10.6V30.5C3.5 33.4 5.5 35.5 8.1 35.5C10.7 35.5 12.6 33.4 12.6 30.5V12.5"
        stroke="#5A452A"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Specular warm metallic edge */}
      <path
        d="M7 13V34C7 38.4 10.1 41.5 13.8 41.5C17.5 41.5 20 38.4 20 34V10.5C20 5.5 16.5 2 11.8 2C7.1 2 3.5 5.6 3.5 10.6V30.5C3.5 33.4 5.5 35.5 8.1 35.5C10.7 35.5 12.6 33.4 12.6 30.5V12.5"
        stroke="#B59663"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

import { segmentArchivalText } from '../data/historicalGlossary';
import {
  hideGlossaryPopover,
  moveGlossaryPopover,
  showGlossaryPopover,
  showGlossaryPopoverAtElement,
} from './ArchivalGlossaryPopover';

interface CaseDescriptionWithDateMarkersProps {
  text: string;
  focusableTerms?: boolean;
}

/**
 * Highlights important historical dates and unfamiliar historical terms inside
 * archival prose. Terms display a compact cursor-following vintage explanation card.
 */
export const CaseDescriptionWithDateMarkers: React.FC<CaseDescriptionWithDateMarkersProps> = ({
  text,
  focusableTerms = true,
}) => {
  const segments = segmentArchivalText(text);

  return (
    <>
      {segments.map((seg, index) => {
        if (seg.kind === 'text') {
          return <React.Fragment key={`t-${index}`}>{seg.value}</React.Fragment>;
        }

        if (seg.kind === 'date') {
          return (
            <span
              key={`d-${seg.start}-${seg.value}`}
              className="font-semibold text-[#1D150E] border-b border-dashed border-[#8A1C17]/65 tabular-nums"
            >
              <CrimsonPinDot size="xs" className="inline-block mr-1 -translate-y-[1px]" />
              {seg.value}
            </span>
          );
        }

        const entry = seg.entry;
        return (
          <span
            key={`g-${seg.start}-${entry.id}`}
            tabIndex={focusableTerms ? 0 : undefined}
            aria-label={`${seg.value} — ${entry.explanation}`}
            onMouseEnter={(e) => showGlossaryPopover(entry, e.clientX, e.clientY)}
            onMouseMove={(e) => moveGlossaryPopover(entry, e.clientX, e.clientY)}
            onMouseLeave={() => hideGlossaryPopover(entry.id)}
            onFocus={(e) => showGlossaryPopoverAtElement(entry, e.currentTarget)}
            onBlur={() => hideGlossaryPopover(entry.id)}
            className="archival-term-trigger"
          >
            {seg.value}
          </span>
        );
      })}
    </>
  );
};
