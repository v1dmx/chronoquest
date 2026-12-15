import React from 'react';

interface WaxSealProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const WaxSeal: React.FC<WaxSealProps> = ({ label = 'CQ', size = 'md', className = '' }) => {
  const dimensions =
    size === 'sm'
      ? 'w-10 h-10 text-[9px]'
      : size === 'lg'
        ? 'w-20 h-20 text-sm'
        : 'w-14 h-14 text-[11px]';

  return (
    <div
      className={`wax-seal relative inline-flex items-center justify-center select-none shrink-0 ${dimensions} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
      >
        <defs>
          <radialGradient id="waxGrad" cx="38%" cy="34%" r="68%">
            <stop offset="0%" stopColor="#B83232" />
            <stop offset="55%" stopColor="#861B1B" />
            <stop offset="100%" stopColor="#4F0D0D" />
          </radialGradient>
        </defs>
        {/* Organic scalloped wax perimeter */}
        <path
          d="M50,4 C57,3 63,8 70,8 C77,8 83,14 88,20 C93,26 92,34 95,41 C98,48 94,56 94,63 C94,71 89,77 84,83 C79,89 71,90 64,94 C57,98 48,95 41,95 C33,95 27,90 20,86 C13,82 11,74 7,67 C3,60 6,52 5,45 C4,37 9,31 12,24 C15,17 22,14 29,10 C36,6 43,5 50,4 Z"
          fill="url(#waxGrad)"
          stroke="#3E0909"
          strokeWidth="1.5"
        />
        {/* Inner stamped rim */}
        <circle
          cx="50"
          cy="50"
          r="33"
          fill="none"
          stroke="#D78E7D"
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeDasharray="3 2"
        />
        <circle
          cx="50"
          cy="50"
          r="28"
          fill="#6F1414"
          fillOpacity="0.55"
          stroke="#3E0909"
          strokeWidth="1"
        />
      </svg>
      <span className="absolute font-serif font-bold tracking-widest text-[#F7DFC2] uppercase pointer-events-none">
        {label}
      </span>
    </div>
  );
};
