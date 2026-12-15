import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Feather,
  Flag,
  FolderOpen,
  Link2,
  MapPin,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { QuestCase } from '../data/quests';
import { FACT_LETTERS, QuestSessionController } from '../hooks/useQuestSessions';
import { applyDynamicInkBlots } from '../utils/inkBlots';
import type { PlayerProfile } from '../types/umlDomain';
import { VintageMapStage } from './VintageMapStage';
import {
  CaseDescriptionWithDateMarkers,
  CrimsonPinDot,
  VintagePaperclip,
} from './ArchivalDateMarker';
import { MarginStickyNote } from './MarginStickyNote';
import { InteractiveWaxSeal } from './InteractiveWaxSeal';
import { HistoricalBriefSection } from './HistoricalBriefSection';
import { CaseArchivalMediaPanel } from './CaseArchivalMediaPanel';
import { SceneQuestStage } from './SceneQuestStage';

interface QuestWorkbenchProps {
  activeQuest: QuestCase;
  caseOpenNonce?: number;
  controller: QuestSessionController;
  soundEnabled: boolean;
  playerProfile?: PlayerProfile;
  onProfileUpdated?: (nextProfile: PlayerProfile) => void;
  inOpenedFolder?: boolean;
  onRequestExpandFolder?: () => void;
  onReportFactError?: (questId: string, questTitle: string) => void;
}

export const QuestWorkbench: React.FC<QuestWorkbenchProps> = ({
  activeQuest,
  caseOpenNonce = 0,
  controller,
  soundEnabled,
  playerProfile,
  onProfileUpdated,
  inOpenedFolder = false,
  onRequestExpandFolder,
  onReportFactError,
}) => {
  const [isEventHovered, setIsEventHovered] = useState(false);
  const activeDossierRef = useRef<HTMLDivElement>(null);

  const {
    session,
    factsAllSolved,
    isCurrentStageSolved,
    isVerifying,
    stageNumber,
    showStickyNote,
    marginHint,
    setStage,
    handleSelectMapNode,
    handlePickFact,
    handlePickCause,
    handleVerifyFactLinks,
    handleMoveMilestone,
    handleVerifyTimeline,
    handleResetQuest,
    requestManualHint,
    dismissHint,
  } = controller;

  useEffect(() => {
    applyDynamicInkBlots(activeDossierRef.current);
  }, [activeQuest.id, caseOpenNonce]);

  const onResetClick = () => {
    applyDynamicInkBlots(activeDossierRef.current);
    handleResetQuest();
  };

  const solvedCluesCount =
    (session.mapSolved ? 1 : 0) + session.verifiedFactIds.length + (session.timelineSolved ? 1 : 0);

  const progressWidthClass =
    solvedCluesCount === 0
      ? 'w-0'
      : solvedCluesCount === 1
        ? 'w-1/5'
        : solvedCluesCount === 2
          ? 'w-2/5'
          : solvedCluesCount === 3
            ? 'w-3/5'
            : solvedCluesCount === 4
              ? 'w-4/5'
              : 'w-full';

  return (
    <div className="space-y-6">
      <div
        className={
          inOpenedFolder
            ? 'space-y-6'
            : 'grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start'
        }
      >
        {/* LEFT / PRIMARY ZONE: Interactive Field Dossier */}
        <div className={inOpenedFolder ? 'w-full' : 'lg:col-span-7 flex justify-center'}>
          <div
            className={`w-full ${
              inOpenedFolder ? 'max-w-none' : 'max-w-[560px]'
            } p-2 sm:p-3 bg-[#E3D5BA] border-2 border-[#A69270]`}
          >
            <div
              ref={activeDossierRef}
              className="dossier-sheet stacked-document relative border border-[#9E8B6B]"
            >
              <VintagePaperclip className="absolute -top-3.5 right-24 z-20 rotate-[4deg]" />

              {/* Official Document Folio Header */}
              <div className="px-4 py-3.5 bg-[#EFE5CE] border-b border-[#A69270] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-[#8A1C17] uppercase tracking-wider font-bold truncate">
                    {activeQuest.caseNumber} · {activeQuest.epochLabel}
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#1D150E] leading-tight truncate">
                    {activeQuest.title}
                  </h3>
                </div>
                <div className="text-right shrink-0 border border-[#A69270] bg-[#F7F0E0] px-2.5 py-1">
                  <div className="text-[10px] font-mono uppercase text-[#5C4D3B]">Лист</div>
                  <div className="text-xs font-mono font-bold text-[#1D150E] tabular-nums">
                    {stageNumber} / 4
                  </div>
                </div>
              </div>

              {/* Transparent XP Rule Strip */}
              <div className="px-4 py-1.5 bg-[#F2E9D6] border-b border-[#B9A788] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#4A3D2F]">
                <span>Начисление XP: 1-я попытка 100% · 2-я 70% · 3-я+ 40%</span>
                {session.lastXpToast && (
                  <strong className="text-[#1C5436] tabular-nums">{session.lastXpToast}</strong>
                )}
              </div>

              {/* 4-Sheet Navigation Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-[#A69270] bg-[#EAE0C8]">
                <button
                  type="button"
                  onClick={() => setStage('map')}
                  className={`px-2 py-2.5 text-xs font-mono uppercase tracking-tight flex items-center justify-center gap-1.5 border-r border-b sm:border-b-0 border-[#B9A788] transition-colors cursor-pointer whitespace-nowrap ${
                    session.stage === 'map'
                      ? 'bg-[#F7F0E0] text-[#8A1C17] font-bold'
                      : 'text-[#4A3D2F] hover:text-[#1D150E]'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>I. Карта</span>
                  {session.mapSolved && (
                    <CheckCircle2
                      className="w-3.5 h-3.5 text-[#1C5436] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setStage('facts')}
                  className={`px-2 py-2.5 text-xs font-mono uppercase tracking-tight flex items-center justify-center gap-1.5 sm:border-r border-b sm:border-b-0 border-[#B9A788] transition-colors cursor-pointer whitespace-nowrap ${
                    session.stage === 'facts'
                      ? 'bg-[#F7F0E0] text-[#8A1C17] font-bold'
                      : 'text-[#4A3D2F] hover:text-[#1D150E]'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>II. Факты</span>
                  {factsAllSolved && (
                    <CheckCircle2
                      className="w-3.5 h-3.5 text-[#1C5436] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setStage('timeline')}
                  className={`px-2 py-2.5 text-xs font-mono uppercase tracking-tight flex items-center justify-center gap-1.5 border-r border-[#B9A788] transition-colors cursor-pointer whitespace-nowrap ${
                    session.stage === 'timeline'
                      ? 'bg-[#F7F0E0] text-[#8A1C17] font-bold'
                      : 'text-[#4A3D2F] hover:text-[#1D150E]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>III. Линия</span>
                  {session.timelineSolved && (
                    <CheckCircle2
                      className="w-3.5 h-3.5 text-[#1C5436] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setStage('scenes')}
                  className={`px-2 py-2.5 text-xs font-mono uppercase tracking-tight flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    session.stage === 'scenes'
                      ? 'bg-[#F7F0E0] text-[#8A1C17] font-bold'
                      : 'text-[#4A3D2F] hover:text-[#1D150E]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>IV. Сцена</span>
                </button>
              </div>

              {/* ACTIVE DOCUMENT SHEET BODY */}
              <div className="p-4 sm:p-5 space-y-4">
                {/* STAGE 1: REAL ANTIQUE MAP */}
                {session.stage === 'map' && (
                  <div className="space-y-4">
                    <div
                      onMouseEnter={() => setIsEventHovered(true)}
                      onMouseLeave={() => setIsEventHovered(false)}
                      onFocus={() => setIsEventHovered(true)}
                      onBlur={() => setIsEventHovered(false)}
                      tabIndex={0}
                      className={`p-3.5 border transition-colors space-y-1.5 cursor-default focus-visible:outline-2 focus-visible:outline-[#8A1C17] ${
                        isEventHovered
                          ? 'border-[#8A1C17] bg-[#EFE5CE]'
                          : 'border-[#B9A788] bg-[#EFE5CE]/65 hover:border-[#8A1C17]/75'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-[11px] font-mono uppercase tracking-wider text-[#8A1C17] font-bold">
                          {activeQuest.mapStage.clueTitle}
                        </div>
                        <span className="text-[10px] font-mono text-[#5C4D3B]">
                          {isEventHovered
                            ? 'Нити связей на карте активны'
                            : 'Наведите на описание для связи локаций'}
                        </span>
                      </div>
                      <p className="text-sm text-[#1D150E] leading-relaxed">
                        <CaseDescriptionWithDateMarkers text={activeQuest.mapStage.clueText} />
                      </p>
                    </div>

                    <VintageMapStage
                      mapRegion={activeQuest.mapStage.mapRegion}
                      mapImage={activeQuest.mapStage.mapImage}
                      nodes={activeQuest.mapStage.nodes}
                      selectedNodeId={session.selectedMapNode}
                      selectionCorrect={session.mapSelectionCorrect}
                      isSolved={session.mapSolved}
                      mapFeedback={session.mapFeedback}
                      sourceTitle={session.mapSourceTitle || activeQuest.sourceTitle}
                      sourceUrl={session.mapSourceUrl || activeQuest.sourceUrl}
                      isVerifying={isVerifying}
                      highlightThreads={isEventHovered}
                      onSelectNode={handleSelectMapNode}
                    />

                    {session.mapSolved && (
                      <div className="p-3.5 bg-[#E4EDE4] border border-[#1C5436]/50 text-[#143D27] space-y-3">
                        <p className="text-xs sm:text-sm leading-relaxed">
                          <CaseDescriptionWithDateMarkers
                            text={session.mapFeedback || 'Координаты подтверждены сервером архива.'}
                          />
                        </p>
                        <button
                          type="button"
                          onClick={() => setStage('facts')}
                          className="w-full py-2.5 px-4 bg-[#1C5436] hover:bg-[#144029] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <span>Перейти к листу II: Факты</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* STAGE 2: FACT & CAUSE MATCHING */}
                {session.stage === 'facts' && (
                  <div className="space-y-4">
                    <p className="text-sm text-[#1D150E] leading-relaxed">
                      <CaseDescriptionWithDateMarkers text={activeQuest.factStage.instruction} />
                    </p>

                    <div className="text-xs font-mono text-[#4A3D2F] bg-[#EFE5CE] px-3 py-2 border border-[#B9A788]">
                      1) Выберите событие [А/Б/В] · 2) Нажмите подходящую причину ниже.
                    </div>

                    <div className="space-y-2">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-[#5C4D3B]">
                        Опись зафиксированных событий
                      </div>
                      {activeQuest.factStage.facts.map((fact, idx) => {
                        const letter = FACT_LETTERS[idx] ?? String(idx + 1);
                        const isSelected = session.activeFactId === fact.id;
                        const isVerified = session.verifiedFactIds.includes(fact.id);
                        const linkedCauseId = session.factLinks[fact.id];
                        const linkedCauseIdx = activeQuest.factStage.causes.findIndex(
                          (c) => c.id === linkedCauseId
                        );

                        return (
                          <button
                            key={fact.id}
                            type="button"
                            onClick={() => handlePickFact(fact.id)}
                            className={`w-full text-left p-3 border transition-colors cursor-pointer ${
                              isVerified
                                ? 'bg-[#E4EDE4] border-[#1C5436]/55 text-[#143D27]'
                                : isSelected
                                  ? 'bg-[#FBF6EA] border-[#8A1C17] ring-1 ring-[#8A1C17]'
                                  : 'bg-[#F2E9D6] border-[#B9A788] hover:border-[#8A1C17]/70'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs font-mono">
                              <span className="inline-flex items-center gap-1.5 font-bold text-[#8A1C17] tabular-nums">
                                <CrimsonPinDot size="sm" />
                                <span>
                                  [{letter}] · {fact.dateLabel}
                                </span>
                              </span>
                              {isVerified ? (
                                <span className="inline-flex items-center gap-1 font-bold text-[#1C5436]">
                                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>ПОДТВЕРЖДЕНО</span>
                                </span>
                              ) : linkedCauseIdx >= 0 ? (
                                <span className="font-bold text-[#1D150E]">
                                  Связь → Причина {linkedCauseIdx + 1}
                                </span>
                              ) : (
                                <span className="text-[#5C4D3B]">
                                  {isSelected ? 'ВЫБРАНО' : 'НЕ СВЯЗАНО'}
                                </span>
                              )}
                            </div>
                            <div className="text-sm font-bold mt-1 text-[#1D150E]">
                              <CaseDescriptionWithDateMarkers
                                text={fact.title}
                                focusableTerms={false}
                              />
                            </div>
                            <div className="text-xs text-[#4A3D2F] mt-0.5 italic">
                              {fact.location}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-[#5C4D3B]">
                        Установленные причины и следствия
                      </div>
                      {activeQuest.factStage.causes.map((cause, idx) => {
                        const linkedFactId = Object.keys(session.factLinks).find(
                          (fid) => session.factLinks[fid] === cause.id
                        );
                        const linkedFactIdx = activeQuest.factStage.facts.findIndex(
                          (f) => f.id === linkedFactId
                        );
                        const isVerified =
                          !!linkedFactId && session.verifiedFactIds.includes(linkedFactId);

                        return (
                          <button
                            key={cause.id}
                            type="button"
                            onClick={() => handlePickCause(cause.id)}
                            disabled={isVerified}
                            className={`w-full text-left p-3 border transition-colors ${
                              isVerified
                                ? 'bg-[#E4EDE4] border-[#1C5436]/55 text-[#143D27] cursor-default'
                                : linkedFactIdx >= 0
                                  ? 'bg-[#EAE0C8] border-[#8A1C17]/75 cursor-pointer'
                                  : 'bg-[#F2E9D6] border-[#B9A788] hover:border-[#8A1C17]/70 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs font-mono">
                              <span className="font-bold text-[#4A3D2F]">Причина № {idx + 1}</span>
                              {linkedFactIdx >= 0 && (
                                <span
                                  className={`font-bold ${
                                    isVerified ? 'text-[#1C5436]' : 'text-[#8A1C17]'
                                  }`}
                                >
                                  Связано с [{FACT_LETTERS[linkedFactIdx]}]
                                </span>
                              )}
                            </div>
                            <div className="text-sm font-bold mt-1 text-[#1D150E]">
                              <CaseDescriptionWithDateMarkers
                                text={cause.label}
                                focusableTerms={false}
                              />
                            </div>
                            <p className="text-xs text-[#4A3D2F] mt-0.5 leading-relaxed">
                              <CaseDescriptionWithDateMarkers
                                text={cause.detail}
                                focusableTerms={false}
                              />
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    {session.factFeedback && (
                      <div
                        className={`p-3 border text-xs leading-relaxed space-y-2 ${
                          session.factFeedbackType === 'success'
                            ? 'bg-[#E4EDE4] border-[#1C5436]/50 text-[#143D27]'
                            : 'bg-[#F7E6E4] border-[#8A1C17]/50 text-[#5C1410]'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {session.factFeedbackType === 'success' ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                          ) : (
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                          )}
                          <span>{session.factFeedback}</span>
                        </div>
                        {session.factExplanations.length > 0 && (
                          <ul className="space-y-1 pl-6 list-disc">
                            {session.factExplanations.map((exp) => (
                              <li key={exp.factId}>
                                <strong>{exp.title}:</strong> {exp.detail}
                              </li>
                            ))}
                          </ul>
                        )}
                        {session.factFeedbackType === 'error' && activeQuest.sourceUrl && (
                          <a
                            href={activeQuest.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono underline underline-offset-2 text-[#8A1C17]"
                          >
                            <span>Первоисточник: {activeQuest.sourceTitle}</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    )}

                    {factsAllSolved ? (
                      <button
                        type="button"
                        onClick={() => setStage('timeline')}
                        className="w-full py-2.5 px-4 bg-[#1C5436] hover:bg-[#144029] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <span>Перейти к листу III: Хронология</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isVerifying}
                        onClick={handleVerifyFactLinks}
                        className="w-full py-2.5 px-4 border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {isVerifying ? 'Проверка на сервере…' : 'Проверить сочетаемость фактов'}
                      </button>
                    )}
                  </div>
                )}

                {/* STAGE 3: TIMELINE RECONSTRUCTION */}
                {session.stage === 'timeline' && (
                  <div className="space-y-4">
                    <p className="text-sm text-[#1D150E] leading-relaxed">
                      {activeQuest.timelineStage.instruction}
                    </p>

                    <div className="space-y-2.5">
                      {session.timelineOrder.map((milestoneId, idx) => {
                        const milestone = activeQuest.timelineStage.milestones.find(
                          (m) => m.id === milestoneId
                        );
                        if (!milestone) return null;
                        const revealedYear = session.revealedMilestoneYears[milestone.id];

                        return (
                          <div
                            key={milestone.id}
                            className={`p-3 border flex items-center justify-between gap-3 ${
                              session.timelineSolved
                                ? 'bg-[#E4EDE4] border-[#1C5436]/55 text-[#143D27]'
                                : 'bg-[#F2E9D6] border-[#B9A788] text-[#1D150E]'
                            }`}
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-2 text-xs font-mono">
                                <span className="font-bold text-[#8A1C17] tabular-nums">
                                  № 0{idx + 1}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1.5 font-bold tabular-nums">
                                  {session.timelineSolved && <CrimsonPinDot size="sm" />}
                                  <span>
                                    {session.timelineSolved && revealedYear
                                      ? revealedYear
                                      : 'Дата скрыта до сверки'}
                                  </span>
                                </span>
                              </div>
                              <div className="text-sm font-bold leading-snug">
                                <CaseDescriptionWithDateMarkers text={milestone.title} />
                              </div>
                              <div className="text-xs text-[#4A3D2F] italic">
                                {milestone.geography}
                              </div>
                            </div>

                            {!session.timelineSolved && (
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleMoveMilestone(idx, -1)}
                                  disabled={idx === 0}
                                  aria-label={`Поднять выше: ${milestone.title}`}
                                  className="w-10 h-10 border border-[#A69270] bg-[#F7F0E0] hover:bg-[#EAE0C8] disabled:opacity-35 inline-flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <ArrowUp className="w-4 h-4 text-[#1D150E]" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveMilestone(idx, 1)}
                                  disabled={idx === session.timelineOrder.length - 1}
                                  aria-label={`Опустить ниже: ${milestone.title}`}
                                  className="w-10 h-10 border border-[#A69270] bg-[#F7F0E0] hover:bg-[#EAE0C8] disabled:opacity-35 inline-flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <ArrowDown
                                    className="w-4 h-4 text-[#1D150E]"
                                    aria-hidden="true"
                                  />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {session.timelineError && (
                      <div className="p-3 bg-[#F7E6E4] border border-[#8A1C17]/50 text-[#5C1410] text-xs space-y-1.5">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{session.timelineError}</span>
                        </div>
                        {activeQuest.sourceUrl && (
                          <a
                            href={activeQuest.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 pl-6 font-mono underline underline-offset-2 text-[#8A1C17]"
                          >
                            <span>Первоисточник: {activeQuest.sourceTitle}</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    )}

                    <InteractiveWaxSeal
                      key={activeQuest.id}
                      isSolved={session.timelineSolved}
                      restoredTruth={
                        session.restoredTruth ||
                        'Хронология проверена сервером и скреплена сургучной печатью.'
                      }
                      soundEnabled={soundEnabled}
                      onAttemptSeal={handleVerifyTimeline}
                      onResetQuest={onResetClick}
                    />
                  </div>
                )}

                {/* STAGE 4: BRANCHING SCENE & FACT CARD (+XP) */}
                {session.stage === 'scenes' &&
                  (playerProfile && onProfileUpdated ? (
                    <SceneQuestStage
                      questId={activeQuest.id}
                      playerProfile={playerProfile}
                      soundEnabled={soundEnabled}
                      onProfileUpdated={onProfileUpdated}
                      onCompleteAllScenes={() => setStage('map')}
                    />
                  ) : (
                    <div className="p-4 border border-[#B9A788] bg-[#F2E9D6] text-xs font-mono text-[#4A3D2F]">
                      Профиль исследователя не подключён для расчёта XP.
                    </div>
                  ))}

                {showStickyNote && marginHint && (
                  <div className={inOpenedFolder ? 'pt-2' : 'lg:hidden pt-2'}>
                    <MarginStickyNote hint={marginHint} onDismiss={dismissHint} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT / SECONDARY ZONE: Ornate Archival Investigation Ledger («Протокол дознания») */}
        <aside className={inOpenedFolder ? 'w-full space-y-5' : 'lg:col-span-5 space-y-5'}>
          {!inOpenedFolder && showStickyNote && marginHint && (
            <div className="hidden lg:block">
              <MarginStickyNote hint={marginHint} onDismiss={dismissHint} />
            </div>
          )}

          <div className="protocol-ledger-sheet border border-[#9E8B6B] p-5 sm:p-7 relative space-y-6">
            <span
              className="absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#8A6220]/70 pointer-events-none"
              aria-hidden="true"
            />
            <span
              className="absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#8A6220]/70 pointer-events-none"
              aria-hidden="true"
            />
            <span
              className="absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#8A6220]/70 pointer-events-none"
              aria-hidden="true"
            />
            <span
              className="absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#8A6220]/70 pointer-events-none"
              aria-hidden="true"
            />

            <VintagePaperclip className="absolute -top-3.5 right-14 z-20 -rotate-[8deg]" />

            {/* Protocol Masthead */}
            <div className="pb-4 border-b-2 border-double border-[#A69270] flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-[#8A1C17] font-bold">
                  <span>{activeQuest.caseNumber}</span>
                  <span aria-hidden="true" className="text-[#8C7148]">
                    ·
                  </span>
                  <span className="text-[#4A3D2F] tabular-nums">{activeQuest.coordinates}</span>
                </div>

                <h3 className="font-display text-2xl sm:text-[1.7rem] font-bold text-[#1D150E] leading-tight">
                  Протокол дознания
                </h3>

                <div className="pt-0.5 inline-flex items-center gap-2 text-xs font-mono text-[#1D150E] border-b border-dashed border-[#8A1C17]/55 pb-0.5 tabular-nums">
                  <CrimsonPinDot size="sm" />
                  <span className="font-bold">Период: {activeQuest.dateSpan}</span>
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2.5 shrink-0">
                <div className="ink-stamp px-2.5 py-1 text-[10px] leading-tight uppercase tracking-wider select-none text-center">
                  {session.timelineSolved ? 'ЗАКРЫТО' : 'В ПРОИЗВОДСТВЕ'}
                </div>

                <div className="flex items-center gap-2.5 flex-wrap justify-end">
                  {!isCurrentStageSolved && !showStickyNote && (
                    <button
                      type="button"
                      onClick={requestManualHint}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#A69270] bg-[#FBF6EA] hover:border-[#8A1C17] text-[11px] font-mono text-[#8A1C17] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Feather className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>Записка на полях</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onResetClick}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#B9A788] bg-[#EFE5CE] hover:border-[#8A1C17] text-xs font-mono text-[#3A2E23] hover:text-[#8A1C17] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Сброс</span>
                  </button>
                </div>
              </div>
            </div>

            {!inOpenedFolder && onRequestExpandFolder && (
              <button
                type="button"
                onClick={onRequestExpandFolder}
                className="w-full py-2.5 px-4 border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <FolderOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Раскрыть реальную папку с материалами</span>
              </button>
            )}

            <div className="space-y-6">
              {/* Narrative Block: Case Summary & Disputed Myth */}
              <div
                onMouseEnter={() => setIsEventHovered(true)}
                onMouseLeave={() => setIsEventHovered(false)}
                onFocus={() => setIsEventHovered(true)}
                onBlur={() => setIsEventHovered(false)}
                tabIndex={0}
                className={`p-4 sm:p-5 border transition-colors focus-visible:outline-2 focus-visible:outline-[#8A1C17] ${
                  isEventHovered
                    ? 'border-[#8A1C17]/75 bg-[#EFE5CE]/80'
                    : 'border-[#C8B796] bg-[#FBF6EA]/75 hover:border-[#8A1C17]/60'
                }`}
              >
                <div
                  className={
                    inOpenedFolder
                      ? 'grid grid-cols-1 md:grid-cols-12 gap-5 items-start'
                      : 'space-y-4'
                  }
                >
                  <div className={inOpenedFolder ? 'md:col-span-7 space-y-2' : 'space-y-2'}>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-wider text-[#8A1C17] font-bold">
                      <span>Фабула дела</span>
                      <span className="text-[#5C4D3B] font-normal normal-case tracking-normal">
                        {isEventHovered ? 'Нити на карте активны' : 'Наведите для связи с картой'}
                      </span>
                    </div>
                    <p className="font-serif text-[17px] text-[#1D150E] leading-[1.64]">
                      <CaseDescriptionWithDateMarkers text={activeQuest.summary} />
                    </p>
                  </div>

                  <div
                    className={
                      inOpenedFolder
                        ? 'md:col-span-5 pt-4 md:pt-0 border-t md:border-t-0 md:border-l border-dashed border-[#A69270] md:pl-5 space-y-2'
                        : 'pt-3.5 border-t border-dashed border-[#A69270] space-y-2'
                    }
                  >
                    <div className="text-[11px] font-mono uppercase tracking-wider text-[#5C4D3B] font-bold">
                      Проверяемая версия · Миф
                    </div>
                    <p className="font-serif text-[15px] italic text-[#3D2F20] leading-[1.6]">
                      <CaseDescriptionWithDateMarkers text={activeQuest.historicalMyth} />
                    </p>
                  </div>
                </div>
              </div>

              {/* Unified Ruled Evidence Ledger (01–05) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs font-mono uppercase tracking-wider text-[#8A1C17] font-bold">
                    Приобщённые улики
                  </div>
                  <div className="text-xs font-mono font-bold text-[#1D150E] tabular-nums">
                    {solvedCluesCount} / 5
                  </div>
                </div>

                <div className="h-1.5 w-full bg-[#DFD0B0] border border-[#B9A788]/75 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      solvedCluesCount === 5 ? 'bg-[#1C5436]' : 'bg-[#8A1C17]'
                    } ${progressWidthClass}`}
                  />
                </div>

                <div className="border border-[#B9A788] bg-[#FBF6EA]/90 divide-y divide-dashed divide-[#C4B08D]">
                  {/* Entry 01: Map Node */}
                  <div className="px-4 py-3.5 flex items-start gap-3.5">
                    <div className="font-mono text-xs font-bold text-[#8A1C17] pt-0.5 tabular-nums shrink-0">
                      01
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1D150E]">
                          {session.mapSolved ? (
                            <CheckCircle2
                              className="w-4 h-4 text-[#1C5436] shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <MapPin
                              className="w-4 h-4 text-[#8A1C17] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span>Лист I · Географический узел</span>
                        </span>
                        <span
                          className={`text-[11px] font-mono uppercase tracking-wider whitespace-nowrap ${
                            session.mapSolved ? 'text-[#1C5436] font-bold' : 'text-[#6B5A45]'
                          }`}
                        >
                          {session.mapSolved ? 'Подтверждено' : 'В работе'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-[13px] text-[#4A3D2F] leading-relaxed">
                        {session.mapSolved && session.mapFeedback
                          ? session.mapFeedback
                          : 'Установите подлинный пункт события на гравированной карте.'}
                      </p>
                    </div>
                  </div>

                  {/* Entries 02–04: Causal Fact Links */}
                  {activeQuest.factStage.facts.map((fact, idx) => {
                    const unlocked = session.verifiedFactIds.includes(fact.id);
                    const insightObj = session.solvedFactInsights.find((s) => s.factId === fact.id);
                    return (
                      <div key={fact.id} className="px-4 py-3.5 flex items-start gap-3.5">
                        <div className="font-mono text-xs font-bold text-[#8A1C17] pt-0.5 tabular-nums shrink-0">
                          0{idx + 2}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1D150E] tabular-nums">
                              {unlocked ? (
                                <CheckCircle2
                                  className="w-4 h-4 text-[#1C5436] shrink-0"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Link2
                                  className="w-4 h-4 text-[#5C4D3B] shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <span>
                                Связь {idx + 1} · {fact.dateLabel}
                              </span>
                            </span>
                            <span
                              className={`text-[11px] font-mono uppercase tracking-wider whitespace-nowrap ${
                                unlocked ? 'text-[#1C5436] font-bold' : 'text-[#6B5A45]'
                              }`}
                            >
                              {unlocked ? 'Сверено' : 'Не связано'}
                            </span>
                          </div>
                          <p className="text-xs sm:text-[13px] text-[#4A3D2F] leading-relaxed">
                            {unlocked && insightObj ? (
                              <CaseDescriptionWithDateMarkers text={insightObj.insight} />
                            ) : (
                              'Сопоставьте событие с его реальной причиной на листе II.'
                            )}
                          </p>
                        </div>
                      </div>
                    );
                  })}

                  {/* Entry 05: Chronology Wax Seal */}
                  <div className="px-4 py-3.5 flex items-start gap-3.5">
                    <div className="font-mono text-xs font-bold text-[#8A1C17] pt-0.5 tabular-nums shrink-0">
                      05
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1D150E]">
                          {session.timelineSolved ? (
                            <CheckCircle2
                              className="w-4 h-4 text-[#1C5436] shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <BookOpen
                              className="w-4 h-4 text-[#5C4D3B] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span>Лист III · Сургучная печать хронологии</span>
                        </span>
                        <span
                          className={`text-[11px] font-mono uppercase tracking-wider whitespace-nowrap ${
                            session.timelineSolved ? 'text-[#1C5436] font-bold' : 'text-[#6B5A45]'
                          }`}
                        >
                          {session.timelineSolved ? 'Скреплено' : 'Ожидает печати'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-[13px] text-[#4A3D2F] leading-relaxed">
                        {session.timelineSolved && session.restoredTruth
                          ? session.restoredTruth
                          : 'Выстройте вехи в точном хронологическом порядке и поставьте печать на листе III.'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Primary Source + Fact Error Report Link */}
              <div className="pt-3 border-t border-dashed border-[#B9A788] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#4A3D2F]">
                <a
                  href={activeQuest.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#8A1C17] hover:underline underline-offset-2"
                >
                  <span>Источник: {activeQuest.sourceTitle}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>

                {onReportFactError && (
                  <button
                    type="button"
                    onClick={() => onReportFactError(activeQuest.id, activeQuest.title)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#B9A788] bg-[#F7F0E0] hover:border-[#8A1C17] text-[#3A2E23] hover:text-[#8A1C17] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Flag className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Сообщить об ошибке в факте</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {!inOpenedFolder && (
        <div className="pt-2">
          <CaseArchivalMediaPanel quest={activeQuest} soundEnabled={soundEnabled} compact />
        </div>
      )}

      {session.timelineSolved && (
        <HistoricalBriefSection key={activeQuest.id} activeQuest={activeQuest} />
      )}
    </div>
  );
};
