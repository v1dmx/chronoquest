import fs from 'node:fs';
import path from 'node:path';
import type { QuestCase, QuestCaseFull } from '../src/data/quests.ts';
import type { SceneNode, SceneNodePublic } from '../src/types/umlDomain.ts';

const QUESTS_JSON_PATH = path.resolve(process.cwd(), 'server', 'data', 'quests.json');
const SCENES_JSON_PATH = path.resolve(process.cwd(), 'server', 'data', 'scenarioNodes.json');

export interface ServerMarginHint {
  stageLabel: string;
  headline: string;
  body: string;
  actionTip: string;
}

const FACT_LETTERS = ['А', 'Б', 'В'];

export function createContentStore() {
  let questsCache: QuestCaseFull[] = [];
  let scenesCache: Record<string, SceneNode[]> = {};

  function reloadContent(): { questsCount: number; sceneGroupsCount: number } {
    const rawQuests = fs.readFileSync(QUESTS_JSON_PATH, 'utf8');
    const rawScenes = fs.readFileSync(SCENES_JSON_PATH, 'utf8');
    questsCache = JSON.parse(rawQuests) as QuestCaseFull[];
    scenesCache = JSON.parse(rawScenes) as Record<string, SceneNode[]>;
    return {
      questsCount: questsCache.length,
      sceneGroupsCount: Object.keys(scenesCache).length,
    };
  }

  reloadContent();

  function toPublicQuest(q: QuestCaseFull): QuestCase {
    return {
      id: q.id,
      caseNumber: q.caseNumber,
      title: q.title,
      subtitle: q.subtitle,
      epochId: q.epochId,
      epochLabel: q.epochLabel,
      dateSpan: q.dateSpan,
      region: q.region,
      coordinates: q.coordinates,
      duration: q.duration,
      image: q.image,
      imageAlt: q.imageAlt,
      summary: q.summary,
      historicalMyth: q.historicalMyth,
      sourceUrl: q.sourceUrl,
      sourceTitle: q.sourceTitle,
      licenseNote: q.licenseNote,
      mapStage: {
        mapRegion: q.mapStage.mapRegion,
        mapImage: q.mapStage.mapImage,
        clueTitle: q.mapStage.clueTitle,
        clueText: q.mapStage.clueText,
        nodes: q.mapStage.nodes,
      },
      factStage: {
        instruction: q.factStage.instruction,
        facts: q.factStage.facts,
        causes: q.factStage.causes,
      },
      timelineStage: {
        instruction: q.timelineStage.instruction,
        milestones: q.timelineStage.milestones.map((m) => ({
          id: m.id,
          title: m.title,
          geography: m.geography,
          causeSummary: m.causeSummary,
        })),
        initialOrder: q.timelineStage.initialOrder,
      },
      historicalFacts: q.historicalFacts,
    };
  }

  function getAllQuestsFull(): QuestCaseFull[] {
    return questsCache;
  }

  function getPublicQuests(): QuestCase[] {
    return questsCache.map(toPublicQuest);
  }

  function getQuestFull(questId: string): QuestCaseFull | null {
    return questsCache.find((q) => q.id === questId) ?? null;
  }

  function getQuestPublic(questId: string): QuestCase | null {
    const full = getQuestFull(questId);
    return full ? toPublicQuest(full) : null;
  }

  function getScenesForQuest(questId: string): SceneNode[] | null {
    return scenesCache[questId] ?? null;
  }

  function toPublicSceneNodes(nodes: SceneNode[], completedSceneIds: string[]): SceneNodePublic[] {
    const completedSet = new Set(completedSceneIds);
    return nodes.map((node) => ({
      nodeId: node.nodeId,
      questId: node.questId,
      stepIndex: node.stepIndex,
      locationLabel: node.locationLabel,
      dateLabel: node.dateLabel,
      eventText: node.eventText,
      promptQuestion: node.promptQuestion,
      choices: node.choices.map((c) => ({
        choiceId: c.choiceId,
        label: c.label,
        xpReward: c.xpReward,
      })),
      ...(completedSet.has(node.nodeId) ? { completedFactCard: node.factCard } : {}),
    }));
  }

  function buildServerMarginHint(params: {
    questId: string;
    stage: 'map' | 'facts' | 'timeline';
    selectedMapNode?: string | null;
    verifiedFactIds?: string[];
    timelineOrder?: string[];
  }): ServerMarginHint | null {
    const quest = getQuestFull(params.questId);
    if (!quest) return null;

    if (params.stage === 'map') {
      const targetNode = quest.mapStage.nodes.find((n) => n.id === quest.mapStage.targetNodeId);
      if (!targetNode) return null;
      const wrongPicked =
        params.selectedMapNode && params.selectedMapNode !== quest.mapStage.targetNodeId
          ? quest.mapStage.nodes.find((n) => n.id === params.selectedMapNode)
          : null;
      const wrongLead = wrongPicked
        ? `Узел «${wrongPicked.name}» относится к другому эпизоду. `
        : '';
      return {
        stageLabel: 'Записка на полях · Лист I',
        headline: 'Ориентир на карте',
        body: `${wrongLead}Сверьте координаты ${targetNode.coordsLabel} и примету из картотеки: «${targetNode.note}».`,
        actionTip:
          'Наведите курсор на текст донесения — красные нити укажут перекрёстные маршруты.',
      };
    }

    if (params.stage === 'facts') {
      const verified = params.verifiedFactIds ?? [];
      const nextIdx = quest.factStage.facts.findIndex((f) => !verified.includes(f.id));
      if (nextIdx === -1) return null;
      const targetFact = quest.factStage.facts[nextIdx];
      const letter = FACT_LETTERS[nextIdx] ?? String(nextIdx + 1);
      const solution = quest.factStage.solutions.find((s) => s.factId === targetFact.id);
      if (!solution) return null;
      return {
        stageLabel: 'Записка на полях · Лист II',
        headline: `Подсказка для события [${letter}]`,
        body: `Для факта «${targetFact.title}» (${targetFact.dateLabel}): ${solution.insight}`,
        actionTip: `Нажмите событие [${letter}] в списке и выберите причину, описывающую этот механизм.`,
      };
    }

    if (params.stage === 'timeline') {
      const sorted = [...quest.timelineStage.milestones].sort((a, b) => a.order - b.order);
      const order = params.timelineOrder ?? [];
      const mismatchIdx = order.findIndex((id, idx) => sorted[idx]?.id !== id);
      const targetIdx = mismatchIdx === -1 ? 0 : mismatchIdx;
      const expected = sorted[targetIdx];
      if (!expected) return null;
      const positionNote =
        targetIdx === 0
          ? 'Это самая ранняя отправная точка дела.'
          : `Оно следует сразу после вехи «${sorted[targetIdx - 1].title}».`;
      return {
        stageLabel: 'Записка на полях · Лист III',
        headline: `Ориентир для строки № 0${targetIdx + 1}`,
        body: `${positionNote} Ищите событие региона «${expected.geography}»: ${expected.causeSummary}`,
        actionTip: `Стрелками переместите подходящую карточку до позиции № 0${targetIdx + 1}.`,
      };
    }

    return null;
  }

  return {
    reloadContent,
    getAllQuestsFull,
    getPublicQuests,
    getQuestFull,
    getQuestPublic,
    getScenesForQuest,
    toPublicSceneNodes,
    buildServerMarginHint,
  };
}
