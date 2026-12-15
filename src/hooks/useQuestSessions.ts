import { useCallback, useEffect, useState } from 'react';
import { QUEST_CASES, type QuestCase } from '../data/quests';
import type { PlayerProfile, QuestProgressRecord } from '../types/umlDomain';
import { archiveSyncClient } from '../services/archiveSyncClient';
import { playBrassChime, playErrorTone, playPaperClick, playWaxStamp } from '../utils/soundFx';
import type { MarginHintData } from '../components/MarginStickyNote';

export type StageKey = 'map' | 'facts' | 'timeline' | 'scenes';

const CASE_SESSIONS_STORAGE_KEY = 'chronoquest_case_sessions_v1';

export interface QuestSessionState {
  stage: StageKey;
  selectedMapNode: string | null;
  mapSelectionCorrect: boolean | null;
  mapSolved: boolean;
  mapFeedback: string | null;
  mapSourceUrl: string | null;
  mapSourceTitle: string | null;
  mapAttempts: number;
  activeFactId: string | null;
  factLinks: Record<string, string>;
  verifiedFactIds: string[];
  solvedFactInsights: Array<{ factId: string; causeId: string; insight: string }>;
  factExplanations: Array<{ factId: string; title: string; detail: string }>;
  factFeedback: string | null;
  factFeedbackType: 'neutral' | 'error' | 'success';
  factSourceUrl: string | null;
  factSourceTitle: string | null;
  factAttempts: number;
  timelineOrder: string[];
  timelineSolved: boolean;
  timelineError: string | null;
  timelineSourceUrl: string | null;
  timelineSourceTitle: string | null;
  timelineAttempts: number;
  revealedMilestoneYears: Record<string, string>;
  restoredTruth: string | null;
  lastXpToast: string | null;
}

export const FACT_LETTERS = ['А', 'Б', 'В'] as const;
const STAGE_DWELL_HINT_SECONDS = 15;

export function createInitialSession(
  quest: QuestCase,
  serverRecord?: QuestProgressRecord | null
): QuestSessionState {
  if (serverRecord) {
    return {
      stage: serverRecord.timelineSolved ? 'timeline' : 'map',
      selectedMapNode: serverRecord.selectedMapNode,
      mapSelectionCorrect: serverRecord.mapSolved ? true : null,
      mapSolved: serverRecord.mapSolved,
      mapFeedback: serverRecord.mapFeedback ?? null,
      mapSourceUrl: quest.sourceUrl,
      mapSourceTitle: quest.sourceTitle,
      mapAttempts: serverRecord.mapAttempts,
      activeFactId:
        quest.factStage.facts.find((f) => !serverRecord.verifiedFactIds.includes(f.id))?.id ?? null,
      factLinks: serverRecord.factLinks ?? {},
      verifiedFactIds: serverRecord.verifiedFactIds ?? [],
      solvedFactInsights: serverRecord.solvedFactInsights ?? [],
      factExplanations: [],
      factFeedback:
        serverRecord.verifiedFactIds.length === quest.factStage.facts.length
          ? 'Все три причинно-следственные связи подтверждены.'
          : null,
      factFeedbackType:
        serverRecord.verifiedFactIds.length === quest.factStage.facts.length
          ? 'success'
          : 'neutral',
      factSourceUrl: quest.sourceUrl,
      factSourceTitle: quest.sourceTitle,
      factAttempts: serverRecord.factAttempts ?? 0,
      timelineOrder:
        serverRecord.timelineOrder.length === quest.timelineStage.milestones.length
          ? serverRecord.timelineOrder
          : [...quest.timelineStage.initialOrder],
      timelineSolved: serverRecord.timelineSolved,
      timelineError: null,
      timelineSourceUrl: quest.sourceUrl,
      timelineSourceTitle: quest.sourceTitle,
      timelineAttempts: serverRecord.timelineAttempts ?? 0,
      revealedMilestoneYears: serverRecord.revealedMilestoneYears ?? {},
      restoredTruth: serverRecord.restoredTruth ?? null,
      lastXpToast: null,
    };
  }

  return {
    stage: 'map',
    selectedMapNode: null,
    mapSelectionCorrect: null,
    mapSolved: false,
    mapFeedback: null,
    mapSourceUrl: quest.sourceUrl,
    mapSourceTitle: quest.sourceTitle,
    mapAttempts: 0,
    activeFactId: quest.factStage.facts[0]?.id ?? null,
    factLinks: {},
    verifiedFactIds: [],
    solvedFactInsights: [],
    factExplanations: [],
    factFeedback: null,
    factFeedbackType: 'neutral',
    factSourceUrl: quest.sourceUrl,
    factSourceTitle: quest.sourceTitle,
    factAttempts: 0,
    timelineOrder: [...quest.timelineStage.initialOrder],
    timelineSolved: false,
    timelineError: null,
    timelineSourceUrl: quest.sourceUrl,
    timelineSourceTitle: quest.sourceTitle,
    timelineAttempts: 0,
    revealedMilestoneYears: {},
    restoredTruth: null,
    lastXpToast: null,
  };
}

interface UseQuestSessionsParams {
  quests: QuestCase[];
  activeQuest: QuestCase;
  playerProfile: PlayerProfile;
  solvedQuestIds: string[];
  progressByQuest?: Record<string, QuestProgressRecord>;
  soundEnabled: boolean;
  onProfileUpdated: (nextProfile: PlayerProfile) => void;
  onMarkSolved: (questId: string) => void;
}

export interface QuestSessionController {
  session: QuestSessionState;
  factsAllSolved: boolean;
  isCurrentStageSolved: boolean;
  isVerifying: boolean;
  stageNumber: number;
  showStickyNote: boolean;
  marginHint: MarginHintData | null;
  setStage: (stage: StageKey) => void;
  handleSelectMapNode: (nodeId: string) => void;
  handlePickFact: (factId: string) => void;
  handlePickCause: (causeId: string) => void;
  handleVerifyFactLinks: () => void;
  handleMoveMilestone: (index: number, direction: -1 | 1) => void;
  handleVerifyTimeline: () => Promise<boolean>;
  handleResetQuest: () => void;
  requestManualHint: () => void;
  dismissHint: () => void;
  getSolvedProgressForQuest: (questId: string) => number;
}

export function useQuestSessions({
  quests,
  activeQuest,
  playerProfile,
  solvedQuestIds,
  progressByQuest,
  soundEnabled,
  onProfileUpdated,
  onMarkSolved,
}: UseQuestSessionsParams): QuestSessionController {
  const [dwellSeconds, setDwellSeconds] = useState(0);
  const [wrongAttemptsOnStage, setWrongAttemptsOnStage] = useState(0);
  const [hintDismissed, setHintDismissed] = useState(false);
  const [manualHintRequested, setManualHintRequested] = useState(false);
  const [serverHint, setServerHint] = useState<MarginHintData | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const [sessions, setSessions] = useState<Record<string, QuestSessionState>>(() => {
    let saved: Record<string, QuestSessionState> = {};
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(CASE_SESSIONS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            saved = parsed as Record<string, QuestSessionState>;
          }
        }
      } catch {
        saved = {};
      }
    }

    const initial: Record<string, QuestSessionState> = {};
    quests.forEach((q) => {
      if (progressByQuest?.[q.id]) {
        initial[q.id] = createInitialSession(q, progressByQuest[q.id]);
      } else if (saved[q.id]) {
        initial[q.id] = {
          ...createInitialSession(q, null),
          ...saved[q.id],
        };
      } else {
        initial[q.id] = createInitialSession(q, null);
      }
    });
    return initial;
  });

  useEffect(() => {
    if (!progressByQuest) return;
    setSessions((prev) => {
      const next = { ...prev };
      quests.forEach((q) => {
        if (progressByQuest[q.id]) {
          const currentStage = prev[q.id]?.stage;
          const hydrated = createInitialSession(q, progressByQuest[q.id]);
          next[q.id] = {
            ...hydrated,
            stage: currentStage ?? hydrated.stage,
          };
        } else if (!prev[q.id]) {
          next[q.id] = createInitialSession(q, null);
        }
      });
      return next;
    });
  }, [progressByQuest, quests]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CASE_SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // Ignore storage quota errors
    }
  }, [sessions]);

  const session = sessions[activeQuest.id] ?? createInitialSession(activeQuest, null);
  const factsAllSolved = session.verifiedFactIds.length === activeQuest.factStage.facts.length;
  const isCurrentStageSolved =
    session.stage === 'map'
      ? session.mapSolved
      : session.stage === 'facts'
        ? factsAllSolved
        : session.stage === 'timeline'
          ? session.timelineSolved
          : false;

  useEffect(() => {
    setDwellSeconds(0);
    setWrongAttemptsOnStage(0);
    setHintDismissed(false);
    setManualHintRequested(false);
    setServerHint(null);
  }, [activeQuest.id, session.stage]);

  useEffect(() => {
    if (isCurrentStageSolved || session.stage === 'scenes') return;
    const timer = window.setInterval(() => {
      setDwellSeconds((prev) => (prev < STAGE_DWELL_HINT_SECONDS ? prev + 1 : prev));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeQuest.id, session.stage, isCurrentStageSolved]);

  const hintTriggered =
    !isCurrentStageSolved &&
    session.stage !== 'scenes' &&
    (manualHintRequested || dwellSeconds >= STAGE_DWELL_HINT_SECONDS || wrongAttemptsOnStage >= 2);

  const timelineOrderKey = session.timelineOrder.join(',');

  useEffect(() => {
    if (!hintTriggered || session.stage === 'scenes' || hintDismissed) return;
    let active = true;
    archiveSyncClient
      .fetchMarginHint({
        questId: activeQuest.id,
        stage: session.stage,
        selectedMapNode: session.selectedMapNode,
        verifiedFactIds: session.verifiedFactIds,
        timelineOrder: session.timelineOrder,
      })
      .then((hint) => {
        if (active && hint) {
          setServerHint(hint);
        }
      });
    return () => {
      active = false;
    };
  }, [
    hintTriggered,
    hintDismissed,
    activeQuest.id,
    session.stage,
    session.selectedMapNode,
    session.verifiedFactIds,
    session.timelineOrder,
    timelineOrderKey,
  ]);

  const showStickyNote = !!serverHint && hintTriggered && !hintDismissed;

  const updateSession = useCallback(
    (questId: string, updater: (curr: QuestSessionState) => QuestSessionState) => {
      const targetQuest = quests.find((q) => q.id === questId) ?? QUEST_CASES[0];
      setSessions((prev) => {
        const current = prev[questId] ?? createInitialSession(targetQuest, null);
        return {
          ...prev,
          [questId]: updater(current),
        };
      });
    },
    [quests]
  );

  const setStage = (stage: StageKey) => {
    playPaperClick(soundEnabled);
    updateSession(activeQuest.id, (curr) => ({ ...curr, stage, lastXpToast: null }));
  };

  const handleSelectMapNode = async (nodeId: string) => {
    if (isVerifying) return;
    setIsVerifying(true);
    const questId = activeQuest.id;
    try {
      const result = await archiveSyncClient.verifyMapNode(questId, nodeId);
      if (result.correct) {
        playBrassChime(soundEnabled);
      } else {
        playErrorTone(soundEnabled);
        if (!session.mapSolved) {
          setWrongAttemptsOnStage((n) => n + 1);
        }
      }

      onProfileUpdated(result.profile);
      updateSession(questId, (curr) => ({
        ...curr,
        selectedMapNode: nodeId,
        mapSelectionCorrect: result.correct,
        mapSolved: result.progress.mapSolved,
        mapFeedback: result.feedback,
        mapSourceTitle: result.sourceTitle,
        mapSourceUrl: result.sourceUrl,
        mapAttempts: result.attempts,
        lastXpToast:
          result.xpAwarded > 0 ? `+${result.xpAwarded} XP (попытка № ${result.attempts})` : null,
      }));
    } catch (err) {
      playErrorTone(soundEnabled);
      updateSession(questId, (curr) => ({
        ...curr,
        selectedMapNode: nodeId,
        mapSelectionCorrect: false,
        mapFeedback:
          err instanceof Error
            ? err.message
            : 'Для проверки координат требуется подключение к серверу архива.',
      }));
    } finally {
      setIsVerifying(false);
    }
  };

  const handlePickFact = (factId: string) => {
    if (session.verifiedFactIds.includes(factId)) return;
    playPaperClick(soundEnabled);
    updateSession(activeQuest.id, (curr) => ({
      ...curr,
      activeFactId: factId,
      factFeedback: null,
      factExplanations: [],
    }));
  };

  const handlePickCause = (causeId: string) => {
    if (!session.activeFactId) return;
    if (session.verifiedFactIds.includes(session.activeFactId)) return;
    const lockedByVerified = session.verifiedFactIds.some(
      (fid) => session.factLinks[fid] === causeId
    );
    if (lockedByVerified) return;

    playPaperClick(soundEnabled);
    updateSession(activeQuest.id, (curr) => {
      const nextLinks = { ...curr.factLinks };
      Object.keys(nextLinks).forEach((fid) => {
        if (nextLinks[fid] === causeId && !curr.verifiedFactIds.includes(fid)) {
          delete nextLinks[fid];
        }
      });
      if (curr.activeFactId) {
        nextLinks[curr.activeFactId] = causeId;
      }

      const nextUnlinked = activeQuest.factStage.facts.find(
        (f) => !curr.verifiedFactIds.includes(f.id) && !nextLinks[f.id]
      );

      return {
        ...curr,
        factLinks: nextLinks,
        activeFactId: nextUnlinked?.id ?? curr.activeFactId,
        factFeedback: null,
        factExplanations: [],
      };
    });
  };

  const handleVerifyFactLinks = async () => {
    const totalFacts = activeQuest.factStage.facts.length;
    const linkedCount = Object.keys(session.factLinks).length;

    if (linkedCount < totalFacts) {
      playErrorTone(soundEnabled);
      updateSession(activeQuest.id, (curr) => ({
        ...curr,
        factFeedback: 'Соедините все три события с причинами перед проверкой.',
        factFeedbackType: 'error',
      }));
      return;
    }

    if (isVerifying) return;
    setIsVerifying(true);
    const questId = activeQuest.id;

    try {
      const result = await archiveSyncClient.verifyFactLinks(questId, session.factLinks);
      onProfileUpdated(result.profile);

      if (result.allCorrect) {
        playBrassChime(soundEnabled);
      } else {
        playErrorTone(soundEnabled);
        setWrongAttemptsOnStage((n) => n + 1);
      }

      const firstRemaining = activeQuest.factStage.facts.find(
        (f) => !result.verifiedFactIds.includes(f.id)
      );

      updateSession(questId, (curr) => ({
        ...curr,
        verifiedFactIds: result.verifiedFactIds,
        factLinks: result.progress.factLinks,
        solvedFactInsights: result.insights,
        factExplanations: result.explanations,
        activeFactId: result.allCorrect ? null : (firstRemaining?.id ?? null),
        factFeedback: result.feedback,
        factFeedbackType: result.allCorrect ? 'success' : 'error',
        factSourceUrl: result.sourceUrl,
        factSourceTitle: result.sourceTitle,
        factAttempts: result.attempts,
        lastXpToast:
          result.xpAwarded > 0 ? `+${result.xpAwarded} XP (попытка № ${result.attempts})` : null,
      }));
    } catch (err) {
      playErrorTone(soundEnabled);
      updateSession(questId, (curr) => ({
        ...curr,
        factFeedback:
          err instanceof Error
            ? err.message
            : 'Для сверки причинно-следственных связей требуется связь с сервером.',
        factFeedbackType: 'error',
      }));
    } finally {
      setIsVerifying(false);
    }
  };

  const handleMoveMilestone = (index: number, direction: -1 | 1) => {
    if (session.timelineSolved) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= session.timelineOrder.length) return;

    playPaperClick(soundEnabled);
    updateSession(activeQuest.id, (curr) => {
      const next = [...curr.timelineOrder];
      const temp = next[index];
      next[index] = next[targetIndex];
      next[targetIndex] = temp;
      return {
        ...curr,
        timelineOrder: next,
        timelineError: null,
      };
    });
  };

  const handleVerifyTimeline = async (): Promise<boolean> => {
    if (isVerifying) return false;
    setIsVerifying(true);
    const questId = activeQuest.id;
    try {
      const res = await archiveSyncClient.sealTimelineOnServer(
        playerProfile,
        questId,
        session.timelineOrder
      );
      if (res.profile) {
        onProfileUpdated(res.profile);
      }

      if (res.verified) {
        playWaxStamp(soundEnabled);
        updateSession(questId, (curr) => ({
          ...curr,
          timelineSolved: true,
          timelineError: null,
          timelineAttempts: res.attempts,
          revealedMilestoneYears: res.revealedMilestoneYears ?? curr.revealedMilestoneYears,
          restoredTruth: res.restoredTruth ?? curr.restoredTruth,
          timelineSourceUrl: res.sourceUrl ?? curr.timelineSourceUrl,
          timelineSourceTitle: res.sourceTitle ?? curr.timelineSourceTitle,
          lastXpToast:
            res.xpAwarded > 0
              ? `+${res.xpAwarded} XP · Дело закрыто (попытка № ${res.attempts})`
              : null,
        }));
        onMarkSolved(questId);
        return true;
      } else {
        playErrorTone(soundEnabled);
        setWrongAttemptsOnStage((n) => n + 1);
        updateSession(questId, (curr) => ({
          ...curr,
          timelineAttempts: res.attempts || curr.timelineAttempts + 1,
          timelineError:
            res.error ||
            'Порядок вех не совпадает с архивом. Выстройте события от самого раннего к позднему.',
          timelineSourceUrl: res.sourceUrl ?? curr.timelineSourceUrl,
          timelineSourceTitle: res.sourceTitle ?? curr.timelineSourceTitle,
        }));
        return false;
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResetQuest = () => {
    playPaperClick(soundEnabled);
    setDwellSeconds(0);
    setWrongAttemptsOnStage(0);
    setHintDismissed(false);
    setManualHintRequested(false);
    setServerHint(null);
    setSessions((prev) => ({
      ...prev,
      [activeQuest.id]: createInitialSession(activeQuest, null),
    }));
  };

  const requestManualHint = () => {
    playPaperClick(soundEnabled);
    setManualHintRequested(true);
    setHintDismissed(false);
  };

  const dismissHint = () => {
    playPaperClick(soundEnabled);
    setHintDismissed(true);
  };

  const getSolvedProgressForQuest = (questId: string) => {
    const s = sessions[questId];
    if (!s) return solvedQuestIds.includes(questId) ? 5 : 0;
    return (s.mapSolved ? 1 : 0) + s.verifiedFactIds.length + (s.timelineSolved ? 1 : 0);
  };

  const stageNumber =
    session.stage === 'map'
      ? 1
      : session.stage === 'facts'
        ? 2
        : session.stage === 'timeline'
          ? 3
          : 4;

  return {
    session,
    factsAllSolved,
    isCurrentStageSolved,
    isVerifying,
    stageNumber,
    showStickyNote,
    marginHint: serverHint,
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
    getSolvedProgressForQuest,
  };
}
