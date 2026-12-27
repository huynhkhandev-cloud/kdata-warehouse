# Modular Architecture and Dependency Rules

## Style

Modular monolith. Each module is a bounded context with Clean Architecture layers: `domain`, `application`, `infrastructure`, `api`. Modules interact only through each other's **public contracts** (interfaces and DTOs in `contracts/`), never through another module's internals or tables.

Candidate modules from the brief were consolidated to avoid fragmentation. Merged: Bronze/Silver/Gold into `warehouse`; Queue and Outbox into `messaging`; Email and Email Templates into `email`; Pipelines, Scheduling and Execution into `orchestration`; Metrics and Formulas into `semantics`; Authentication, Authorization and Users into `identity` and `access`.

## Module catalog

| Module | Responsibility | Owns (schemas) | Public contract used by |
|---|---|---|---|
| `platform_core` | Config, clock, ids, errors, result types, logging, tracing, DB access abstractions | none | all |
| `identity` | Users, credentials, external identities, OIDC clients, sessions, MFA hooks | `identity` | `access`, API edge |
| `access` | Roles, permissions, grants, access context, authorize() | `access` | all modules |
| `tenancy` | Tenants, workspaces, memberships, invitations, status | `tenancy` | all modules |
| `secrets` | Encryption, key management, credential vault | `secrets` | `connectors`, `identity`, `ai`, `billing` |
| `audit` | Append-only audit log | `audit` | all (write), platform (read) |
| `messaging` | Outbox, dispatcher, Redis streams, consumer framework, dead letters | `messaging` | all (publish) |
| `email` | Tenant email: provider port + adapters (Cloudflare, Postmark, SMTP, generic HTTP), connections, sender identities, routing, templates and versions, rendering/sanitizing, deliveries, events, suppression | `email` | any (via `EmailService`) |
| `notifications` | In-app notifications, alert rules | `notifications` | any |
| `files` | Uploads, metadata, quotas, filesystem store | `files` | `connectors`, `dashboards` |
| `connectors` | Connector registry, definitions, connections, discovery | `connectors` | `ingestion`, `orchestration` |
| `ingestion` | Extraction runs, batches, checkpoints (control tables live in warehouse DB) | `ingestion` | `orchestration` |
| `orchestration` | Pipelines, versions, schedules, runs, tasks, leases, recovery, logs | `orchestration` | API, `ai`, platform |
| `transformation` | Models, SQL validation, ref resolution, incremental strategies | `transformation` | `orchestration` |
| `quality` | Tests, results, scores, policies | `quality` | `orchestration`, `metadata` |
| `warehouse` | Warehouse schemas, datasets, roles, retention, schema versions | `warehouse` | `query`, `transformation`, `metadata` |
| `query` | Gateway, validator, history, saved queries, cancellation | `query` | `semantics`, `dashboards`, `ai` |
| `metadata` | Catalog, graph, lineage, glossary, ownership, search | `metadata` | `ai`, UI |
| `semantics` | Semantic models, metrics, formulas, compiler | `semantics` | `dashboards`, `ai` |
| `dashboards` | Definitions, versions, runtime queries, sharing | `dashboards` | UI, `ai` |
| `ai` | Provider abstraction, models, tools, agent loop, evaluations, usage | `ai` | UI |
| `entitlements` | Feature registry sync, plans/versions, add-ons, grants/overrides, entitlement resolver + snapshots, quota policies, buckets/reservations, `EntitlementGate` | `entitlements` | **all modules** (via gate) |
| `metering` | Usage events, idempotency ledger, aggregates, reconciliation, export | `metering` | `entitlements`, `billing`, platform |
| `billing` | Workspace subscriptions and lifecycle, invoices, payments, SePay (`PaymentProvider` port), reminders | `billing` | `entitlements`, `email` |
| `platform_admin` | Staff identity/roles, feature flags, system config, break-glass | `platform_admin` | `/platform` only |

`platform_admin` is the only module that exposes staff APIs; customer APIs and staff APIs are mounted on different route prefixes, authenticated by different session types.

## Dependency rules (enforced in CI)

```mermaid
flowchart BT
  core[platform_core]
  id[identity] --> core
  acc[access] --> core
  ten[tenancy] --> core
  sec[secrets] --> core
  aud[audit] --> core
  msg[messaging] --> core
  eml[email] --> msg
  fil[files] --> ten
  con[connectors] --> sec
  ing[ingestion] --> con
  wh[warehouse] --> ten
  qry[query] --> wh
  tr[transformation] --> wh
  orc[orchestration] --> ing
  orc --> tr
  meta[metadata] --> wh
  sem[semantics] --> qry
  dash[dashboards] --> sem
  ai --> sem
  ai --> meta
  bill[billing] --> ten
```

Rules:

1. **Layer rule inside a module**: `domain` depends on nothing but `platform_core`; `application` depends on `domain` and on interfaces it declares (ports); `infrastructure` implements ports and may depend on `application`/`domain`; `api` depends on `application`. Never the reverse.
2. **Module rule**: a module may import another module's `contracts/` only. It may not import its `domain`, `application` internals, `infrastructure` or tables.
3. **Acyclic**: the module graph above is a DAG. Upward interaction is by **events** through `messaging` (for example `orchestration` publishes `run.completed`; `metadata` and `notifications` subscribe).
4. **Cross-module data**: no joins across module-owned schemas in application SQL. Read models for cross-module views are built from events or by calling contracts.
5. **Shared kernel is tiny**: only `platform_core`. No generic `common`, `utils` or `shared` folders ([folder policy](../22-development-standards/folder-organization-and-ownership.md)).
6. **Entitlements and permissions**: modules call `access.authorize` and `billing.entitlements.check` through contracts; `billing` depends on `tenancy` but not on feature modules (feature modules depend on its contract).

A CI check parses imports and fails on any violation. In Blood there are no imports; full paths are used **[V]** (`blood guide traps`), so the check is a path-prefix scan over source files **[R]**.

## Why not microservices

Team size, transaction needs (outbox, checkpoint atomicity, billing consistency) and the operational burden of Blood tooling all favor one deployable. Extraction candidates later, in order of likelihood: `query` workers (resource isolation), `ai`, `orchestration` workers. The contracts and event boundaries make that possible without redesign ([ADR-002](../24-decisions/adr/ADR-002-backend-modular-monolith.md)).
