/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  ArrowDownRight,
  Compass,
  Flag,
  HelpCircle,
  KeyRound,
  Menu,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { QUEST_CASES, type QuestCase } from './data/quests';
import { useQuestSessions } from './hooks/useQuestSessions';
import type { FeedbackReportType, PlayerProfile, QuestProgressRecord } from './types/umlDomain';
import { archiveSyncClient, createInitialOfflineProfile } from './services/archiveSyncClient';
import { ArchivalExhibitionBoard } from './components/ArchivalExhibitionBoard';
import { QuestCatalog } from './components/QuestCatalog';
import { MethodologyMicroscopeSection } from './components/MethodologyMicroscopeSection';
import { ArchiveDustOverlay } from './components/ArchiveDustOverlay';
import { CrimsonPinDot, VintagePaperclip } from './components/ArchivalDateMarker';
import { ArchivalGlossaryPopover } from './components/ArchivalGlossaryPopover';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OnboardingModal } from './components/OnboardingModal';
import { PrivacyPolicyModal } from './components/PrivacyPolicyModal';
import { FeedbackReportModal } from './components/FeedbackReportModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';

const CaseFolderModal = lazy(() =>
  import('./components/CaseFolderModal').then((m) => ({ default: m.CaseFolderModal }))
);
const ArchivalAuthenticityDesk = lazy(() =>
  import('./components/ArchivalAuthenticityDesk').then((m) => ({
    default: m.ArchivalAuthenticityDesk,
  }))
);
const CabinetAuthModal = lazy(() =>
  import('./components/CabinetAuthModal').then((m) => ({
    default: m.CabinetAuthModal,
  }))
);
import {
  playFolderOpenAmbient,
  playTypewriterHover,
  stopArchiveAmbient,
  syncArchiveAmbient,
  unlockAudioContext,
} from './utils/soundFx';
import { applyInkBlotsAcrossDocument } from './utils/inkBlots';

const STORAGE_KEY = 'chronoquest_solved_timelines_v1';
const ONBOARDING_SEEN_KEY = 'chronoquest_onboarding_seen_v1';

export default function App() {
  const [questsList, setQuestsList] = useState<QuestCase[]>(QUEST_CASES);
  const [activeQuestId, setActiveQuestId] = useState<string>(QUEST_CASES[0].id);
  const [caseOpenNonce, setCaseOpenNonce] = useState<number>(0);
  const [isCaseFolderOpen, setIsCaseFolderOpen] = useState(false);
  const [isCabinetOpen, setIsCabinetOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [heroImgError, setHeroImgError] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(ONBOARDING_SEEN_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [feedbackModal, setFeedbackModal] = useState<{
    isOpen: boolean;
    questId: string | null;
    questTitle: string | null;
    defaultType: FeedbackReportType;
    nonce: number;
  }>({
    isOpen: false,
    questId: null,
    questTitle: null,
    defaultType: 'feedback',
    nonce: 0,
  });

  const [solvedQuestIds, setSolvedQuestIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });

  const [progressByQuest, setProgressByQuest] = useState<Record<string, QuestProgressRecord>>({});

  const [playerProfile, setPlayerProfile] = useState<PlayerProfile>(() => {
    const cached = archiveSyncClient.readOfflineSnapshot();
    if (cached?.profile) return cached.profile;
    return createInitialOfflineProfile(solvedQuestIds);
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(solvedQuestIds));
    } catch {
      // Ignore storage errors cleanly
    }
  }, [solvedQuestIds]);

  useEffect(() => {
    let active = true;
    archiveSyncClient.fetchPublicQuests().then((loaded) => {
      if (active && loaded.length > 0) {
        setQuestsList(loaded);
      }
    });

    archiveSyncClient.connect().then((connected) => {
      if (!active) return;
      const snap = archiveSyncClient.readOfflineSnapshot();
      const hydrated = archiveSyncClient.getHydratedProgress();
      if (connected && snap?.profile) {
        setPlayerProfile(snap.profile);
        setProgressByQuest(hydrated);
        const solvedFromServer = Object.values(hydrated)
          .filter((p) => p.timelineSolved)
          .map((p) => p.questId);
        const combinedSolved = Array.from(
          new Set([...snap.profile.solvedQuestIds, ...solvedFromServer])
        );
        if (combinedSolved.length > 0 || snap.profile.isRegistered) {
          setSolvedQuestIds(combinedSolved);
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    syncArchiveAmbient(soundEnabled);

    const handleUnlock = () => unlockAudioContext(soundEnabled);
    const handleVisibilityChange = () => syncArchiveAmbient(soundEnabled);

    window.addEventListener('pointerdown', handleUnlock, { passive: true });
    window.addEventListener('keydown', handleUnlock, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const handleMouseOver = (e: MouseEvent) => {
      if (!soundEnabled) return;
      const target = e.target as HTMLElement | null;
      const control = target?.closest('button, a[href]') as HTMLElement | null;
      if (!control) return;
      if (control instanceof HTMLButtonElement && control.disabled) return;
      const related = e.relatedTarget as Node | null;
      if (related && control.contains(related)) return;
      playTypewriterHover(soundEnabled);
    };

    document.addEventListener('mouseover', handleMouseOver);
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('mouseover', handleMouseOver);
      stopArchiveAmbient();
    };
  }, [soundEnabled]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('dossier-scroll-ready');

    const revealIfInView = (el: Element) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight - 16 && rect.bottom > 0) {
        el.classList.add('dossier-in-view');
        return true;
      }
      return false;
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('dossier-in-view');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.04, rootMargin: '0px 0px -16px 0px' }
    );

    const observeSheets = () => {
      applyInkBlotsAcrossDocument();
      document.querySelectorAll('.dossier-sheet').forEach((sheet) => {
        if (sheet.classList.contains('dossier-in-view')) return;
        if (!revealIfInView(sheet)) {
          observer.observe(sheet);
        }
      });
    };

    observeSheets();

    const mutationObserver = new MutationObserver(() => {
      observeSheets();
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
      root.classList.remove('dossier-scroll-ready');
    };
  }, []);

  const activeQuest = questsList.find((q) => q.id === activeQuestId) ?? questsList[0];

  const handleOpenCaseFolder = (questId?: string) => {
    if (questId) {
      setActiveQuestId(questId);
    }
    setCaseOpenNonce((n) => n + 1);
    setIsCaseFolderOpen(true);
    playFolderOpenAmbient(soundEnabled, 'dossier');
  };

  const handleCloseOnboarding = () => {
    setIsOnboardingOpen(false);
    try {
      window.localStorage.setItem(ONBOARDING_SEEN_KEY, '1');
    } catch {
      // Ignore storage errors cleanly
    }
  };

  const handleProgressHydrated = (nextProgress: Record<string, QuestProgressRecord>) => {
    setProgressByQuest(nextProgress);
    const solvedFromServer = Object.values(nextProgress)
      .filter((p) => p.timelineSolved)
      .map((p) => p.questId);
    setSolvedQuestIds(solvedFromServer);
  };

  const controller = useQuestSessions({
    quests: questsList,
    activeQuest,
    playerProfile,
    solvedQuestIds,
    progressByQuest,
    soundEnabled,
    onProfileUpdated: setPlayerProfile,
    onMarkSolved: (questId) => {
      setSolvedQuestIds((prev) => (prev.includes(questId) ? prev : [...prev, questId]));
    },
  });

  return (
    <div className="min-h-screen archival-desk text-[#1D150E] flex flex-col relative">
      <ArchiveDustOverlay />
      <ArchivalGlossaryPopover />
      <OfflineIndicator />

      {/* TOP BAR CONTRACT: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 archival-paper border-b-2 border-[#A69270]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            className="brand-wordmark text-2xl sm:text-[1.75rem] font-bold tracking-tight text-[#1B140E] whitespace-nowrap shrink-0"
          >
            ChronoQuest
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm text-[#3A2E23]"
            aria-label="Основная навигация"
          >
            <a
              href="#chronicle"
              className="hover:text-[#8A1C17] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Панорама
            </a>
            <a
              href="#methodology"
              className="hover:text-[#8A1C17] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Методика
            </a>
            <a
              href="#cases"
              className="hover:text-[#8A1C17] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Опись дел
            </a>
            <a
              href="#expertise"
              className="hover:text-[#8A1C17] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Экспертиза
            </a>
          </nav>

          {/* Zone 3: Primary Authorization / Role Cabinet action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsCabinetOpen(true)}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-none border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] text-xs font-mono tracking-wide uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {playerProfile.isRegistered ? (
                <>
                  <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {playerProfile.role === 'curator'
                      ? 'Кабинет · Учитель'
                      : playerProfile.role === 'historian'
                        ? 'Кабинет · Автор'
                        : playerProfile.role === 'admin'
                          ? 'Кабинет · Админ'
                          : `Кабинет · ${playerProfile.name.trim().split(/\s+/)[0] || 'Игрок'}`}
                  </span>
                </>
              ) : (
                <>
                  <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Авторизация</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="md:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 border border-[#A69270] bg-[#F7F0E0] text-[#1D150E]"
              aria-label={mobileNavOpen ? 'Закрыть меню' : 'Открыть меню'}
              aria-expanded={mobileNavOpen}
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile drawer nav */}
        {mobileNavOpen && (
          <nav
            className="md:hidden border-t border-[#A69270] archival-paper px-4 py-3 flex flex-col gap-2 text-sm text-[#362B20]"
            aria-label="Мобильная навигация"
          >
            <a
              href="#chronicle"
              onClick={() => setMobileNavOpen(false)}
              className="py-2.5 hover:text-[#8A1C17]"
            >
              Панорама
            </a>
            <a
              href="#methodology"
              onClick={() => setMobileNavOpen(false)}
              className="py-2.5 hover:text-[#8A1C17]"
            >
              Методика
            </a>
            <a
              href="#cases"
              onClick={() => setMobileNavOpen(false)}
              className="py-2.5 hover:text-[#8A1C17]"
            >
              Опись дел
            </a>
            <a
              href="#expertise"
              onClick={() => setMobileNavOpen(false)}
              className="py-2.5 hover:text-[#8A1C17]"
            >
              Экспертиза
            </a>
          </nav>
        )}
      </header>

      <main id="top" className="flex-1 overflow-x-clip py-8 sm:py-12 space-y-12">
        {/* HERO DOCUMENT SHEET */}
        <section>
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="dossier-sheet stacked-document border border-[#A69270] p-6 sm:p-10 relative">
              <VintagePaperclip className="hidden sm:block absolute -top-3.5 right-8 z-20 -rotate-[6deg]" />
              {/* Top Archival Registry Masthead & Rubber Ink Stamp */}
              <div className="pb-4 mb-6 border-b-2 border-double border-[#A69270] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 font-mono text-xs text-[#4A3D2F]">
                  <div className="font-bold text-[#1D150E] tracking-wide">
                    ГЛАВНЫЙ АРХИВ ВРЕМЕНИ · ФОНД № CQ-2026
                  </div>
                  <div>ДЕЛО ОБ ИСТОРИЧЕСКОЙ ПОДЛИННОСТИ · В 4 ЭПОХАХ</div>
                </div>

                <div className="ink-stamp px-3 py-1.5 text-[11px] leading-tight uppercase tracking-wider self-start sm:self-center select-none">
                  <div>АРХИВ РАССЕКРЕЧЕН</div>
                  <div>ОРИГИНАЛЫ ПОДЛИННЫ · ДОПУСК АГЕНТА</div>
                </div>
              </div>

              {/* Hero Split: Left Editorial Copy & Clean Archival CTA, Right Large Aged Folder & Map */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-2 items-center">
                <div className="lg:col-span-5 space-y-5 relative z-10 lg:pr-4">
                  <h1 className="text-3xl sm:text-4xl lg:text-[2.5rem] font-bold text-[#1B140E] leading-[1.1] [text-wrap:balance]">
                    Восстановите подлинную нить истории.
                  </h1>

                  <p className="text-base text-[#292017] leading-[1.68]">
                    Интерактивная детективная платформа в формате мобильной игры. Работайте с
                    гравированными картами, сверяйте сочетаемость фактов и скрепляйте сургучной
                    печатью подлинные временные линии.
                  </p>

                  <div className="border-y border-[#C4B08D] py-3 space-y-1 font-mono text-xs text-[#4A3D2F]">
                    <div className="dossier-ink-line">
                      <span className="text-[#8A1C17] font-bold">Хронология:</span>{' '}
                      <span className="inline-flex items-center gap-1.5 tabular-nums font-semibold text-[#1D150E] border-b border-dashed border-[#8A1C17]/55">
                        <CrimsonPinDot size="sm" />
                        <span>490 до н.э. — 1945 н.э.</span>
                      </span>
                    </div>
                    <div className="dossier-ink-line">
                      <span className="text-[#8A1C17] font-bold">Формат:</span>{' '}
                      <span className="text-[#1D150E]">интерактивное полевое досье</span>
                    </div>
                  </div>

                  {/* Clean Archival Rectangular CTA + Guide + PWA Install */}
                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleOpenCaseFolder(activeQuest.id)}
                      className="min-h-[44px] inline-flex items-center gap-2 px-5 py-3 border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] text-xs font-mono font-bold uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Начать расследование</span>
                      <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsOnboardingOpen(true)}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-3 border border-[#A69270] bg-[#EFE5CE] hover:bg-[#E7D9BC] text-[#1D150E] text-xs font-mono uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5 text-[#8A1C17]" aria-hidden="true" />
                      <span>Как играть</span>
                    </button>

                    <PWAInstallButton />
                  </div>
                </div>

                {/* Right Extra-Large Heavily Aged Folder & Map */}
                <div className="lg:col-span-7 flex items-center justify-center">
                  <div className="w-full lg:w-[116%] lg:-mr-8 lg:-my-3">
                    {!heroImgError ? (
                      <img
                        src="/assets/images/hero_folder_aged_large_1794560316867.jpg"
                        alt="Сильно состаренная архивная папка Chrono Archive со сгибами, пятнами времени и латунными уголками поверх старинной карты Европы с красными нитями расследования и лупой"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgError(true)}
                        className="w-full h-auto block mix-blend-multiply brightness-[1.03] contrast-[1.05] saturate-[0.95] select-none"
                      />
                    ) : (
                      <div className="w-full aspect-[4/3] flex flex-col items-center justify-center p-8 text-center">
                        <Compass className="w-10 h-10 text-[#8A6220] mb-3" aria-hidden="true" />
                        <p className="font-display text-2xl text-[#1D150E]">ChronoQuest</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Lower Archival Pillars (§ 01 - § 04) Styled as Tactile Dossier Index Cards */}
              <div className="mt-8 pt-6 border-t-2 border-double border-[#A69270]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5 font-mono text-[11px] uppercase tracking-wider text-[#5C4D3B]">
                  <span>Регламент следствия · 4 опоры дознания</span>
                  <span>Формуляр № 01/А</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Card 01 */}
                  <article className="manila-folder-sheet p-5 relative flex flex-col justify-between">
                    <span
                      className="absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t border-l border-[#8A6220]/70"
                      aria-hidden="true"
                    />
                    <span
                      className="absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b border-r border-[#8A6220]/70"
                      aria-hidden="true"
                    />

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="px-2 py-0.5 border border-[#8F1D14]/70 text-[#8F1D14] font-mono text-[10px] font-bold uppercase tracking-wider -rotate-2">
                          § 01 · Картография
                        </span>
                        <svg
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-hidden="true"
                          className="text-[#5C4D3B] shrink-0"
                        >
                          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.3" />
                          <polygon points="12,5 14.5,11.5 12,14 9.5,11.5" fill="#8A1C17" />
                          <polygon
                            points="12,19 14.5,12.5 12,10 9.5,12.5"
                            stroke="currentColor"
                            strokeWidth="1.1"
                          />
                        </svg>
                      </div>

                      <h3 className="font-display text-lg font-bold text-[#1B140E] leading-snug mb-2">
                        Гравированные карты
                      </h3>
                      <p className="text-sm text-[#362B20] leading-relaxed">
                        Определяйте подлинные координаты, торговые пути и проливы по архивным
                        донесениям.
                      </p>
                    </div>

                    <div className="mt-4 pt-2.5 border-t border-[#C4B08D] font-mono text-[10px] uppercase tracking-wider text-[#5C4D3B] flex items-center justify-between">
                      <span>Этап I</span>
                      <span className="text-[#1D150E] font-bold">Координаты</span>
                    </div>
                  </article>

                  {/* Card 02 */}
                  <article className="manila-folder-sheet p-5 relative flex flex-col justify-between">
                    <span
                      className="absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t border-l border-[#8A6220]/70"
                      aria-hidden="true"
                    />
                    <span
                      className="absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b border-r border-[#8A6220]/70"
                      aria-hidden="true"
                    />

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="px-2 py-0.5 border border-[#8F1D14]/70 text-[#8F1D14] font-mono text-[10px] font-bold uppercase tracking-wider -rotate-2">
                          § 02 · Экспертиза
                        </span>
                        <svg
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-hidden="true"
                          className="text-[#5C4D3B] shrink-0"
                        >
                          <circle
                            cx="10.5"
                            cy="10.5"
                            r="6"
                            stroke="currentColor"
                            strokeWidth="1.3"
                          />
                          <line
                            x1="15"
                            y1="15"
                            x2="20"
                            y2="20"
                            stroke="#8A1C17"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                          />
                          <line
                            x1="8"
                            y1="10.5"
                            x2="13"
                            y2="10.5"
                            stroke="currentColor"
                            strokeWidth="1.1"
                          />
                        </svg>
                      </div>

                      <h3 className="font-display text-lg font-bold text-[#1B140E] leading-snug mb-2">
                        Сочетаемость фактов
                      </h3>
                      <p className="text-sm text-[#362B20] leading-relaxed">
                        Связывайте события с их реальными причинами, отделяя легенды от исторических
                        фактов.
                      </p>
                    </div>

                    <div className="mt-4 pt-2.5 border-t border-[#C4B08D] font-mono text-[10px] uppercase tracking-wider text-[#5C4D3B] flex items-center justify-between">
                      <span>Этап II</span>
                      <span className="text-[#1D150E] font-bold">Причины</span>
                    </div>
                  </article>

                  {/* Card 03 */}
                  <article className="manila-folder-sheet p-5 relative flex flex-col justify-between">
                    <span
                      className="absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t border-l border-[#8A6220]/70"
                      aria-hidden="true"
                    />
                    <span
                      className="absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b border-r border-[#8A6220]/70"
                      aria-hidden="true"
                    />

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="px-2 py-0.5 border border-[#8F1D14]/70 text-[#8F1D14] font-mono text-[10px] font-bold uppercase tracking-wider -rotate-2">
                          § 03 · Хроника
                        </span>
                        <svg
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-hidden="true"
                          className="text-[#5C4D3B] shrink-0"
                        >
                          <line
                            x1="6"
                            y1="4"
                            x2="18"
                            y2="4"
                            stroke="currentColor"
                            strokeWidth="1.4"
                          />
                          <line
                            x1="6"
                            y1="20"
                            x2="18"
                            y2="20"
                            stroke="currentColor"
                            strokeWidth="1.4"
                          />
                          <path
                            d="M8 4C8 8.5 12 10.5 12 12C12 13.5 8 15.5 8 20H16C16 15.5 12 13.5 12 12C12 10.5 16 8.5 16 4H8Z"
                            stroke="currentColor"
                            strokeWidth="1.2"
                          />
                          <path d="M9.5 18.5H14.5L12 15.5L9.5 18.5Z" fill="#8A1C17" />
                        </svg>
                      </div>

                      <h3 className="font-display text-lg font-bold text-[#1B140E] leading-snug mb-2">
                        Временные линии
                      </h3>
                      <p className="text-sm text-[#362B20] leading-relaxed">
                        Выстраивайте события в точном порядке и скрепляйте восстановленную правду
                        печатью.
                      </p>
                    </div>

                    <div className="mt-4 pt-2.5 border-t border-[#C4B08D] font-mono text-[10px] uppercase tracking-wider text-[#5C4D3B] flex items-center justify-between">
                      <span>Этап III</span>
                      <span className="text-[#1D150E] font-bold">Хронология</span>
                    </div>
                  </article>

                  {/* Card 04 */}
                  <article className="manila-folder-sheet p-5 relative flex flex-col justify-between">
                    <span
                      className="absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t border-l border-[#8A6220]/70"
                      aria-hidden="true"
                    />
                    <span
                      className="absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b border-r border-[#8A6220]/70"
                      aria-hidden="true"
                    />

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="px-2 py-0.5 border border-[#8F1D14]/70 text-[#8F1D14] font-mono text-[10px] font-bold uppercase tracking-wider -rotate-2">
                          § 04 · Школа и PWA
                        </span>
                        <svg
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-hidden="true"
                          className="text-[#5C4D3B] shrink-0"
                        >
                          <circle
                            cx="12"
                            cy="12"
                            r="8"
                            fill="#8A1C17"
                            fillOpacity="0.16"
                            stroke="#8A1C17"
                            strokeWidth="1.3"
                          />
                          <circle
                            cx="12"
                            cy="12"
                            r="5"
                            stroke="#8A1C17"
                            strokeWidth="1"
                            strokeDasharray="2 1.5"
                          />
                          <path
                            d="M9.5 12L11.2 13.7L14.8 10"
                            stroke="#8A1C17"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>

                      <h3 className="font-display text-lg font-bold text-[#1B140E] leading-snug mb-2">
                        Мобильный архив
                      </h3>
                      <p className="text-sm text-[#362B20] leading-relaxed">
                        Устанавливается как приложение, работает на уроке по коду класса без почты и
                        сохраняет прогресс.
                      </p>
                    </div>

                    <div className="mt-4 pt-2.5 border-t border-[#C4B08D] font-mono text-[10px] uppercase tracking-wider text-[#5C4D3B] flex items-center justify-between">
                      <span>Режим</span>
                      <span className="text-[#1D150E] font-bold">Школьный + PWA</span>
                    </div>
                  </article>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION I: GLOBAL CARTOGRAPHIC EXHIBITION BOARD & CHRONICLE */}
        <ArchivalExhibitionBoard
          activeQuestId={activeQuestId}
          solvedQuestIds={solvedQuestIds}
          soundEnabled={soundEnabled}
          controller={controller}
          onToggleSound={() => setSoundEnabled((v) => !v)}
          onSelectQuest={(questId) => {
            setActiveQuestId(questId);
          }}
          onOpenCaseFolder={handleOpenCaseFolder}
        />

        {/* METHODOLOGY DOCUMENT SHEET WITH VINTAGE MICROSCOPE */}
        <MethodologyMicroscopeSection />

        {/* FILTERABLE QUEST DOSSIER CATALOG */}
        <QuestCatalog
          activeQuestId={activeQuestId}
          solvedQuestIds={solvedQuestIds}
          soundEnabled={soundEnabled}
          onSelectQuest={handleOpenCaseFolder}
        />

        {/* ARCHIVAL AUTHENTICITY & PRIMARY SOURCE VERIFICATION DESK */}
        <ErrorBoundary fallbackTitle="Сбой раздела экспертизы">
          <Suspense
            fallback={
              <div className="max-w-6xl mx-auto px-4 py-8 font-mono text-xs text-[#4A3D2F]">
                Загрузка стола экспертизы…
              </div>
            }
          >
            <ArchivalAuthenticityDesk
              soundEnabled={soundEnabled}
              onSelectQuest={handleOpenCaseFolder}
            />
          </Suspense>
        </ErrorBoundary>
      </main>

      {isCabinetOpen && (
        <ErrorBoundary fallbackTitle="Сбой окна авторизации и кабинета">
          <Suspense fallback={null}>
            <CabinetAuthModal
              isOpen={isCabinetOpen}
              playerProfile={playerProfile}
              quests={questsList}
              soundEnabled={soundEnabled}
              onProfileUpdated={setPlayerProfile}
              onProgressHydrated={handleProgressHydrated}
              onOpenCaseFolder={(questId) => {
                setIsCabinetOpen(false);
                handleOpenCaseFolder(questId);
              }}
              onOpenPrivacy={() => setIsPrivacyOpen(true)}
              onClose={() => setIsCabinetOpen(false)}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {isCaseFolderOpen && (
        <ErrorBoundary fallbackTitle="Сбой открытой папки дела">
          <Suspense fallback={null}>
            <CaseFolderModal
              isOpen={isCaseFolderOpen}
              quest={activeQuest}
              quests={questsList}
              openNonce={caseOpenNonce}
              controller={controller}
              playerProfile={playerProfile}
              soundEnabled={soundEnabled}
              onSwitchQuest={handleOpenCaseFolder}
              onProfileUpdated={setPlayerProfile}
              onToggleSound={() => setSoundEnabled((v) => !v)}
              onReportFactError={(questId, questTitle) =>
                setFeedbackModal((prev) => ({
                  isOpen: true,
                  questId,
                  questTitle,
                  defaultType: 'fact_error',
                  nonce: prev.nonce + 1,
                }))
              }
              onClose={() => setIsCaseFolderOpen(false)}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      <OnboardingModal
        isOpen={isOnboardingOpen}
        onClose={handleCloseOnboarding}
        onStartCase={() => {
          handleCloseOnboarding();
          handleOpenCaseFolder(activeQuest.id);
        }}
      />

      <PrivacyPolicyModal isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} />

      <FeedbackReportModal
        key={feedbackModal.nonce}
        isOpen={feedbackModal.isOpen}
        questId={feedbackModal.questId}
        questTitle={feedbackModal.questTitle}
        defaultType={feedbackModal.defaultType}
        onClose={() => setFeedbackModal((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* QUIET ARCHIVAL FOOTER */}
      <footer className="border-t-2 border-[#A69270] archival-paper py-8 mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-[#4A3D2F]">
          <div className="space-y-1">
            <div className="brand-wordmark text-xl font-bold text-[#1B140E]">ChronoQuest</div>
            <p className="font-mono">
              ОТКРЫТЫЙ АРХИВ ИСТОРИЧЕСКИХ РАССЛЕДОВАНИЙ · ХРОНИКА ПОДЛИННЫХ ДАТ
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-mono">
            <a href="#chronicle" className="hover:text-[#8A1C17] transition-colors">
              Панорама
            </a>
            <a href="#cases" className="hover:text-[#8A1C17] transition-colors">
              Опись дел
            </a>
            <button
              type="button"
              onClick={() => setIsCabinetOpen(true)}
              className="hover:text-[#8A1C17] transition-colors cursor-pointer"
            >
              Авторизация и кабинет
            </button>
            <button
              type="button"
              onClick={() => setIsPrivacyOpen(true)}
              className="inline-flex items-center gap-1 hover:text-[#8A1C17] transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Конфиденциальность</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setFeedbackModal((prev) => ({
                  isOpen: true,
                  questId: null,
                  questTitle: null,
                  defaultType: 'feedback',
                  nonce: prev.nonce + 1,
                }))
              }
              className="inline-flex items-center gap-1 hover:text-[#8A1C17] transition-colors cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Сообщить об ошибке / Отзыв</span>
            </button>
            <span className="tabular-nums">© 2026 ChronoQuest</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
