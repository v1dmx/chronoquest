# Security Summary

По итогам аудита проекта **ChronoQuest** устранены серверные и клиентские уязвимости, а хранилище переведено на SQLite:

1. **Исключён зашитый секрет и подделка сессий:** убран резервный ключ `'chronoquest-archival-dev-key'`; подпись токенов (HMAC-SHA256 с проверкой `timingSafeEqual`) использует `process.env.CHRONO_SESSION_SECRET` или эфемерный криптографически случайный ключ при старте. Токены передаются через `HttpOnly` cookie (`SameSite=None; Secure; Partitioned` на HTTPS / `SameSite=Lax` локально) и заголовок `Authorization: Bearer` (хранится только в памяти JS, без записи в `localStorage`).
2. **Серверный контроль ролей и доступа:** новые сессии всегда создаются с ролью `player` и случайным `userId` (`crypto.randomUUID()`). Клиентские поля `role`, `xp`, `solvedQuestIds` и `userId` на `/api/auth/session` и `/api/sync` игнорируются. Роли `curator` и `historian` защищены серверным кодом доступа (`STAFF_ACCESS_PASSCODE` или однократная первичная установка с `scrypt`-хешированием в SQLite `server_config`).
3. **Защита от накрутки прогресса и утечки ответов:** `GET /api/quests/:questId/scenes` удаляет ключи ответов (`isOptimal`, `outcomeNarrative`, `hintNote`, `factCard`) до прохождения узла. Повторное прохождение узла в `/api/scenes/evaluate` не начисляет XP и не накручивает счётчики точности. Запечатывание хронологии проверяется на сервере (`POST /api/quests/:questId/seal-timeline`) перед начислением `+40 XP`.
4. **Модерация сценариев и изоляция журналов:** сценарии, созданные историками-авторами, получают статус `pending` и попадают в общий каталог только после одобрения куратором (`POST /api/curator/scenarios/:id/moderate`). Все операции с журналом расследований (`/api/archive-log/:questId`) привязаны строго к владельцу текущей аутентифицированной сессии.
5. **Заголовки, валидация, лимиты и SQLite:** подключены `zod`, `helmet` (совместимый с iframe), `express-rate-limit` (включая строгий лимит на подбор кода доступа), строгий CORS и транзакционная база данных `node:sqlite` (WAL-режим в `.data/chronoquest.db`).

## PoC Verification

Все ключевые сценарии защиты и бизнес-логики подтверждены автоматизированными интеграционными тестами в `tests/server.test.ts` (in-memory SQLite + реальные HTTP-запросы к Express):

- **Попытка подделки роли и XP при старте сессии и синхронизации:** отправка `role: 'curator'`, `xp: 99999`, `solvedQuestIds` на `POST /api/auth/session` и `POST /api/sync` отклоняется — сервер выдаёт роль `player` и обновляет только `name` и `groupLabel`.
- **Попытка доступа игрока к маршрутам куратора и автора:** `GET /api/curator/leaderboard` и `POST /api/author/scenarios` возвращают `403 Forbidden` для роли `player`.
- **Повторная первичная установка кода доступа:** после первой активации через `POST /api/auth/claim-staff-passcode` повторный вызов другим пользователем возвращает `409 Conflict`, неверный код на `POST /api/auth/elevate` возвращает `403 Forbidden`.
- **Утечка правильных ответов и накрутка статистики:** `GET /api/quests/alexandria/scenes` не содержит `isOptimal` и `factCard`; повторная отправка `POST /api/scenes/evaluate` по уже пройденному узлу возвращает `xpAwarded: 0` и не увеличивает `totalDecisions`.
- **Подмена порядка хронологии:** `POST /api/quests/:questId/seal-timeline` с неверным порядком возвращает `422`, и только точный порядок начисляет `+40 XP` один раз.
- **Изоляция журнала и модерация:** сценарий в статусе `pending` скрыт от анонимных запросов до одобрения куратором; второй пользователь не видит записей журнала первого пользователя.
