import questsPublicData from './questsPublic.json' with { type: 'json' };

export type EpochId = 'all' | 'antiquity' | 'medieval' | 'age_of_discovery' | 'twentieth_century';

export interface MapNode {
  id: string;
  name: string;
  x: number; // SVG 0-400 coordinate
  y: number; // SVG 0-300 coordinate
  coordsLabel: string;
  note: string;
}

export interface FactItem {
  id: string;
  dateLabel: string;
  title: string;
  location: string;
}

export interface CauseItem {
  id: string;
  label: string;
  detail: string;
}

export interface FactPairExplanation {
  factId: string;
  causeId: string;
  insight: string;
}

export interface TimelineMilestone {
  id: string;
  order?: number;
  yearLabel?: string;
  title: string;
  geography: string;
  causeSummary: string;
}

export interface HistoricalFactNote {
  id: string;
  title: string;
  sourceOrPeriod: string;
  detail: string;
}

export interface QuestCase {
  id: string;
  caseNumber: string;
  title: string;
  subtitle: string;
  epochId: Exclude<EpochId, 'all'>;
  epochLabel: string;
  dateSpan: string;
  region: string;
  coordinates: string;
  duration: string;
  image: string;
  imageAlt: string;
  summary: string;
  historicalMyth: string;
  sourceUrl: string;
  sourceTitle: string;
  licenseNote: string;
  mapStage: {
    mapRegion: 'mediterranean' | 'central_asia' | 'atlantic_magellan' | 'europe';
    mapImage: string;
    clueTitle: string;
    clueText: string;
    nodes: MapNode[];
  };
  factStage: {
    instruction: string;
    facts: FactItem[];
    causes: CauseItem[];
  };
  timelineStage: {
    instruction: string;
    milestones: TimelineMilestone[];
    initialOrder: string[];
  };
  historicalFacts: HistoricalFactNote[];
}

export interface QuestCaseFull extends Omit<QuestCase, 'mapStage' | 'factStage' | 'timelineStage'> {
  restoredTruth: string;
  mapStage: QuestCase['mapStage'] & {
    targetNodeId: string;
    successFeedback: string;
  };
  factStage: QuestCase['factStage'] & {
    solutions: FactPairExplanation[];
  };
  timelineStage: {
    instruction: string;
    milestones: Array<Required<TimelineMilestone>>;
    initialOrder: string[];
  };
}

export const QUEST_CASES: QuestCase[] = questsPublicData as QuestCase[];
