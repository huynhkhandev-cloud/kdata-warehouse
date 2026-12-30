# Shared context (paste this FIRST into every agent prompt, or tell the agent to read this file)

Repo: `/Users/hvckdtnh/Desktop/kworks-org/kdata-warehouse`, branch `develop`. Multi-tenant SaaS data warehouse. Backend in **Blood** (`/api`), React 19 + Vite apps in `/app` (customer UI) and `/platform`, docs in `/docs`.

## Read before coding
- `CLAUDE.md` and `.claude/rules/*` (safe-edit rules: read before edit, smallest change, check `git diff`).
- ADRs 039-042 in `docs/24-decisions/adr/`, `docs/05-data-platform/source-catalog.md`, `visual-pipeline-builder.md`, `connector-framework.md`, `orchestration-engine.md`, `docs/06-warehouse/medallion-layers.md`, `tenant-isolation.md`, `docs/13-backend/api-reference.md`, `docs/22-development-standards/`.
- Two existing modules as the pattern to copy: `api/modules/data_sources` and `api/modules/pipelines` (domain / application / infrastructure / presentation, `package.blood` per module, routes in `presentation/*_api.blood`, route id ranges, `workspaces.authorize_workspace_action`, `audit.record_audit_event`, `kernel.seal_secret`).

## Hard rules
- Decisions already made: Azure is NOT used. PostgreSQL is the warehouse. One database, schemas `applications`, `bronzes`, `silvers`, `golds`, `reports`; tenants separated by a `tenant_id` column (= workspace id) with FORCE RLS and LIST partitioning (ADR-040). Pipelines are n8n-style graph documents (ADR-041). MCP is plan-gated (ADR-042). Goal: usable by non-technical end users (quick connect, no raw keys).
- Migrations live in `<module>/infrastructure/persistence/*_migrations.blood` and are registered in `api/cmd/kdata/bootstrap/migration_registry.blood`. Never edit an applied migration; add a new one.
- Secrets are sealed with `kernel.seal_secret` and never returned by any read, log or audit detail.
- Every new endpoint: permission check, audit event for mutations, pagination on lists, tests, and a row in `docs/13-backend/api-reference.md`. Update `docs/18-database/data-dictionary.md` for every table.
- Verify before saying done: `npm run typecheck:api`, `npm run lint:api` (no new warnings in your files), `npm run test:unit`. Local DB: `docker-compose.yml` (postgres on 127.0.0.1:54330); the user runs `scripts/dev-api.sh` themselves, do not start a second backend on 8080. Test DB url pattern: `KDATA_TEST_DATABASE_URL=... node scripts/run-blood.mjs test`.
- Git: work on `develop`, small conventional commits (`feat(scope): ...`), `git add` only your own files, the pre-commit hook runs the Blood check. NEVER push, force-push, `--no-verify` or `HUSKY=0`. Never commit secrets or `.env`.
- No real credentials anywhere; use fakes and local containers. Provider calls in tests are behind an interface with an in-memory fake.
- Final report: what changed, files, commands run with results, what was NOT verified, open questions. Do not claim done without running the three checks.
