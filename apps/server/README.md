# Meetrix server

The server provides the HTTP API and WebSocket signaling for Meetrix. It coordinates rooms and participants, validates requests using schemas from `@meetrix/shared`, stores application data in PostgreSQL, and connects to Janus for WebRTC media sessions.

## Architecture

Meetrix uses a **Selective Forwarding Unit (SFU)** architecture. Clients publish audio/video feeds to Janus, which forwards selected feeds to other participants. Media is routed through the SFU rather than sent as separate peer-to-peer streams from each participant to every other participant. The server handles room state, authentication, signaling, and Janus session coordination; coturn provides TURN relay connectivity when needed.

```text
Browser client ── HTTP / WebSocket signaling ──> Meetrix server ──> PostgreSQL
      │                                               │
      │ WebRTC media (publish / subscribe)            │ Janus control
      └────────────────────> Janus SFU <──────────────┘
                                  │
                       coturn relay when needed
```

## Components

- `src/core/server/` — Express app, health, room, and stats routes
- `src/core/ws/` — authenticated WebSocket connection and room event handling
- `src/core/sfu-client/` and `src/core/sfu-manager/` — Janus client and media session coordination
- `src/core/auth/` — user token handling
- `src/core/database/` — PostgreSQL access, Drizzle schema, repositories, and migrations
- `src/lib/rtcstats-*` — WebRTC statistics collection and processing
- `../../packages/shared/` — shared request and WebSocket message schemas

## API

The API is mounted under `/api`:

| Route                                    | Purpose                                                |
| ---------------------------------------- | ------------------------------------------------------ |
| `GET /api/health`                        | Server health                                          |
| `GET /api/health/db`                     | Database connectivity                                  |
| `GET /api/health/detailed`               | Detailed health information                            |
| `POST /api/room/create`                  | Create a room                                          |
| `GET /api/room/:roomId`                  | Read room information                                  |
| `POST /api/room/:roomId/join`            | Join a room and receive a user token                   |
| `POST /api/room/:roomId/leave`           | Leave a room                                           |
| `PUT /api/room/:roomId`                  | Update a room (host operation)                         |
| `DELETE /api/room/:roomId`               | Delete a room (host operation)                         |
| `GET /api/stats/rooms`                   | List rooms and participant counts for stats inspection |
| `GET /api/stats/rooms/:roomId/users`     | Inspect participants and processed stats availability  |
| `GET /api/stats/users/:userId/processed` | Retrieve processed WebRTC stats                        |

Interactive REST documentation is served at `/api/docs`; WebSocket protocol documentation is at `/api/ws-docs`. The realtime endpoint is `/api/socket` and requires the room user token.

## Configuration

The server reads environment variables from its working directory. For local development, copy `apps/server/.env.example` to `apps/server/.env`. For Compose production, configure `apps/server/.env.production`; Compose supplies the container-specific database host/port and Janus WebSocket address.

Required settings include PostgreSQL connection credentials, `JWT_SUPER_ADMIN_SECRET`, `JWT_USER_SECRET`, `SFU_WS_URI`, and `TURN_SECRET`. `TURN_SERVER_URL` must be a hostname or address reachable by meeting clients. Other options control server port, CORS, room/participant limits, logging, and RTC stats directories. Use strong secrets in any deployment reachable by other users.

## Development commands

Run from the repository root:

```bash
pnpm --filter media-server-ws dev
pnpm --filter media-server-ws build
pnpm --filter media-server-ws db:migrate
pnpm --filter media-server-ws db:generate
pnpm --filter media-server-ws db:studio
pnpm --filter media-server-ws typecheck
```

Start PostgreSQL, Janus, and coturn first with `make infra-up-d`. Apply migrations with `make migrate`. The production Docker image runs migrations before starting the server.

## Main dependencies

Node.js 22, TypeScript, Express, `ws`, PostgreSQL, Drizzle ORM, Zod, Janus Gateway, and coturn. Package dependencies are listed in `package.json`.
