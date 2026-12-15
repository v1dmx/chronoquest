import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (canInstall) {
    return (
      <button
        type="button"
        onClick={() => {
          void promptInstall();
        }}
        className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 border border-[#A69270] bg-[#EFE5CE] hover:bg-[#E7D9BC] text-[#1D150E] text-xs font-mono uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 text-[#8A1C17] shrink-0" aria-hidden="true" />
        <span>Установить приложение</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 border border-[#A69270] bg-[#EFE5CE] hover:bg-[#E7D9BC] text-[#1D150E] text-xs font-mono uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5 text-[#8A1C17] shrink-0" aria-hidden="true" />
          <span>На экран iPhone</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Установка ChronoQuest на iOS"
            onClick={() => setShowIOSGuide(false)}
            className="fixed inset-0 z-[90] case-folder-backdrop p-4 flex items-center justify-center"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="dossier-sheet stacked-document border-2 border-[#8C7148] max-w-sm w-full p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-dashed border-[#A69270]">
                <h3 className="font-display text-xl font-bold text-[#1D150E]">
                  Установка на iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Закрыть инструкцию"
                  className="p-1.5 border border-[#A69270] bg-[#EFE5CE] text-[#1D150E] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-[#2F251B] list-decimal pl-5">
                <li>
                  Нажмите кнопку <strong>Поделиться</strong> на панели Safari.
                </li>
                <li>
                  Прокрутите вниз и выберите <strong>На экран «Домой»</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] py-2 border border-[#5E110E] bg-[#8A1C17] text-[#FBF6EA] text-xs font-mono uppercase cursor-pointer"
              >
                Понятно
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
