import React, { useRef, useState } from 'react';
import { CrimsonPinDot, VintagePaperclip } from './ArchivalDateMarker';

/**
 * Interactive Methodology Section featuring a tactile Vintage Brass Microscope
 * control and pure-CSS optical magnification for key concepts on hover.
 */
export const MethodologyMicroscopeSection: React.FC = () => {
  const [microscopeHovered, setMicroscopeHovered] = useState(false);
  const [cardsHovered, setCardsHovered] = useState(false);
  const [microscopeLocked, setMicroscopeLocked] = useState(false);
  const [loupeVisible, setLoupeVisible] = useState(false);
  const gridRef = useRef<HTMLDivElement | null>(null);

  const isOpticsActive = microscopeHovered || cardsHovered || microscopeLocked;

  const handleGridMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const container = gridRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    container.style.setProperty('--lens-x', `${x}px`);
    container.style.setProperty('--lens-y', `${y}px`);
    if (!loupeVisible) {
      setLoupeVisible(true);
    }
  };

  const handleGridMouseLeave = () => {
    setCardsHovered(false);
    setLoupeVisible(false);
  };

  return (
    <section id="methodology">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="archival-paper border border-[#A69270] p-6 sm:p-10 shadow-[0_8px_24px_rgba(38,25,12,0.1)]">
          {/* Header with Interactive Vintage Microscope Instrument */}
          <div className="pb-5 mb-8 border-b border-[#B9A788] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-1 max-w-2xl">
              <p className="text-xs font-mono uppercase tracking-wider text-[#8A1C17]">
                Раздел II · Инструкция по архивной сверке
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1D150E] [text-wrap:balance]">
                Почему даты запоминаются сами, когда ищешь причины
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <button
                type="button"
                onMouseEnter={() => setMicroscopeHovered(true)}
                onMouseLeave={() => setMicroscopeHovered(false)}
                onFocus={() => setMicroscopeHovered(true)}
                onBlur={() => setMicroscopeHovered(false)}
                onClick={() => setMicroscopeLocked((prev) => !prev)}
                aria-pressed={microscopeLocked}
                className={`group flex items-center gap-3.5 px-4 py-2.5 border transition-colors cursor-pointer text-left ${
                  isOpticsActive
                    ? 'bg-[#F8F0DC] border-[#8A1C17] shadow-[0_4px_14px_rgba(138,28,23,0.16)]'
                    : 'bg-[#EFE5CE] border-[#A69270] hover:border-[#8A1C17]'
                }`}
              >
                {/* Custom SVG Vintage Brass Microscope */}
                <svg
                  width="42"
                  height="46"
                  viewBox="0 0 42 46"
                  fill="none"
                  aria-hidden="true"
                  className={`shrink-0 transition-transform duration-200 ${
                    isOpticsActive ? 'scale-105' : 'group-hover:scale-105'
                  }`}
                >
                  {/* Warm optical light cone when microscope inspects text */}
                  {isOpticsActive && (
                    <polygon points="15,29 7,39 25,39" fill="#F6D992" fillOpacity="0.45" />
                  )}
                  {/* Horseshoe antique cast base */}
                  <path
                    d="M8 41C8 39 10 38 14 38H29C32 38 34 39.2 34 41V42.5H8V41Z"
                    fill="#3E2D1E"
                    stroke="#241910"
                    strokeWidth="1.2"
                  />
                  {/* Curved C-arm frame */}
                  <path
                    d="M27 38C31.5 34.5 33 27 30 19.5C28.2 15 24.5 13 21.5 14"
                    stroke="#6B502C"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  {/* Specimen stage + archival slide */}
                  <rect
                    x="10"
                    y="31"
                    width="17"
                    height="2.5"
                    fill="#4A3622"
                    stroke="#241910"
                    strokeWidth="0.9"
                  />
                  <rect
                    x="12"
                    y="29.4"
                    width="12"
                    height="1.6"
                    fill={isOpticsActive ? '#FBF2D4' : '#DDD0B4'}
                    stroke="#8A7759"
                    strokeWidth="0.6"
                  />
                  {/* Knurled brass focus wheel */}
                  <circle
                    cx="29"
                    cy="21"
                    r="3.3"
                    fill="#B69153"
                    stroke="#4A3622"
                    strokeWidth="1.1"
                  />
                  <circle cx="29" cy="21" r="1.2" fill="#4A3622" />
                  {/* Tilted brass optical barrel */}
                  <g
                    className={`transition-transform duration-200 ${
                      isOpticsActive ? 'translate-y-[1.5px]' : ''
                    }`}
                  >
                    <rect
                      x="17.5"
                      y="6"
                      width="6.5"
                      height="19"
                      rx="1"
                      transform="rotate(-14 17.5 6)"
                      fill="#B69153"
                      stroke="#4A3622"
                      strokeWidth="1.2"
                    />
                    {/* Eyepiece rim */}
                    <rect
                      x="15.8"
                      y="3.5"
                      width="8.5"
                      height="3"
                      transform="rotate(-14 15.8 3.5)"
                      fill="#6B502C"
                      stroke="#241910"
                      strokeWidth="1"
                    />
                    {/* Objective lens tip */}
                    <circle
                      cx="19.8"
                      cy="26.5"
                      r="2.4"
                      fill={isOpticsActive ? '#8A1C17' : '#5E4527'}
                      stroke="#241910"
                      strokeWidth="0.9"
                    />
                  </g>
                </svg>

                <div className="space-y-0.5">
                  <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#1D150E] flex items-center gap-2">
                    <span>Винтажный микроскоп</span>
                  </div>
                  <div className="font-mono text-[11px] text-[#5C4D3B]">
                    {microscopeLocked
                      ? 'Оптика зафиксирована · Нажмите для сброса'
                      : isOpticsActive
                        ? 'Оптическое увеличение ключевых понятий'
                        : 'Наведите для подсветки и увеличения'}
                  </div>
                </div>
              </button>

              <span className="font-mono text-xs text-[#5C4D3B] whitespace-nowrap">Лист № 2</span>
            </div>
          </div>

          {/* 3 Methodology .dossier-sheet Cards with Pure-CSS Magnifying Lens */}
          <div
            ref={gridRef}
            onMouseEnter={() => setCardsHovered(true)}
            onMouseMove={handleGridMouseMove}
            onMouseLeave={handleGridMouseLeave}
            className={`relative grid grid-cols-1 md:grid-cols-3 gap-6 ${
              isOpticsActive ? 'microscope-active' : ''
            }`}
          >
            {/* Floating Circular Brass Optical Loupe (Desktop Pointer Tracking) */}
            <div
              className={`hidden md:block microscope-loupe ${loupeVisible ? 'is-visible' : ''}`}
              aria-hidden="true"
            />

            <div className="dossier-sheet p-6 border border-[#B9A788] space-y-3">
              <div className="font-mono text-xs text-[#8A1C17] border-b border-[#D2C3A8] pb-2">
                Пункт 01 · Пространство
              </div>
              <h3 className="font-display text-2xl font-bold text-[#1D150E]">
                Привязка к реальной географии
              </h3>
              <p className="text-sm text-[#362B20] leading-relaxed">
                История не происходит в пустоте. Находя на{' '}
                <span className="method-keyword" tabIndex={0}>
                  гравированной карте
                </span>{' '}
                <span className="method-keyword" tabIndex={0}>
                  Пергам
                </span>
                ,{' '}
                <span className="method-keyword" tabIndex={0}>
                  Самарканд
                </span>{' '}
                или бухту{' '}
                <span className="method-keyword" tabIndex={0}>
                  Сан-Хулиан
                </span>
                , игрок видит, как моря и{' '}
                <span className="method-keyword" tabIndex={0}>
                  торговые пути
                </span>{' '}
                диктовали решения эпохи.
              </p>
            </div>

            <div className="dossier-sheet relative p-6 border border-[#B9A788] space-y-3">
              <VintagePaperclip className="absolute -top-3.5 right-5 z-20 rotate-[7deg]" />
              <div className="font-mono text-xs text-[#8A1C17] border-b border-[#D2C3A8] pb-2 flex items-center gap-1.5">
                <CrimsonPinDot size="xs" />
                <span>Пункт 02 · Сочетаемость</span>
              </div>
              <h3 className="font-display text-2xl font-bold text-[#1D150E]">
                Мост между фактом и причиной
              </h3>
              <p className="text-sm text-[#362B20] leading-relaxed">
                Вместо заучивания сухих цифр вы проверяете, как{' '}
                <span className="method-keyword" tabIndex={0}>
                  торговый запрет
                </span>{' '}
                породил{' '}
                <span className="method-keyword" tabIndex={0}>
                  пергамент
                </span>
                , а договор{' '}
                <span className="method-keyword tabular-nums" tabIndex={0}>
                  <CrimsonPinDot size="xs" className="inline-block mr-1 -translate-y-[1px]" />
                  1494 года
                </span>{' '}
                заставил Магеллана искать{' '}
                <span className="method-keyword" tabIndex={0}>
                  западный проход
                </span>{' '}
                к пряностям.
              </p>
            </div>

            <div className="dossier-sheet p-6 border border-[#B9A788] space-y-3">
              <div className="font-mono text-xs text-[#8A1C17] border-b border-[#D2C3A8] pb-2">
                Пункт 03 · Фиксация
              </div>
              <h3 className="font-display text-2xl font-bold text-[#1D150E]">
                Сборка и сохранение линии
              </h3>
              <p className="text-sm text-[#362B20] leading-relaxed">
                Финальная проверка{' '}
                <span className="method-keyword" tabIndex={0}>
                  последовательности
                </span>{' '}
                событий превращает догадки в{' '}
                <span className="method-keyword" tabIndex={0}>
                  целостную хронику
                </span>
                . Каждое закрытое дело сохраняется в вашем{' '}
                <span className="method-keyword" tabIndex={0}>
                  локальном реестре
                </span>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
