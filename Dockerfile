FROM node:22-slim AS builder

WORKDIR /app

COPY package.json package-lock.json* bun.lock* ./
RUN npm ci --legacy-peer-deps

COPY . .
RUN npm run build

FROM node:22-slim AS runner

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV CHRONO_DB_PATH=/app/.data/chronoquest.db

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev --legacy-peer-deps && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server ./server
COPY --from=builder /app/server.ts ./server.ts
COPY --from=builder /app/src/data/quests.ts ./src/data/quests.ts
COPY --from=builder /app/src/utils/progression.ts ./src/utils/progression.ts
COPY --from=builder /app/src/types ./src/types
COPY --from=builder /app/docs ./docs

RUN mkdir -p /app/.data/backups && chown -R node:node /app
USER node

EXPOSE 3000

CMD ["node", "server.ts"]
