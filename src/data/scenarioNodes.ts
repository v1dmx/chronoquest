import questsPublicData from './questsPublic.json' with { type: 'json' };
import type { SceneNodePublic } from '../types/umlDomain.ts';

// Client bundle stores zero answer keys (isOptimal, outcomeNarrative, hintNote, factCard).
// All scene prompts and answer evaluations are fetched from /api/quests/:questId/scenes and /api/scenes/evaluate.
export const SCENARIO_NODES_BY_QUEST: Record<string, SceneNodePublic[]> = Object.fromEntries(
  (questsPublicData as Array<{ id: string }>).map((q) => [q.id, []])
);
