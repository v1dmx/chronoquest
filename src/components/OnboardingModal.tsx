import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  GraduationCap,
  MapPin,
  X,
} from 'lucide-react';
import { CrimsonPinDot } from './ArchivalDateMarker';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartCase?: () => void;
}

const STEPS = [
  {
    code: 'ШАГ 01 · СТРУКТУРА ДЕЛА',
    title: 'Четыре листа полевого досье',
    icon: MapPin,
    body: 'Каждое расследование состоит из четырёх последовательных листов: географический узел на старинной карте (Лист I), связывание фактов и причин (Лист II), точная хронологическая линия (Лист III) и историческая сцена выбора (Лист IV).',
    rule: 'Все проверки выполняются сервером архива: за точный ответ с первой попытки начисляется 100% XP, со второй — 70%, с третьей и далее — 40%.',
  },
  {
    code: 'ШАГ 02 · СУРГУЧНАЯ ПЕЧАТЬ И ИСТОЧНИКИ',
    title: 'Разбор ошибок и первоисточники',
    icon: BookOpen,
    body: 'Если в фактах или хронологии допущена ошибка, архив объяснит несоответствие и даст ссылку на реальный первоисточник. Когда все события выстроены по датам, удерживайте сургучную печать до 100%, чтобы закрыть дело.',
    rule: 'Для подсказки без потери интереса откройте «Записку на полях» — она появляется автоматически при паузе или по кнопке в протоколе.',
  },
  {
    code: 'ШАГ 03 · УРОВНИ, ДОСТИЖЕНИЯ И СЕРТИФИКАТЫ',
    title: 'Рост исследователя и сертификаты эпох',
    icon: Award,
    body: 'Накопленный опыт (XP) повышает ваш ранг от Стажёра до Магистра Главного архива и открывает архивные знаки отличия. Закрыв все три дела одной эпохи, вы получаете именной архивный сертификат.',
    rule: 'Любой сертификат можно открыть в кабинете исследователя и распечатать или сохранить как PDF.',
  },
  {
    code: 'ШАГ 04 · ШКОЛЬНЫЕ КЛАССЫ',
    title: 'Вход в класс по коду без почты',
    icon: GraduationCap,
    body: 'Учитель создаёт класс в ролевом кабинете и делится коротким 6-значным инвайт-кодом. Ученику достаточно ввести этот код, своё имя и личный 4-значный PIN-код — электронная почта не требуется, а прогресс сохраняется между устройствами.',
    rule: 'Учитель видит таблицу прогресса класса, частые ошибки и может выгрузить отчёт в CSV.',
  },
];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  onClose,
  onStartCase,
}) => {
  const [stepIdx, setStepIdx] = useState(0);

  if (!isOpen) return null;

  const current = STEPS[stepIdx];
  const Icon = current.icon;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Как устроено расследование в ChronoQuest"
      onClick={onClose}
      className="fixed inset-0 z-[80] case-folder-backdrop overflow-y-auto p-4 sm:p-6 flex items-center justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="dossier-sheet stacked-document border-2 border-[#8C7148] max-w-2xl w-full p-6 sm:p-8 space-y-5 relative"
      >
        <div className="flex items-start justify-between gap-4 pb-3 border-b-2 border-double border-[#A69270]">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider font-bold text-[#8A1C17]">
              <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                Памятка исследователя · {stepIdx + 1} / {STEPS.length}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1D150E]">
              Как работать с архивом
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть памятку"
            className="p-2 border border-[#A69270] bg-[#EFE5CE] hover:bg-[#8A1C17] hover:text-[#FBF6EA] text-[#1D150E] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Step Indicator Strip */}
        <div className="grid grid-cols-4 gap-1.5">
          {STEPS.map((s, idx) => (
            <button
              key={s.code}
              type="button"
              onClick={() => setStepIdx(idx)}
              className={`py-1.5 px-2 border text-[11px] font-mono uppercase tracking-wider transition-colors cursor-pointer ${
                idx === stepIdx
                  ? 'border-[#8A1C17] bg-[#8A1C17] text-[#FBF6EA] font-bold'
                  : 'border-[#B9A788] bg-[#EFE5CE] text-[#4A3D2F] hover:text-[#1D150E]'
              }`}
            >
              0{idx + 1}
            </button>
          ))}
        </div>

        <div className="p-5 border border-[#B9A788] bg-[#FBF6EA] space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#8A1C17]">
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{current.code}</span>
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-[#1D150E]">
            {current.title}
          </h3>
          <p className="text-sm sm:text-base text-[#292017] leading-relaxed">{current.body}</p>
          <div className="p-3 border border-dashed border-[#A69270] bg-[#EFE5CE]/75 text-xs font-mono text-[#3A2E23] flex items-start gap-2 leading-relaxed">
            <CrimsonPinDot size="xs" className="mt-1 shrink-0" />
            <span>{current.rule}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#A69270] bg-[#EFE5CE] hover:bg-[#E7D9BC] disabled:opacity-40 text-xs font-mono uppercase text-[#1D150E] transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span>Назад</span>
          </button>

          <div className="flex items-center gap-2.5">
            {stepIdx < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.min(STEPS.length - 1, i + 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer"
              >
                <span>Далее</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartCase?.();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#144029] bg-[#1C5436] hover:bg-[#144029] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer"
              >
                <span>Открыть первое дело</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
