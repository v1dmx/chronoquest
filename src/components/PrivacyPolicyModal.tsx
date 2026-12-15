import React from 'react';
import { ShieldCheck, X } from 'lucide-react';

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Политика конфиденциальности ChronoQuest"
      onClick={onClose}
      className="fixed inset-0 z-[85] case-folder-backdrop overflow-y-auto p-4 sm:p-6 flex items-center justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="dossier-sheet stacked-document border-2 border-[#8C7148] max-w-2xl w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-4 pb-3 border-b-2 border-double border-[#A69270]">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider font-bold text-[#1C5436]">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Правовой регламент архива</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1D150E]">
              Политика конфиденциальности и защиты данных школьников
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть политику конфиденциальности"
            className="p-2 border border-[#A69270] bg-[#EFE5CE] hover:bg-[#8A1C17] hover:text-[#FBF6EA] text-[#1D150E] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 text-sm text-[#292017] leading-relaxed">
          <section className="space-y-1">
            <h3 className="font-display text-lg font-bold text-[#1D150E]">
              1. Минимальный объём сведений
            </h3>
            <p>
              Платформа ChronoQuest собирает только те данные, которые необходимы для учебного
              процесса: отображаемое имя (или псевдоним ученика), учебный класс и игровой прогресс
              (пройденные этапы, точность ответов, опыт XP и достижения).
            </p>
            <p>
              Ученики могут входить в класс по инвайт-коду учителя и личному 4-значному PIN-коду без
              указания электронной почты или номера телефона.
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="font-display text-lg font-bold text-[#1D150E]">
              2. Безопасность паролей и сессий
            </h3>
            <p>
              Пароли и PIN-коды никогда не хранятся в открытом виде — они преобразуются алгоритмом
              scrypt с индивидуальной солью. Сессии защищены подписанными токенами и
              HttpOnly-cookie.
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="font-display text-lg font-bold text-[#1D150E]">
              3. Доступ учителей и отсутствие сторонней рекламы
            </h3>
            <p>
              Прогресс ученика внутри класса доступен только учителю — владельцу этого класса (по
              его уникальному инвайт-коду). Платформа не передаёт данные рекламным сетям и не
              использует сторонние трекеры.
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="font-display text-lg font-bold text-[#1D150E]">
              4. Право на удаление аккаунта
            </h3>
            <p>
              Любой зарегистрированный пользователь или ученик может в любой момент безвозвратно
              удалить свой аккаунт, учётную запись входа и весь связанный прогресс в разделе
              «Кабинет исследователя» (кнопка «Удалить аккаунт»).
            </p>
          </section>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer"
          >
            Понятно, закрыть
          </button>
        </div>
      </div>
    </div>
  );
};
