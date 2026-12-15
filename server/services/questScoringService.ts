import type { QuestCaseFull } from '../../src/data/quests.ts';
import { computeDiminishingXp } from '../../src/utils/progression.ts';

export interface MapVerificationResult {
  correct: boolean;
  xpAwarded: number;
  explanation: string;
  feedback: string;
}

export interface FactMatchingEvaluation {
  allCorrect: boolean;
  matchedIds: string[];
  cleanedLinks: Record<string, string>;
  wrongFactTitles: string[];
  explanations: Array<{ factId: string; title: string; detail: string }>;
  xpAwarded: number;
  feedback: string;
}

export interface TimelineEvaluationResult {
  isExact: boolean;
  expectedOrder: string[];
  correctPositions: number;
  total: number;
  xpAwarded: number;
  explanation: string;
}

export function escapeCsvCell(value: string | number): string {
  const str = String(value);
  const safeStr = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r;]/.test(safeStr)) {
    return `"${safeStr.replace(/"/g, '""')}"`;
  }
  return safeStr;
}

export function evaluateMapDecision(params: {
  quest: QuestCaseFull;
  nodeId: string;
  attemptNumber: number;
  wasSolvedBefore: boolean;
}): MapVerificationResult | null {
  const { quest, nodeId, attemptNumber, wasSolvedBefore } = params;
  const node = quest.mapStage.nodes.find((n) => n.id === nodeId);
  if (!node) return null;

  const correct = node.id === quest.mapStage.targetNodeId;
  const xpAwarded = !wasSolvedBefore && correct ? computeDiminishingXp(15, attemptNumber) : 0;
  const explanation = correct
    ? quest.mapStage.successFeedback
    : `Узел «${node.name}» (${node.coordsLabel}): ${node.note} — сверьте этот ориентир с текстом архивного донесения и красными нитями маршрута.`;

  return {
    correct,
    xpAwarded,
    explanation,
    feedback: correct ? quest.mapStage.successFeedback : explanation,
  };
}

export function evaluateFactLinks(params: {
  quest: QuestCaseFull;
  submittedLinks: Record<string, string>;
  attemptNumber: number;
  alreadyAllSolved: boolean;
}): FactMatchingEvaluation {
  const { quest, submittedLinks, attemptNumber, alreadyAllSolved } = params;
  const matchedIds: string[] = [];
  const wrongFactTitles: string[] = [];
  const explanations: Array<{ factId: string; title: string; detail: string }> = [];

  for (const sol of quest.factStage.solutions) {
    const factObj = quest.factStage.facts.find((f) => f.id === sol.factId);
    if (submittedLinks[sol.factId] === sol.causeId) {
      matchedIds.push(sol.factId);
    } else if (factObj) {
      wrongFactTitles.push(factObj.dateLabel);
      explanations.push({
        factId: factObj.id,
        title: `${factObj.dateLabel} — ${factObj.title}`,
        detail: `Несоответствие причины: проверьте исторический механизм для события в локации «${factObj.location}».`,
      });
    }
  }

  const allCorrect = matchedIds.length === quest.factStage.facts.length;
  const cleanedLinks: Record<string, string> = {};
  for (const fid of matchedIds) {
    cleanedLinks[fid] = submittedLinks[fid];
  }

  const xpAwarded = !alreadyAllSolved && allCorrect ? computeDiminishingXp(25, attemptNumber) : 0;
  const feedback = allCorrect
    ? 'Все три исторические связи верны. Переходите к листу III для восстановления хронологии.'
    : `Подтверждено связей: ${matchedIds.length} из ${quest.factStage.facts.length}. Пересмотрите: ${wrongFactTitles.join(', ')}.`;

  return {
    allCorrect,
    matchedIds,
    cleanedLinks,
    wrongFactTitles,
    explanations,
    xpAwarded,
    feedback,
  };
}

export function evaluateTimelineOrder(params: {
  quest: QuestCaseFull;
  submittedOrder: string[];
  attemptNumber: number;
  alreadySealed: boolean;
}): TimelineEvaluationResult {
  const { quest, submittedOrder, attemptNumber, alreadySealed } = params;
  const expectedOrder = [...quest.timelineStage.milestones]
    .sort((a, b) => a.order - b.order)
    .map((m) => m.id);

  const isExact =
    submittedOrder.length === expectedOrder.length &&
    submittedOrder.every((id, idx) => id === expectedOrder[idx]);

  const correctPositions = expectedOrder.filter((id, idx) => submittedOrder[idx] === id).length;

  if (!isExact) {
    const firstWrongIdx = expectedOrder.findIndex((id, idx) => submittedOrder[idx] !== id);
    const expectedFirstWrong =
      firstWrongIdx >= 0
        ? quest.timelineStage.milestones.find((m) => m.id === expectedOrder[firstWrongIdx])
        : null;
    const explanation = expectedFirstWrong
      ? `На позиции № 0${firstWrongIdx + 1} ожидается событие региона «${expectedFirstWrong.geography}» (${expectedFirstWrong.causeSummary}).`
      : 'Выстройте вехи от самого раннего события к самому позднему.';

    return {
      isExact: false,
      expectedOrder,
      correctPositions,
      total: expectedOrder.length,
      xpAwarded: 0,
      explanation,
    };
  }

  const xpAwarded = alreadySealed ? 0 : computeDiminishingXp(40, attemptNumber);

  return {
    isExact: true,
    expectedOrder,
    correctPositions,
    total: expectedOrder.length,
    xpAwarded,
    explanation: 'Хронологическая последовательность восстановлена без расхождений.',
  };
}
