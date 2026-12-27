# Backend Architecture (`/api`)

Stack: Blood, Minimal API style endpoints, Clean Architecture inside a modular monolith ([ADR-002](../24-decisions/adr/ADR-002-backend-modular-monolith.md), [ADR-003](../24-decisions/adr/ADR-003-minimal-api-and-clean-architecture.md)). Module catalog and dependency rules: [modular-architecture](../04-system-architecture/modular-architecture.md). **Syntax in this document is structural, not Blood code**: the file/package layout follows Blood conventions verified from the repository (`workspace.blood`, `package.blood`, `*_tests.blood`); no Blood syntax is invented here.

## Layering (per module)

```text
interface   → HTTP route registration, request/response DTOs, validation, auth guard binding
application → use cases (commands/queries), ports (service interfaces), transactions boundaries
domain      → entities, value objects, domain services, domain events (pure)
infrastructure → adapters: PostgreSQL repositories, Redis, HTTP clients, filesystem, crypto
```

Dependency direction: interface → application → domain; infrastructure → application (implements ports). Using Blood's effects, application code declares the services it needs and infrastructure `layer`s provide them at composition time in `bootstrap`.

**Minimal API** here means endpoints are registered as small handler functions grouped per module (no controller class hierarchy); each handler: authenticates (middleware), parses/validates DTO, calls one use case, maps result to HTTP.

## Cross-cutting

| Concern | Approach |
|---|---|
| AccessContext | Middleware resolves session → user → tenant/workspace → permissions; passed explicitly to use cases |
| Errors | Typed errors (`fails`) mapped to a problem-details style JSON: `{code, message, details, request_id}`; no internal leakage |
| Validation | DTO validators at the interface layer; invariants again in domain |
| Transactions | Application layer opens a unit of work; domain events + outbox rows are written in the same transaction ([outbox](../17-storage-and-messaging/outbox-and-queue.md)) |
| Idempotency | `Idempotency-Key` header support for create/pay endpoints; webhook dedupe by provider id |
| Pagination | Cursor-based, `limit` capped |
| Observability | request id, structured logs, `otel` spans, `metrics` counters (verified packages) |
| Config | `config` package; env-based; validated at startup; fail fast |
| Rate limiting | `ratelimit` package per user/IP/route class |
| API versioning | URL prefix `/v1`; additive changes only within a version |

## Process roles

One executable, `kdata`, started with `--role=http|worker|scheduler|all` ([background processing](background-processing.md), [ADR-012](../24-decisions/adr/ADR-012-scheduler-and-worker-deployment-model.md)). `all` is for local development and small installs.

## Folder structure

> **Superseded by [backend code organization](../22-development-standards/backend-code-organization.md)** ([ADR-038](../24-decisions/adr/ADR-038-engineering-standards-and-code-organization.md)). It defines the domain-grouped package tree, standard package shape, layer-to-Blood mapping and dependency layers; the module catalog and layering rules above are unchanged. Naming, size guidelines and checks: [engineering standards](../22-development-standards/engineering-standards.md).

### No-orphan-file rules

Every file belongs to exactly one package; every package is listed in `workspace.blood`; every module declares allowed dependencies in `package.blood`; CI lint fails on unreferenced files, cross-module imports of another module's `infrastructure`, and dependency cycles ([folder organization](../22-development-standards/folder-organization-and-ownership.md)).

## API surface conventions

Public REST/JSON under `/v1`, resource-oriented, plural nouns; commands that are not CRUD use verbs (`POST /v1/pipelines/{id}/runs`). Platform-admin endpoints live under `/v1/platform/*`, served on the same binary but separately authorized and rate-limited; they are reachable only from the `/platform` app origin and may be additionally IP-restricted ([platform roles](../15-platform-administration/platform-roles-and-access.md)). Webhooks under `/v1/webhooks/{provider}`. OpenAPI document generation is **[U]** (G9); fall back to hand-maintained spec verified by contract tests.

## Testing hooks

Use cases are tested with in-memory fakes of ports; repositories with a real PostgreSQL in CI; routes with HTTP-level tests ([testing strategy](../20-testing/testing-strategy.md)).
