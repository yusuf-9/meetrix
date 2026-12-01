COMPOSE_DEV = docker compose --project-directory . -f infrastructure/docker/docker-compose.yml
COMPOSE_PROD = docker compose --project-directory . --env-file .env.production -f infrastructure/docker/docker-compose.prod.yml

infra-up:
	$(COMPOSE_DEV) up

infra-up-d:
	$(COMPOSE_DEV) up -d

infra-down:
	$(COMPOSE_DEV) down

infra-reset:
	$(COMPOSE_DEV) down -v

infra-logs:
	$(COMPOSE_DEV) logs -f

dev:
	pnpm run dev

dev-server:
	pnpm run dev:server

dev-client:
	pnpm run dev:client

migrate:
	pnpm --filter media-server-ws db:migrate

migrate-generate:
	pnpm --filter media-server-ws db:generate

prod-up:
	$(COMPOSE_PROD) up -d --build

prod-down:
	$(COMPOSE_PROD) down
