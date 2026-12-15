# Реестр дефектов (Bug Reports) и отчёт о рефакторинге — ChronoQuest (v1.0.0)

## 1. Зарегистрированные и исправленные ошибки (шаблон Таблицы 2)

### BUG-01 — Разрыв WebSocket HMR в Vite middleware при запуске Express

| Поле | Содержание |
| --- | --- |
| **Заголовок** | `[vite] Error: WebSocket closed without opened` в dev-режиме при монтировании `vite.middlewares` внутри Express |
| **Серьёзность** | Высокая (High) |
| **Шаги воспроизведения** | 1. Запустить приложение командой `npm run dev` (`tsx server.ts`). 2. Открыть главную страницу в браузере или iFrame-превью на порту `3000`. 3. Открыть DevTools → Console. |
| **Ожидаемый результат** | Клиент `@vite/client` либо штатно подключается к общему HTTP-серверу Express по WebSocket, либо HMR корректно отключается при `DISABLE_HMR=true` без необработанных ошибок сокета. |
| **Фактический результат** | `app.listen(...)` создавался скрытно и не передавался в опцию `server.hmr` при вызове `createViteServer({ server: { middlewareMode: true } })`, из-за чего клиент получал `[vite] Error: WebSocket closed without opened` на `/@vite/client:234`. |
| **Окружение** | Linux (Node.js v22), Vite `8.3.0`, Express `4.21.2`, Chrome/Chromium iFrame, `ChronoQuest v0.9.x → v1.0.0`. |
| **Исправление** | Ветка `fix/bug-01-vite-hmr`, Pull Request с `Fixes #1`. В `server.ts` явно создан `const httpServer = http.createServer(app)`, передан в `hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer }`. Регрессионно проверено запуском `npm run dev` и `npm run build`. |

---

### BUG-02 — Несоответствие полей доменных типов `ExplorerLevel` и `EpochCertificateInfo` в `StudentDepartment.tsx`

| Поле | Содержание |
| --- | --- |
| **Заголовок** | Ошибка компиляции TypeScript в Отделе ученика при отображении шкалы XP и прогресса по сертификатам эпох |
| **Серьёзность** | Критическая (Critical — блокирует `tsc --noEmit` и сборку) |
| **Шаги воспроизведения** | 1. Открыть `src/components/departments/StudentDepartment.tsx`. 2. Запустить статическую проверку типов `npm run lint` (`tsc --noEmit`). |
| **Ожидаемый результат** | Использование реальных полей `levelInfo.nextXp` и `cert.solvedQuests` / `cert.completed` из `src/utils/progression.ts` без ошибок типов. |
| **Фактический результат** | Компонент обращался к несуществующим свойствам `levelInfo.nextLevelXp`, `cert.solvedCount` и `cert.unlocked`, что приводило к ошибкам `TS2339`. |
| **Окружение** | TypeScript `5.8.3`, Vite `8.3.0`, компонент `StudentDepartment.tsx`. |
| **Исправление** | Ветка `fix/bug-02-student-department-types`, Pull Request с `Fixes #2`. Поля синхронизированы с контрактом `ExplorerLevel` и `EpochCertificateInfo`. Добавлен регрессионный unit-тест граничных значений уровней и сертификатов в `tests/unit/progression.test.ts`. |

---

### BUG-03 — Невозможность входа учителя при отсутствии переменной `STAFF_ACCESS_PASSCODE`

| Поле | Содержание |
| --- | --- |
| **Заголовок** | Блокировка авторизации учителя и отсутствие ролевой выдачи ID в чистой установке без заранее заданного секрета в `.env` |
| **Серьёзность** | Высокая (High) |
| **Шаги воспроизведения** | 1. Развернуть приложение с пустым `.env`. 2. Нажать кнопку авторизации и попытаться войти как учитель. |
| **Ожидаемый результат** | Администратор высшей категории однократно инициализирует `ADM-0001`, выпускает личные архивные ID учителям (`TCH-*`) и историкам (`HIS-*`), после чего учитель гарантированно входит в Отдел учителя и выдаёт ID ученикам (`UCH-*`). |
| **Фактический результат** | Старая форма повышения прав опиралась только на общий `STAFF_ACCESS_PASSCODE`, из-за чего без настроенного секрета окружения учитель не мог получить доступ к классу. |
| **Окружение** | Full-stack (`server/app.ts`, `server/db.ts`, `src/components/CabinetAuthModal.tsx`), `v0.9.x → v1.0.0`. |
| **Исправление** | Ветка `fix/bug-03-archival-id-teacher-flow`, Pull Request с `Fixes #3`. Реализован поток `/api/auth/bootstrap-admin` → `/api/archive-ids/issue` → `/api/auth/id-login` и изолированный `TeacherDepartment`. Регрессионный тест: `supports Archival ID hierarchy...` в `tests/integration/api.test.ts`. |

---

### BUG-04 — Синхронизация состояния в `useEffect` (`set-state-in-effect`) и сбой `tsc` на папке `coverage/`

| Поле | Содержание |
| --- | --- |
| **Заголовок** | Предупреждения `eslint-plugin-react-hooks` (`react-hooks/set-state-in-effect`) в UI и ошибка `TS6053` при наличии отчёта покрытия `coverage/` |
| **Серьёзность** | Средняя (Medium) |
| **Шаги воспроизведения** | 1. Запустить `npm run test:coverage`. 2. Следом запустить `npm run lint` (`tsc --noEmit && eslint .`). |
| **Ожидаемый результат** | `tsc --noEmit` игнорирует артефакты `coverage/` и `dist/`, а ESLint проходит с результатом 0 ошибок и 0 предупреждений. |
| **Фактический результат** | 1) ESLint фиксировал 13 ошибок и 4 предупреждения (`react-hooks/set-state-in-effect` в `useQuestSessions.ts`, `FolderDeskWorkspace.tsx`, `InteractiveWaxSeal.tsx`, `no-useless-assignment` в `server/app.ts` и др.). 2) `tsconfig.json` включал `coverage/*.js` через дефолтный glob `**/*`. |
| **Окружение** | ESLint `10.16.0`, `eslint-plugin-react-hooks 7.1.1`, TypeScript `5.8.3`. |
| **Исправление** | Ветка `fix/bug-04-eslint-and-tsconfig`, Pull Request с `Fixes #4`. Эффекты сброса переведены на `key`-перемонтирование/явные обработчики, лишние присваивания удалены, а в `tsconfig.json` добавлено `"exclude": ["dist", "coverage", ".data", "scripts"]`. Подтверждено прогоном `npm run lint && npm run format:check`. |

---

## 2. Рефакторинг кода («До» и «После»)

### Рефакторинг 1 — Декомпозиция монолитного `RoleCabinetSection.tsx` (~2900 строк) в изолированные отделы

**Проблема («До»):** логика входа, профиль ученика, управление классом учителя, мастерская историка и панель администратора располагались на одном длинном прокручиваемом листе `RoleCabinetSection.tsx` (> 2800 строк), что затрудняло поддержку, нарушало принцип единственной ответственности (SRP) и смешивало права разных ролей на одном экране.

**Фрагмент «До» (`src/components/RoleCabinetSection.tsx`, упрощённо):**
```tsx
// Один монолитный компонент совмещал формы входа, ученика, учителя, историка и администратора
export const RoleCabinetSection: React.FC<Props> = ({ playerProfile, quests, ... }) => {
  const [classes, setClasses] = useState([]);
  const [adminOverview, setAdminOverview] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');
  // ... свыше 40 состояний useState для 4 несвязанных ролей ...
  return (
    <section>
      {/* На одном листе рендерились подряд блоки Ученика, Учителя, Историка и Админа */}
    </section>
  );
};
```

**Фрагмент «После» (`src/components/CabinetAuthModal.tsx` + `src/components/departments/*`):**
```tsx
{!playerProfile.isRegistered ? (
  <ArchivalIdLoginPanel
    soundEnabled={soundEnabled}
    onAuthenticated={(profile, progress) => {
      onProfileUpdated(profile);
      if (progress && onProgressHydrated) onProgressHydrated(progress);
    }}
  />
) : activeRole === 'player' ? (
  <StudentDepartment playerProfile={playerProfile} quests={quests} ... />
) : activeRole === 'curator' ? (
  <TeacherDepartment playerProfile={playerProfile} quests={quests} ... />
) : activeRole === 'historian' ? (
  <HistorianDepartment playerProfile={playerProfile} quests={quests} ... />
) : (
  <AdminDepartment playerProfile={playerProfile} quests={quests} ... />
)}
```

**Что улучшилось:**
- Размер верхнеуровневого контейнера `CabinetAuthModal.tsx` сократился до **281 строки**.
- Каждая роль изолирована в собственном файле (`StudentDepartment.tsx`, `TeacherDepartment.tsx`, `HistorianDepartment.tsx`, `AdminDepartment.tsx`), не загружает чужое состояние и не отображает лишние инструменты.

---

### Рефакторинг 2 — Вынос бизнес-логики оценивания, XP и санитизации CSV из Express-контроллеров в `server/services/`

**Проблема («До»):** расчёт убывающего XP, сопоставление пар «факт–причина», проверка хронологического порядка, формирование пояснений ошибок и защита CSV от формульных инъекций были встроены напрямую в обработчики маршрутов `server/app.ts`. Это не позволяло тестировать правила оценивания в изоляции без поднятия HTTP-сервера и базы данных.

**Фрагмент «До» (`server/app.ts`):**
```ts
app.post('/api/quests/:id/verify-facts', auth.requireAuth, (req, res) => {
  const matchedIds: string[] = [];
  const explanations: Array<{ factId: string; title: string; detail: string }> = [];
  for (const sol of quest.factStage.solutions) {
    if (submittedLinks[sol.factId] === sol.causeId) {
      matchedIds.push(sol.factId);
    } else { /* ... inline business rules & XP formula ... */ }
  }
  const xpAwarded = !alreadySolved && allCorrect ? computeDiminishingXp(25, attemptNumber) : 0;
  // ... сохранение в БД и ответ HTTP ...
});
```

**Фрагмент «После» (`server/services/questScoringService.ts` и `server/app.ts`):**
```ts
// server/services/questScoringService.ts — чистая функция без зависимости от HTTP/SQLite
export function evaluateFactLinks(params: {
  quest: QuestCaseFull;
  submittedLinks: Record<string, string>;
  attemptNumber: number;
  alreadyAllSolved: boolean;
}): FactMatchingEvaluation { /* детерминированный расчёт без побочных эффектов */ }

// server/app.ts — тонкий контроллер
const evaluation = evaluateFactLinks({
  quest,
  submittedLinks: parsed.data.factLinks,
  attemptNumber,
  alreadyAllSolved: Boolean(existing?.facts_solved),
});
```

**Что улучшилось:**
- Бизнес-правила (`server/services/questScoringService.ts` и `server/services/archiveIdService.ts`) теперь на **98.71% покрыты быстрыми unit-тестами** (время прогона < 55 мс).
- Дублирование формул начисления XP и CSV-экранирования устранено; контроллеры `server/app.ts` отвечают только за HTTP-разбор, авторизацию и вызов сервисов/БД.

---

### Рефакторинг 3 — Централизация конфигурации окружения (`server/config.ts`) и декларативный сброс UI-состояния без `setState` в эффектах

**Проблема («До»):** чтение `process.env.*`, дефолтные порты, путь к SQLite и порог неактивности (`30` дней) были разбросаны по `server.ts`, `server/app.ts` и `server/auth.ts`, а в ряде React-компонентов сброс локального состояния выполнялся императивно внутри `useEffect`, что вызывало двойной рендер и ошибки `react-hooks/set-state-in-effect`.

**Фрагмент «До» (`server/app.ts` и `src/components/FolderDeskWorkspace.tsx`):**
```ts
// Конфигурация читалась точечно по всему коду:
const dbPath = process.env.CHRONO_DB_PATH || path.resolve(process.cwd(), '.data', 'chronoquest.db');
const limitDays = Number(process.env.CHRONO_ARCHIVE_ID_INACTIVITY_DAYS || 30);

// В React: синхронизация пропсов вызывала лишний ре-рендер внутри useEffect
useEffect(() => {
  setActiveStage(initialStage);
}, [quest.id, initialStage]);
```

**Фрагмент «После» (`server/config.ts` и `src/components/CaseFolderModal.tsx`):**
```ts
// server/config.ts — единая точка чтения и нормализации env-переменных
export function loadServerConfig(overrides?: { dbPath?: string; sessionSecret?: string }): ServerConfig {
  const daysRaw = Number(process.env.CHRONO_ARCHIVE_ID_INACTIVITY_DAYS ?? 30);
  return {
    nodeEnv: (process.env.NODE_ENV ?? 'development').trim() || 'development',
    port: Number.isFinite(Number(process.env.PORT)) ? Number(process.env.PORT) : 3000,
    dbPath: overrides?.dbPath ?? (process.env.CHRONO_DB_PATH?.trim() || defaultDbPath),
    archiveIdInactivityDays: Number.isFinite(daysRaw) && daysRaw > 0 ? Math.floor(daysRaw) : 30,
    /* ... */
  };
}

// В React: декларативное перемонтирование по ключу вместо setState внутри useEffect
<FolderDeskWorkspace key={activeQuest.id} quest={activeQuest} ... />
```

**Что улучшилось:**
- Все настройки окружения собраны в одном типизированном объекте `ServerConfig` со **100% покрытием unit-тестами**.
- Устранены каскадные рендеры React, а линтер ESLint подтверждает **0 ошибок и 0 предупреждений**.
