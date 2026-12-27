# Backend Code Organization (`/api`)

Replaces the folder tree in [backend architecture](../13-backend/backend-architecture.md#folder-structure) (module catalog and rules unchanged). Grounded in Blood's verified package model: `workspace.blood` lists members (globs allowed, e.g. `pkg/**`, `apps/*`); every package has `package.blood` with `caps` and `Dep { name, caps }`; plain subfolders share the parent namespace today (folder = namespace is a *locked target*); packages nest with dotted names; no imports; `*_tests.blood` beside code **[V]**.

## Mapping from the brief's illustration

| Brief illustration | Verified Blood reality | Our choice |
|---|---|---|
| `api/src/…`, `blood.toml` | No `blood.toml`; `workspace.blood` + `package.blood` | `api/workspace.blood`; no `src/` wrapper |
| kebab-case dirs/files (`data-sources`, `email-provider.service`) | Packages/folders/files `snake_case`; apps `kebab-case` | `data_sources/`, `email_provider_service.blood` |
| `routes/ handlers/ services/ repositories/ validators/ contracts/ tests/` | Free layout inside a package; tests are `*_tests.blood` siblings | Layer folders named `domain/ application/ infrastructure/ presentation/` inside each slice; `contracts` become the slice's public files; tests colocated |
| `infrastructure/{email,payments}` at top level | Capability isolation is per package via `caps`/`Dep` | Provider adapters live **with the owning module** (`email/providers/postmark`); top-level `infrastructure/` holds only module-agnostic technical clients |
| `.service`, `.repository` suffix names | `service`/`layer` are language constructs; style: `Service.Live/.Memory` | File suffix names the role; types follow Blood naming ([naming](engineering-standards.md#3-naming)) |
| Controllers/handlers/services | Effects (`needs`/`fails`/`provide`), services/layers | Handlers thin; ports are `service` declarations; adapters are `layer`s ([layer mapping](#layer-mapping-to-blood-mechanisms)) |

Syntax in this repository's docs is **structural**; exact Blood declarations are confirmed with `blood show`/`blood map` during implementation (S8).

## Top-level layout

```text
api/
├── workspace.blood                  # members: cmd/*, shared/**, platform_services/**, modules/**, infrastructure/**, tests, tools/*
├── cmd/
│   └── kdata/                       # app package `kdata` (main.blood: parse role, call bootstrap)
├── bootstrap/                       # composition root only (the one place that sees adapters)
│   ├── package.blood
│   ├── role_selection.blood         # http | worker | scheduler | all
│   ├── layer_wiring_http.blood      # provides Live layers for the http role
│   ├── layer_wiring_worker.blood
│   ├── layer_wiring_scheduler.blood
│   ├── route_registration.blood     # mounts each module's routes
│   ├── job_registration.blood       # registers queue consumers + scheduler jobs
│   └── config_loading.blood
├── shared/                          # pure kernel: no business rules, no I/O (L0)
│   ├── errors/    ids/    pagination/    validation/    time/    money/    security_primitives/    types/
├── platform_services/               # cross-cutting services (L1)
│   ├── secrets/   audit/   messaging/   files/
├── modules/                         # business domains (L2+)
│   ├── identities/  workspaces/  commercial/  email/  data_sources/  pipelines/
│   ├── warehouse/   query_gateway/  analytics/  ai/  notifications/  platform_admin/
├── infrastructure/                  # module-agnostic technical clients (L1)
│   ├── database/  (pg pool, unit of work, migration runner)
│   ├── redis/     (client wrapper, streams)
│   ├── http_client/  (egress policy, SSRF guard, timeouts)
│   ├── filesystem/
│   └── observability/ (otel, metrics, logging)
├── migrations/                      # see database organization
├── seeds/
├── tests/                           # cross-module integration/e2e/contract packages
└── tools/arch_check/
```

Only create directories that hold real code; the tree is a **target**, not a scaffold to generate empty.

## Module groups and the existing module catalog

Each existing [module](../04-system-architecture/modular-architecture.md#module-catalog) becomes one **package** (owns its DB schema, its public contract). Directories group packages by business domain.

| Domain group | Packages (existing module → sub-slices) | Owns schemas |
|---|---|---|
| `identities` | `identity` → `auth`, `sessions`, `oidc`, `account_linking`, `credentials` | `identity` |
| `workspaces` | `tenancy` → `creation`, `membership`, `ownership`, `invitations`; `access` → `permissions`, `roles`, `grants`, `access_context` | `tenancy`, `access` |
| `commercial` | `entitlements` → `features`, `plans`, `resolution`, `quotas`, `addons`; `metering` → `usage`; `billing` → `subscriptions`, `invoicing`, `payments`, `reminders` | `entitlements`, `metering`, `billing` |
| `email` | `email` → `providers/{cloudflare,postmark,smtp,http_generic}`, `connections`, `sender_identities`, `templates`, `rendering`, `delivery`, `routing`, `suppression`, `analytics` | `email` |
| `data_sources` | `connectors` → `connections`, `credentials`, `discovery`, `testing`, `sdk` | `connectors` |
| `pipelines` | `orchestration` → `definitions`, `scheduling`, `execution`, `recovery`; `ingestion` → `extraction`, `checkpoints` | `orchestration`, `ingestion` |
| `warehouse` | `warehouse` → `bronze`, `silver`, `gold`, `schema_management`, `provisioning`; `transformation` → `models`, `compilation`; `quality` | `warehouse`, `transformation`, `quality` |
| `query_gateway` | `query` → `validation`, `execution`, `history`, `saved_queries` | `query` |
| `analytics` | `metadata` → `catalog`, `lineage`, `glossary`; `semantics` → `models`, `metrics`, `formulas`; `dashboards` → `definitions`, `runtime`, `sharing` | `metadata`, `semantics`, `dashboards` |
| `ai` | `ai` → `providers`, `generation`, `prompts`, `metering`, `policies`, `evaluation` | `ai` |
| `notifications` | `notifications` | `notifications` |
| `platform_admin` | `platform_admin` → `staff`, `break_glass`, `feature_flags`, `announcements` | `platform_admin` |
| `platform_services` | `secrets`, `audit`, `messaging`, `files` | `secrets`, `audit`, `messaging`, `files` |

Rule: **one DB schema ↔ one owning package.** Slices inside a package share that package's schema; other packages reach it only through the package's public contract. A group directory (e.g. `commercial/`) is organizational; the three commercial packages stay separate boundaries.

## Standard package shape

```text
modules/email/                        # package `email` (package.blood) — facade = public contract
├── package.blood
├── email_service.blood               # PUBLIC: service declaration `EmailService` (send, preview…) + input/output types
├── email_events.blood                # PUBLIC: published event types
├── email_error.blood                 # PUBLIC: `email.Error`
├── domain/                           # PURE: entities, value objects, policies, domain events
│   ├── package.blood                 # child package `email.domain`, no capabilities
│   ├── email_delivery.blood          # aggregate + state machine
│   ├── delivery_outcome.blood        # Accepted/Rejected/NotSent/Uncertain
│   ├── fallback_policy.blood
│   └── email_address.blood           # value object
├── delivery/                         # slice (feature)
│   ├── application/                  # use cases + ports
│   │   ├── send_email_use_case.blood
│   │   ├── record_provider_event_use_case.blood
│   │   ├── delivery_repository.blood       # port (service)
│   │   └── delivery_dispatcher.blood       # port
│   ├── infrastructure/
│   │   ├── delivery_repository_live.blood  # PostgreSQL adapter
│   │   ├── delivery_queries.blood          # SQL for this aggregate
│   │   └── delivery_repository_memory.blood# test layer
│   ├── presentation/
│   │   ├── delivery_routes.blood           # route registration
│   │   ├── list_deliveries_handler.blood
│   │   ├── delivery_request_validator.blood
│   │   └── delivery_response_mapper.blood
│   └── delivery_tests.blood
├── providers/                        # child packages: capability isolation
│   ├── port/                         # `email.providers.port`: EmailProvider service + outcome types
│   ├── postmark/                     # `email.providers.postmark` (caps: Net)
│   ├── cloudflare/  smtp/  http_generic/
├── routing/  templates/  rendering/  connections/  sender_identities/  suppression/  analytics/
└── jobs/                             # queue consumers + scheduler jobs (thin, call use cases)
```

Not every slice needs all four layer folders: a read-only slice may have `application` + `presentation` only. **Create folders when the first real file exists.**

## Layer mapping to Blood mechanisms

| Layer | Contains | Blood mechanism **[V where stated]** | May depend on |
|---|---|---|---|
| `domain` | Entities, value objects, invariants, policies, domain events, pure functions | Plain `struct`/`enum`/functions, `@derive`; child package with **no capabilities** (`caps: []` **[A]**) | `shared` kernel only |
| `application` | Use cases, commands/queries, ports, authorization requirements, transaction coordination | Functions declaring `needs` on **services (ports)** and `fails` typed errors **[V: effects/services]** | `domain`, `shared`, other modules' **public contracts** |
| `infrastructure` | Repositories, provider clients, Redis/FS adapters | `layer`s implementing ports (`.Live`, `.Memory`); packages with granted `caps` (`.Net`, `.Fs`…) **[V]** | `application` ports, `infrastructure/*` clients |
| `presentation` | Routes, request parsing, authn/authz glue, validation, response mapping, error mapping | `@derive(http.Api)`-style declarations **[V]** (exact API to confirm, S6) | `application`, `shared` |
| `jobs` | Queue consumers, scheduled jobs | Same as presentation but triggered by messaging/scheduler | `application` |
| `bootstrap` | Provides `Live` layers, mounts routes/jobs | `provide` at entry **[V: "effects at the edges, wired by `provide` at entry or test"]** | everything (only here) |

Dependency inversion: ports are declared in `application`; `bootstrap` provides adapters. Ambient capabilities (clock, random, net) are Blood effects (`needs`), not constructor parameters **[V: style guide]**.

## Dependency layers

```mermaid
flowchart TB
  L0[L0 shared kernel]
  L1[L1 platform_services + infrastructure clients: secrets, audit, messaging, files, database, redis, http_client]
  L2[L2 identities, commercial.metering]
  L3[L3 commercial.entitlements]
  L4[L4 workspaces]
  L5[L5 data_sources, pipelines, warehouse, query_gateway, analytics]
  L6[L6 ai]
  L7[L7 email]
  L8[L8 commercial.billing, notifications]
  L9[L9 platform_admin]
  L9 --> L8 --> L7 --> L6 --> L5 --> L4 --> L3 --> L2 --> L1 --> L0
```

Rules enforced by `arch_check`:

1. A package may depend only on **public contracts** of packages in **lower** layers. Same-layer dependencies must be listed in the allow-list `api/tools/arch_check/allowed_edges.blood`, with reason.
2. **Upward interaction uses events or inverted ports.** Example: `entitlements` needs to notify admins at 80% quota → emits `quota.threshold_reached`; `notifications` (L8) consumes it. `entitlements` needs workspace owners' contacts → declares port `WorkspaceDirectory` in its own contract; `workspaces` provides the adapter via `bootstrap`. This keeps `workspaces → entitlements` (Free provisioning, limits) acyclic.
3. No package imports another package's `infrastructure`, `presentation` or `domain` private files; only its facade contract files (and `domain` types explicitly re-exposed in the contract).
4. `platform_admin` may read from any package's contracts; nothing depends on it.
5. Modules never read another module's tables (separate schemas; DB roles enforce **[R]**: each package's DB role has privileges only on its schema).

Per-feature dependency diagrams live with each module's `README` section in docs (generated list from `package.blood` by `arch_check --graph`).

## Public contract rule

Each package exposes: **service declarations (use-case facade)**, input/output types, event types, error type, and nothing else. Private helpers are `priv`. Cross-package use of entities from `domain` happens through DTO types in the contract, not by sharing internal mutable entities.

## Handlers are thin

A handler: (1) extracts authenticated `AccessContext`, (2) parses/validates input via the slice's validator, (3) calls exactly one use case, (4) maps result/error. If a handler needs more than ~25 lines or a second use case, extract a use case or policy.

## Tests

Colocated `*_tests.blood` per package/slice for unit and application tests; repository integration tests in the slice with a real PostgreSQL; cross-module and e2e packages under `api/tests/` as workspace members; provider contract tests under `email/providers/<name>/` using the shared suite package `email.providers.contract_suite`. See [definition of done](definition-of-done-and-review-checklist.md) for the required matrix.

## Implemented module layout (verified with Blood 0.0.22)

The first implemented modules fix the conventions below. They were chosen after checking that `blood check`, `blood lint` and `blood test` discover files in nested folders of one package **[V: executed; 48 tests found and passing before and after the move]**. Folders inside a package are organizational only: all files of a package share one namespace, so type and function names must be unique across the whole package.

```text
modules/identity/
├── package.blood
├── domain/
│   ├── value_objects/   email_address, password_hash_format (+ PasswordHashCost)
│   ├── policies/        password_policy, session_token_policy (lifetime and token hashing)
│   └── errors/          identity_error (error kinds, HTTP status and code mapping)
├── application/
│   ├── registration/    register_user
│   └── authentication/  authenticate_user, resolve_session (+ sign-out)
├── infrastructure/
│   ├── persistence/     identity_migrations, user_repository, session_repository
│   └── security/        password_hasher (Argon2id)
└── presentation/        routes, handlers, request/response models, error response, request authentication
```

| Folder | Holds | Rule |
|---|---|---|
| `domain/value_objects` | immutable, self-validating values and their formats | no I/O, no `sql`/`http` |
| `domain/policies` | pure business rules and thresholds | pure functions over values |
| `domain/errors` | the module's failure kinds and their public mapping | one error enum per module |
| `application/<capability>` | one use case per file, grouped by business capability | orchestrates domain and infrastructure, owns authorization and error translation |
| `infrastructure/persistence` | migrations and repositories | the only place with SQL |
| `infrastructure/security` | cryptographic adapters | no business rules |
| `presentation` | HTTP transport only | thin handlers |

Decisions:

- **Tests are colocated** as `<name>_tests.blood` beside the file they verify. Blood's documented convention is sibling `*_tests.blood` files, and `blood test <file>` runs the sibling tests of a file; a separate `tests/` tree would break that association. Cross-layer integration tests live with the layer they enter through (for identity, `presentation/identity_api_tests.blood`).
- **`session_token` became `session_token_policy`.** It holds a lifetime constant and a hashing rule, not a value object.
- **Migrations stay inside their module** (`infrastructure/persistence`), and the composition root concatenates them. Versions are global dates (`YYYYMMDDNN`), not per-module ranges: `sql.migrate` refuses a version lower than one already applied **[V: executed; a reserved-range scheme failed on an existing database]**, so a range would block any later migration of an older module.
- **Small modules stay flat where a folder would hold one file**: `kernel` has `encoding/` (two related files) and keeps `identifiers.blood` at the package root; `testing_support` has one file at the root.
- **Dependency direction is enforced for the domain only** (no `sql.`, `http.` or `std.sys.` in any `domain/` folder, checked by search). Application code currently calls repository functions of the same package directly, because Blood has no import boundary inside a package. Introducing `service` ports with `Postgres` layers for repositories is the planned fix and is recorded as a remaining issue in [implementation status](../23-roadmap/implementation-status.md).
