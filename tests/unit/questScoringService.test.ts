import { describe, expect, it } from 'vitest';
import { createContentStore } from '../../server/contentStore.ts';
import { loadServerConfig } from '../../server/config.ts';
import {
  escapeCsvCell,
  evaluateFactLinks,
  evaluateMapDecision,
  evaluateTimelineOrder,
} from '../../server/services/questScoringService.ts';
import { checkScenarioCompleteness } from '../../server/validation.ts';

describe('Unit: Quest Scoring, CSV Sanitization, Config & Scenario Validation', () => {
  const content = createContentStore();
  const sampleQuest = content.getAllQuestsFull()[0];

  it('evaluates map decisions with diminishing XP and avoids awarding XP when already solved', () => {
    const wrongNode = sampleQuest.mapStage.nodes.find(
      (n) => n.id !== sampleQuest.mapStage.targetNodeId
    )!;

    const miss = evaluateMapDecision({
      quest: sampleQuest,
      nodeId: wrongNode.id,
      attemptNumber: 1,
      wasSolvedBefore: false,
    });
    expect(miss).not.toBeNull();
    expect(miss!.correct).toBe(false);
    expect(miss!.xpAwarded).toBe(0);

    const hitRetry = evaluateMapDecision({
      quest: sampleQuest,
      nodeId: sampleQuest.mapStage.targetNodeId,
      attemptNumber: 2,
      wasSolvedBefore: false,
    });
    expect(hitRetry!.correct).toBe(true);
    expect(hitRetry!.xpAwarded).toBe(11); // 70% of 15

    const repeatSolved = evaluateMapDecision({
      quest: sampleQuest,
      nodeId: sampleQuest.mapStage.targetNodeId,
      attemptNumber: 3,
      wasSolvedBefore: true,
    });
    expect(repeatSolved!.xpAwarded).toBe(0);

    const missingNode = evaluateMapDecision({
      quest: sampleQuest,
      nodeId: 'non-existent-node',
      attemptNumber: 1,
      wasSolvedBefore: false,
    });
    expect(missingNode).toBeNull();
  });

  it('evaluates partial vs full fact-cause links and returns targeted wrong explanations', () => {
    const solutions = sampleQuest.factStage.solutions;
    const partialLinks: Record<string, string> = {
      [solutions[0].factId]: solutions[0].causeId,
      [solutions[1].factId]: 'wrong-cause',
      [solutions[2].factId]: 'wrong-cause',
    };

    const partial = evaluateFactLinks({
      quest: sampleQuest,
      submittedLinks: partialLinks,
      attemptNumber: 1,
      alreadyAllSolved: false,
    });
    expect(partial.allCorrect).toBe(false);
    expect(partial.matchedIds).toEqual([solutions[0].factId]);
    expect(partial.explanations.length).toBe(2);
    expect(partial.xpAwarded).toBe(0);

    const fullLinks = Object.fromEntries(solutions.map((s) => [s.factId, s.causeId]));
    const full = evaluateFactLinks({
      quest: sampleQuest,
      submittedLinks: fullLinks,
      attemptNumber: 1,
      alreadyAllSolved: false,
    });
    expect(full.allCorrect).toBe(true);
    expect(full.xpAwarded).toBe(25);
    expect(full.explanations).toEqual([]);
  });

  it('evaluates timeline ordering and identifies first mismatched position cleanly', () => {
    const sorted = [...sampleQuest.timelineStage.milestones]
      .sort((a, b) => a.order - b.order)
      .map((m) => m.id);
    const reversed = [...sorted].reverse();

    const wrongEval = evaluateTimelineOrder({
      quest: sampleQuest,
      submittedOrder: reversed,
      attemptNumber: 1,
      alreadySealed: false,
    });
    expect(wrongEval.isExact).toBe(false);
    expect(wrongEval.xpAwarded).toBe(0);
    expect(wrongEval.explanation).toContain('№ 01');

    const rightEval = evaluateTimelineOrder({
      quest: sampleQuest,
      submittedOrder: sorted,
      attemptNumber: 3,
      alreadySealed: false,
    });
    expect(rightEval.isExact).toBe(true);
    expect(rightEval.xpAwarded).toBe(16); // 40% of 40 on 3rd attempt
  });

  it('neutralizes CSV formula injection payloads and quotes delimiters properly', () => {
    expect(escapeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(escapeCsvCell('=1+1')).toBe("'=1+1");
    expect(escapeCsvCell('+42')).toBe("'+42");
    expect(escapeCsvCell('-10')).toBe("'-10");
    expect(escapeCsvCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
    expect(escapeCsvCell('Иванов; 10-А')).toBe('"Иванов; 10-А"');
  });

  it('validates historian scenario completeness rules strictly', () => {
    const bad = checkScenarioCompleteness({
      sourceProvenance: 'коротко',
      dateSpan: 'без цифр',
      coordinates: 'нет',
      nodes: [],
    });
    expect(bad.verified).toBe(false);
    expect(bad.checks.hasProvenance).toBe(false);
    expect(bad.checks.hasDating).toBe(false);
    expect(bad.checks.hasCoordinates).toBe(false);
    expect(bad.checks.hasChoices).toBe(false);

    const good = checkScenarioCompleteness({
      sourceProvenance: 'ГИМ, Фонд № 14, Ед. хр. 22',
      dateSpan: '1242 г.',
      coordinates: '58.52° N, 31.27° E',
      nodes: [
        {
          nodeId: 'n1',
          questId: 'q1',
          stepIndex: 1,
          locationLabel: 'Новгород',
          dateLabel: '1242',
          eventText: 'Историческое событие описано подробно.',
          promptQuestion: 'Какой вывод верен?',
          choices: [
            {
              choiceId: 'a',
              label: 'Верный вывод',
              hintNote: '',
              isOptimal: true,
              xpReward: 20,
              reputationDelta: 4,
              nextNodeId: null,
              outcomeNarrative: 'Подтверждено источником.',
            },
            {
              choiceId: 'b',
              label: 'Ошибочный вывод',
              hintNote: '',
              isOptimal: false,
              xpReward: 5,
              reputationDelta: -2,
              nextNodeId: null,
              outcomeNarrative: 'Не подтверждается.',
            },
          ],
          factCard: {
            eventDate: '1242 г.',
            realOutcome: 'Подтверждено источником',
            mapUrl: '/archive-media/ptolemy_map_1482.jpg',
            imageUrl: '/archive-media/oxy_papyrus.jpg',
            sourceProvenance: 'ГИМ, Ф. 14',
          },
        },
      ],
    });
    expect(good.verified).toBe(true);
  });

  it('loads server configuration safely with defaults and overrides', () => {
    const cfg = loadServerConfig({ dbPath: ':memory:', sessionSecret: 'test-secret' });
    expect(cfg.dbPath).toBe(':memory:');
    expect(cfg.sessionSecret).toBe('test-secret');
    expect(cfg.archiveIdInactivityDays).toBe(30);
    expect(cfg.allowedOrigins.has('http://localhost:3000')).toBe(true);
  });
});
