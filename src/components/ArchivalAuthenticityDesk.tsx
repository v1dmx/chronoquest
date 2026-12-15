import React, { useState } from 'react';
import { ArrowUpRight, CheckCircle2, RotateCcw, Scale, XCircle } from 'lucide-react';
import { playBrassChime, playErrorTone, playPaperClick } from '../utils/soundFx';
import {
  CaseDescriptionWithDateMarkers,
  CrimsonPinDot,
  VintagePaperclip,
} from './ArchivalDateMarker';

type VerdictKind = 'fact' | 'myth';

interface ArchivalExhibit {
  id: string;
  accessionNo: string;
  epochLabel: string;
  periodLabel: string;
  title: string;
  sourceProvenance: string;
  claim: string;
  expectedVerdict: VerdictKind;
  explanation: string;
  relatedQuestId: string;
}

const ARCHIVAL_EXHIBITS: ArchivalExhibit[] = [
  {
    id: 'exhibit-pheidippides',
    accessionNo: 'АРХ-490-АНТ',
    epochLabel: 'Античность',
    periodLabel: '490 г. до н.э.',
    title: 'Депеша гонца Фидиппида перед Марафоном',
    sourceProvenance: 'Геродот, «История» VI.105–106; ср. Плутарх',
    claim:
      '«Афинский скороход Фидиппид пробежал ровно 42 километра от поля битвы при Марафоне до Афин, воскликнул о победе и упал замертво — именно это описал современник Геродот.»',
    expectedVerdict: 'myth',
    explanation:
      'Историческое смешение: Геродот сообщает, что накануне боя Фидиппид преодолел около 240 км от Афин до Спарты за два дня с просьбой о военной помощи. Легенда о 42-километровом забеге с вестью о победе оформилась лишь столетия спустя у Плутарха и Лукиана.',
    relatedQuestId: 'marathon_athens',
  },
  {
    id: 'exhibit-antikythera',
    accessionNo: 'АРХ-1901-АНТ',
    epochLabel: 'Античность',
    periodLabel: 'II–I вв. до н.э.',
    title: 'Бронзовые зубчатые фрагменты со дна Эгейского моря',
    sourceProvenance: 'Национальный археологический музей, Афины · томография 2005 г.',
    claim:
      '«Среди обломков римского корабля у острова Антикитера скрывался прибор с более чем 30 бронзовыми шестернями, механически вычислявший метонов цикл, сарос и даты Олимпиад.»',
    expectedVerdict: 'fact',
    explanation:
      'Подлинно: микрофокусная рентгеновская томография подтвердила не менее 30 сцепляющихся шестерён с треугольными зубцами, эпициклическую передачу аномалии Луны и коринфские названия месяцев («Апеллей», «Фойникай»).',
    relatedQuestId: 'antikythera',
  },
  {
    id: 'exhibit-kagaz',
    accessionNo: 'АРХ-0751-СРД',
    epochLabel: 'Средневековье',
    periodLabel: '751 г. н.э.',
    title: 'Лист самаркандской тряпичной бумаги «кагаз»',
    sourceProvenance: 'Ас-Саалиби, «Латаиф аль-маариф»; Ибн ан-Надим',
    claim:
      '«Производство прочной бумаги «кагаз» из конопли и льна в Самарканде возникло после сражения на реке Талас при участии пленных китайских ремесленников.»',
    expectedVerdict: 'fact',
    explanation:
      'Подлинно: после битвы при Таласе 751 года технология выделки бумаги распространилась через Согдиану в Багдад, Дамаск и Европу, быстро вытеснив хрупкий египетский папирус и дорогой пергамент.',
    relatedQuestId: 'silkroad',
  },
  {
    id: 'exhibit-algebra',
    accessionNo: 'АРХ-0820-СРД',
    epochLabel: 'Средневековье',
    periodLabel: 'ок. 820 г. н.э.',
    title: 'Трактат аль-Хорезми из багдадского «Дома мудрости»',
    sourceProvenance: '«Аль-китаб аль-мухтасар фи хисаб аль-джабр ва-ль-мукабала»',
    claim:
      '«В сочинении аль-Хорезми «Аль-джабр» линейные и квадратные уравнения уже записывались буквенной символикой с «x», знаком «+» и чертой равенства «=».»',
    expectedVerdict: 'myth',
    explanation:
      'Заблуждение: алгебра IX века была целиком словесной («риторической»). Неизвестную величину называли «вещь» («шай»), квадрат — «мал», а привычные знаки «+», «=» и «x» появились в Европе лишь в XV–XVII веках.',
    relatedQuestId: 'khwarizmi_baghdad',
  },
  {
    id: 'exhibit-pigafetta',
    accessionNo: 'АРХ-1522-НВР',
    epochLabel: 'Новое время',
    periodLabel: '7 сентября 1522 г.',
    title: 'Сверка судового журнала корабля «Виктория»',
    sourceProvenance: 'Дневник Антонио Пигафетты; Каса-де-Контратасьон, Севилья',
    claim:
      '«Вернувшись с запада к островам Кабо-Верде после первого кругосветного плавания, уцелевшие моряки обнаружили, что на берегу уже четверг, хотя по судовому учёту была среда.»',
    expectedVerdict: 'fact',
    explanation:
      'Подлинно: двигаясь непрерывно на запад вслед за Солнцем вокруг всей Земли, экипаж «Виктории» потерял ровно одни сутки относительно европейских календарей — этот случай впервые практически доказал необходимость линии перемены дат.',
    relatedQuestId: 'magellan',
  },
  {
    id: 'exhibit-lorenz',
    accessionNo: 'АРХ-1941-СВР',
    epochLabel: 'Современность',
    periodLabel: 'август 1941 – 1944 гг.',
    title: 'Математическая схема шифратора Lorenz SZ40 («Тунни»)',
    sourceProvenance: 'Архивы Блетчли-Парка · работы Дж. Тилтмана и Б. Татта',
    claim:
      '«Британские криптоаналитики восстановили внутреннее устройство всех 12 роторов немецкого телетайпного шифратора Lorenz SZ40 ещё до того, как в руки союзников попал хотя бы один реальный экземпляр машины.»',
    expectedVerdict: 'fact',
    explanation:
      'Подлинно: использовав ошибку немецкого связиста от 30 августа 1941 года («глубина» длиной ~4000 знаков), Джон Тилтман и Билл Татт вывели логику всех 12 зубчатых колёс задолго до захвата трофейной машины и до создания «Колосса».',
    relatedQuestId: 'bletchley_colossus',
  },
];

interface ArchivalAuthenticityDeskProps {
  soundEnabled: boolean;
  onSelectQuest: (questId: string) => void;
}

export const ArchivalAuthenticityDesk: React.FC<ArchivalAuthenticityDeskProps> = ({
  soundEnabled,
  onSelectQuest,
}) => {
  const [selectedId, setSelectedId] = useState<string>(ARCHIVAL_EXHIBITS[0].id);
  const [answers, setAnswers] = useState<Record<string, VerdictKind>>({});

  const activeExhibit =
    ARCHIVAL_EXHIBITS.find((ex) => ex.id === selectedId) ?? ARCHIVAL_EXHIBITS[0];

  const chosenVerdict = answers[activeExhibit.id];
  const isReviewed = chosenVerdict !== undefined;
  const isCorrect = isReviewed && chosenVerdict === activeExhibit.expectedVerdict;

  const reviewedCount = Object.keys(answers).length;
  const correctCount = ARCHIVAL_EXHIBITS.filter(
    (ex) => answers[ex.id] === ex.expectedVerdict
  ).length;

  const handleChooseVerdict = (verdict: VerdictKind) => {
    setAnswers((prev) => ({ ...prev, [activeExhibit.id]: verdict }));
    if (verdict === activeExhibit.expectedVerdict) {
      playBrassChime(soundEnabled);
    } else {
      playErrorTone(soundEnabled);
    }
  };

  const handleReset = () => {
    playPaperClick(soundEnabled);
    setAnswers({});
  };

  return (
    <section id="expertise">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="archival-paper stacked-document border border-[#A69270] p-6 sm:p-10">
          {/* Editorial Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8 pb-6 border-b-2 border-double border-[#A69270]">
            <div className="max-w-2xl space-y-1.5">
              <p className="text-xs font-mono tracking-wider uppercase text-[#8A1C17]">
                Раздел IV · Музейная экспертиза первоисточников
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1D150E] [text-wrap:balance]">
                Проверьте, где в документах факт, а где поздний миф
              </h2>
              <p className="text-sm sm:text-base text-[#362B20] leading-relaxed">
                Изучите музейное утверждение и вынесите вердикт по первоисточникам: подлинное
                свидетельство эпохи или распространённое заблуждение.
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <div className="text-left sm:text-right">
                <div className="text-xs font-mono uppercase text-[#5C4D3B]">
                  Проверено экспонатов
                </div>
                <div className="font-mono text-xl font-bold text-[#1D150E] tabular-nums">
                  {reviewedCount} / {ARCHIVAL_EXHIBITS.length}
                  {reviewedCount > 0 && (
                    <span className="text-sm font-normal text-[#4A3D2F] ml-2">
                      · Верно: {correctCount}
                    </span>
                  )}
                </div>
              </div>
              {reviewedCount > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#A69270] bg-[#EFE5CE] text-xs font-mono text-[#1D150E] hover:border-[#8A1C17] hover:text-[#8A1C17] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Сбросить</span>
                </button>
              )}
            </div>
          </div>

          {/* Two-Column Forensic Workbench: Specimen List + Active Accession Card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Specimen Index */}
            <div
              className="lg:col-span-5 space-y-2"
              role="tablist"
              aria-label="Список экспонатов для архивной экспертизы"
            >
              {ARCHIVAL_EXHIBITS.map((ex, idx) => {
                const isSelected = ex.id === activeExhibit.id;
                const answer = answers[ex.id];
                const solvedOk = answer !== undefined && answer === ex.expectedVerdict;
                const solvedErr = answer !== undefined && answer !== ex.expectedVerdict;

                return (
                  <button
                    key={ex.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      playPaperClick(soundEnabled);
                      setSelectedId(ex.id);
                    }}
                    className={`w-full text-left px-4 py-3 border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#F8F2E4] border-[#8A1C17] shadow-sm'
                        : 'bg-[#EFE5CE]/75 border-[#B9A788] hover:border-[#8A1C17]/75 hover:bg-[#F4ECDA]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#4A3D2F]">
                      <span className="tabular-nums font-bold text-[#8A1C17]">
                        {String(idx + 1).padStart(2, '0')} · {ex.epochLabel}
                      </span>
                      <span className="tabular-nums truncate">
                        {solvedOk ? (
                          <span className="inline-flex items-center gap-1 font-bold text-[#1C5436]">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Верно</span>
                          </span>
                        ) : solvedErr ? (
                          <span className="inline-flex items-center gap-1 font-bold text-[#8A1C17]">
                            <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Сверено</span>
                          </span>
                        ) : (
                          <span>{ex.periodLabel}</span>
                        )}
                      </span>
                    </div>
                    <div className="font-display text-base font-bold text-[#1D150E] leading-snug mt-1">
                      {ex.title}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Active Museum Accession Card */}
            <div className="lg:col-span-7">
              <article
                key={activeExhibit.id}
                role="tabpanel"
                className="dossier-sheet relative border border-[#A69270] p-6 sm:p-8 space-y-6"
              >
                <VintagePaperclip className="absolute -top-3.5 right-6 z-20 rotate-[5deg]" />

                <div className="space-y-1.5 pb-4 border-b border-[#B9A788]">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs font-mono text-[#4A3D2F] tabular-nums">
                    <span className="font-bold text-[#8A1C17]">{activeExhibit.accessionNo}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeExhibit.epochLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-bold text-[#1D150E]">
                      <CrimsonPinDot size="xs" />
                      <span>{activeExhibit.periodLabel}</span>
                    </span>
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#1D150E] leading-snug">
                    {activeExhibit.title}
                  </h3>
                </div>

                {/* Museum Accession Metadata Definition List */}
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs border-b border-[#D2C3A8] pb-4">
                  <div>
                    <dt className="font-mono uppercase tracking-wider text-[#5C4D3B]">
                      Первоисточник и хранение
                    </dt>
                    <dd className="mt-1 text-sm text-[#1D150E] font-medium leading-snug">
                      <CaseDescriptionWithDateMarkers text={activeExhibit.sourceProvenance} />
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono uppercase tracking-wider text-[#5C4D3B]">
                      Статус экспертизы
                    </dt>
                    <dd className="mt-1 text-sm text-[#1D150E] font-medium flex items-center gap-1.5">
                      <Scale className="w-4 h-4 text-[#8A1C17] shrink-0" aria-hidden="true" />
                      <span>
                        {isReviewed
                          ? activeExhibit.expectedVerdict === 'fact'
                            ? 'Установлено: подлинный факт'
                            : 'Установлено: исторический миф'
                          : 'Требуется ваше заключение'}
                      </span>
                    </dd>
                  </div>
                </dl>

                {/* Pull-Quote Claim Under Examination */}
                <blockquote className="py-4 border-y border-dashed border-[#A69270] font-serif text-lg sm:text-xl italic text-[#1D150E] leading-relaxed">
                  <CaseDescriptionWithDateMarkers text={activeExhibit.claim} />
                </blockquote>

                {/* Verdict Controls */}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleChooseVerdict('fact')}
                    className={`min-h-[44px] px-4 py-2.5 border text-xs font-mono uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-2 ${
                      chosenVerdict === 'fact'
                        ? activeExhibit.expectedVerdict === 'fact'
                          ? 'bg-[#1C5436] border-[#143D27] text-[#FBF6EA] font-bold'
                          : 'bg-[#8A1C17] border-[#5E110E] text-[#FBF6EA] font-bold'
                        : 'bg-[#F2E9D6] border-[#A69270] text-[#1D150E] hover:border-[#1C5436] hover:text-[#1C5436]'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Подлинный факт</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleChooseVerdict('myth')}
                    className={`min-h-[44px] px-4 py-2.5 border text-xs font-mono uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-2 ${
                      chosenVerdict === 'myth'
                        ? activeExhibit.expectedVerdict === 'myth'
                          ? 'bg-[#1C5436] border-[#143D27] text-[#FBF6EA] font-bold'
                          : 'bg-[#8A1C17] border-[#5E110E] text-[#FBF6EA] font-bold'
                        : 'bg-[#F2E9D6] border-[#A69270] text-[#1D150E] hover:border-[#8A1C17] hover:text-[#8A1C17]'
                    }`}
                  >
                    <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Исторический миф</span>
                  </button>
                </div>

                {/* Revealed Archival Conclusion */}
                {isReviewed && (
                  <div
                    className={`p-4 border space-y-3 ${
                      isCorrect
                        ? 'bg-[#E4EDE4] border-[#1C5436]/55 text-[#143D27]'
                        : 'bg-[#F7E6E4] border-[#8A1C17]/55 text-[#5C1410]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="ink-stamp px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider select-none">
                        {isCorrect ? 'ЗАКЛЮЧЕНИЕ ВЕРНО' : 'ПОПРАВКА АРХИВА'}
                      </span>
                      <span className="text-xs font-mono font-bold uppercase">
                        {activeExhibit.expectedVerdict === 'fact'
                          ? 'Вердикт: Подлинный факт'
                          : 'Вердикт: Миф / заблуждение'}
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed text-[#1D150E]">
                      <CaseDescriptionWithDateMarkers text={activeExhibit.explanation} />
                    </p>

                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          playPaperClick(soundEnabled);
                          onSelectQuest(activeExhibit.relatedQuestId);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#1D150E] bg-[#1D150E] hover:bg-[#3A2E23] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                      >
                        <span>Открыть связанное дело</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </article>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
