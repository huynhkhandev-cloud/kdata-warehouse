# Testing Strategy

Principles: test what could hurt tenants first (isolation, security, money, data correctness); test pyramid with real PostgreSQL for persistence; deterministic fixtures; no tests that need production services. Coverage target: 80% line coverage for domain and application layers **[R]** (project rule), with risk-based depth beyond the number. Blood tests live in `*_tests.blood` files **[V]**; the exact runner features (fixtures, parallelism, coverage tooling) are unverified **[U]**, spike S8.

## Levels

| Level | Scope | Tooling |
|---|---|---|
| Unit | Domain and application with in-memory fakes of ports | Blood test files |
| Persistence integration | Repositories, migrations, outbox, leases against real PostgreSQL (container in CI) | Blood tests + Docker |
| Module/API integration | HTTP-level through the real router, real DB, fake external HTTP servers | Blood tests or external runner |
| Contract | Connectors, SePay, Cloudflare, OIDC, AI provider (recorded fixtures + fake servers) | Fixtures; see below |
| End-to-end | Critical user flows across `/app` + API | Playwright |
| Frontend unit/component | Hooks, transforms, widgets | Vitest + Testing Library |
| Visual regression | Dashboard widgets and key screens at 320/768/1024/1440 | Playwright screenshots |
| Accessibility | Automated checks + keyboard flows + reduced motion | axe via Playwright |
| Security | See below | Mixed |
| Performance/load | Gateway, dashboards, ingestion, queues | k6 or similar **[A]** |
| Resilience/chaos | Kill processes, drop Redis/PG connections | Scripted |
| Migration | Apply on empty and previous-release snapshot | CI job |
| AI evaluation | Task sets per workflow | Nightly job |

## Connector contract tests

<a id="connector-contract-tests"></a>

Every connector must pass a **shared conformance suite** against a real or containerized source:

1. `test_connection` success/failure classes (bad credentials, network, TLS).
2. `discover` returns stable schema/types; type mapping table asserted.
3. Full extraction row count and checksum equals source.
4. Incremental extraction: window boundaries, no gaps/duplicates across consecutive runs, resume after crash at each checkpoint step.
5. Deletes/CDC semantics where supported (op-code collapse rules from the DAT-derived design).
6. Cancellation and timeout behavior.
7. Secret hygiene: credentials never in logs/errors.
8. Large value handling (long text, binary, NULL, special characters, time zones).

Source containers: PostgreSQL (Phase 1). SQL Server/MySQL connectors are blocked by G1.

## Security tests

<a id="security-tests"></a>

| Test | Purpose |
|---|---|
| Tenant isolation matrix | For every endpoint: user of tenant A with ids from tenant B → 404/403; includes files, cache keys, saved queries, dashboards, AI context |
| Warehouse isolation | Using each workspace login role, attempt reads of other schemas, `SET ROLE`, catalog reads, large objects, `COPY ... PROGRAM`, `dblink`, DML/DDL — all must fail |
| Hostile SQL corpus | Hundreds of injection/escape payloads against the gateway, formula engine, template engine, semantic compiler |
| AuthN/AuthZ | Session fixation, CSRF, OIDC state/nonce/redirect tampering, unverified email linking, expired/rotated sessions |
| Webhook | SePay HMAC valid/invalid/stale/replay; unknown fields |
| Input fuzzing | Parsers (formula, templates, tokenizer, CSV, JSON) with coverage-guided fuzzing if Blood tooling allows **[U]**; else property-based generators |
| Secret leakage | Canary secrets across logs/errors/responses |
| Dependency/image scan | Blood deps pinned; container scan; SBOM |
| Rate limits & DoS | Oversized bodies, slow clients, many concurrent queries |
| Platform staff | Role matrix; break-glass expiry; audit presence for each privileged action |

## Data correctness tests

Warehouse pipelines tested with golden datasets: Bronze→Silver→Gold row counts, SCD/soft-delete behavior, late-arriving data, idempotent re-run (second run changes nothing), checkpoint atomicity under crash injection, schema drift handling ([incremental](../05-data-platform/incremental-and-checkpoints.md)). Semantic compiler: SQL golden files and numeric equality against hand-computed results.

## Non-functional targets (to be validated, not assumed)

p95 widget query from cache < 300 ms; gateway overhead < 50 ms excluding query time; webhook response < 1 s; outbox dispatch lag p95 < 2 s; email queue age p95 < 60 s. These are targets **[A]** pending measurement.

## CI pipeline

PR: lint/format, build, unit, persistence integration, contract (fakes), frontend tests, security-fast suite, docs link check. Main: + E2E, visual, migration, dependency scan. Nightly: load, soak (72 h before releases), AI eval, long fuzz. Release gate: security checklist in [threat model](../19-security/threat-model.md#security-requirements-checklist-for-release-gates).

## Commercial and email testing

See [entitlement tests](../26-saas-commercial/08-testing/entitlement-test-strategy.md) (24 acceptance criteria traceability), [quota concurrency](../26-saas-commercial/08-testing/quota-concurrency-tests.md), [tenant isolation](../26-saas-commercial/08-testing/tenant-isolation-tests.md), [provider contract tests](../26-saas-commercial/08-testing/email-provider-contract-tests.md) and [billing reconciliation](../26-saas-commercial/08-testing/billing-reconciliation-tests.md).

## Environments and data

Local (Docker Compose), CI (ephemeral), staging (production-like, synthetic data only), production. No production data in lower environments; seed data generated synthetically; credentials in tests are generated test values, never real.

## Definition of done (per feature)

Tests at the right levels; security cases listed; admin coverage-map row complete ([map](../15-platform-administration/admin-feature-inventory.md)); docs updated; metrics/alerts defined; migration tested.
