import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  GitBranch,
  GraduationCap,
  KeyRound,
  LogIn,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type {
  ArchiveIdAuthStatus,
  PlayerProfile,
  QuestProgressRecord,
  UserRole,
} from '../../types/umlDomain';
import { archiveSyncClient } from '../../services/archiveSyncClient';
import { playBrassChime, playErrorTone, playPaperClick } from '../../utils/soundFx';

interface ArchivalIdLoginPanelProps {
  soundEnabled: boolean;
  onAuthenticated: (
    nextProfile: PlayerProfile,
    progressByQuest?: Record<string, QuestProgressRecord>
  ) => void;
  onOpenPrivacy: () => void;
}

const ENTRY_TABS: Array<{
  role: UserRole;
  label: string;
  placeholderId: string;
  hint: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    role: 'player',
    label: 'Ученик',
    placeholderId: 'UCH-1001 или 1001',
    hint: 'Введите выданный учителем ID (или номер), пароль и своё имя. При первом входе ID закрепляется за вашим именем и автоматически забирается через 30 дней без входа.',
    icon: UserCheck,
  },
  {
    role: 'curator',
    label: 'Учитель',
    placeholderId: 'TCH-0101',
    hint: 'Вход в Отдел учителя по служебному ID и паролю, выданному Администратором высшей категории.',
    icon: GraduationCap,
  },
  {
    role: 'historian',
    label: 'Историк',
    placeholderId: 'HIS-0201',
    hint: 'Вход в Отдел историка-автора для создания и редактирования исторических расследований.',
    icon: GitBranch,
  },
  {
    role: 'admin',
    label: 'Администратор',
    placeholderId: 'ADM-0001',
    hint: 'Вход в Отдел администратора с правами высшей категории: управление всеми ролями, ID и системой.',
    icon: ShieldAlert,
  },
];

export const ArchivalIdLoginPanel: React.FC<ArchivalIdLoginPanelProps> = ({
  soundEnabled,
  onAuthenticated,
  onOpenPrivacy,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>('player');
  const [idCode, setIdCode] = useState('');
  const [password, setPassword] = useState('');
  const [personName, setPersonName] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const [idStatus, setIdStatus] = useState<ArchiveIdAuthStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  // First-run admin bootstrap fields (only shown when no admin exists yet)
  const [bootstrapName, setBootstrapName] = useState('');
  const [bootstrapPassword, setBootstrapPassword] = useState('');

  // Optional legacy email / class-PIN fallback drawer
  const [showLegacyAuth, setShowLegacyAuth] = useState(false);
  const [legacyEmail, setLegacyEmail] = useState('');
  const [legacyPassword, setLegacyPassword] = useState('');

  useEffect(() => {
    let active = true;
    archiveSyncClient
      .getArchiveIdAuthStatus()
      .then((st) => {
        if (active) setIdStatus(st);
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentTab = ENTRY_TABS.find((t) => t.role === selectedRole) ?? ENTRY_TABS[0];

  const handleIdLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!idCode.trim() || !password) {
      playErrorTone(soundEnabled);
      setFeedback({ ok: false, text: 'Введите архивный ID (или номер) и пароль.' });
      return;
    }

    setBusy(true);
    try {
      const res = await archiveSyncClient.loginWithArchiveId({
        code: idCode.trim(),
        password,
        name: personName.trim() || undefined,
        roleHint: selectedRole,
        consentAccepted,
      });

      if (!res.ok || !res.profile) {
        playErrorTone(soundEnabled);
        setFeedback({ ok: false, text: res.error || 'Не удалось выполнить вход по ID.' });
        return;
      }

      playBrassChime(soundEnabled);
      onAuthenticated(res.profile, res.progressByQuest);
    } finally {
      setBusy(false);
    }
  };

  const handleBootstrapAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (bootstrapName.trim().length < 2 || bootstrapPassword.length < 4) {
      playErrorTone(soundEnabled);
      setFeedback({
        ok: false,
        text: 'Укажите имя администратора (от 2 символов) и пароль (от 4 символов).',
      });
      return;
    }

    setBusy(true);
    try {
      const res = await archiveSyncClient.bootstrapAdminId({
        name: bootstrapName.trim(),
        password: bootstrapPassword,
      });
      if (!res.ok || !res.profile) {
        playErrorTone(soundEnabled);
        setFeedback({ ok: false, text: res.error || 'Не удалось создать ID администратора.' });
        return;
      }
      playBrassChime(soundEnabled);
      onAuthenticated(res.profile, res.progressByQuest);
    } finally {
      setBusy(false);
    }
  };

  const handleLegacyEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!legacyEmail.trim() || !legacyPassword) {
      playErrorTone(soundEnabled);
      setFeedback({ ok: false, text: 'Введите email и пароль.' });
      return;
    }

    setBusy(true);
    try {
      const res = await archiveSyncClient.loginEmail(legacyEmail.trim(), legacyPassword);
      if (!res.ok || !res.profile) {
        playErrorTone(soundEnabled);
        setFeedback({ ok: false, text: res.error || 'Неверный email или пароль.' });
        return;
      }
      playBrassChime(soundEnabled);
      onAuthenticated(res.profile, res.progressByQuest);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Department Selector */}
      <div className="space-y-2">
        <div className="text-xs font-mono uppercase tracking-wider font-bold text-[#8A1C17]">
          Выберите ваш отдел для входа по личному ID
        </div>
        <div
          className="grid grid-cols-2 lg:grid-cols-4 gap-2"
          role="tablist"
          aria-label="Выбор отдела входа"
        >
          {ENTRY_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = selectedRole === tab.role;
            return (
              <button
                key={tab.role}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  playPaperClick(soundEnabled);
                  setSelectedRole(tab.role);
                  setFeedback(null);
                }}
                className={`min-h-[48px] px-3 py-2.5 border text-left transition-colors flex items-center gap-2.5 cursor-pointer ${
                  active
                    ? 'border-[#5E110E] bg-[#8A1C17] text-[#FBF6EA]'
                    : 'border-[#A69270] bg-[#EFE5CE] hover:bg-[#E7D9BC] text-[#1D150E]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="font-mono text-xs uppercase font-bold tracking-wide">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Focused Login Card for Selected Department */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 p-5 sm:p-6 border border-[#A69270] bg-[#EFE5CE]/75 space-y-4">
          {selectedRole === 'admin' && !loadingStatus && idStatus && !idStatus.adminExists ? (
            <form onSubmit={handleBootstrapAdmin} className="space-y-4">
              <div className="pb-3 border-b border-dashed border-[#A69270] space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-mono uppercase font-bold text-[#8A1C17]">
                  <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Первичная регистрация Главного Администратора</span>
                </div>
                <p className="text-xs text-[#3A2E23] leading-relaxed">
                  В базе ещё нет администратора высшей категории. Создайте свой главный ID{' '}
                  <strong className="font-mono text-[#1D150E]">
                    {idStatus.suggestedAdminCode}
                  </strong>{' '}
                  — после входа вы сможете выпускать ID для учителей, историков и учеников.
                </p>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">
                  Имя администратора *
                </span>
                <input
                  type="text"
                  value={bootstrapName}
                  onChange={(e) => setBootstrapName(e.target.value)}
                  placeholder="Например: Главный хранитель фонда"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">
                  Пароль высшей категории (от 4 символов) *
                </span>
                <input
                  type="password"
                  value={bootstrapPassword}
                  onChange={(e) => setBootstrapPassword(e.target.value)}
                  placeholder="Задайте надёжный пароль"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                />
              </label>

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {busy
                    ? 'Создаём ID…'
                    : `Создать ${idStatus.suggestedAdminCode} и открыть отдел администратора`}
                </span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleIdLogin} className="space-y-4">
              <div className="pb-3 border-b border-dashed border-[#A69270] space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-mono uppercase font-bold text-[#8A1C17]">
                  <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Вход в отдел: {currentTab.label}</span>
                </div>
                <p className="text-xs text-[#3A2E23] leading-relaxed">{currentTab.hint}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-mono uppercase text-[#4A3D2F]">ID / Номер *</span>
                  <input
                    type="text"
                    value={idCode}
                    onChange={(e) => setIdCode(e.target.value)}
                    placeholder={currentTab.placeholderId}
                    autoComplete="username"
                    className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm font-mono uppercase text-[#1D150E]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-mono uppercase text-[#4A3D2F]">Пароль *</span>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Введите пароль"
                    autoComplete="current-password"
                    className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-mono uppercase text-[#4A3D2F]">
                  {selectedRole === 'player'
                    ? 'Ваше имя (закрепляется за этим ID при первом входе)'
                    : 'Имя сотрудника (при первом входе, если ID выдан без имени)'}
                </span>
                <input
                  type="text"
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  placeholder="Например: Артём Смирнов"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#A69270] bg-[#FBF6EA] text-sm text-[#1D150E]"
                />
              </label>

              {selectedRole === 'player' && (
                <label className="flex items-start gap-2.5 text-xs text-[#3A2E23] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-0.5 accent-[#8A1C17]"
                  />
                  <span>
                    Подтверждаю согласие на хранение учебного прогресса по моему ID согласно{' '}
                    <button
                      type="button"
                      onClick={onOpenPrivacy}
                      className="underline text-[#8A1C17] hover:text-[#5E110E] cursor-pointer"
                    >
                      Политике конфиденциальности
                    </button>
                    .
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#5E110E] bg-[#8A1C17] hover:bg-[#701410] text-[#FBF6EA] text-xs font-mono uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{busy ? 'Проверяем допуск…' : `Войти · ${currentTab.label}`}</span>
              </button>
            </form>
          )}

          {feedback && (
            <div
              role="alert"
              className={`p-3 border text-xs font-mono flex items-start gap-2 ${
                feedback.ok
                  ? 'bg-[#E4EDE4] border-[#1C5436]/55 text-[#143D27]'
                  : 'bg-[#F7E6E4] border-[#8A1C17]/55 text-[#5C1410]'
              }`}
            >
              {feedback.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}
        </div>

        {/* Right Info Card: Rules of ID Binding, 30-Day Rule & Department Hierarchy */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 border border-[#A69270] bg-[#FBF6EA] space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono uppercase font-bold text-[#8A1C17]">
              <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Правила архивных ID и сроков</span>
            </div>

            <ul className="space-y-2.5 text-xs text-[#2F251B] leading-relaxed">
              <li className="pb-2 border-b border-dashed border-[#C4B08D]">
                <strong className="text-[#1D150E]">1. Закрепление за именем:</strong> Учитель выдаёт
                ученику простой ID вида <span className="font-mono font-bold">UCH-1001</span> и
                пароль. При первом входе ученик вводит своё имя — ID навсегда привязывается к нему.
              </li>
              <li className="pb-2 border-b border-dashed border-[#C4B08D]">
                <strong className="text-[#8A1C17]">2. Авто-отзыв через 1 месяц (30 дней):</strong>{' '}
                Если ученик не заходит в свой профиль 30 дней подряд, его ID забирается
                автоматически — для возвращения нужно взять новый ID у учителя.
              </li>
              <li>
                <strong className="text-[#1D150E]">3. Изолированные отделы:</strong> Каждый входит
                строго в свой отдел: ученик — в учебный профиль, учитель — в управление классом и ID
                учеников, историк — в редактор дел, администратор — в управление всей системой.
              </li>
            </ul>
          </div>

          <div className="p-4 border border-[#C4B08D] bg-[#F2E9D6] space-y-2">
            <button
              type="button"
              onClick={() => setShowLegacyAuth((v) => !v)}
              className="text-xs font-mono underline text-[#4A3D2F] hover:text-[#8A1C17] cursor-pointer"
            >
              {showLegacyAuth
                ? 'Скрыть дополнительный вход по email'
                : 'Дополнительный вход по email-аккаунту'}
            </button>

            {showLegacyAuth && (
              <form onSubmit={handleLegacyEmailLogin} className="pt-2 space-y-2.5">
                <input
                  type="email"
                  value={legacyEmail}
                  onChange={(e) => setLegacyEmail(e.target.value)}
                  placeholder="Email"
                  className="w-full min-h-[40px] px-3 py-1.5 border border-[#A69270] bg-[#FBF6EA] text-xs text-[#1D150E]"
                />
                <input
                  type="password"
                  value={legacyPassword}
                  onChange={(e) => setLegacyPassword(e.target.value)}
                  placeholder="Пароль"
                  className="w-full min-h-[40px] px-3 py-1.5 border border-[#A69270] bg-[#FBF6EA] text-xs text-[#1D150E]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[40px] px-3 py-1.5 border border-[#A69270] bg-[#EFE5CE] hover:bg-[#E7D9BC] text-xs font-mono uppercase text-[#1D150E] cursor-pointer"
                >
                  Войти по email
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
