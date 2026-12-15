import React, { useState } from 'react';
import { CheckCircle2, Flag, X } from 'lucide-react';
import { archiveSyncClient } from '../services/archiveSyncClient';
import type { FeedbackReportType } from '../types/umlDomain';

interface FeedbackReportModalProps {
  isOpen: boolean;
  questId?: string | null;
  questTitle?: string | null;
  defaultType?: FeedbackReportType;
  onClose: () => void;
}

export const FeedbackReportModal: React.FC<FeedbackReportModalProps> = ({
  isOpen,
  questId = null,
  questTitle = null,
  defaultType = 'fact_error',
  onClose,
}) => {
  const [reportType, setReportType] = useState<FeedbackReportType>(defaultType);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [resultMsg, setResultMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 6) {
      setResultMsg({
        ok: false,
        text: 'Опишите замечание подробнее (от 6 символов).',
      });
      return;
    }

    setSending(true);
    setResultMsg(null);
    try {
      const res = await archiveSyncClient.submitFeedback({
        questId: questId ?? null,
        reportType,
        message: message.trim(),
      });
      if (!res.ok) {
        setResultMsg({ ok: false, text: res.error || 'Не удалось отправить сообщение.' });
        return;
      }
      setMessage('');
      setResultMsg({
        ok: true,
        text: 'Обращение записано в журнал редакции архива. Спасибо за внимательность!',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Сообщить об ошибке или оставить отзыв"
      onClick={onClose}
      className="fixed inset-0 z-[85] case-folder-backdrop overflow-y-auto p-4 sm:p-6 flex items-center justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="dossier-sheet stacked-document border-2 border-[#8C7148] max-w-lg w-full p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-4 pb-3 border-b-2 border-double border-[#A69270]">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider font-bold text-[#8A1C17]">
              <Flag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Служба сверки фактов и отзывов</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#1D150E]">
              {questTitle ? `Поправка к делу «${questTitle}»` : 'Обратная связь по архиву'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно обратной связи"
            className="p-2 border border-[#A69270] bg-[#EFE5CE] hover:bg-[#8A1C17] hover:text-[#FBF6EA] text-[#1D150E] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="block space-y-1">
            <span className="text-xs font-mono uppercase text-[#4A3D2F]">Категория обращения</span>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value as FeedbackReportType)}
              className="w-full px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
            >
              <option value="fact_error">Историческая неточность в факте / дате</option>
              <option value="bug">Техническая ошибка интерфейса</option>
              <option value="feedback">Предложение или отзыв учителя/ученика</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-mono uppercase text-[#4A3D2F]">
              Описание и ссылка на источник (если есть)
            </span>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Укажите конкретную дату, формулировку или проблему, с которой столкнулись…"
              className="w-full px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
            />
          </label>

          {resultMsg && (
            <div
              className={`p-3 border text-xs font-mono flex items-start gap-2 ${
                resultMsg.ok
                  ? 'bg-[#E4EDE4] border-[#1C5436]/50 text-[#143D27]'
                  : 'bg-[#F7E6E4] border-[#8A1C17]/50 text-[#5C1410]'
              }`}
            >
              {resultMsg.ok && (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span>{resultMsg.text}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 border border-[#A69270] bg-[#EFE5CE] text-xs font-mono uppercase text-[#1D150E] cursor-pointer"
            >
              Закрыть
            </button>
            <button
              type="submit"
              disabled={sending}
              className="px-4 py-2 border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-60"
            >
              {sending ? 'Отправка…' : 'Отправить в редакцию'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
