# Meetrix

Meetrix is a self-hosted video conferencing system built around a **Selective Forwarding Unit (SFU)**. It provides browser-based meetings with room links, audio/video, screen sharing, chat, and participant interactions, while the media and application services run on infrastructure you operate.

[Get started](#getting-started) · [Architecture](#architecture) · [Self-hosting](#self-hosting)

## Meetrix in use

**Home**

![Meetrix home page with room creation and join options](docs/homepage.png)

**Meeting**

![Meetrix meeting view with participant tiles and call controls](docs/call-grid.png)

## Capabilities

- **Meetings:** one-to-one calls and group conferences with real-time chat, screen sharing, and reactions.
- **Host moderation:** control participant microphone and camera access or remove participants from a call.
- **Network resilience:** Simulcast quality layers, STUN/TURN routing, ICE restarts.
- **API and operations:** Swagger API documentation, Docker Compose deployment, and WebRTC connection statistics for troubleshooting.

## Architecture

Participants publish media to Janus, which selectively forwards feeds to other participants. The Meetrix server coordinates room state, authentication, and signaling; media flows through the SFU rather than through the application server. coturn provides TURN relay connectivity when a direct media path is unavailable.

| Component                           | Responsibility                                                                   |
| ----------------------------------- | -------------------------------------------------------------------------------- |
| Infrastructure (`infrastructure/`)  | Docker Compose, Janus, and coturn configuration                                  |
| Server (`apps/server/`)             | REST API, WebSocket signaling, authentication, database access, and WebRTC stats |
| Client (`apps/client/`)             | Browser app for creating/joining rooms and participating in calls                |
| Shared schemas (`packages/shared/`) | Request and WebSocket message validation shared by client and server             |
| Load test (`apps/load-test/`)       | Utility for exercising the service under load                                    |

### Services and stack

| Layer                    | Technology                                  |
| ------------------------ | ------------------------------------------- |
| Media routing            | Janus WebRTC Gateway (SFU), coturn (TURN)   |
| Application              | Node.js 22, TypeScript, Express, WebSockets |
| Data                     | PostgreSQL 15, Drizzle ORM                  |
| Reconnection handling    | Redis                                       |
| Web client               | React 19, Vite 7, Tailwind CSS 4, Zustand   |
| Shared validation        | Zod                                         |
| API documentation        | Swagger                                     |
| Load testing             | Puppeteer                                   |
| Workspace and deployment | pnpm, Docker Compose, AWS EC2               |

### Docker services

In development, Docker runs PostgreSQL, Janus, and coturn; the API server and Vite client run locally. In production, Docker runs all four services, and the server container serves the built client. Both Compose configurations use host networking. Janus binds its RTP UDP range (`10000–60000`) directly on the host rather than relying on Docker port mappings. The production PostgreSQL service listens on loopback, and its data is stored in a named volume.

## Getting started

### Requirements

- Node.js 22
- pnpm 9 or newer (`corepack enable` is recommended)
- Docker Engine and Docker Compose

### Local development

From the repository root:

```bash
pnpm install
cp .env.example .env
cp apps/server/.env.example apps/server/.env
cp apps/client/.env.example apps/client/.env
make infra-up-d
make migrate
pnpm dev
```

Open the client at [http://localhost:5173](http://localhost:5173). The root `pnpm dev` command starts the shared-schema watcher, infrastructure, server, and client. Stop the Docker services with `make infra-down`.

### Local service URLs

| Service                  | Address                             |
| ------------------------ | ----------------------------------- |
| Web client               | `http://localhost:5173`             |
| API and WebSocket server | `http://localhost:3000`             |
| REST API docs            | `http://localhost:3000/api/docs`    |
| WebSocket docs           | `http://localhost:3000/api/ws-docs` |

## Self-hosting

1. Copy the root Compose template and configure production database credentials:

   ```bash
   cp .env.example .env.production
   ```

   Set `POSTGRES_DB`, `POSTGRES_USER`, and `POSTGRES_PASSWORD`. These are the same infrastructure variables used in development. `SERVER_PORT` can optionally change the application port from `3000`.

2. Create the server environment file and set production secrets:

   ```bash
   cp apps/server/.env.example apps/server/.env.production
   ```

   Set strong `JWT_SUPER_ADMIN_SECRET`, `JWT_USER_SECRET`, and `TURN_SECRET` values. Set `TURN_SERVER_URL` to the public hostname or IP that meeting participants can reach. Compose configures the server's database and Janus connection for host networking.

3. Update the public address and TURN authentication settings in `infrastructure/janus/janus.jcfg` and `infrastructure/coturn/turnserver.dev.conf`. These files contain example/development settings; coturn's shared secret must match `TURN_SECRET`.

4. Build and start the production stack:

   ```bash
   make prod-up
   ```

Configure TLS at a reverse proxy. Allow the application port, Janus signaling ports, coturn `3478` (TCP/UDP), and Janus RTP UDP ports `10000–60000` through the host firewall. Back up the PostgreSQL volume. Stop the stack with `make prod-down`.

## Commands

| Command                               | Description                                           |
| ------------------------------------- | ----------------------------------------------------- |
| `pnpm dev`                            | Start development infrastructure and applications     |
| `pnpm run build`                      | Build shared schemas, client, and server              |
| `pnpm run typecheck`                  | Typecheck workspace packages                          |
| `pnpm run lint`                       | Lint the repository                                   |
| `make infra-up` / `make infra-up-d`   | Start development containers in foreground/background |
| `make infra-logs` / `make infra-down` | View container logs / stop development containers     |
| `make migrate`                        | Apply database migrations                             |
| `make prod-up` / `make prod-down`     | Build and start / stop the production stack           |

## Package documentation

- [Server: architecture, API, configuration, and commands](apps/server/README.md)
- [Client: meeting flow, configuration, and commands](apps/client/README.md)
