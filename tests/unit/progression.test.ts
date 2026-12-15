import { describe, expect, it } from 'vitest';
import { QUEST_CASES } from '../../src/data/quests.ts';
import {
  computeDiminishingXp,
  computeEarnedAchievements,
  computeEpochCertificates,
  computeExplorerLevel,
} from '../../src/utils/progression.ts';

describe('Unit: Progression, Levels, Achievements & Diminishing XP', () => {
  it('computes level 1 at 0 XP and exact boundaries 150 / 320 / 550 XP', () => {
    const lvl1 = computeExplorerLevel(0);
    expect(lvl1.level).toBe(1);
    expect(lvl1.title).toBe('Стажёр архива');
    expect(lvl1.nextXp).toBe(150);
    expect(lvl1.progressPct).toBe(0);

    const border149 = computeExplorerLevel(149);
    expect(border149.level).toBe(1);
    expect(border149.progressPct).toBe(99);

    const lvl2 = computeExplorerLevel(150);
    expect(lvl2.level).toBe(2);
    expect(lvl2.title).toBe('Полевой криминалист');
    expect(lvl2.nextXp).toBe(320);

    const lvl3 = computeExplorerLevel(320);
    expect(lvl3.level).toBe(3);
    expect(lvl3.title).toBe('Хранитель хронологии');

    const lvl4 = computeExplorerLevel(550);
    expect(lvl4.level).toBe(4);
    expect(lvl4.title).toBe('Магистр Главного архива');
    expect(lvl4.nextXp).toBeNull();
    expect(lvl4.progressPct).toBe(100);
  });

  it('applies diminishing XP formula 100% -> 70% -> 40% with minimum 1 XP', () => {
    expect(computeDiminishingXp(40, 1)).toBe(40);
    expect(computeDiminishingXp(40, 2)).toBe(28);
    expect(computeDiminishingXp(40, 3)).toBe(16);
    expect(computeDiminishingXp(40, 99)).toBe(16);
    expect(computeDiminishingXp(1, 3)).toBe(1);
  });

  it('awards first_seal, accuracy_master (boundary >=5 checks & >=85%), and scene_chronicler', () => {
    const belowThreshold = computeEarnedAchievements(
      {
        solvedQuestIds: [QUEST_CASES[0].id],
        completedSceneIds: ['s1', 's2', 's3', 's4', 's5'],
        correctDecisions: 4,
        totalDecisions: 4, // boundary: < 5 decisions should NOT earn accuracy_master
      },
      QUEST_CASES
    );
    expect(belowThreshold).toContain('first_seal');
    expect(belowThreshold).not.toContain('accuracy_master');
    expect(belowThreshold).not.toContain('scene_chronicler');

    const atThreshold = computeEarnedAchievements(
      {
        solvedQuestIds: [QUEST_CASES[0].id],
        completedSceneIds: ['s1', 's2', 's3', 's4', 's5', 's6'],
        correctDecisions: 17,
        totalDecisions: 20, // exact 85%
      },
      QUEST_CASES
    );
    expect(atThreshold).toContain('accuracy_master');
    expect(atThreshold).toContain('scene_chronicler');
  });

  it('awards epoch achievements and certificates only when all quests in an epoch are solved', () => {
    const antiquityIds = QUEST_CASES.filter((q) => q.epochId === 'antiquity').map((q) => q.id);
    expect(antiquityIds.length).toBeGreaterThan(0);

    const partial = computeEpochCertificates(
      { id: 'usr-abc123', solvedQuestIds: [antiquityIds[0]] },
      QUEST_CASES
    );
    const partialAnt = partial.find((c) => c.epochId === 'antiquity')!;
    expect(partialAnt.completed).toBe(false);
    expect(partialAnt.solvedQuests).toBe(1);

    const full = computeEpochCertificates(
      { id: 'usr-abc123', solvedQuestIds: antiquityIds },
      QUEST_CASES
    );
    const fullAnt = full.find((c) => c.epochId === 'antiquity')!;
    expect(fullAnt.completed).toBe(true);
    expect(fullAnt.certificateCode).toMatch(/^CQ-ANT-/);

    const earned = computeEarnedAchievements(
      {
        solvedQuestIds: antiquityIds,
        completedSceneIds: [],
        correctDecisions: 0,
        totalDecisions: 0,
      },
      QUEST_CASES
    );
    expect(earned).toContain('epoch_antiquity');
    expect(earned).not.toContain('archive_master');
  });

  it('awards archive_master when all catalog quests are completed', () => {
    const allIds = QUEST_CASES.map((q) => q.id);
    const earned = computeEarnedAchievements(
      {
        solvedQuestIds: allIds,
        completedSceneIds: [],
        correctDecisions: 0,
        totalDecisions: 0,
      },
      QUEST_CASES
    );
    expect(earned).toContain('archive_master');
    expect(earned).toContain('epoch_antiquity');
    expect(earned).toContain('epoch_medieval');
    expect(earned).toContain('epoch_discovery');
    expect(earned).toContain('epoch_twentieth');
  });
});
