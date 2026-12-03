# Build from the monorepo root:
#   docker build -f apps/server/Dockerfile .
FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.2.1 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/server/package.json ./apps/server/
COPY apps/client/package.json ./apps/client/
COPY packages/shared/package.json ./packages/shared/
RUN pnpm install --filter media-server-ws... --filter client... --frozen-lockfile

FROM base AS build
COPY --from=deps /app ./
COPY tsconfig.base.json tsconfig.json ./
COPY packages/shared ./packages/shared
COPY apps/server ./apps/server
COPY apps/client ./apps/client

ARG VITE_API_URL=/api
ARG VITE_WS_URL=
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_WS_URL=$VITE_WS_URL

RUN pnpm --filter @meetrix/shared build
RUN pnpm --filter client build
RUN pnpm --filter media-server-ws build

FROM base AS production
ENV NODE_ENV=production
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/server/package.json ./apps/server/
COPY packages/shared/package.json ./packages/shared/
RUN pnpm install --filter media-server-ws... --prod --frozen-lockfile --ignore-scripts

COPY --from=build /app/packages/shared/dist ./packages/shared/dist
COPY --from=build /app/apps/server/dist ./apps/server/dist
COPY --from=build /app/apps/server/src/lib ./apps/server/dist/lib
COPY --from=build /app/apps/server/public ./apps/server/public
COPY --from=build /app/apps/server/start-production.sh ./apps/server/start-production.sh
COPY --from=build /app/apps/server/healthcheck.js ./apps/server/healthcheck.js
COPY --from=build /app/apps/server/src/core/database/migrations ./apps/server/src/core/database/migrations
COPY --from=build /app/apps/server/drizzle.config.ts ./apps/server/drizzle.config.ts

WORKDIR /app/apps/server
EXPOSE 3000
CMD ["sh", "./start-production.sh"]
