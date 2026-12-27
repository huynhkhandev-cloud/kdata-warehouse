# Architecture Decision Records

All ADRs (001–037) are **Proposed**: they are architecture-team recommendations awaiting ratification. ADR-001 is conditional on the Blood spikes. Format: ID, title, status, context, decision, alternatives, advantages, disadvantages, operational/security/scalability impact, consequences, references. Accepted ADRs are immutable; changes are made by a new superseding ADR.

| ADR | Title | Status |
|---|---|---|
| [ADR-001](adr/ADR-001-blood-production-feasibility.md) | Blood language production feasibility and gating | Proposed (conditional on spikes S1–S8) |
| [ADR-002](adr/ADR-002-backend-modular-monolith.md) | Backend as a modular monolith with process roles | Proposed |
| [ADR-003](adr/ADR-003-minimal-api-and-clean-architecture.md) | Minimal API style with Clean Architecture layers per module | Proposed |
| [ADR-004](adr/ADR-004-frontend-feature-architecture.md) | Feature-first React architecture; two separate frontend apps | Proposed |
| [ADR-005](adr/ADR-005-postgresql-operational-database.md) | PostgreSQL for the operational database, separate from the warehouse | Proposed |
| [ADR-006](adr/ADR-006-postgresql-warehouse-architecture.md) | PostgreSQL as the analytical warehouse | Proposed |
| [ADR-007](adr/ADR-007-medallion-schema-strategy.md) | Medallion layers as schemas per workspace | Proposed |
| [ADR-008](adr/ADR-008-multi-tenant-data-isolation.md) | Hybrid multi-tenant isolation: schema-per-workspace default, database-per-tenant option | Proposed |
| [ADR-009](adr/ADR-009-connector-sdk.md) | Connector SDK with a stable contract and conformance suite | Proposed |
| [ADR-010](adr/ADR-010-orchestration-engine.md) | Self-managed orchestration engine derived from DAT's run/step model | Proposed |
| [ADR-011](adr/ADR-011-etl-elt-execution-model.md) | SQL-first ELT inside PostgreSQL with constrained templates | Proposed |
| [ADR-012](adr/ADR-012-scheduler-and-worker-deployment-model.md) | Scheduler leader election and worker deployment | Proposed |
| [ADR-013](adr/ADR-013-redis-queue-technology.md) | Redis Streams for notification and cache; PostgreSQL remains durable | Proposed |
| [ADR-014](adr/ADR-014-transactional-outbox.md) | Transactional outbox for all cross-module and external side effects | Proposed |
| [ADR-015](adr/ADR-015-filesystem-file-storage.md) | Backend filesystem for uploads and exports (no object storage) | Proposed |
| [ADR-016](adr/ADR-016-semantic-layer.md) | Native semantic layer with governed metrics | Proposed |
| [ADR-017](adr/ADR-017-formula-engine.md) | Custom safe formula language compiled to SQL | Proposed |
| [ADR-018](adr/ADR-018-dashboard-canvas-technology.md) | Native React dashboard canvas with ECharts behind an adapter | Proposed |
| [ADR-019](adr/ADR-019-dashboard-persistence-model.md) | Versioned JSON document persistence with relational dependency index | Proposed |
| [ADR-020](adr/ADR-020-ai-context-graph.md) | Relational metadata graph as AI context (no graph database) | Proposed |
| [ADR-021](adr/ADR-021-ai-sql-security.md) | AI-generated SQL uses the same safe gateway, draft-only | Proposed |
| [ADR-022](adr/ADR-022-subscription-and-entitlement-engine.md) | Polar-inspired subscription and entitlement engine | Proposed |
| [ADR-023](adr/ADR-023-sepay-payment-model.md) | SePay bank-transfer payments with manual renewals and reconciliation | Proposed |
| [ADR-024](adr/ADR-024-cloudflare-email-integration.md) | Cloudflare Email Sending REST API from the shared worker | Proposed |
| [ADR-025](adr/ADR-025-shared-backend-background-worker.md) | One shared backend worker role for all background work | Proposed |
| [ADR-026](adr/ADR-026-centralized-entitlement-resolution.md) | Centralized entitlement resolution | Proposed |
| [ADR-027](adr/ADR-027-quota-and-bucket-accounting-model.md) | Quota and bucket accounting model | Proposed |
| [ADR-028](adr/ADR-028-usage-metering-consistency.md) | Usage metering consistency | Proposed |
| [ADR-029](adr/ADR-029-free-plan-provisioning.md) | Free-plan provisioning at workspace creation | Proposed |
| [ADR-030](adr/ADR-030-workspace-ownership-limit-enforcement.md) | Workspace ownership limit enforcement | Proposed |
| [ADR-031](adr/ADR-031-email-provider-abstraction.md) | Email provider abstraction | Proposed |
| [ADR-032](adr/ADR-032-tenant-email-credential-storage.md) | Tenant email credential storage | Proposed |
| [ADR-033](adr/ADR-033-ai-template-generation-and-provider-abstraction.md) | AI template generation and AI provider abstraction | Proposed |
| [ADR-034](adr/ADR-034-email-delivery-idempotency-and-fallback.md) | Email delivery idempotency and fallback | Proposed |
| [ADR-035](adr/ADR-035-sepay-subscription-lifecycle.md) | SePay subscription lifecycle (manual renewal) | Proposed |
| [ADR-036](adr/ADR-036-subscription-plan-versioning.md) | Subscription plan versioning | Proposed |
| [ADR-037](adr/ADR-037-shared-background-processing-strategy.md) | Shared background-processing strategy for commercial and email workloads | Proposed |
| [ADR-038](adr/ADR-038-engineering-standards-and-code-organization.md) | Engineering standards and code organization | Proposed |

## Decision map

```mermaid
flowchart LR
  A1[001 Blood gate] --> A2[002 Monolith] --> A3[003 Clean/Minimal API]
  A2 --> A25[025 Shared worker] --> A12[012 Scheduler] --> A10[010 Orchestration]
  A5[005 Ops DB] --> A14[014 Outbox] --> A13[013 Redis]
  A6[006 PG warehouse] --> A7[007 Medallion] --> A8[008 Isolation]
  A8 --> A21[021 AI SQL security]
  A16[016 Semantic] --> A17[017 Formula] --> A18[018 Canvas] --> A19[019 Persistence]
  A16 --> A20[020 AI context] --> A21
  A22[022 Entitlements] --> A23[023 SePay]
  A25 --> A24[024 Cloudflare email]
  A9[009 Connector SDK] --> A11[011 ELT]
```

## Commercial and email ADRs (026–037)

ADR-026–037 follow the requested template (context, problem, options, decision, trade-offs, security, operational, migration). They belong to the [commercial system](../26-saas-commercial/README.md) and amend ADR-022 (subscription engine), ADR-023 (SePay), ADR-024 (Cloudflare email) and ADR-025 (shared worker): the workspace becomes the commercial unit, and Cloudflare becomes one of several tenant-selectable providers.

## Open ADR topics

None of the 25 required topics is omitted. Topics expected to be added after Phase 0: outbound TLS strategy (from S2), crypto provider (S3), e-invoice integration, customer-side agent for private networks.
