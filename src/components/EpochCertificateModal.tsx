import React from 'react';
import { Award, Printer, X } from 'lucide-react';
import type { EpochCertificateInfo } from '../utils/progression';
import { WaxSeal } from './WaxSeal';

interface EpochCertificateModalProps {
  certificate: EpochCertificateInfo | null;
  explorerName: string;
  groupLabel: string;
  xp: number;
  onClose: () => void;
}

export const EpochCertificateModal: React.FC<EpochCertificateModalProps> = ({
  certificate,
  explorerName,
  groupLabel,
  xp,
  onClose,
}) => {
  if (!certificate) return null;

  const issuedDate = new Date().toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Сертификат эпохи: ${certificate.epochLabel}`}
      onClick={onClose}
      className="fixed inset-0 z-[85] case-folder-backdrop overflow-y-auto p-4 sm:p-6 flex items-center justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="dossier-sheet stacked-document border-2 border-[#8C7148] max-w-2xl w-full p-6 sm:p-10 space-y-6 relative"
      >
        <div className="flex items-center justify-between gap-3 print:hidden">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase font-bold text-[#8A1C17]">
            <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Архивная грамота эпохи</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#1C5436] bg-[#1C5436] hover:bg-[#144029] text-[#FBF6EA] text-xs font-mono uppercase cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Печать / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть сертификат"
              className="p-2 border border-[#A69270] bg-[#EFE5CE] hover:bg-[#8A1C17] hover:text-[#FBF6EA] text-[#1D150E] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="border-4 border-double border-[#8A6220] bg-[#FBF6EA] p-6 sm:p-8 text-center space-y-5 relative">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#8A1C17] font-bold">
            ГЛАВНЫЙ АРХИВ ВРЕМЕНИ · CHRONOQUEST
          </div>

          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1D150E]">
            СЕРТИФИКАТ ИССЛЕДОВАТЕЛЯ
          </h2>

          <p className="text-sm font-serif text-[#3A2E23]">
            Настоящим подтверждается, что исследователь
          </p>

          <div className="py-2 border-y border-dashed border-[#A69270]">
            <div className="font-display text-2xl sm:text-3xl font-bold text-[#8A1C17]">
              {explorerName}
            </div>
            <div className="text-xs font-mono text-[#5C4D3B] mt-1">{groupLabel}</div>
          </div>

          <p className="text-sm sm:text-base text-[#292017] leading-relaxed max-w-lg mx-auto">
            успешно восстановил все подлинные географические ориентиры, причинно-следственные связи
            и хронологические линии эпохи{' '}
            <strong className="text-[#1D150E]">«{certificate.epochLabel}»</strong>:
          </p>

          <ul className="text-xs font-mono text-[#3A2E23] space-y-1 max-w-md mx-auto text-left border border-[#C4B08D] bg-[#EFE5CE]/65 p-3">
            {certificate.questTitles.map((title, idx) => (
              <li key={title}>
                0{idx + 1}. {title}
              </li>
            ))}
          </ul>

          <div className="pt-3 flex flex-wrap items-center justify-between gap-4 text-left font-mono text-xs text-[#4A3D2F]">
            <div className="space-y-1">
              <div>
                Реестровый код:{' '}
                <strong className="text-[#1D150E]">{certificate.certificateCode}</strong>
              </div>
              <div>
                Накоплено опыта: <strong className="text-[#1D150E]">{xp} XP</strong>
              </div>
              <div>Дата выдачи: {issuedDate}</div>
            </div>
            <WaxSeal label="АРХИВ" size="md" />
          </div>
        </div>
      </div>
    </div>
  );
};
