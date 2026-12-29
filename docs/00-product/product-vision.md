# Product Vision

## Statement

KData is an independent **AI-native Data & Analytics platform**. A person or an organization connects data sources, ingests and transforms the data into governed Bronze, Silver and Gold datasets, defines business metrics once in a semantic layer, builds dashboards on an interactive canvas, and uses AI that is grounded in governed metadata to do the same work faster.

It is not a lift-and-shift of the DAT Data Warehouse, and it is not a Power BI clone. DAT is a source of proven integration and orchestration lessons ([01-discovery](../01-discovery/repository-assessment.md)). The product is generic: no DAT business model enters the platform.

## The problem

Teams assemble separate tools for extraction, orchestration, transformation, cataloging, BI and AI. Each has its own identity, permissions, metadata and billing. Business definitions drift: "revenue" differs between a SQL file, a dashboard and a chat answer. DAT's own history shows this cost: the same logic was spread across Azure Data Factory pipelines, Databricks notebooks, Synapse tables and Power BI models, with a NestJS API holding the glue ([technical-debt](../01-discovery/technical-debt.md)).

## Differentiators

1. **One governed spine**: connector → bronze → silver → gold → semantic model → metric → chart → dashboard, with lineage across all of it ([metadata and lineage](../08-metadata-and-governance/metadata-catalog-and-lineage.md)).
2. **Semantic layer first**: dashboards and AI query metrics, not arbitrary SQL ([semantic architecture](../09-semantic-layer/semantic-architecture.md)).
3. **AI that cannot exceed the user**: every AI action runs with the caller's permissions through the same gateways, and AI output is a draft until a person approves it ([AI architecture](../11-ai-platform/ai-architecture.md)).
4. **Self-contained**: PostgreSQL, Redis, a persistent filesystem and the Blood backend. No Azure-managed service is required ([azure-dependency-inventory](../01-discovery/azure-dependency-inventory.md)).
5. **Individuals and organizations on one model**: a personal workspace and organization workspaces share the same engine ([workspace model](../03-saas-foundation/multi-tenancy-and-workspaces.md)).

## Product principles

- Governance is not optional: ownership, lineage and permissions exist for every asset.
- Backend authority: the frontend never decides access, tenancy or entitlements.
- Explicit over magic: AI proposes, people approve. Pipelines run a specific published version.
- Boring infrastructure: PostgreSQL and Redis before anything exotic. New infrastructure needs an ADR.
- Honest limits: where a capability is unverified (for example, SePay recurring collection), the product design does not pretend otherwise.

## Success measures (proposed **[R]**)

| Measure | Target for GA |
|---|---|
| Time from sign-up to first dashboard on a connected source | under 30 minutes for a database or file source |
| Cross-tenant data exposure incidents | 0 (release gate: tenant-isolation test suite green) |
| Pipeline runs recoverable without manual database edits | 100% of failed runs retryable from the UI |
| Dashboard values traceable to a source dataset | 100% of widgets |
| AI-generated artifacts saved without human approval | 0 |

## Where the build stands against the vision

| Differentiator | Today |
|---|---|
| One governed spine | the first slice exists: dataset, metric, dashboard, with ownership and audit; no connector-to-bronze path, no lineage graph |
| Semantic layer first | metrics are defined once and read by dashboards; formulas and joins are not built |
| AI cannot exceed the user | AI output is stored as a draft and is subject to the same role checks; approval is a separate step |
| Self-contained | PostgreSQL only so far; Redis and filesystem storage are not yet used |
| Individuals and organizations | one workspace model with four roles; no personal-workspace special case |

Measures: the 30-minute sign-up-to-dashboard target is met for the manual path (sign up, create a dataset, add rows, define a metric) in the temporary UI; the other four measures cannot be tested until connectors, lineage and the isolation suite exist. See [implementation status](../23-roadmap/implementation-status.md).
