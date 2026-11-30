infra-up:
	docker compose up -d

infra-down:
	docker compose down

infra-reset:
	docker compose down -v

dev:
	make infra-up
	pnpm --filter nest-server start:dev

migrate:
	pnpm --filter nest-server db:migrate

migrate-generate:
	pnpm --filter nest-server db:generate
