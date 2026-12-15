# Changelog

Все заметные изменения проекта **ChronoQuest — Тёмный архив времени** документируются в этом файле.
Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/), а версионирование следует [Semantic Versioning (SemVer)](https://semver.org/lang/ru/).

## [1.0.0] - 2026-12-09

### Added (`feat:`)
- **Иерархическая авторизация по личным архивным ID**: выпуск кодов для ролей `UCH-*` (ученик), `TCH-*` (учитель), `HIS-*` (историк), `ADM-*` (администратор высшей категории) с поддержкой короткого числового входа и привязкой ID к имени ученика при первом входе (`server/services/archiveIdService.ts`).
- **Автоматический отзыв ID через 30 дней неактивности**: серверный контроль `last_login_at`, автоматическая деактивация просроченных ученических ID (`inactivity_30d`) и интерфейс переактивации/выдачи в Отделе учителя и Отделе администратора.
- **Изолированные ролевые отделы**: разделение интерфейса на `ArchivalIdLoginPanel`, `StudentDepartment`, `TeacherDepartment`, `HistorianDepartment` и `AdminDepartment` внутри модального окна `CabinetAuthModal` без смешения ролей на одном листе.
- **Конфигурация и чистые бизнес-сервисы**: выделены `server/config.ts`, `server/services/archiveIdService.ts` и `server/services/questScoringService.ts`.
- **Модульное и интеграционное тестирование**: добавлены 16 unit-тестов (`tests/unit/*.test.ts`) и 8 интеграционных тестов (`tests/integration/api.test.ts`) с контролем покрытия ≥ 60% через `@vitest/coverage-v8`.
- **CI/CD и контейнеризация**: настроены `.github/workflows/ci.yml`, `Dockerfile`, `docker-compose.yml`, ESLint + Prettier.

### Changed (`refactor:`)
- Декомпозиция монолитного `RoleCabinetSection.tsx` (~2900 строк) в изолированные модули отделов в `src/components/departments/`.
- Вынос логики расчёта XP, оценки карты/фактов/хронологии и CSV-экранирования из `server/app.ts` в `server/services/questScoringService.ts`.
- Перенос управления допуском и кабинетом из нижней секции страницы в верхнее окно «Авторизация».

### Fixed (`fix:`)
- **BUG-01**: Устранена ошибка `[vite] Error: WebSocket closed without opened` в `server.ts` за счёт привязки общего `http.Server` к `hmr` в режиме Vite middleware.
- **BUG-02**: Исправлены несоответствия типов `ExplorerLevel.nextXp` и `EpochCertificateInfo.solvedQuests`/`completed` в `StudentDepartment.tsx`.
- **BUG-03**: Устранена блокировка входа учителя при пустом `STAFF_ACCESS_PASSCODE` за счёт выдачи служебных ID администратором высшей категории (`ADM-0001`).
- **BUG-04**: Устранены предупреждения ESLint (`react-hooks/set-state-in-effect`, `no-useless-assignment`, `no-misleading-character-class`) и неиспользуемые импорты на сервере и клиенте.
