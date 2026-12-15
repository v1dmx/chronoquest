import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HistoricalGlossaryEntry } from '../data/historicalGlossary';
import { CrimsonPinDot } from './ArchivalDateMarker';

interface ActivePopoverState {
  entry: HistoricalGlossaryEntry;
  clientX: number;
  clientY: number;
  anchorMode: 'cursor' | 'element';
}

type PopoverListener = (state: ActivePopoverState | null) => void;

let currentPopoverState: ActivePopoverState | null = null;
const listeners = new Set<PopoverListener>();

function emitPopover(next: ActivePopoverState | null) {
  currentPopoverState = next;
  listeners.forEach((fn) => fn(next));
}

export function showGlossaryPopover(
  entry: HistoricalGlossaryEntry,
  clientX: number,
  clientY: number
) {
  emitPopover({
    entry,
    clientX,
    clientY,
    anchorMode: 'cursor',
  });
}

export function moveGlossaryPopover(
  entry: HistoricalGlossaryEntry,
  clientX: number,
  clientY: number
) {
  if (!currentPopoverState || currentPopoverState.entry.id !== entry.id) {
    showGlossaryPopover(entry, clientX, clientY);
    return;
  }
  emitPopover({
    entry,
    clientX,
    clientY,
    anchorMode: 'cursor',
  });
}

export function showGlossaryPopoverAtElement(entry: HistoricalGlossaryEntry, el: HTMLElement) {
  const rect = el.getBoundingClientRect();
  emitPopover({
    entry,
    clientX: rect.left + rect.width / 2,
    clientY: rect.bottom,
    anchorMode: 'element',
  });
}

export function hideGlossaryPopover(entryId?: string) {
  if (!currentPopoverState) return;
  if (entryId && currentPopoverState.entry.id !== entryId) return;
  emitPopover(null);
}

const VIEWPORT_MARGIN = 12;
const CURSOR_OFFSET_X = 14;
const CURSOR_OFFSET_Y = 18;

export const ArchivalGlossaryPopover: React.FC = () => {
  const [state, setState] = useState<ActivePopoverState | null>(currentPopoverState);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listeners.add(setState);
    const handleScrollOrResize = () => {
      if (currentPopoverState) {
        emitPopover(null);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && currentPopoverState) {
        emitPopover(null);
      }
    };

    window.addEventListener('scroll', handleScrollOrResize, { passive: true, capture: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    window.addEventListener('keydown', handleEscape);

    return () => {
      listeners.delete(setState);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!state || !el) return;

    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let x =
      state.anchorMode === 'element'
        ? state.clientX - rect.width / 2
        : state.clientX + CURSOR_OFFSET_X;
    let y = state.anchorMode === 'element' ? state.clientY + 8 : state.clientY + CURSOR_OFFSET_Y;

    if (x + rect.width > vw - VIEWPORT_MARGIN) {
      x =
        state.anchorMode === 'element'
          ? vw - rect.width - VIEWPORT_MARGIN
          : state.clientX - rect.width - CURSOR_OFFSET_X;
    }
    if (x < VIEWPORT_MARGIN) {
      x = VIEWPORT_MARGIN;
    }

    if (y + rect.height > vh - VIEWPORT_MARGIN) {
      y =
        state.anchorMode === 'element'
          ? state.clientY - rect.height - 28
          : state.clientY - rect.height - 14;
    }
    if (y < VIEWPORT_MARGIN) {
      y = VIEWPORT_MARGIN;
    }

    el.style.setProperty('--tip-x', `${Math.round(x)}px`);
    el.style.setProperty('--tip-y', `${Math.round(y)}px`);
  }, [state]);

  if (!state || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={cardRef}
      role="tooltip"
      aria-live="polite"
      className="archival-cursor-popover fixed top-0 left-0 z-[70] w-[264px] max-w-[calc(100vw-24px)] pointer-events-none border border-[#9E7C3A] border-l-[3px] border-l-[#8A1C17] px-3.5 py-2.5 text-[#1D150E]"
    >
      <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider font-bold text-[#8A1C17]">
        <CrimsonPinDot size="xs" />
        <span className="truncate">{state.entry.eraTag}</span>
      </div>
      <div className="font-display text-base font-bold text-[#1D150E] leading-snug mt-0.5 pb-1 mb-1 border-b border-dashed border-[#8C6A2E]/45">
        {state.entry.term}
      </div>
      <p className="font-serif text-[14px] leading-snug text-[#292017]">
        {state.entry.explanation}
      </p>
    </div>,
    document.body
  );
};
