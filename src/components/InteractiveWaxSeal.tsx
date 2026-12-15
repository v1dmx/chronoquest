import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, RotateCcw } from 'lucide-react';
import { playPaperClick } from '../utils/soundFx';
import { WaxSeal } from './WaxSeal';
import { CaseDescriptionWithDateMarkers } from './ArchivalDateMarker';

const HOLD_DURATION_MS = 1150;
const PARTICLE_INDICES = Array.from({ length: 16 }, (_, i) => i);
const SMOKE_WISP_INDICES = Array.from({ length: 7 }, (_, i) => i);

interface InteractiveWaxSealProps {
  isSolved: boolean;
  restoredTruth: string;
  soundEnabled: boolean;
  onAttemptSeal: () => Promise<boolean> | boolean;
  onResetQuest: () => void;
}

export const InteractiveWaxSeal: React.FC<InteractiveWaxSealProps> = ({
  isSolved,
  restoredTruth,
  soundEnabled,
  onAttemptSeal,
  onResetQuest,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const [isHolding, setIsHolding] = useState(false);
  const [holdPct, setHoldPct] = useState(0);
  const [earlyReleaseTip, setEarlyReleaseTip] = useState(false);
  const [rejectedShake, setRejectedShake] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  const setProgressVar = useCallback((ratio: number) => {
    if (stageRef.current) {
      stageRef.current.style.setProperty('--seal-progress', ratio.toFixed(3));
    }
  }, []);

  const stopHold = useCallback(
    (canceledEarly: boolean) => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      startTimeRef.current = null;
      setIsHolding(false);
      setProgressVar(0);
      setHoldPct(0);

      if (canceledEarly && !completedRef.current) {
        setEarlyReleaseTip(true);
      }
      completedRef.current = false;
    },
    [setProgressVar]
  );

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  // Cancel pending RAF if quest becomes solved without calling setState synchronously
  useEffect(() => {
    if (isSolved && rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      startTimeRef.current = null;
    }
  }, [isSolved]);

  const startHold = useCallback(() => {
    if (isSolved || isHolding) return;
    completedRef.current = false;
    setEarlyReleaseTip(false);
    setRejectedShake(false);
    setIsHolding(true);
    playPaperClick(soundEnabled);
    startTimeRef.current = performance.now();

    const step = (now: number) => {
      if (startTimeRef.current === null) return;
      const elapsed = now - startTimeRef.current;
      const ratio = Math.min(1, elapsed / HOLD_DURATION_MS);

      setProgressVar(ratio);
      setHoldPct(Math.round(ratio * 100));

      if (ratio >= 1) {
        completedRef.current = true;
        rafRef.current = null;
        startTimeRef.current = null;
        setIsHolding(false);
        setProgressVar(0);
        setHoldPct(0);

        Promise.resolve(onAttemptSeal()).then((ok) => {
          if (ok) {
            setBurstKey((k) => k + 1);
          } else {
            setRejectedShake(true);
            window.setTimeout(() => setRejectedShake(false), 450);
          }
        });
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  }, [isSolved, isHolding, onAttemptSeal, setProgressVar, soundEnabled]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (!e.repeat) {
        startHold();
      }
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (isHolding) {
        stopHold(true);
      }
    }
  };

  if (isSolved) {
    return (
      <div className="p-4 sm:p-5 bg-[#E4EDE4] border border-[#1C5436]/55 text-[#143D27] space-y-3 relative overflow-visible">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-mono uppercase tracking-wider font-bold">
              Акт сверки скреплён сургучом
            </div>
            <div className="font-display text-2xl font-bold mt-0.5">Временная линия сохранена</div>
          </div>

          <div className="relative inline-flex items-center justify-center shrink-0">
            {burstKey > 0 && (
              <div
                key={burstKey}
                className="absolute inset-0 pointer-events-none"
                aria-hidden="true"
              >
                <div className="wax-shockwave-ring" />
                {PARTICLE_INDICES.map((idx) => (
                  <span
                    key={idx}
                    className={`wax-particle wax-particle-${idx} ${
                      idx % 3 === 0 ? 'wax-particle-ember' : 'wax-particle-wax'
                    }`}
                  />
                ))}
                {SMOKE_WISP_INDICES.map((idx) => (
                  <span key={`smoke-${idx}`} className={`wax-smoke-wisp wax-smoke-wisp-${idx}`} />
                ))}
              </div>
            )}
            <WaxSeal label="ПРАВДА" size="lg" className={burstKey > 0 ? 'wax-final-imprint' : ''} />
          </div>
        </div>

        <p className="text-xs sm:text-sm leading-relaxed">
          <CaseDescriptionWithDateMarkers text={restoredTruth} />
        </p>

        <div className="pt-1 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onResetQuest}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#1C5436]/50 bg-[#F7F0E0] text-xs font-mono uppercase text-[#143D27] hover:bg-[#D8E9DF] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Пройти заново</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={stageRef}
      data-holding={isHolding ? 'true' : 'false'}
      data-rejected={rejectedShake ? 'true' : 'false'}
      className="wax-hold-stage p-4 sm:p-5 border border-[#A69270] bg-[#EFE5CE] flex flex-col items-center text-center gap-3 select-none"
    >
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider font-bold text-[#8A1C17]">
          <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Сургучная печать архива</span>
        </div>
        <p className="text-xs text-[#362B20] max-w-sm leading-relaxed">
          Нажмите и удерживайте воск до полного расплавления, чтобы поставить финальный оттиск.
        </p>
      </div>

      {/* Holdable Wax Seal Target */}
      <div className="relative flex items-center justify-center py-2">
        <button
          type="button"
          onPointerDown={(e) => {
            if (e.button !== 0 && e.pointerType === 'mouse') return;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            startHold();
          }}
          onPointerUp={() => stopHold(true)}
          onPointerCancel={() => stopHold(true)}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onBlur={() => {
            if (isHolding) stopHold(true);
          }}
          aria-label="Нажмите и удерживайте сургучную печать для скрепления временной линии"
          className="relative w-28 h-28 rounded-full flex items-center justify-center cursor-pointer touch-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8A1C17]"
        >
          {/* Brass Circular Melt Progress Ring */}
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
            aria-hidden="true"
          >
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="#B9A788"
              strokeOpacity="0.65"
              strokeWidth="2.5"
              strokeDasharray="3 3"
            />
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="#8A1C17"
              strokeWidth="3.5"
              strokeLinecap="round"
              className="wax-progress-circle"
            />
          </svg>

          {/* Molten Scalloped Wax Disc */}
          <div className="wax-molten-pool w-20 h-20 flex items-center justify-center overflow-hidden">
            <div
              className="wax-molten-sheen absolute inset-0 pointer-events-none"
              aria-hidden="true"
            />
            <div className="wax-die-emblem relative z-10 flex flex-col items-center justify-center text-[#F7DFC2]">
              <span className="font-serif font-bold text-xs tracking-widest uppercase">
                {isHolding ? `${holdPct}%` : 'ПЕЧАТЬ'}
              </span>
              <span className="font-mono text-[9px] uppercase tracking-wider text-[#F7DFC2]/80 mt-0.5 tabular-nums">
                {isHolding ? 'ПЛАВЛЕНИЕ' : 'УДЕРЖИВАТЬ'}
              </span>
            </div>
          </div>
        </button>
      </div>

      {earlyReleaseTip && !rejectedShake && (
        <p className="text-[11px] font-mono text-[#6E4916]" role="status">
          Удерживайте сургучную печать до 100%, чтобы воск полностью пропечатал акт.
        </p>
      )}
    </div>
  );
};
