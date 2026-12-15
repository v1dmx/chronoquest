import type { EpochId, QuestCase } from '../data/quests.ts';
import type { PlayerProfile } from '../types/umlDomain.ts';

export interface ExplorerLevel {
  level: number;
  title: string;
  minXp: number;
  nextXp: number | null;
  progressPct: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  criteriaLabel: string;
}

export interface EpochCertificateInfo {
  epochId: Exclude<EpochId, 'all'>;
  epochLabel: string;
  totalQuests: number;
  solvedQuests: number;
  completed: boolean;
  questTitles: string[];
  certificateCode: string;
}

export const EXPLORER_LEVELS: Array<{ level: number; title: string; minXp: number }> = [
  { level: 1, title: 'Стажёр архива', minXp: 0 },
  { level: 2, title: 'Полевой криминалист', minXp: 150 },
  { level: 3, title: 'Хранитель хронологии', minXp: 320 },
  { level: 4, title: 'Магистр Главного архива', minXp: 550 },
];

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  {
    id: 'first_seal',
    title: 'Первая сургучная печать',
    description: 'Вы восстановили и скрепили печатью первое архивное дело.',
    criteriaLabel: 'Закройте 1 дело',
  },
  {
    id: 'accuracy_master',
    title: 'Безупречный архивист',
    description: 'Точность исторических решений достигла 85% и выше (минимум 5 проверок).',
    criteriaLabel: 'Точность ≥ 85%',
  },
  {
    id: 'scene_chronicler',
    title: 'Свидетель эпох',
    description: 'Пройдено не менее 6 сюжетных сцен с историческими карточками фактов.',
    criteriaLabel: '6+ сцен пройдено',
  },
  {
    id: 'epoch_antiquity',
    title: 'Хранитель Античности',
    description: 'Закрыты все 3 дела античной описи: Александрия, Антикитера и Марафон.',
    criteriaLabel: 'Все дела Античности',
  },
  {
    id: 'epoch_medieval',
    title: 'Знаток Шёлкового пути',
    description: 'Закрыты все 3 дела средневековой описи: Самарканд, Багдад и Кашгар.',
    criteriaLabel: 'Все дела Средневековья',
  },
  {
    id: 'epoch_discovery',
    title: 'Навигатор Падрона',
    description: 'Закрыты все 3 дела эпохи Великих открытий: Магеллан, Севилья и пролив.',
    criteriaLabel: 'Все дела Великих открытий',
  },
  {
    id: 'epoch_twentieth',
    title: 'Криптоаналитик Станции X',
    description: 'Закрыты все 3 дела XX века: Энигма, Колосс и парижский курьер.',
    criteriaLabel: 'Все дела XX века',
  },
  {
    id: 'archive_master',
    title: 'Полная коллекция фонда CQ',
    description: 'Все 12 дел Главного архива времени расследованы и скреплены печатью.',
    criteriaLabel: '12 / 12 дел',
  },
];

export function computeExplorerLevel(xp: number): ExplorerLevel {
  let current = EXPLORER_LEVELS[0];
  let nextMin: number | null = EXPLORER_LEVELS[1]?.minXp ?? null;

  for (let i = 0; i < EXPLORER_LEVELS.length; i += 1) {
    if (xp >= EXPLORER_LEVELS[i].minXp) {
      current = EXPLORER_LEVELS[i];
      nextMin = EXPLORER_LEVELS[i + 1]?.minXp ?? null;
    }
  }

  const progressPct =
    nextMin === null
      ? 100
      : Math.min(
          100,
          Math.max(0, Math.round(((xp - current.minXp) / (nextMin - current.minXp)) * 100))
        );

  return {
    level: current.level,
    title: current.title,
    minXp: current.minXp,
    nextXp: nextMin,
    progressPct,
  };
}

export function computeEarnedAchievements(
  profile: Pick<
    PlayerProfile,
    'solvedQuestIds' | 'completedSceneIds' | 'correctDecisions' | 'totalDecisions'
  >,
  quests: QuestCase[]
): string[] {
  const solved = new Set(profile.solvedQuestIds);
  const earned: string[] = [];

  if (solved.size >= 1) earned.push('first_seal');

  const accuracy =
    profile.totalDecisions >= 5
      ? Math.round((profile.correctDecisions / profile.totalDecisions) * 100)
      : 0;
  if (profile.totalDecisions >= 5 && accuracy >= 85) {
    earned.push('accuracy_master');
  }

  if (profile.completedSceneIds.length >= 6) {
    earned.push('scene_chronicler');
  }

  const byEpoch = (epoch: Exclude<EpochId, 'all'>) => {
    const ids = quests.filter((q) => q.epochId === epoch).map((q) => q.id);
    return ids.length > 0 && ids.every((id) => solved.has(id));
  };

  if (byEpoch('antiquity')) earned.push('epoch_antiquity');
  if (byEpoch('medieval')) earned.push('epoch_medieval');
  if (byEpoch('age_of_discovery')) earned.push('epoch_discovery');
  if (byEpoch('twentieth_century')) earned.push('epoch_twentieth');

  if (quests.length > 0 && quests.every((q) => solved.has(q.id))) {
    earned.push('archive_master');
  }

  return earned;
}

const EPOCH_ORDER: Array<{ id: Exclude<EpochId, 'all'>; label: string }> = [
  { id: 'antiquity', label: 'Античность' },
  { id: 'medieval', label: 'Средневековье' },
  { id: 'age_of_discovery', label: 'Великие открытия' },
  { id: 'twentieth_century', label: 'XX век' },
];

export function computeEpochCertificates(
  profile: Pick<PlayerProfile, 'id' | 'solvedQuestIds'>,
  quests: QuestCase[]
): EpochCertificateInfo[] {
  const solvedSet = new Set(profile.solvedQuestIds);
  const shortOwner =
    profile.id
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(-6)
      .toUpperCase() || 'ARCHIVE';

  return EPOCH_ORDER.map(({ id, label }) => {
    const epochQuests = quests.filter((q) => q.epochId === id);
    const solvedQuests = epochQuests.filter((q) => solvedSet.has(q.id)).length;
    const completed = epochQuests.length > 0 && solvedQuests === epochQuests.length;
    return {
      epochId: id,
      epochLabel: label,
      totalQuests: epochQuests.length,
      solvedQuests,
      completed,
      questTitles: epochQuests.map((q) => q.title),
      certificateCode: `CQ-${id.slice(0, 3).toUpperCase()}-${shortOwner}`,
    };
  });
}

export function computeDiminishingXp(baseXp: number, attemptNumber: number): number {
  if (attemptNumber <= 1) return baseXp;
  if (attemptNumber === 2) return Math.max(1, Math.round(baseXp * 0.7));
  return Math.max(1, Math.round(baseXp * 0.4));
}
