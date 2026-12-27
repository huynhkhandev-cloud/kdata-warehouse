# Development Guide

> Status: **target-state guide.** `api/` holds the first implemented backend modules (identity, workspaces, quotas, commercial) and a runnable `kdata` executable **[V: run on develop]**; `app/` and `platform/` are Vite + React 19 + TypeScript scaffolds **[V]**. The `blood check`, `lint` and `test` commands below were executed; `blood build` for release artifacts was not.

## Prerequisites

| Tool | Purpose | Notes |
|---|---|---|
| Node.js LTS + pnpm (or npm) | `app/`, `platform/` | check each `package.json` for scripts |
| Docker + Docker Compose | PostgreSQL ×2, Redis, proxy | local only |
| Blood toolchain (pinned commit) | `api/` | Linux x86-64/arm64 or macOS 15+ Apple Silicon **[V]**; follow the repository's own install instructions at https://github.com/anomalyco/blood |
| `uv` | Any Python helper scripts (global rule: project Python dependencies use `uv`) | none required by the platform itself |

## Install and run (verified)

```bash
npm install            # root: installs app, platform, Husky hooks (via `prepare`)
npm run dev --workspace app
npm run dev --workspace platform
```

Blood: install per the upstream instructions and put `~/.blood/bin` on `PATH` (or set `BLOOD_BIN`); the compiler version is pinned in `api/workspace.blood`.

## Quality commands (run from the repository root)

| Command | What it runs |
|---|---|
| `npm run format` / `format:check` | Prettier write / check |
| `npm run lint` | `blood lint` and oxlint |
| `npm run typecheck` | `blood check` and `tsc -b` |
| `npm run test` (`test:unit`) | `blood test` and Vitest in each app |
| `npm run test:integration` | fails by design until integration suites exist |
| `npm run build` | production builds of `app` and `platform`, plus `blood check` |
| `npm run docs:check` / `secrets:check` | docs link and anchor check / secret scan |
| `npm run check` | format check, lint, typecheck, tests, docs and secret checks |

Hooks and CI: [git workflow and quality gates](22-development-standards/git-workflow-and-quality-gates.md). Implemented scope: [implementation status](23-roadmap/implementation-status.md).

## Local infrastructure (target)

A `docker-compose.yml` is introduced with the implementation, with services: `postgres-ops`, `postgres-warehouse`, `redis` (Docker option) and optionally `proxy`. To use Redis Cloud instead, set `REDIS_URL` to the `rediss://` endpoint and `REDIS_TLS=on` ([redis](16-integrations/redis.md)). Environment variable names: [deployment](21-devops/deployment-and-operations.md#configuration).

## Backend (provisional)

1. Build with the Blood compiler per `workspace.blood` (command to be confirmed in S8).
2. Run migrations (`kdata migrate`, planned subcommand) against `OPS_DATABASE_URL`.
3. Start with `--role=all` for development.

## Testing

Run frontend tests with the package scripts; backend tests are `*_tests.blood` files **[V]**. Persistence tests need the Compose PostgreSQL. See [testing strategy](20-testing/testing-strategy.md).

## Conventions

Code organization, naming, file-size guidelines, definition of done and the `arch_check` tool: [engineering standards](22-development-standards/engineering-standards.md). Before implementing a feature, write the proposed file tree ([examples](22-development-standards/feature-file-tree-examples.md)).

Commit format `type: description` (feat, fix, refactor, docs, test, chore, perf, ci). Never commit secrets; use `.env.local` ignored by git. Folder rules: [folder organization](22-development-standards/folder-organization-and-ownership.md).

## Docs workflow

Edit Markdown under `docs/`; keep links relative; run the docs link check (to be added to CI) before opening a PR.

## Running the backend locally

Blood 0.0.22 must be installed (`~/.blood/bin` on `PATH`). Use any PostgreSQL 15+ instance; for a throwaway local one:

```bash
docker run -d --name kdata-pg-dev -p 54329:5432 -e POSTGRES_PASSWORD=<choose-a-local-password> -e POSTGRES_DB=kdata_ops postgres:17
```

```bash
export KDATA_DATABASE_URL="postgres://postgres:<password>@127.0.0.1:54329/kdata_ops"
export KDATA_MASTER_KEY="$(openssl rand -hex 32)"   # seals stored credentials; keep it stable per environment
export KDATA_PAYMENT_WEBHOOK_SECRET="$(openssl rand -hex 32)"   # HMAC key for payment webhooks; unset means every webhook is rejected
cd api/cmd/kdata && blood run -- migrate   # applies pending migrations of every module
cd api/cmd/kdata && blood run -- serve     # HTTP API on KDATA_HTTP_PORT (default 8080)
cd api/cmd/kdata && blood run -- work      # same pass in a loop; KDATA_WORKER_INTERVAL_SECS (default 5), KDATA_WORKER_MAX_ROUNDS (0 = until stopped)
cd api/cmd/kdata && blood run -- work-once # run due pipeline, email and AI-draft jobs once and exit (AI needs KDATA_AI_API_KEY, optional KDATA_AI_MODEL)
```

Integration tests read `KDATA_TEST_DATABASE_URL` (same format; run `migrate` against that database first). Without it they return early, so CI must set it:

```bash
cd api && KDATA_TEST_DATABASE_URL="$KDATA_DATABASE_URL" blood test
```

Migration versions are global dates (`YYYYMMDDNN`) and must always be higher than any applied version.
