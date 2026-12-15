import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  GitBranch,
  Layers,
  LogOut,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import type { AuthoredScenarioRecord, PlayerProfile } from '../../types/umlDomain';
import { archiveSyncClient } from '../../services/archiveSyncClient';
import { playBrassChime, playErrorTone, playPaperClick } from '../../utils/soundFx';

interface HistorianDepartmentProps {
  playerProfile: PlayerProfile;
  soundEnabled: boolean;
  onProfileUpdated: (nextProfile: PlayerProfile) => void;
}

type HistorianTab = 'builder' | 'my_scenarios';

const EPOCH_LABELS: Record<
  'antiquity' | 'medieval' | 'age_of_discovery' | 'twentieth_century',
  string
> = {
  antiquity: 'Античность',
  medieval: 'Средневековье',
  age_of_discovery: 'Великие открытия',
  twentieth_century: 'XX век',
};

export const HistorianDepartment: React.FC<HistorianDepartmentProps> = ({
  playerProfile,
  soundEnabled,
  onProfileUpdated,
}) => {
  const [subTab, setSubTab] = useState<HistorianTab>('builder');
  const [authoredList, setAuthoredList] = useState<AuthoredScenarioRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const [formTitle, setFormTitle] = useState('');
  const [formEpoch, setFormEpoch] = useState<
    'antiquity' | 'medieval' | 'age_of_discovery' | 'twentieth_century'
  >('medieval');
  const [formDateSpan, setFormDateSpan] = useState('');
  const [formCoords, setFormCoords] = useState('');
  const [formRegion, setFormRegion] = useState('');
  const [formSummary, setFormSummary] = useState('');
  const [formMyth, setFormMyth] = useState('');
  const [formProvenance, setFormProvenance] = useState('');
  const [formEventText, setFormEventText] = useState('');
  const [formPromptQuestion, setFormPromptQuestion] = useState('');
  const [formChoiceA, setFormChoiceA] = useState('');
  const [formChoiceB, setFormChoiceB] = useState('');
  const [formOptimalChoice, setFormOptimalChoice] = useState<'A' | 'B'>('A');
  const [formRealOutcome, setFormRealOutcome] = useState('');
  const [authorFeedback, setAuthorFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );

  const loadScenarios = useCallback(async () => {
    setLoading(true);
    try {
      const list = await archiveSyncClient.fetchAuthoredScenarios();
      setAuthoredList(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadScenarios();
    });
    return () => {
      active = false;
    };
  }, [loadScenarios]);

  const liveChecks = {
    hasProvenance: formProvenance.trim().length >= 10 && /[a-zA-Zа-яА-ЯёЁ]/.test(formProvenance),
    hasDating: /\d/.test(formDateSpan) && formDateSpan.trim().length >= 3,
    hasCoordinates: /\d/.test(formCoords) && formCoords.trim().length >= 4,
    hasChoices:
      formChoiceA.trim().length >= 3 &&
      formChoiceB.trim().length >= 3 &&
      formEventText.trim().length >= 8,
  };

  const handlePublishScenario = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthorFeedback(null);

    if (!formTitle.trim() || !formDateSpan.trim() || !formCoords.trim() || !formProvenance.trim()) {
      playErrorTone(soundEnabled);
      setAuthorFeedback({
        ok: false,
        message:
          'Заполните обязательные поля: название, датировку с датой, координаты и первоисточник.',
      });
      return;
    }

    setPublishing(true);
    try {
      const res = await archiveSyncClient.publishAuthoredScenario({
        title: formTitle.trim(),
        epochId: formEpoch,
        epochLabel: EPOCH_LABELS[formEpoch],
        dateSpan: formDateSpan.trim(),
        coordinates: formCoords.trim(),
        region: formRegion.trim() || 'Архивный регион',
        summary: formSummary.trim() || formEventText.trim(),
        historicalMyth:
          formMyth.trim() || 'Распространённое заблуждение нуждается в проверке по источникам.',
        sourceProvenance: formProvenance.trim(),
        authorName: playerProfile.name,
        nodes: [
          {
            nodeId: `node-${Date.now()}`,
            questId: 'authored-draft',
            stepIndex: 1,
            locationLabel: formRegion.trim() || 'Историческая локация',
            dateLabel: formDateSpan.trim(),
            eventText: formEventText.trim(),
            promptQuestion:
              formPromptQuestion.trim() || 'Какое решение подтверждается первоисточниками?',
            choices: [
              {
                choiceId: 'opt-a',
                label: formChoiceA.trim(),
                hintNote: 'Сверьте этот вывод с архивным документом.',
                isOptimal: formOptimalChoice === 'A',
                xpReward: formOptimalChoice === 'A' ? 25 : 10,
                reputationDelta: formOptimalChoice === 'A' ? 5 : -2,
                nextNodeId: null,
                outcomeNarrative:
                  formRealOutcome.trim() || 'Решение сопоставлено с первоисточниками архива.',
              },
              {
                choiceId: 'opt-b',
                label: formChoiceB.trim(),
                hintNote: 'Обратитесь к материальному свидетельству.',
                isOptimal: formOptimalChoice === 'B',
                xpReward: formOptimalChoice === 'B' ? 25 : 10,
                reputationDelta: formOptimalChoice === 'B' ? 5 : -2,
                nextNodeId: null,
                outcomeNarrative:
                  formRealOutcome.trim() || 'Решение сопоставлено с первоисточниками архива.',
              },
            ],
            factCard: {
              eventDate: formDateSpan.trim(),
              realOutcome: formRealOutcome.trim() || formEventText.trim(),
              mapUrl: '/archive-media/ptolemy_map_1482.jpg',
              imageUrl: '/archive-media/oxy_papyrus.jpg',
              sourceProvenance: formProvenance.trim(),
            },
          },
        ],
      });

      if (!res.ok) {
        playErrorTone(soundEnabled);
        setAuthorFeedback({ ok: false, message: res.verification.message });
        return;
      }

      playBrassChime(soundEnabled);
      setAuthorFeedback({ ok: true, message: res.verification.message });
      setFormTitle('');
      setFormDateSpan('');
      setFormCoords('');
      setFormRegion('');
      setFormSummary('');
      setFormMyth('');
      setFormProvenance('');
      setFormEventText('');
      setFormPromptQuestion('');
      setFormChoiceA('');
      setFormChoiceB('');
      setFormRealOutcome('');
      await loadScenarios();
    } finally {
      setPublishing(false);
    }
  };

  const handleLogout = async () => {
    playPaperClick(soundEnabled);
    const next = await archiveSyncClient.logout();
    onProfileUpdated(next);
  };

  return (
    <div className="space-y-6">
      {/* Historian Identity Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-dashed border-[#A69270]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-1.5 border border-[#8C7148] bg-[#EFE5CE] font-mono text-xs text-[#1D150E] inline-flex items-center gap-2">
            <GitBranch className="w-3.5 h-3.5 text-[#8A1C17]" aria-hidden="true" />
            <span>
              Отдел историка · <strong>{playerProfile.name}</strong>
            </span>
          </div>
          {playerProfile.archiveIdCode && (
            <div className="px-3 py-1.5 border border-[#8C7148] bg-[#FBF6EA] font-mono text-xs text-[#8A1C17] font-bold">
              ID: {playerProfile.archiveIdCode}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#A69270] bg-[#EFE5CE] hover:bg-[#E7D9BC] text-xs font-mono uppercase text-[#1D150E] cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Выйти</span>
        </button>
      </div>

      {/* Sub-Tabs inside Historian Department */}
      <div
        className="flex flex-wrap gap-1.5 p-1 bg-[#EAE0C8] border border-[#A69270] w-fit max-w-full"
        role="tablist"
        aria-label="Подразделы отдела историка"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'builder'}
          onClick={() => {
            playPaperClick(soundEnabled);
            setSubTab('builder');
          }}
          className={`min-h-[44px] px-4 py-2 text-xs font-mono uppercase tracking-wider cursor-pointer ${
            subTab === 'builder'
              ? 'bg-[#8A1C17] text-[#FBF6EA] font-bold'
              : 'bg-[#F7F0E0] text-[#1D150E] hover:bg-[#EFE5CE]'
          }`}
        >
          Конструктор сценариев
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'my_scenarios'}
          onClick={() => {
            playPaperClick(soundEnabled);
            setSubTab('my_scenarios');
          }}
          className={`min-h-[44px] px-4 py-2 text-xs font-mono uppercase tracking-wider cursor-pointer ${
            subTab === 'my_scenarios'
              ? 'bg-[#8A1C17] text-[#FBF6EA] font-bold'
              : 'bg-[#F7F0E0] text-[#1D150E] hover:bg-[#EFE5CE]'
          }`}
        >
          Архив сценариев ({authoredList.length})
        </button>
      </div>

      {/* SUB-TAB 1: Authoring Form + Completeness Checklist */}
      {subTab === 'builder' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handlePublishScenario}
            className="lg:col-span-8 p-5 border border-[#B9A788] bg-[#F2E9D6] space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">
                  Название расследования *
                </span>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Например: Новгородская берестяная грамота № 202"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">Эпоха</span>
                <select
                  value={formEpoch}
                  onChange={(e) =>
                    setFormEpoch(
                      e.target.value as
                        'antiquity' | 'medieval' | 'age_of_discovery' | 'twentieth_century'
                    )
                  }
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                >
                  <option value="antiquity">Античность</option>
                  <option value="medieval">Средневековье</option>
                  <option value="age_of_discovery">Великие открытия</option>
                  <option value="twentieth_century">XX век</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">
                  Датировка (с годом) *
                </span>
                <input
                  type="text"
                  value={formDateSpan}
                  onChange={(e) => setFormDateSpan(e.target.value)}
                  placeholder="1240–1260 гг."
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">Координаты *</span>
                <input
                  type="text"
                  value={formCoords}
                  onChange={(e) => setFormCoords(e.target.value)}
                  placeholder="58.52° N, 31.27° E"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">Регион</span>
                <input
                  type="text"
                  value={formRegion}
                  onChange={(e) => setFormRegion(e.target.value)}
                  placeholder="Великий Новгород"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                />
              </label>

              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">
                  Архивный первоисточник (от 10 символов) *
                </span>
                <input
                  type="text"
                  value={formProvenance}
                  onChange={(e) => setFormProvenance(e.target.value)}
                  placeholder="ГИМ, Неревский раскоп, Грамота № 202"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                />
              </label>

              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">
                  Текст сюжетной сцены *
                </span>
                <textarea
                  rows={2}
                  value={formEventText}
                  onChange={(e) => setFormEventText(e.target.value)}
                  placeholder="Опишите историческую ситуацию и документ…"
                  className="w-full px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                />
              </label>

              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">Вопрос к ученику</span>
                <input
                  type="text"
                  value={formPromptQuestion}
                  onChange={(e) => setFormPromptQuestion(e.target.value)}
                  placeholder="Что подтверждает найденный документ?"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">Вариант А *</span>
                <input
                  type="text"
                  value={formChoiceA}
                  onChange={(e) => setFormChoiceA(e.target.value)}
                  placeholder="Первый вариант ответа"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">Вариант Б *</span>
                <input
                  type="text"
                  value={formChoiceB}
                  onChange={(e) => setFormChoiceB(e.target.value)}
                  placeholder="Второй вариант ответа"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                />
              </label>

              <div className="sm:col-span-2 flex flex-wrap items-center gap-4 text-xs font-mono text-[#1D150E] py-1">
                <span>Верный вариант:</span>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="historian-optimal"
                    checked={formOptimalChoice === 'A'}
                    onChange={() => setFormOptimalChoice('A')}
                  />
                  <span>Вариант А</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="historian-optimal"
                    checked={formOptimalChoice === 'B'}
                    onChange={() => setFormOptimalChoice('B')}
                  />
                  <span>Вариант Б</span>
                </label>
              </div>

              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">
                  Реальный исторический исход
                </span>
                <input
                  type="text"
                  value={formRealOutcome}
                  onChange={(e) => setFormRealOutcome(e.target.value)}
                  placeholder="Краткое подкрепление вывода по первоисточникам…"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                />
              </label>
            </div>

            {authorFeedback && (
              <div
                className={`p-3 border text-xs flex items-start gap-2 ${
                  authorFeedback.ok
                    ? 'bg-[#E4EDE4] border-[#1C5436]/55 text-[#143D27]'
                    : 'bg-[#F7E6E4] border-[#8A1C17]/55 text-[#5C1410]'
                }`}
              >
                {authorFeedback.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span>{authorFeedback.message}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={publishing}
              className="w-full min-h-[44px] py-2.5 px-4 border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Отправить сценарий на проверку</span>
            </button>
          </form>

          <div className="lg:col-span-4 p-5 border border-[#B9A788] bg-[#EFE5CE] space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono uppercase font-bold text-[#8A1C17]">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Контроль полноты</span>
            </div>
            <ul className="space-y-2 text-xs font-mono">
              <li className="flex justify-between gap-2">
                <span>Первоисточник</span>
                <span
                  className={
                    liveChecks.hasProvenance ? 'text-[#1C5436] font-bold' : 'text-[#5C4D3B]'
                  }
                >
                  {liveChecks.hasProvenance ? 'ГОТОВО' : 'Ожидается'}
                </span>
              </li>
              <li className="flex justify-between gap-2">
                <span>Датировка</span>
                <span
                  className={liveChecks.hasDating ? 'text-[#1C5436] font-bold' : 'text-[#5C4D3B]'}
                >
                  {liveChecks.hasDating ? 'ГОТОВО' : 'Ожидается'}
                </span>
              </li>
              <li className="flex justify-between gap-2">
                <span>Координаты</span>
                <span
                  className={
                    liveChecks.hasCoordinates ? 'text-[#1C5436] font-bold' : 'text-[#5C4D3B]'
                  }
                >
                  {liveChecks.hasCoordinates ? 'ГОТОВО' : 'Ожидается'}
                </span>
              </li>
              <li className="flex justify-between gap-2">
                <span>Сцена и варианты</span>
                <span
                  className={liveChecks.hasChoices ? 'text-[#1C5436] font-bold' : 'text-[#5C4D3B]'}
                >
                  {liveChecks.hasChoices ? 'ГОТОВО' : 'Ожидается'}
                </span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: Authored Scenarios Status */}
      {subTab === 'my_scenarios' && (
        <div className="space-y-3">
          {loading && authoredList.length === 0 ? (
            <p className="text-xs font-mono text-[#5C4D3B]">Загрузка сценариев…</p>
          ) : authoredList.length === 0 ? (
            <p className="text-xs text-[#4A3D2F]">Сценариев пока нет.</p>
          ) : (
            authoredList.map((sc) => (
              <div key={sc.id} className="p-4 border border-[#A69270] bg-[#FBF6EA] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 font-display text-lg font-bold text-[#1D150E]">
                    <Layers className="w-4 h-4 text-[#8A1C17] shrink-0" aria-hidden="true" />
                    <span>{sc.title}</span>
                  </div>
                  <span
                    className={`px-2.5 py-1 border text-[11px] font-mono uppercase font-bold ${
                      sc.moderationStatus === 'approved'
                        ? 'border-[#1C5436] bg-[#E4EDE4] text-[#143D27]'
                        : sc.moderationStatus === 'rejected'
                          ? 'border-[#8A1C17] bg-[#F7E6E4] text-[#5C1410]'
                          : 'border-[#8A6220] bg-[#F5ECD5] text-[#6B4A14]'
                    }`}
                  >
                    {sc.moderationStatus === 'approved'
                      ? 'Одобрен'
                      : sc.moderationStatus === 'rejected'
                        ? 'Отклонён'
                        : 'На модерации'}
                  </span>
                </div>
                <div className="text-xs font-mono text-[#5C4D3B]">
                  {sc.epochLabel} · {sc.dateSpan} · {sc.coordinates} · Автор: {sc.authorName}
                </div>
                {sc.moderatorNote && (
                  <div className="p-2 border border-[#C4B08D] bg-[#EFE5CE] text-xs font-mono text-[#1D150E]">
                    Комментарий рецензента: {sc.moderatorNote}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
