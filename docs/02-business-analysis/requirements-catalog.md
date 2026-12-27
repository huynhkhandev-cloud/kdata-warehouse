# Requirements Catalog

Stable IDs: `<DOMAIN>-FR-nnn` (functional) and `<DOMAIN>-NFR-nnn` (non-functional). IDs are never reused. Priority: **M** must, **S** should, **C** could. Phase refers to the [roadmap](../23-roadmap/implementation-roadmap.md). Each requirement is owned by the document in the last column, where its feature specification (template: purpose, scope, actors, permissions, state machine, data ownership, API, events, validation, errors, security, edge cases, acceptance, dependencies, tests) lives or will be completed.

## Feature specification status

The 24-point template is applied at the *domain* level inside each domain document (permissions, states, data, API outline, security, tests). Full per-endpoint OpenAPI contracts are produced at implementation time of each phase. Domains are therefore **Complete at design level, Partial at contract level**.

## Identity and tenancy

| ID | Requirement | Pri | Phase | Spec |
|---|---|---|---|---|
| AUTH-FR-001 | Email+password sign-up with email verification before access to a workspace | M | 1 | [authentication](../12-identity-and-access/authentication-and-oidc.md) |
| AUTH-FR-002 | Google OIDC sign-in using Authorization Code + PKCE | M | 1 | same |
| AUTH-FR-003 | KAuth (K-SSO) OIDC sign-in using discovery at `/oidc/.well-known/openid-configuration`, PKCE S256, RS256 ID tokens | M | 1 | same |
| AUTH-FR-004 | Organization-specific OIDC provider configuration with SSO enforcement | M | 2 | same |
| AUTH-FR-005 | One internal user per person; external identities keyed by (issuer, subject); never merged by email alone | M | 1 | [account linking](../12-identity-and-access/account-linking-and-sessions.md) |
| AUTH-FR-006 | Link and unlink identities with re-authentication; cannot unlink the last credential | M | 1 | same |
| AUTH-FR-007 | Internal sessions with refresh-token rotation, reuse detection and revocation | M | 1 | same |
| AUTH-FR-008 | Password recovery and verification emails via outbox | M | 1 | same |
| AUTH-FR-009 | Authentication audit events | M | 1 | [audit](../19-security/threat-model.md) |
| TENANT-FR-001 | Every user receives a personal tenant and workspace at first sign-in | M | 1 | [tenancy](../03-saas-foundation/multi-tenancy-and-workspaces.md) |
| TENANT-FR-002 | Users create organizations; membership with roles; switch workspace context | M | 1 | same |
| TENANT-FR-003 | Every tenant-owned row carries tenant and workspace identifiers; server derives context from the session, never from client claims | M | 1 | same |
| TENANT-FR-004 | Tenant suspension blocks API, pipelines and queries but preserves data | M | 2 | [tenant administration](../15-platform-administration/admin-feature-inventory.md) |
| AUTHZ-FR-001 | Permission-based RBAC with built-in and custom roles | M | 1 | [authorization](../03-saas-foundation/authorization.md) |
| AUTHZ-FR-002 | Resource-level grants for dashboards, datasets, connections | S | 2 | same |

## Data platform

| ID | Requirement | Pri | Phase | Spec |
|---|---|---|---|---|
| CONN-FR-001 | Connector registry with versioned definitions and JSON-Schema configuration | M | 2 | [connector framework](../05-data-platform/connector-framework.md) |
| CONN-FR-002 | Test connection, discover schema, propose watermark with evidence | M | 2 | same |
| CONN-FR-003 | Credentials stored encrypted, never returned by any API | M | 2 | same |
| CONN-FR-004 | File-upload source (CSV, Excel, Parquet) | M | 1 | same |
| CONN-FR-005 | PostgreSQL source connector (full and incremental) | M | 2 | same |
| CONN-FR-006 | REST API connector with auth, pagination, field mapping | S | 3 | same |
| CONN-FR-007 | SQL Server connector with full and CDC extraction | S | 3 **[U]** | same, blocked on driver decision |
| INGEST-FR-001 | Every ingestion writes a batch record, Bronze rows with source metadata and a checkpoint, atomically | M | 2 | [incremental and checkpoints](../05-data-platform/incremental-and-checkpoints.md) |
| INGEST-FR-002 | Checkpoints advance only after the data transaction commits | M | 2 | same |
| PIPE-FR-001 | Versioned pipelines (draft, published); runs pin a version | M | 2 | [orchestration](../05-data-platform/orchestration-engine.md) |
| PIPE-FR-002 | Rollback publishes a previous version as a new version | M | 2 | same |
| ORCH-FR-001 | Asset-level dependency resolution | M | 2 | same |
| ORCH-FR-002 | Schedules (cron), manual, event and source-triggered runs | M | 2 | same |
| ORCH-FR-003 | Retry with backoff, timeout, cancel, backfill, priority, concurrency limits | M | 2 | same |
| ORCH-FR-004 | Run and task state machine with lease-based recovery | M | 2 | same |
| ORCH-FR-005 | Live and persisted logs and metrics per task | M | 2 | same |
| TRANS-FR-001 | Transformation contract (inputs, outputs, SQL, parameters, incremental strategy, validation) | M | 2 | [transformation](../05-data-platform/execution-and-transformation.md) |
| TRANS-FR-002 | SQL validation and `ref()` resolution before execution | M | 2 | same |
| DQ-FR-001 | Built-in quality tests: not-null, unique, referential, accepted values, range, freshness, row-count reconciliation, schema | M | 2 | [data quality](../05-data-platform/data-quality.md) |
| DQ-FR-002 | Failure policies (warn, fail task, quarantine) and quality score | M | 2 | same |
| BRONZE-FR-001 | Bronze tables append-only with batch id, source, extracted_at, ingested_at | M | 2 | [medallion](../06-warehouse/medallion-layers.md) |
| SILVER-FR-001 | Silver tables typed, deduplicated by declared key, with soft-delete support | M | 2 | same |
| GOLD-FR-001 | Gold datasets are tenant-defined SQL models | M | 2 | same |
| WH-FR-001 | Per-workspace schemas created and versioned by the schema manager only | M | 2 | [schema management](../06-warehouse/schema-management.md) |
| WH-FR-002 | Retention policies per layer, executed as scheduled tasks | S | 3 | same |

## Data workspace and metadata

| ID | Requirement | Pri | Phase | Spec |
|---|---|---|---|---|
| QUERY-FR-001 | Database explorer over authorized schemas, tables, columns, freshness | M | 2 | [explorer and SQL workspace](../07-data-workspace/sql-workspace-and-explorer.md) |
| QUERY-FR-002 | SQL editor with history, saved queries, parameters, cancel, pagination | M | 2 | same |
| QUERY-FR-003 | All SQL executes through the query gateway with read-only role, timeouts, limits and audit | M | 2 | [query gateway](../07-data-workspace/query-gateway.md) |
| QUERY-FR-004 | Gateway blocks cross-tenant access even if the SQL is hostile | M | 2 | same |
| META-FR-001 | Unified metadata for sources, datasets, columns, pipelines, metrics, dashboards | M | 2 | [metadata](../08-metadata-and-governance/metadata-catalog-and-lineage.md) |
| META-FR-002 | Owners, tags, glossary, certification | S | 3 | same |
| LINEAGE-FR-001 | Lineage from connection to dashboard widget with upstream and downstream impact analysis | M | 3 | same |

## Semantic layer and BI

| ID | Requirement | Pri | Phase | Spec |
|---|---|---|---|---|
| SEMANTIC-FR-001 | Semantic models with entities, dimensions, measures, relationships, time dimensions | M | 3 | [semantic architecture](../09-semantic-layer/semantic-architecture.md) |
| METRIC-FR-001 | Metrics with owner, version, status (draft, published, deprecated, archived) and certification | M | 3 | [metric governance](../09-semantic-layer/metric-governance-and-query-compilation.md) |
| FORMULA-FR-001 | Restricted formula language with type checking, null semantics, decimal precision | M | 3 | [formula engine](../09-semantic-layer/formula-engine.md) |
| FORMULA-FR-002 | Circular dependency detection and dependency graph | M | 3 | same |
| SEMANTIC-FR-002 | Semantic queries compile to SQL that enforces tenant, permission and row filters | M | 3 | [query compilation](../09-semantic-layer/metric-governance-and-query-compilation.md) |
| DASHBOARD-FR-001 | Dashboards persisted as a versioned, validated schema; draft/publish/version/rollback | M | 3 | [dashboard schema](../10-analytics-and-bi/dashboard-schema-and-runtime.md) |
| CANVAS-FR-001 | Canvas: add, move, resize, align, group, duplicate widgets; undo/redo; autosave | M | 3 | [canvas](../10-analytics-and-bi/dashboard-canvas.md) |
| CANVAS-FR-002 | Chart registry with defined data requirements and config schemas | M | 3 | [chart system](../10-analytics-and-bi/chart-registry.md) |
| DASHBOARD-FR-002 | Filters, cross-filtering, and sharing with permissions | M | 3 | schema and runtime |
| DASHBOARD-FR-003 | Published dashboard runs without the editor bundle | M | 3 | same |

## AI

| ID | Requirement | Pri | Phase | Spec |
|---|---|---|---|---|
| AI-FR-001 | Provider-agnostic AI interface with model registry and per-tenant policy | M | 4 | [AI architecture](../11-ai-platform/ai-architecture.md) |
| AI-FR-002 | Metadata-grounded context from an authorized graph; AI cannot see metadata the user cannot | M | 4 | same |
| AI-FR-003 | NL→SQL executes only through the query gateway | M | 4 | [NL to SQL](../11-ai-platform/ai-generation-workflows.md) |
| AI-DASHBOARD-FR-001 | NL→dashboard produces an editable draft; publish requires user action | M | 4 | same |
| AI-FR-004 | NL→formula yields candidate, assumptions, validation, tests; metric saved only on approval | M | 4 | same |
| AI-FR-005 | AI usage metered in tokens and cost per tenant, with quotas | M | 4 | [usage metering](../03-saas-foundation/usage-metering.md) |

## Commerce and messaging

| ID | Requirement | Pri | Phase | Spec |
|---|---|---|---|---|
| SUBSCRIPTION-FR-001 | Products, plans, prices, subscriptions and subscription items as separate entities | M | 2 | [subscriptions](../03-saas-foundation/subscriptions-and-entitlements.md) |
| SUBSCRIPTION-FR-002 | Backend entitlement checks for every limited capability | M | 2 | same |
| SUBSCRIPTION-FR-003 | Manual-renewal lifecycle with reminders, grace period, suspension, expiry | M | 2 | same |
| USAGE-FR-001 | Idempotent usage events, meters, period aggregation and quota enforcement | M | 2 | [usage metering](../03-saas-foundation/usage-metering.md) |
| PAYMENT-FR-001 | SePay webhook receiver with HMAC verification, timestamp window, idempotency | M | 2 | [sepay](../16-integrations/sepay.md) |
| PAYMENT-FR-002 | Payment code matching, QR display, expiry, reconciliation job | M | 2 | same |
| PAYMENT-FR-003 | Unmatched and mismatched transfers go to a manual review queue | M | 2 | same |
| EMAIL-FR-001 | Versioned email templates with escaping, variable validation, localization | M | 1 | [email template engine](../17-storage-and-messaging/email-template-engine.md) |
| EMAIL-FR-002 | Email sent from the shared worker through Cloudflare REST API with retries | M | 1 | [cloudflare email](../16-integrations/cloudflare-email.md) |
| OUTBOX-FR-001 | Outbox row written in the business transaction; dispatcher publishes to Redis Streams | M | 1 | [outbox and queue](../17-storage-and-messaging/outbox-and-queue.md) |
| FILE-FR-001 | Upload, download, rename, delete files on a persistent filesystem with ownership, quotas and signature validation | M | 1 | [file storage](../17-storage-and-messaging/file-storage.md) |

## Commercial, entitlement and tenant email (added)

Detailed design: [SaaS commercial system](../26-saas-commercial/README.md). Phases refer to the [commercial program](../23-roadmap/implementation-roadmap.md#commercial-and-email-program) (C1–C7).

| ID | Requirement | Pri | Phase | Spec |
|---|---|---|---|---|
| COMM-FR-001 | Workspace is the commercial unit; each has subscription, entitlements, buckets | M | C1 | [concepts](../26-saas-commercial/01-domain-model/concepts-and-glossary.md) |
| COMM-FR-002 | Feature registry with stable keys and typed dimensions; modules declare features | M | C1 | [registry](../26-saas-commercial/01-domain-model/feature-registry.md) |
| COMM-FR-003 | Versioned immutable plan versions; subscriptions pinned; explicit migrations | M | C1 | [plans](../26-saas-commercial/01-domain-model/plans-and-plan-versions.md) |
| COMM-FR-004 | Central entitlement resolver (plan, add-on, contract, grant, override, platform caps) | M | C1 | [entitlements](../26-saas-commercial/01-domain-model/entitlements.md) |
| COMM-FR-005 | New workspace atomically receives Free plan, snapshot and buckets | M | C1 | [Free plan](../26-saas-commercial/02-policies/free-plan-policy.md) |
| COMM-FR-006 | Max 3 owned workspaces per user (configurable, overridable), race-free | M | C1 | [ownership](../26-saas-commercial/02-policies/workspace-ownership-limits.md) |
| COMM-FR-007 | Atomic bucket/reservation quota enforcement with seven explicit outcomes | M | C2 | [enforcement](../26-saas-commercial/02-policies/quota-enforcement-policy.md) |
| COMM-FR-008 | Idempotent usage ledger, aggregation, reconciliation, export | M | C2 | [metering](../26-saas-commercial/01-domain-model/usage-metering.md) |
| COMM-FR-009 | Configurable reset, rollover, thresholds, overage, grace policies | M | C2 | [policies](../26-saas-commercial/02-policies/quota-reset-and-rollover.md) |
| COMM-FR-010 | Add-ons, grants, enterprise contracts, audited overrides | S | C1/C6 | [add-ons](../26-saas-commercial/01-domain-model/addons-and-enterprise-overrides.md) |
| COMM-FR-011 | Subscription lifecycle with SePay manual renewal, upgrade/downgrade, reconciliation | M | C6 | [billing](../26-saas-commercial/03-billing/sepay-integration.md) |
| EMAIL-FR-003 | Tenant-configurable email providers (Cloudflare, Postmark, SMTP, generic HTTP) behind one port | M | C3 | [provider abstraction](../26-saas-commercial/04-email-management/provider-abstraction.md) |
| EMAIL-FR-004 | Per-workspace encrypted credentials, write-only, rotation, isolation | M | C3 | [security](../26-saas-commercial/04-email-management/email-security-and-observability.md) |
| EMAIL-FR-005 | Routing, health, controlled fallback without duplicates or quota bypass | M | C3 | [routing](../26-saas-commercial/04-email-management/email-routing-and-fallback.md) |
| EMAIL-FR-006 | Delivery lifecycle distinguishing acceptance from delivery; logs and analytics | M | C3 | [lifecycle](../26-saas-commercial/04-email-management/email-delivery-lifecycle.md) |
| EMAIL-FR-007 | Tenant template CRUD, versions, variables registry, safe rendering, preview, test send | M | C4 | [templates](../26-saas-commercial/04-email-management/email-template-management.md) |
| EMAIL-FR-008 | AI-assisted template generation/editing metered per workspace; manual editing independent | S | C5 | [AI templates](../26-saas-commercial/04-email-management/ai-template-generation.md) |
| PLATFORM-FR-010 | Platform consoles for plans, features, quotas, usage, overrides | M | C7 | [console](../26-saas-commercial/05-platform-administration/plan-management-console.md) |
| COMM-NFR-001 | Quota correctness under concurrency: no overcommit, no double count | M | C2 | [tests](../26-saas-commercial/08-testing/quota-concurrency-tests.md) |

Amendments: EMAIL-FR-001/002 now describe the **platform default** channel; tenant email is EMAIL-FR-003..008. SUBSCRIPTION-FR-001..003 and USAGE-FR-001 are refined by COMM-FR-001..011.

## Platform administration

| ID | Requirement | Pri | Phase | Spec |
|---|---|---|---|---|
| PLATFORM-FR-001 | Separate staff identity, session and permission model | M | 2 | [platform roles](../15-platform-administration/platform-roles-and-access.md) |
| PLATFORM-FR-002 | Tenant, identity, data-platform, AI, billing and system administration modules | M | 2–4 | [inventory](../15-platform-administration/admin-feature-inventory.md) |
| PLATFORM-FR-003 | Time-boxed, justified, audited access to customer data (break-glass) | M | 3 | platform roles |
| PLATFORM-FR-004 | Every privileged action is audited | M | 2 | same |

## Non-functional requirements (targets are proposals **[R]** to be confirmed by load tests)

| ID | Requirement | Target |
|---|---|---|
| PERF-NFR-001 | API p95 latency for non-query endpoints | under 300 ms at the design load |
| PERF-NFR-002 | Query gateway overhead (validation, context) | under 50 ms p95 excluding execution |
| PERF-NFR-003 | Dashboard first meaningful render for a published dashboard of 12 widgets on cached semantic queries | under 3 s |
| PERF-NFR-004 | Pipeline task start latency from queued to running with free worker capacity | under 5 s |
| REL-NFR-001 | No data loss on worker crash: every task is re-claimable after lease expiry | 100% |
| REL-NFR-002 | Outbox events are delivered at least once | 100% |
| REL-NFR-003 | Recovery point for operational DB | 15 minutes or better (WAL archiving) |
| SEC-NFR-001 | Cross-tenant read or write via any API, query, AI or file path | zero tolerance; release gate |
| SEC-NFR-002 | No secret appears in logs, errors or API responses | zero tolerance |
| SCALE-NFR-001 | Tenants per warehouse database before sharding | **[U]** requires benchmark of schema count |
| MAINT-NFR-001 | Module dependencies acyclic, enforced by a CI check | 100% |
| MAINT-NFR-002 | File > 300 lines reviewed, > 500 requires decomposition assessment or a documented `size-exception`; functions prefer 20–40 lines | `arch_check` ([standards](../22-development-standards/engineering-standards.md#2-file-size-and-complexity-review-guidelines-not-hard-limits)) |
| MAINT-NFR-003 | Single responsibility per file, domain-owned modules, downward-only dependencies, no dumping-ground names | `arch_check`, review checklist |
| MAINT-NFR-004 | Definition of done and test matrix satisfied for every feature | [definition of done](../22-development-standards/definition-of-done-and-review-checklist.md) |
| A11Y-NFR-001 | Customer and platform apps meet WCAG 2.2 AA for core flows | audited per release |
