# meetrix

Self-hosted feature rich video conferencing microservice

## Layout

```text
apps/
  server/          # API + WebSocket backend
  client/          # Vite/React frontend
  load-test/       # load testing tool
infrastructure/
  docker/          # Compose files for infra / production
  janus/           # Janus Gateway configs
  coturn/          # TURN server configs
packages/
  shared/          # Shared REST and WebSocket schemas used by server + client
```

## Installation

Requires **Node 22** and **Docker**.

```bash
pnpm install
```

## Setup

Copy the env templates, then edit values as needed:

```bash
cp .env.example .env
cp apps/server/.env.example apps/server/.env
cp apps/client/.env.example apps/client/.env
```

- Root `.env` — Compose interpolation (Postgres credentials, ports)
- `apps/server/.env` — backend runtime config (DB, JWT, Janus, TURN)
- `apps/client/.env` — Vite `VITE_*` URLs for the frontend

On a fresh database, start infra first, then run migrations:

```bash
make infra-up-d
make migrate
```

## Commands

### Root

| Command                                     | What it does                               |
| ------------------------------------------- | ------------------------------------------ |
| `pnpm install`                              | Install workspace deps                     |
| `pnpm dev`                                  | Start infra + server + client together     |
| `pnpm run dev:infra`                        | Start Docker infra (foreground)            |
| `pnpm run dev:shared`                       | Watch shared schemas and rebuild on change |
| `pnpm run dev:server`                       | Build shared, then start backend only      |
| `pnpm run dev:client`                       | Build shared, then start frontend only     |
| `pnpm run build`                            | Build shared, client, then server          |
| `pnpm run build:shared`                     | Build the shared schema package            |
| `pnpm run build:client`                     | Build shared, then build client only       |
| `pnpm run build:server`                     | Build shared, then build server only       |
| `pnpm run typecheck`                        | Typecheck packages that support it         |
| `pnpm run lint`                             | Lint the monorepo                          |
| `pnpm run format` / `pnpm run format:check` | Prettier write / check                     |
| `pnpm run test`                             | Build, then run package tests              |

Makefile helpers (also from root):

| Command                 | What it does                                |
| ----------------------- | ------------------------------------------- |
| `make infra-up`         | Start Docker infra (foreground, tails logs) |
| `make infra-up-d`       | Start Docker infra detached                 |
| `make infra-down`       | Stop Docker infra                           |
| `make infra-reset`      | Stop infra and delete volumes               |
| `make infra-logs`       | Tail infra logs (useful after `infra-up-d`) |
| `make migrate`          | Run DB migrations                           |
| `make migrate-generate` | Generate Drizzle migrations                 |
| `make dev`              | Same as `pnpm dev`                          |
| `make dev-server`       | Same as `pnpm run dev:server`               |
| `make dev-client`       | Same as `pnpm run dev:client`               |

### Server (`apps/server`)

| Command                | What it does                 |
| ---------------------- | ---------------------------- |
| `pnpm dev`             | Dev server with hot reload   |
| `pnpm build`           | Compile TypeScript → `dist/` |
| `pnpm start`           | Run compiled server          |
| `pnpm run db:generate` | Generate migrations          |
| `pnpm run db:migrate`  | Apply migrations             |
| `pnpm run db:push`     | Push schema directly (dev)   |
| `pnpm run db:studio`   | Open Drizzle Studio          |
| `pnpm run ws:docs`     | Generate WS schema docs      |
| `pnpm run typecheck`   | Typecheck                    |
| `pnpm run lint`        | ESLint                       |

From the repo root you can also run package scripts with filters, e.g. `pnpm --filter media-server-ws db:migrate`.

### Client (`apps/client`)

| Command         | What it does                                      |
| --------------- | ------------------------------------------------- |
| `pnpm dev`      | Vite on `:5173` (proxies `/api` → `:3000`)        |
| `pnpm build`    | Production build into `apps/server/public/client` |
| `pnpm preview`  | Preview the production build                      |
| `pnpm run lint` | ESLint                                            |

### Docker infra (development)

Starts **postgres**, **janus**, and **coturn**. The Node server and Vite client still run on the host.

```bash
# Start (foreground — tails logs; Ctrl+C stops containers)
make infra-up

# Start detached
make infra-up-d

# Stop
make infra-down

# Stop and wipe DB volume
make infra-reset
```

Typical day-to-day flow (separate terminals):

```bash
make infra-up         # terminal 1 — postgres, janus, coturn
pnpm run dev:server   # terminal 2 — :3000
pnpm run dev:client   # terminal 3 — :5173
```

Or everything at once: `pnpm dev`.

## Production

The client builds into `apps/server/public/client` and is served by the backend.

```bash
# Build image from repo root
docker build -f apps/server/Dockerfile -t meetrix-server:latest .

# Or via Compose (needs apps/server/.env.production on the host)
cp apps/server/.env.example apps/server/.env.production
# edit production values, then:
make prod-up
```
