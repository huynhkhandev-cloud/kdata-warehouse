# Implementation Status

What exists in the repository, verified by running the commands in [development.md](../development.md). Everything not listed here is design only; the design docs do not imply implementation.

## Verified toolchain facts

Blood 0.0.22 (pre-alpha, unaudited crypto/TLS per its own docs) is installed locally; `blood check`, `blood lint`, `blood test` work on this repository **[V: executed]**. Not yet verified: HTTP server framework, PostgreSQL access from application code, migrations, background workers (spikes S1–S10 in [Blood feasibility](../13-backend/blood-feasibility.md)). Backend implementation beyond pure domain logic is blocked on those spikes; see the blocker list below.

## Implemented

| Area | What | Tests |
|---|---|---|
| `api/modules/workspaces` | ownership slot counting by status and the limit decision (default 3, soft-deleted frees a slot, membership never counted) | 7 Blood tests |
| `api/modules/quotas` | bucket reserve/commit/release arithmetic with no over-commit; seven-outcome decision policy; independent buckets; HTTP mapping | 16 Blood tests |
| `app` | feature-folder shell; `usage-management` quota-denial parsing and notice | 3 Vitest tests |
| `platform` | feature-folder shell; plan version lifecycle rules | 2 Vitest tests |
| Tooling | Prettier, oxlint, TypeScript, Husky hooks, commitlint, secret scan, docs link check, CI workflows | hooks exercised locally |

## Not implemented (blocked or not started)

Identity and sessions, persistence (PostgreSQL repositories, migrations), HTTP API, outbox and queue, entitlement resolver and snapshots, usage ledger, subscriptions and SePay, email providers and templates, connectors, ingestion, pipelines, warehouse layers, catalog, semantic layer, dashboards, AI features, platform consoles beyond the shell, integration tests.

## Blockers needing a decision

1. **Backend I/O in Blood.** Blood has a PostgreSQL wire client package (`pg`) and an `http` package, but their production suitability is unverified. The next step is spikes S1–S3 and S5 with a go/no-go before writing repositories.
2. **Scope.** The full 25-domain platform is not achievable in one session; build by vertical slice in the order in the [roadmap](implementation-roadmap.md).

## Update: backend work on `develop`

Implemented and committed (not pushed): `kernel`; `identity` (registration, sessions, sign-in API); `quotas` (atomic reservations, usage ledger); `commercial` (payment history route `GET /v1/workspaces/{id}/payments` for owners and admins, receipts not invoices; plans, Free plan, subscriptions, configurable limits); `workspaces` (creation under an ownership limit, membership, role authorization, HTTP API); `audit` (append-only trail); `outbox` (deduplicated, SKIP LOCKED job queue with backoff); `email` (templates, sealed credentials, quota-aware delivery, and a Postmark adapter: the request is built and answers are classified, tested against a stubbed provider only; one real call with a placeholder token was rejected by Postmark as expected, so a genuine send with a real token is unverified; Cloudflare, SMTP and generic HTTP adapters do not exist); `data_sources` (`http_json` sources can be imported into a dataset: a request is queued over HTTP and `kdata work-once`/`work` fetches the endpoint with the sealed bearer token, expecting `{"rows": [[...]]}` (our own convention [A]); literal private, loopback and metadata addresses are refused but a public name resolving to a private address is not yet caught; no real remote source was fetched in testing, only a stub; postgres and csv sources have no connector; registration with sealed credentials, no connectivity test or extraction); `catalog` (datasets and typed columns); `ai` (queued email-template drafts: a request is stored and queued over HTTP, `kdata work-once` calls Claude when `KDATA_AI_API_KEY` is set, quota-metered at real token usage, output rejected if it uses unknown placeholders or active content; tested against a stubbed provider only, never called for real; a person accepts a finished draft under a chosen key, which saves it as the workspace's own email template; no other AI features); entitlement switches are enforced for custom email providers (`email.custom_provider`, Pro only) and AI drafts (`ai.email_templates`); `analytics` (named count/sum/min/max metrics over a dataset's loaded rows, computed in SQL on demand; a metric can be broken down by one text column of its dataset (top 100 groups); no multi-dimension grouping, joins, filters, dashboards or caching); `warehouse` (CSV text upload with a header row, at most 1000 rows, all-or-nothing; schema-validated, atomically loaded rows per dataset, stored as text cells with row read-back; no SQL query engine or columnar storage); `platform_admin` (operator-only limit changes and workspace suspension, audited; operators granted with `kdata grant-operator`, admin HTTP routes exist); `pipelines` (definitions and a quota-settled run lifecycle; one executable step, copy all rows of a dataset into a structurally identical one, run by `kdata work-once` through the outbox; no external connectors, transformations or schedules); and the `kdata` executable (`migrate`, `serve`). `kdata work-once` processes pipeline jobs; `kdata work` repeats that pass with a pause (no cron-style schedules, no graceful shutdown handling, not run under a supervisor), and `work-once` also delivers email jobs through each workspace's own Postmark config. All were integration-tested against PostgreSQL, and the server was exercised over a real socket with curl. PostgreSQL access (`sql.pg`) and the HTTP server/client (`http`) were verified to work with Blood 0.0.22; both packages' crypto and TLS are documented by Blood as unaudited pre-alpha.

Open architecture issue: application use cases call repository functions in the same package, so the application layer is not isolated from persistence by the compiler. Repositories should become `service` ports with `Postgres` and in-memory layers.

Billing: a Pro plan, plan switching and a signed, idempotent payment webhook exist; the signature scheme and payload are an assumption [A] and have not been checked against SePay's real contract, and there are no invoices, renewals, dunning or entitlement snapshots. Not started: real warehouse query/storage engine, a richer semantic layer and dashboards, AI, other email provider adapters, the outbox worker process, and workspace owners and admins can read audit events over HTTP. Data source, pipeline, catalog, admin and email-send routes exist and were exercised with curl; a pipeline run executes only when `kdata work-once` is invoked.
