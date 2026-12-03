# Meetrix

Meetrix is a self-hosted video conferencing system. It combines a browser client, an application server, and WebRTC media services to create and join meetings on infrastructure you operate.

<!-- Screenshots can be added here. -->

## System structure

Meetrix is organized as a pnpm workspace. The client and server share request and WebSocket message schemas from `packages/shared`.

| Part           | Location           | Responsibility                                                                              |
| -------------- | ------------------ | ------------------------------------------------------------------------------------------- |
| Infrastructure | `infrastructure/`  | Docker Compose definitions and Janus/coturn configuration                                   |
| Server         | `apps/server/`     | REST API, WebSocket signaling, authentication, database access, and WebRTC stats processing |
| Client         | `apps/client/`     | Browser meeting interface, room creation/joining, media controls, chat, and reactions       |
| Shared package | `packages/shared/` | Zod schemas and types used by both client and server                                        |
| Load testing   | `apps/load-test/`  | Utility for exercising the service under load                                               |

### Services and dependencies

| Service or package | Technology                                | Role                                                                     |
| ------------------ | ----------------------------------------- | ------------------------------------------------------------------------ |
| Database           | PostgreSQL 15                             | Stores rooms, participants, messages, and related application data       |
| Media server       | Janus WebRTC Gateway                      | Routes real-time audio and video between meeting participants            |
| NAT traversal      | coturn                                    | Provides TURN relay connectivity when direct media paths are unavailable |
| Application server | Node.js 22, TypeScript, Express, `ws`     | Hosts the API, WebSocket signaling, and built client                     |
| Database access    | Drizzle ORM, `postgres`                   | Typed queries and schema migrations                                      |
| Client             | React 19, Vite 7, Tailwind CSS 4, Zustand | Meeting UI and client state                                              |
| Validation         | Zod                                       | Validates shared API and signaling payloads                              |
| Workspace tooling  | pnpm 10, TypeScript                       | Dependency management and builds                                         |

### What runs in Docker

The development Compose file (`infrastructure/docker/docker-compose.yml`) runs **PostgreSQL, Janus, and coturn**. The API server and Vite client run as local Node processes. Janus uses UDP ports `10000–60000` for RTP; with host networking, those ports bind directly on the host.

The production Compose file (`infrastructure/docker/docker-compose.prod.yml`) runs **the application server, PostgreSQL, Janus, and coturn**. The production image builds the client and serves it from the application server. Janus is configured for and publishes UDP ports `10000–60000`. PostgreSQL data is persisted in a named Docker volume.

For the infrastructure containers, both Compose files use the same three PostgreSQL variables: `POSTGRES_DB`, `POSTGRES_USER`, and `POSTGRES_PASSWORD`. Development Compose provides fallback values; production expects them to be set. Janus and coturn read their settings from the mounted configuration files rather than Compose environment variables.

## Local development

### Requirements

- Node.js 22
- pnpm 9 or newer (`corepack enable` is recommended)
- Docker Engine and Docker Compose

### Start the application

```bash
pnpm install
cp .env.example .env
cp apps/server/.env.example apps/server/.env
cp apps/client/.env.example apps/client/.env
make infra-up-d
make migrate
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173). The `pnpm dev` command starts the shared-schema watcher, development infrastructure, server, and client. Stop the containers with `make infra-down`.

The environment templates contain development credentials. Before making the service accessible to others, set strong JWT and TURN secrets and configure public media/TURN addresses. Use HTTPS for browser camera and microphone access outside localhost, and allow the required media ports through your firewall and network.

## Production deployment

1. Copy the root environment template and update its values for this deployment:

   ```bash
   cp .env.example .env.production
   ```

   Set `POSTGRES_DB`, `POSTGRES_USER`, and `POSTGRES_PASSWORD` to the production database credentials. These are the same infrastructure variables used in development. You can also set the optional production overrides in the template, such as `SERVER_PORT`, `VITE_API_URL`, or `VITE_WS_URL`.

2. Configure `apps/server/.env.production` with the server's required secrets. At minimum, set `JWT_SUPER_ADMIN_SECRET`, `JWT_USER_SECRET`, and `TURN_SECRET`. Other server settings have defaults; see `apps/server/.env.example` for the complete list. The Compose file supplies the container-specific database host/port and Janus/TURN service addresses, so use service names rather than `localhost` if overriding them.
3. From the repository root, build and start the Compose stack:

   ```bash
   make prod-up
   ```

Before deployment, update the public address and TURN authentication settings in `infrastructure/janus/janus.jcfg` and `infrastructure/coturn/turnserver.dev.conf`; these files currently contain development/example values. Set coturn's shared secret to the same value as `TURN_SECRET`. Configure TLS at a reverse proxy and allow the ports specified in the production Compose and Janus configurations, including the full UDP RTP range `10000–60000`. Back up the PostgreSQL volume. Stop the stack with `make prod-down`.

## Common commands

| Command                               | Description                                           |
| ------------------------------------- | ----------------------------------------------------- |
| `pnpm dev`                            | Start development services and apps                   |
| `pnpm run build`                      | Build shared package, client, and server              |
| `pnpm run typecheck`                  | Typecheck workspace packages                          |
| `pnpm run lint`                       | Lint the repository                                   |
| `make infra-up` / `make infra-up-d`   | Start development containers in foreground/background |
| `make infra-logs` / `make infra-down` | View container logs / stop development containers     |
| `make migrate`                        | Apply database migrations                             |
| `make prod-up` / `make prod-down`     | Build and start / stop production containers          |

See [apps/server/README.md](apps/server/README.md) for API and server details.
