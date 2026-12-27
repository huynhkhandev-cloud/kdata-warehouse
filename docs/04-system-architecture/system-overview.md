# System Overview

## Context

```mermaid
flowchart LR
  subgraph Users
    CU[Customer users]
    ST[Platform staff]
  end
  subgraph KData
    APP[/app: customer workspace/]
    PLT[/platform: administration/]
    API[/api: Blood backend/]
    PGO[(PostgreSQL: operational)]
    PGW[(PostgreSQL: warehouse)]
    RD[(Redis)]
    FS[(Persistent filesystem)]
  end
  CU --> APP --> API
  ST --> PLT --> API
  API --> PGO
  API --> PGW
  API --> RD
  API --> FS
  API -- OIDC --> GG[Google]
  API -- OIDC --> KA[KAuth K-SSO]
  API -- OIDC --> OO[Organization IdPs]
  API -- REST --> CF[Cloudflare Email API]
  SP[SePay] -- webhook --> API
  API -- REST --> SPQ[SePay transactions API]
  API -- HTTPS --> AIP[AI model providers]
  API -- connectors --> SRC[(Customer data sources)]
```

External parties are all optional integrations behind interfaces. Nothing in the diagram is an Azure-managed service.

## Containers (deployable units)

| Unit | Technology | Notes |
|---|---|---|
| `app` | Static SPA (React, Vite), served by a reverse proxy | Scaffold exists **[V]** |
| `platform` | Static SPA, separate origin | Scaffold exists **[V]** |
| `api` binary | **Blood** | One codebase, one container image, started with **process roles**: `http`, `worker`, `scheduler` (and `all` for development) |
| Reverse proxy | Caddy, nginx or HAProxy | **Terminates TLS**, because Blood's own TLS is unaudited ([blood-feasibility](../13-backend/blood-feasibility.md)) |
| PostgreSQL (operational) | PostgreSQL 16+ **[R]** | Application metadata |
| PostgreSQL (warehouse) | Separate database (same cluster at first, separate cluster later) | Customer data |
| Redis | Redis Cloud or Docker Redis | Queue transport and cache; configuration only |
| Filesystem | Persistent volume | Uploads, spill, exports |

```mermaid
flowchart TB
  P[Reverse proxy / TLS] --> H1[api --roles http]
  P --> H2[api --roles http]
  H1 & H2 --> PGO[(Operational PG)]
  H1 & H2 --> RD[(Redis)]
  S[api --roles scheduler\n1 active via advisory lock] --> PGO
  W1[api --roles worker] --> RD
  W2[api --roles worker,pipeline] --> RD
  W1 & W2 --> PGO
  W2 --> PGW[(Warehouse PG)]
  H1 & H2 --> PGW
  H1 & H2 --- FS[(Shared volume)]
  W2 --- FS
```

Process roles are one binary with different start-up flags, **not** separate services ([ADR-012](../24-decisions/adr/ADR-012-scheduler-and-worker-deployment-model.md), [ADR-025](../24-decisions/adr/ADR-025-shared-backend-background-worker.md)).

## Key flows

**Pipeline run**: UI → `POST /pipelines/{id}/runs` → run created with pinned version → outbox event → scheduler/dispatcher enqueues ready tasks to Redis → worker claims task row by lease → connector extracts → `COPY` into Bronze and checkpoint committed in one warehouse transaction → SQL transformations → quality tests → asset materialization recorded → downstream tasks become ready.

**Dashboard view**: published dashboard JSON → runtime requests semantic queries → compiler produces SQL scoped to workspace and permissions → gateway executes → results cached → charts render.

**AI dashboard**: prompt → AI service builds authorized context from the metadata graph → tool-calling loop uses catalog search, semantic validation and gateway validation queries → structured dashboard spec validated against the dashboard schema → saved as **draft** → user edits and publishes.

**Payment**: SePay webhook → verify signature and timestamp → insert idempotently into `payment_inbox` → respond `{"success": true}` → outbox event → matcher applies to invoice → subscription extended → entitlement cache invalidated → confirmation email.

## Architectural stance

- **Modular monolith** in Blood, enforced boundaries ([modular-architecture](modular-architecture.md)).
- **PostgreSQL first**: the system of record for run state, queues' durable truth (outbox), metadata, billing and warehouse data. Redis is a transport and cache, never the only copy of anything that matters.
- **Security at the data boundary**: tenant isolation is enforced by schema, role and RLS, not only application code.
- **No premature services**: every new deployable unit needs an ADR.
