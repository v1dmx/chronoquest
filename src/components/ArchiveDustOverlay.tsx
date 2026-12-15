import React, { useEffect, useRef } from 'react';

const DUST_MOTES = [
  'left-[8%] top-[14%] w-1 h-1 dust-mote-a',
  'left-[14%] top-[38%] w-1.5 h-1.5 dust-mote-b [animation-delay:-3s]',
  'left-[19%] top-[62%] w-1 h-1 dust-mote-c [animation-delay:-6s]',
  'left-[25%] top-[24%] w-1 h-1 dust-mote-b [animation-delay:-2s]',
  'left-[31%] top-[52%] w-1.5 h-1.5 dust-mote-a [animation-delay:-7s]',
  'left-[36%] top-[79%] w-1 h-1 dust-mote-c [animation-delay:-4s]',
  'left-[43%] top-[18%] w-1 h-1 dust-mote-c [animation-delay:-9s]',
  'left-[49%] top-[44%] w-1.5 h-1.5 dust-mote-b [animation-delay:-1s]',
  'left-[54%] top-[69%] w-1 h-1 dust-mote-a [animation-delay:-5s]',
  'left-[61%] top-[29%] w-1.5 h-1.5 dust-mote-c [animation-delay:-8s]',
  'left-[66%] top-[57%] w-1 h-1 dust-mote-a [animation-delay:-2.5s]',
  'left-[72%] top-[83%] w-1 h-1 dust-mote-b [animation-delay:-6.5s]',
  'left-[78%] top-[21%] w-1 h-1 dust-mote-a [animation-delay:-10s]',
  'left-[84%] top-[48%] w-1.5 h-1.5 dust-mote-c [animation-delay:-3.5s]',
  'left-[89%] top-[72%] w-1 h-1 dust-mote-b [animation-delay:-7.5s]',
  'left-[93%] top-[34%] w-1 h-1 dust-mote-a [animation-delay:-11s]',
];

/**
 * Global non-interactive CSS atmosphere overlay: soft diagonal archival light
 * shafts and slowly drifting dust motes that respond subtly to scroll depth.
 */
export const ArchiveDustOverlay: React.FC = () => {
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const updateScrollShift = () => {
      const node = layerRef.current;
      if (!node) return;
      const shift = -(window.scrollY * 0.06) % 90;
      node.style.setProperty('--archive-scroll-shift', `${shift.toFixed(1)}px`);
    };

    updateScrollShift();
    window.addEventListener('scroll', updateScrollShift, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScrollShift);
    };
  }, []);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="archive-dust-layer pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      {/* Subtle diagonal warm light shafts */}
      <div className="archive-light-beams absolute inset-0" />

      {/* Drifting archival dust motes inside the light beams */}
      <div className="archive-dust-parallax absolute inset-0">
        {DUST_MOTES.map((moteClass, idx) => (
          <span key={idx} className={`archive-dust-mote ${moteClass}`} />
        ))}
      </div>
    </div>
  );
};
