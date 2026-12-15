import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Map as MapIcon,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import type { PlayerProfile, SceneEvaluationResult, SceneNodePublic } from '../types/umlDomain';
import { archiveSyncClient } from '../services/archiveSyncClient';
import { SCENARIO_NODES_BY_QUEST } from '../data/scenarioNodes';
import { playBrassChime, playErrorTone, playPaperClick } from '../utils/soundFx';
import { CaseDescriptionWithDateMarkers, CrimsonPinDot } from './ArchivalDateMarker';

interface SceneQuestStageProps {
  questId: string;
  playerProfile: PlayerProfile;
  soundEnabled: boolean;
  onProfileUpdated: (nextProfile: PlayerProfile) => void;
  onCompleteAllScenes?: () => void;
}

function fallbackToPublicNodes(questId: string): SceneNodePublic[] {
  const cached = archiveSyncClient.readOfflineSnapshot()?.scenesByQuest?.[questId];
  if (cached && cached.length > 0) return cached;
  return SCENARIO_NODES_BY_QUEST[questId] || [];
}

export const SceneQuestStage: React.FC<SceneQuestStageProps> = ({
  questId,
  playerProfile,
  soundEnabled,
  onProfileUpdated,
  onCompleteAllScenes,
}) => {
  const [nodes, setNodes] = useState<SceneNodePublic[]>(() => fallbackToPublicNodes(questId));
  const [activeIndexState, setActiveIndexState] = useState<{ questId: string; index: number }>({
    questId,
    index: 0,
  });
  const [evaluating, setEvaluating] = useState(false);
  const [resultsByNode, setResultsByNode] = useState<Record<string, SceneEvaluationResult>>({});
  const [imgErrorKey, setImgErrorKey] = useState<string | null>(null);

  const activeIndex = activeIndexState.questId === questId ? activeIndexState.index : 0;
  const completedScenesKey = playerProfile.completedSceneIds.join(',');

  useEffect(() => {
    let active = true;
    archiveSyncClient.fetchQuestScenes(questId, playerProfile.completedSceneIds).then((loaded) => {
      if (active && loaded.length > 0) {
        setNodes(loaded);
      }
    });

    return () => {
      active = false;
    };
  }, [questId, completedScenesKey, playerProfile.completedSceneIds]);

  const currentNode = nodes[activeIndex];
  const imgError = Boolean(currentNode && imgErrorKey === `${questId}:${currentNode.nodeId}`);
  const nodeResult = currentNode ? resultsByNode[currentNode.nodeId] : undefined;
  const alreadyCompletedBefore = currentNode
    ? playerProfile.completedSceneIds.includes(currentNode.nodeId)
    : false;

  const handleSelectChoice = async (choiceId: string) => {
    if (!currentNode || evaluating) return;
    setEvaluating(true);
    try {
      const result = await archiveSyncClient.evaluateSceneChoice(
        playerProfile,
        questId,
        currentNode.nodeId,
        choiceId
      );
      if (result.isOptimal) {
        playBrassChime(soundEnabled);
      } else {
        playErrorTone(soundEnabled);
      }
      setResultsByNode((prev) => ({
        ...prev,
        [currentNode.nodeId]: result,
      }));
      onProfileUpdated(result.profile);
    } finally {
      setEvaluating(false);
    }
  };

  const handleGoNextNode = () => {
    playPaperClick(soundEnabled);
    setImgErrorKey(null);
    if (activeIndex < nodes.length - 1) {
      setActiveIndexState({ questId, index: activeIndex + 1 });
    } else if (onCompleteAllScenes) {
      onCompleteAllScenes();
    }
  };

  if (!currentNode) {
    return (
      <div className="p-4 border border-[#B9A788] bg-[#F2E9D6] text-xs font-mono text-[#4A3D2F]">
        Сюжетные узлы для этого дела загружаются из архива…
      </div>
    );
  }

  const nextNodeIndex = nodeResult?.nextNodeId
    ? nodes.findIndex((n) => n.nodeId === nodeResult.nextNodeId)
    : activeIndex + 1;

  return (
    <div className="space-y-4">
      {/* Scene Breadcrumb Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-dashed border-[#B9A788] text-[11px] font-mono text-[#4A3D2F]">
        <div className="inline-flex items-center gap-1.5 font-bold text-[#8A1C17]">
          <CrimsonPinDot size="xs" />
          <span>
            Сцена {activeIndex + 1} / {nodes.length} · {currentNode.dateLabel}
          </span>
        </div>
        <div className="flex items-center gap-2 tabular-nums">
          <span>Репутация: {playerProfile.reputation}</span>
          <span aria-hidden="true">·</span>
          <strong className="text-[#1D150E]">{playerProfile.xp} XP</strong>
        </div>
      </div>

      {/* Location & Narrative Scene Box */}
      <div className="p-3.5 border border-[#B9A788] bg-[#EFE5CE]/75 space-y-2">
        <div className="text-[11px] font-mono uppercase tracking-wider text-[#5C4D3B] font-bold">
          {currentNode.locationLabel}
        </div>
        <p className="text-sm text-[#1D150E] leading-relaxed">
          <CaseDescriptionWithDateMarkers text={currentNode.eventText} />
        </p>
        <div className="pt-1 text-xs font-mono font-bold text-[#8A1C17]">
          {currentNode.promptQuestion}
        </div>
      </div>

      {/* Choice Options */}
      <div className="space-y-2">
        {currentNode.choices.map((choice, idx) => {
          const isPicked = nodeResult?.choiceId === choice.choiceId;
          const letter = ['А', 'Б', 'В'][idx] ?? String(idx + 1);

          return (
            <button
              key={choice.choiceId}
              type="button"
              disabled={evaluating}
              onClick={() => handleSelectChoice(choice.choiceId)}
              className={`w-full text-left p-3 border transition-colors cursor-pointer disabled:opacity-60 ${
                isPicked && nodeResult
                  ? nodeResult.isOptimal
                    ? 'bg-[#E4EDE4] border-[#1C5436] text-[#143D27]'
                    : 'bg-[#F7E6E4] border-[#8A1C17] text-[#5C1410]'
                  : 'bg-[#F2E9D6] border-[#B9A788] hover:border-[#8A1C17] text-[#1D150E]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <span className="font-bold text-[#8A1C17]">Вариант [{letter}]</span>
                <span className="tabular-nums text-[#5C4D3B]">
                  {isPicked
                    ? nodeResult.xpAwarded > 0
                      ? `+${nodeResult.xpAwarded} XP`
                      : 'Пройдено'
                    : alreadyCompletedBefore
                      ? 'Повторный разбор'
                      : `+${choice.xpReward} XP`}
                </span>
              </div>
              <div className="text-sm font-bold mt-1 leading-snug">{choice.label}</div>
            </button>
          );
        })}
      </div>

      {/* Sequence Result + Unlocked HistoricalFactCard (Открыть факт и карту) */}
      {nodeResult && (
        <div className="space-y-3 pt-1">
          <div
            className={`p-3.5 border space-y-1.5 text-xs leading-relaxed ${
              nodeResult.isOptimal
                ? 'bg-[#E4EDE4] border-[#1C5436]/55 text-[#143D27]'
                : 'bg-[#F7E6E4] border-[#8A1C17]/55 text-[#5C1410]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono font-bold">
              <span className="inline-flex items-center gap-1.5">
                {nodeResult.isOptimal ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {nodeResult.isOptimal ? 'Верное решение следствия' : 'Архивная поправка'}
                </span>
              </span>
              <span className="tabular-nums inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {nodeResult.xpAwarded > 0 ? `+${nodeResult.xpAwarded} XP` : 'Опыт уже зачислен'}
                </span>
              </span>
            </div>
            <p className="text-sm leading-relaxed">{nodeResult.outcomeNarrative}</p>
          </div>

          {/* HistoricalFact Card Revealed via <<extend>> Открыть факт и карту */}
          <div className="dossier-sheet border border-[#9E8B6B] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-dashed border-[#B9A788] text-[11px] font-mono text-[#8A1C17] font-bold">
              <span className="inline-flex items-center gap-1.5">
                <ScrollText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>ПОДТВЕРЖДЁННЫЙ ИСТОРИЧЕСКИЙ ФАКТ</span>
              </span>
              <span className="text-[#5C4D3B] font-normal">{nodeResult.factCard.eventDate}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
              <div className="sm:col-span-4 border border-[#8A7759] bg-[#DFCAA0] p-1">
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFE5CE]">
                  {!imgError ? (
                    <img
                      src={nodeResult.factCard.imageUrl}
                      alt={nodeResult.factCard.eventDate}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() => setImgErrorKey(`${questId}:${currentNode.nodeId}`)}
                      className="w-full h-full object-cover sepia-[0.08]"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Compass className="w-5 h-5 text-[#8A6220]" aria-hidden="true" />
                    </div>
                  )}
                </div>
              </div>

              <div className="sm:col-span-8 space-y-1.5 text-xs text-[#23190E]">
                <p className="leading-relaxed">
                  <CaseDescriptionWithDateMarkers text={nodeResult.factCard.realOutcome} />
                </p>
                <div className="inline-flex items-center gap-1 text-[11px] font-mono text-[#5C4D3B]">
                  <MapIcon className="w-3 h-3 text-[#8A1C17] shrink-0" aria-hidden="true" />
                  <span>Источник: {nodeResult.factCard.sourceProvenance}</span>
                </div>
                {nodeResult.sourceUrl && (
                  <div>
                    <a
                      href={nodeResult.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-mono underline underline-offset-2 text-[#8A1C17] hover:text-[#5E110E]"
                    >
                      Первоисточник: {nodeResult.sourceTitle || 'Открыть архивную справку'}
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoNextNode}
            className="w-full py-2.5 px-4 border border-[#5E110E] bg-[#1C5436] hover:bg-[#144029] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>
              {nextNodeIndex >= 0 && nextNodeIndex < nodes.length && activeIndex < nodes.length - 1
                ? `Перейти к сцене ${activeIndex + 2}`
                : 'Завершить сцены и перейти к карте'}
            </span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};
