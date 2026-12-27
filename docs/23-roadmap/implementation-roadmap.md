# Implementation Roadmap

Phasing is risk-first: **prove Blood on the critical paths, then build the thin vertical slice, then widen.** Durations are rough sizing for a small senior team (4–6 engineers) **[A]** and must be re-estimated after Phase 0. Each phase has exit criteria; failure of a gate triggers a re-plan, not a silent slip.

```mermaid
gantt
  dateFormat  YYYY-MM-DD
  title Phases (relative durations)
  section Phase 0
  Spikes S1-S8, UX discovery :p0, 2027-01-04, 5w
  section Phase 1
  Foundation + first vertical slice :p1, after p0, 14w
  section Phase 2
  Data platform depth + BI :p2, after p1, 14w
  section Phase 3
  AI, monetization hardening, enterprise :p3, after p2, 12w
  section Phase 4
  Scale and ecosystem :p4, after p3, 12w
```

## Phase 0: Feasibility (≈ 5 weeks)

Spikes S1, S2, S3, S4, S6, then S5, S7 (start), S8; schema-scale spike S10; connector protocol prototype; UX direction. **Exit:** spike reports in `docs/25-research/` with pass/fail; go/no-go on Blood for security-critical paths; chosen outbound-TLS and crypto strategy recorded in ADR-001 amendments.

## Phase 1: Foundation and first slice (≈ 14 weeks)

| Stream | Scope |
|---|---|
| Platform core | config, logging, migrations, unit of work, outbox, access context |
| Identity & tenancy | local + Google + KAuth login, sessions, tenants/workspaces, RBAC, audit |
| Warehouse | provisioning of workspace schemas/roles, schema manager |
| Data | PostgreSQL + CSV/file connectors, Bronze load, simple Silver/Gold SQL models, run engine (manual + cron), checkpoints |
| Query | gateway, SQL workspace, explorer |
| Billing basics | plans, entitlements (static), manual subscription, usage events skeleton |
| Messaging | outbox dispatcher, Redis or PG queue, email via Cloudflare |
| Frontends | `/app` shell + auth + workspace + explorer + SQL; `/platform` shell + tenants/users/queues |
| Ops | Compose deployment, CI, backups, observability baseline |

**Exit:** a customer can sign up, connect PostgreSQL, run an incremental pipeline to Bronze→Silver→Gold, query it safely; tenant-isolation and hostile-SQL suites green; restore drill done; admin coverage-map rows complete for built features.

## Phase 2: Data platform depth and BI (≈ 14 weeks)

Orchestration features (dependencies from assets, retries, recovery policy, concurrency fairness), data quality tests, metadata catalog and lineage, semantic layer + formula engine, dashboard canvas v1 + chart registry + sharing, SePay payments and subscription lifecycle (invoice, reminders, grace, suspension), usage metering, entitlement engine with cache, more connectors (REST, additional DBs subject to G1). **Exit:** end-to-end demo from source to certified metric to shared dashboard; paid subscription activated via SePay in staging with reconciliation; load targets measured.

## Phase 3: AI, enterprise and hardening (≈ 12 weeks)

NL→semantic query/SQL/formula/dashboard drafts with evaluation sets; organization OIDC; MFA; API tokens; tenant-branded email; data export hardening; column-level lineage (best effort); semantic row policies; security review and external penetration test; 72 h soak; documentation of operational runbooks. **Exit:** security checklist complete, evaluation thresholds agreed and met, pen-test critical/high findings closed.

## Phase 4: Scale and ecosystem (≈ 12 weeks, scoped later)

Database-per-tenant promotion tooling, read replicas, scheduled dashboard exports, public dashboard links, additional chart types, connector SDK for out-of-process connectors / customer-side agent (private networks), DuckDB option (S9) if justified, multi-node file storage, SOC 2 readiness **[U]**.

## Dependencies and critical path

Blood spikes → gateway/auth/secrets → connectors/ingestion → orchestration → semantic layer → dashboards → AI. Billing and admin run in parallel from Phase 1 with minimal slices. SePay and Cloudflare account/domain onboarding are external lead-time items (start in Phase 0).

## Risks (top)

| Risk | Mitigation | Trigger |
|---|---|---|
| Blood not production-ready (G2, G3, G4, G7) | Spikes first, native shims, language-neutral contracts | S2/S3 fail |
| No SQL Server/MySQL driver (G1) | Phase 1 scope excludes them; sidecar/FFI option | Customer demand |
| Schema-per-workspace scale | S10 cap + DB-per-tenant promotion | > threshold |
| Scope breadth | Vertical slices, strict phase gates | Slip > 20% |
| AI quality | Evaluation sets, draft-only, semantic-first | Eval below threshold |
| Payment edge cases | Manual queue, reconciliation, no auto-debit promise | Unmatched rate > 2% |

## Definition of phase completion

All exit criteria met, requirement IDs mapped to tests ([requirements](../02-business-analysis/requirements-catalog.md)), docs and ADRs updated, admin coverage map complete, no open critical security finding.

## Commercial and Email Program

Independently testable phases C1–C7 for the [commercial system](../26-saas-commercial/README.md). They **interleave** with Phases 1–3 above: C1–C2 are prerequisites for any quota-controlled feature and should land during Phase 1; the remainder follows as shown. Do not start UI work before the domain model, API contracts and gate enforcement exist.

| Phase | Scope | Exit criteria (acceptance #) | Depends on |
|---|---|---|---|
| **C1 Commercial domain foundation** | Feature registry, plans/versions, entitlement resolver + snapshots, Free provisioning, ownership limit, tenant isolation, audit | 1, 2, 3, 18, 22, 23, 24 | Phase 1 core (tenancy, access, outbox) |
| **C2 Quota and usage infrastructure** | Buckets, allocations, reservations, usage ledger, aggregation, reset roller, reconciliation, reporting API | 11 (policy), 12, 13, 15, 16, 21 (metering part) | C1 |
| **C3 Email provider infrastructure** | Provider port, Cloudflare/Postmark/SMTP/generic adapters, tenant config, secrets, routing, delivery lifecycle, logs; provider contract tests | 4, 5, 6, 7, 11, 21 | C2, spikes S2, S3, S11 |
| **C4 Email template management** | Template CRUD/versions, variable registry, renderer, sanitizer, preview, test send | 8, 14 (manual part) | C3 |
| **C5 AI email templates** | AI provider abstraction use, generation/edit/translate, validators, AI usage records and metering | 9, 10, 14 | C2, C4, AI provider decision |
| **C6 Subscription and billing** | SePay lifecycle, invoices, renewals, reconciliation, plan changes, migrations, add-ons | 17, 19, 20 | C1, C2, S3 (HMAC) |
| **C7 Platform and tenant consoles** | Plan/feature/quota/usage consoles, tenant plan/usage/email UIs | 17, 22, plus UX acceptance | C1–C6 APIs |

Risks specific to this program: SMTP client in Blood (S11), HTML sanitizer, Postmark/Cloudflare sandbox availability, SePay sandbox absence, e-invoice obligations **[U]**, product decisions on plan matrix and prices **[U]**.
