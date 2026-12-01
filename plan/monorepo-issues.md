# Monorepo Development and Production Setup

## 1. Core architecture

The system has three concerns:

1.  **Backend/server** --- API and application logic.
2.  **Frontend/client** --- browser application.
3.  **Infrastructure** --- PostgreSQL, Redis, and other services the
    backend depends on.

Keep these concerns logically separate. In development, run the
applications directly on the host and use Docker Compose for
infrastructure. In production, package the backend and (if appropriate)
the built frontend into a Docker image.

## 2. Suggested monorepo structure

```text
my-monorepo/
├── apps/
│   ├── server/
│   │   ├── src/
│   │   ├── public/                 # Generated frontend build output
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   ├── .env.development        # Local only; do not commit
│   │   └── .env.example            # Commit
│   └── client/
│       ├── src/
│       ├── package.json
│       └── .env.example            # Commit
├── packages/
│   ├── shared/
│   └── types/
├── infrastructure/
│   └── docker/
│       ├── docker-compose.yml
│       └── docker-compose.prod.yml
├── scripts/
│   └── dev.sh
├── package.json
├── .env.example
└── .gitignore
```

- Keep Compose configuration in a root-level `infrastructure/docker/`
  directory rather than inside the server app. It describes
  infrastructure for the system, not just one application.
- Each app owns its own source, package configuration, and Dockerfile
  where relevant.
- Generated build output such as `apps/server/public/` should
  generally not be committed.

## 3. Development workflow

Run three independently manageable processes:

### Infrastructure

```bash
docker compose \
  --project-directory . \
  -f infrastructure/docker/docker-compose.yml \
  up
```

This can run PostgreSQL, Redis, object storage, queues, and other
dependencies.

### Backend

```bash
cd apps/server
npm run dev
```

The backend runs natively on the developer's machine and connects to
published host ports, usually using `localhost` (for example,
`localhost:5432`).

### Frontend

```bash
cd apps/client
npm run dev
```

The frontend runs its development server with hot reload. Configure its
dev server to proxy API requests to the backend where appropriate. For
example, a Vite proxy can forward `/api` to `http://localhost:4000`.

### One-command convenience

A root script can start all three processes (for example, using
`concurrently`), while retaining individual commands for independent
restarts and debugging.

Example root scripts, assuming npm workspaces:

```json
{
  "scripts": {
    "dev:infra": "docker compose --project-directory . -f infrastructure/docker/docker-compose.yml up",
    "dev:server": "npm run dev --workspace=apps/server",
    "dev:client": "npm run dev --workspace=apps/client",
    "dev": "concurrently -k -n infra,server,client \"npm run dev:infra\" \"npm run dev:server\" \"npm run dev:client\""
  }
}
```

A combined command is a convenience, not a requirement. With
`concurrently -k`, one process exiting can stop the others; use separate
terminals if you want processes to remain independent.

Do not assume that a container is ready merely because it has started.
Use health checks and application-level retry logic for dependencies
such as databases.

## 4. Environment variables: the important distinction

There are two separate mechanisms in Docker Compose:

- **Compose interpolation file** (`--env-file` or the default project
  `.env`): supplies values used to substitute `${VARIABLE}`
  expressions in the Compose YAML.
- **Container `env_file`**: injects variables from a file into a
  particular container at runtime.

They are related but not interchangeable. A Compose interpolation file
does not automatically put every variable into every container.

For example:

```yaml
services:
  server:
    env_file:
      - ../../apps/server/.env.production

  postgres:
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
```

Here, the server receives variables from its app-specific `env_file`.
PostgreSQL receives the explicitly mapped variables interpolated by
Compose.

Run Compose with an explicit interpolation file when needed:

```bash
docker compose \
  --project-directory . \
  --env-file .env.production \
  -f infrastructure/docker/docker-compose.prod.yml \
  up -d
```

Paths in Compose configuration, including `env_file` paths, should be
checked relative to the Compose file's project/base directory. Use
`--project-directory` deliberately and verify paths with the actual
invocation.

A possible separation is:

- `apps/server/.env.development`: local backend settings.
- `apps/server/.env.production`: backend runtime settings, if using a
  protected file-based deployment.
- Root `.env.production`: infrastructure values used for Compose
  interpolation, such as database initialization settings.

You do not have to use exactly this arrangement. A team may instead
inject all production values through a deployment platform or secret
manager. Keep ownership and secret boundaries clear.

### Hostnames differ by runtime location

- A backend running directly on the developer's host usually connects
  to published ports using `localhost`, e.g. `localhost:5432`.
- A backend running inside the Compose network connects using service
  names, e.g. `postgres:5432` or `redis:6379`.

## 5. Docker images and runtime configuration

A Docker image should normally contain application code and
dependencies, not production secrets.

Think of the lifecycle as:

1.  **Build time:** create an image from source and dependencies.
2.  **Runtime:** start a container from that image and provide its
    environment variables.

The Dockerfile generally should not copy `.env` files into the image or
bake secrets into `ARG` or `ENV` instructions. Compose can inject
runtime variables using `environment` or `env_file`; a secret manager
can supply them through a deployment process or supported secret
integration.

The same environment-independent image can then be promoted from staging
to production, provided the application build itself does not embed
environment-specific configuration.

## 6. Frontend production strategy: serve static build from backend

If the frontend is a static single-page application and the backend is
intended to serve it from its `public/` directory, a separate frontend
production container is not necessary.

The production build pipeline is:

1.  Build the client (for example, Vite `npm run build`).
2.  Put the generated HTML, CSS, JavaScript, and assets in
    `apps/server/public/`.
3.  Build the backend Docker image with both backend code and those
    static assets.
4.  Run one backend container that serves both the API and frontend
    assets.

For local development, continue running the frontend dev server
separately. This preserves fast hot reload.

### Two ways to assemble the production image

**Approach A: Build before Docker**

The root build command builds the client into `apps/server/public/`,
then builds the server. The Dockerfile copies the resulting files into
the image.

**Approach B: Multi-stage Docker build**

The Dockerfile can build the client and server in a builder stage, then
copy only the required runtime output into a smaller production stage.
This makes the image build self-contained and reproducible.

Illustrative Vite configuration:

```ts
// apps/client/vite.config.ts
export default defineConfig({
  build: {
    outDir: "../server/public",
    emptyOutDir: true,
  },
});
```

Illustrative multi-stage Dockerfile (adapt paths, package manager,
workspace dependencies, and commands to the actual project):

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app

COPY package*.json ./
COPY apps/server/package*.json ./apps/server/
COPY apps/client/package*.json ./apps/client/
RUN npm install

COPY apps/ ./apps/

RUN npm run build --workspace=apps/client
RUN npm run build --workspace=apps/server

FROM node:22-alpine AS production
WORKDIR /app

COPY --from=build /app/apps/server/dist ./dist
COPY --from=build /app/apps/server/public ./public
COPY --from=build /app/apps/server/package*.json ./

RUN npm install --omit=dev

EXPOSE 4000
CMD ["node", "dist/index.js"]
```

This is a template, not a drop-in Dockerfile. In a real npm-workspaces
monorepo, production dependencies may need to be installed from the root
workspace manifest, and shared workspace packages may also need to be
copied. Ensure the final image contains every runtime dependency.

The backend should serve the static assets and implement SPA fallback
routing where needed (for example, returning `index.html` for
client-side routes such as `/dashboard`). API routes should be handled
before the fallback.

### When a separate frontend deployment is better

If the frontend is deployed to object storage/CDN (for example, S3 +
CloudFront), or needs independent scaling/deployment, serve it
separately. The single-backend-container approach is appropriate when
the backend is intentionally responsible for serving the frontend.

## 7. Production Compose on a single VM

For a simple VPS/EC2 deployment, Compose can run the backend and
infrastructure services. If the backend serves the built frontend, there
is no separate frontend service.

Illustrative example:

```yaml
services:
  server:
    image: your-registry/your-server:tag
    restart: unless-stopped
    env_file:
      - ../../apps/server/.env.production
    depends_on:
      postgres:
        condition: service_healthy
    ports:
      - "4000:4000"

  postgres:
    image: postgres:17
    restart: unless-stopped
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER}"]
      interval: 5s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7
    restart: unless-stopped

volumes:
  postgres_data:
```

Use a reverse proxy such as Caddy, Nginx, or Traefik for TLS and routing
in a real deployment. Do not publish database ports publicly. Use
persistent volumes and backups for stateful data.

The example assumes the server's production environment file exists on
the deployment host at the resolved path. If you use a different
deployment layout, adjust that path. Also consider Docker Compose
secrets or a secret manager for sensitive values.

## 8. Secrets and private repositories

Do not commit real `.env` files containing secrets, even when the
GitHub/GitLab repository is private.

Reasons include accidental public exposure, broad access among
repository collaborators, compromised accounts or integrations, and the
fact that Git history retains previously committed secrets.

Commit templates instead:

```env
# apps/server/.env.example
PORT=4000
DATABASE_URL=
JWT_SECRET=
REDIS_URL=
```

Example `.gitignore`:

```gitignore
.env
.env.*
!.env.example
**/.env
**/.env.*
!**/.env.example
```

Review ignore rules carefully if you have nested examples or other
intentional environment files.

If a secret is committed accidentally, deleting it in a later commit is
not sufficient: rotate/revoke the credential and follow your
repository's history-remediation process.

Non-sensitive defaults can be committed, but `.env.example` is generally
clearer and more consistent.

## 9. AWS Secrets Manager + GitHub Actions + EC2

For a simple VM deployment, a sensible separation of responsibilities
is:

- **GitHub Actions:** builds the Docker image and pushes it to Amazon
  ECR.
- **EC2:** pulls the image and runs Docker Compose.
- **EC2 IAM instance role:** grants the VM permission to retrieve only
  the required production secret from AWS Secrets Manager.
- **Deployment process on EC2:** retrieves the secret and makes it
  available to the container at runtime.

This avoids giving GitHub Actions access to production application
secrets.

Example retrieval command:

```bash
aws secretsmanager get-secret-value \
  --secret-id myapp/production \
  --query SecretString \
  --output text
```

A secret may be stored as JSON, for example:

```json
{
  "DATABASE_URL": "postgresql://...",
  "JWT_SECRET": "...",
  "REDIS_URL": "redis://..."
}
```

The deployment process must parse or transform this JSON into the format
required by the application/Compose setup. Do not assume that JSON
returned by Secrets Manager is automatically a valid `.env` file.

If writing a temporary environment file on EC2:

- Restrict its permissions (for example, owner-readable only).
- Keep it outside the Git checkout where practical.
- Do not print its contents in logs.
- Do not bake it into the Docker image.
- Define how it is refreshed and cleaned up.
- Consider Compose secrets or another file-based secret delivery
  mechanism where suitable.

Secrets injected as ordinary environment variables may be visible to
users/processes with sufficient Docker or host privileges. Protect
access to the Docker daemon and VM accordingly.

## 10. Database migrations

Treat migrations as a deployment operation. A common sequence is:

1.  Ensure the database is available.
2.  Run migrations once using a deployment job or one-off container.
3.  Start/update the backend.
4.  Verify the deployment.

Avoid having every backend replica independently run migrations at
startup, since concurrent instances can conflict. Use the migration
tool's production/deploy command (for example, `prisma migrate deploy`
if using Prisma).

## 11. Summary of recommended choices

---

Concern Recommendation

---

Monorepo layout Apps, shared packages,
infrastructure, scripts

Compose location `infrastructure/docker/`

Development infrastructure Docker Compose

Development backend Run natively with hot reload

Development frontend Run natively with hot reload

Development orchestration Optional root command plus
individual commands

Production backend Docker container

Production frontend Build into backend image if backend
serves static assets

Production infrastructure Compose on a single VM, or managed
services/platform orchestration as
needs grow

Runtime configuration Inject at container startup, not
image build time

Local configuration Uncommitted `.env` files plus
committed `.env.example` templates

Production secrets AWS Secrets Manager or equivalent

CI/CD GitHub Actions builds and pushes
images

Image registry Amazon ECR

VM secret access IAM instance role with
least-privilege permissions

Database state Persistent storage, backups, and
deliberate migrations
-----------------------------------------------------------------------

## 12. Key mental model

- **Dockerfile:** describes how to build an image.
- **Docker image:** packaged application and dependencies.
- **Container:** running instance of an image, with runtime
  configuration.
- **Docker Compose:** describes how services are configured,
  connected, and run.
- **Compose interpolation file:** provides values for `${VARIABLE}`
  substitution in Compose YAML.
- **Compose `env_file`:** injects variables into a specific container.
- **Secret manager:** stores sensitive values and makes them available
  to an authorized deployment/runtime identity.

The central recommendation is to keep development processes
independently runnable, use Compose for local infrastructure, build a
production image that contains the backend and frontend static assets
when appropriate, and inject production secrets at runtime rather than
baking them into the image.
💙
