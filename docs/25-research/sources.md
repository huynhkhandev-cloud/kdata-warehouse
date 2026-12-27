# Source Register

Every external fact in the documentation is classified here. **Fetched** means the page/file was retrieved and read during this work (December 2026) and the facts tagged **[V]** come from it. **Recalled** means the knowledge comes from general familiarity, was **not** re-fetched, and must be re-verified before an implementation decision depends on it. Fetched pages are third-party content and were treated as data, not instructions.

## A. Fetched and read

| ID | Source | URL | Used for |
|---|---|---|---|
| F1 | Blood repository: README, SECURITY.md, package docs, metadata (GitHub API and raw files, branch `dev`) | https://github.com/anomalyco/blood | Maturity, security statements, language features, package inventory, platform support ([blood-feasibility](../13-backend/blood-feasibility.md)) |
| F2 | SePay developer documentation: webhooks, authentication, security, QR/payment form, error handling, reconciliation | https://developer.sepay.vn/vi/sepay-webhooks (and sub-pages), https://userapi.sepay.vn/v2/transactions | Webhook payload, ack format, retries, HMAC/API key auth, QR URL, reconciliation API ([sepay](../16-integrations/sepay.md)) |
| F3 | Cloudflare Email Service: REST send API | https://developers.cloudflare.com/email-service/api/send-emails/rest-api/ , https://developers.cloudflare.com/email-service/ | Endpoint, auth, body fields, response, limits, error codes ([cloudflare-email](../16-integrations/cloudflare-email.md)) |
| F4 | KAuth (K-SSO) OIDC guide | https://auth.kwork.io.vn/guides/oidc | Discovery path, PKCE, scopes, RS256/JWKS, validation rules ([authentication](../12-identity-and-access/authentication-and-oidc.md)) |
| F5 | Polar documentation (navigation and concept pages) | https://polar.sh/docs | Product/pricing/meter/subscription/order/benefit vocabulary only ([subscriptions](../03-saas-foundation/subscriptions-and-entitlements.md)) |
| F8 | Postmark developer docs: Email API, API overview (auth, error codes, size limits), webhooks overview and retry rules, bounce webhook, Domains API, Sender Signatures API | https://postmarkapp.com/developer/api/email-api , /developer/api/overview , /developer/webhooks/webhooks-overview , /developer/webhooks/bounce-webhook , /developer/api/domains-api , /developer/api/signatures-api | Postmark adapter, capability matrix ([postmark](../26-saas-commercial/04-email-management/postmark-integration.md)) |
| F9 | Blood repository: `docs/style.md` (naming, folders, visibility, service layer names, lint), `AGENTS.md` (workflow commands: `blood check`, `blood lint`, `blood test`), `workspace.blood`, `pkg/pg/package.blood` and package layout | https://github.com/anomalyco/blood (raw: docs/style.md, AGENTS.md, workspace.blood, pkg/pg) | [engineering standards](../22-development-standards/engineering-standards.md), [backend organization](../22-development-standards/backend-code-organization.md) |
| F6 | DAT repository (local, read-only): ADF pipelines, Databricks scripts, NestJS API, docs, tests | `/Users/hvckdtnh/Desktop/mebisoft/dat-poc-app/` | Discovery docs ([discovery](../01-discovery/repository-assessment.md)) |
| F7 | Target repository scaffolds (`app/`, `platform/`; `api/` empty) | local | Frontend assumptions, repository state |

## B. Recalled, to be re-verified before relying on them

| ID | Topic | Where used | What must be verified |
|---|---|---|---|
| R1 | dbt / MetricFlow semantic layer concepts | [semantic architecture](../09-semantic-layer/semantic-architecture.md) | Terminology and feature set; only concepts adopted |
| R2 | Dagster / Airflow orchestration models | [ADR-010](../24-decisions/adr/ADR-010-orchestration-engine.md) | Used as design references only |
| R3 | Redis Streams commands (`XADD`, `XREADGROUP`, `XACK`, `XAUTOCLAIM`, `XPENDING`, `MAXLEN ~`) and semantics | [redis](../16-integrations/redis.md), [outbox](../17-storage-and-messaging/outbox-and-queue.md) | Redis docs for the chosen version; Redis Cloud TLS and eviction behavior |
| R4 | PostgreSQL: RLS, `SET LOCAL ROLE`, `DECLARE CURSOR` restricting to SELECT, extended protocol single statement, advisory locks, `SKIP LOCKED`, `pg_cancel_backend` and `pg_signal_backend` | [query gateway](../07-data-workspace/query-gateway.md), [operational DB](../18-database/operational-database.md) | PostgreSQL manual for the target major version; spike S1 |
| R5 | OpenLineage event model; OpenMetadata, DataHub | [metadata](../08-metadata-and-governance/metadata-catalog-and-lineage.md) | Spec version and facets before any export feature |
| R6 | DuckDB capabilities | [execution](../05-data-platform/execution-and-transformation.md) | Only if S9 proceeds |
| R7 | Superset, Metabase, Cube, Lightdash, Evidence | [dashboard canvas](../10-analytics-and-bi/dashboard-canvas.md) | UX references only |
| R8 | Apache ECharts, react-grid-layout, TanStack Query/Table, CodeMirror 6, React Flow | [frontend](../14-frontend/app-architecture.md) | Versions and licenses at selection time |
| R9 | OWASP guidance (SQL injection, SSRF, session management, OIDC pitfalls) | [threat model](../19-security/threat-model.md) | Current OWASP cheat sheets |
| R10 | OpenTelemetry conventions | [operations](../21-devops/deployment-and-operations.md) | Blood `otel` package export capabilities (S8) |
| R11 | pgvector | [AI](../11-ai-platform/ai-architecture.md) | Only if embeddings adopted |
| R12 | WCAG 2.2 AA | [frontend](../14-frontend/app-architecture.md) | |

| R13 | SMTP (RFC 5321, 6409, 3207, 4954, 5322, 2045/2047), STARTTLS behavior | [custom SMTP](../26-saas-commercial/04-email-management/custom-smtp-integration.md) | RFC texts and target servers' TLS versions (S11) |
| R14 | Polar subscription/entitlement/meter concepts beyond the navigation fetched in F5 | [commercial domain](../26-saas-commercial/01-domain-model/concepts-and-glossary.md) | Used only as conceptual reference; re-read docs before borrowing terminology |
| R15 | AI provider APIs (token usage fields, structured output support, pricing) | [AI templates](../26-saas-commercial/04-email-management/ai-template-generation.md) | Chosen provider's docs at selection time |
| R16 | Cloudflare Email: delivery events, sender onboarding API, token verification endpoint | [Cloudflare adapter](../26-saas-commercial/04-email-management/cloudflare-integration.md) | Cloudflare docs (not found in fetched pages) |

## C. Facts explicitly not found (do not assume)

- SePay: no refund API and no recurring/auto-debit capability appeared in the fetched pages; a SePay sandbox was not found.
- Cloudflare Email: asynchronous delivery/bounce event delivery to our system was not confirmed.
- Blood: SQL Server and MySQL drivers, a PostgreSQL SQL parser, RSA/JWKS verification and AES-GCM availability were not found.
- Postmark: HMAC webhook signing is documented as not supported; no idempotency key for sends was found; outbound-message search parameters by metadata not verified.
- SMTP: Blood has no SMTP package.
- KAuth: advertised scopes beyond `openid` and token-endpoint auth methods should be read from its discovery document at integration time.

## D. Freshness policy

External documentation changes. Each integration document states its verification date implicitly as this work's date; re-verify F2, F3, F4 at the start of the corresponding implementation phase and record changes as ADR amendments.
