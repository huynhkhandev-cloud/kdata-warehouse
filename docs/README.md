# KData Platform — Engineering Blueprint

An independent, multi-tenant, AI-native Data & Analytics SaaS platform. This `/docs` tree is the engineering blueprint. It was derived from an inspection of the existing DAT Data Warehouse repository, from external research, and from the product brief. It contains **no application source code**, and `/api`, `/app` and `/platform` were not modified.

> Status of this blueprint: **design baseline v0.1 (2026-12-27)**. Several decisions are explicitly *unresolved* and need approval. They are listed in [24-decisions/README.md](24-decisions/README.md) and in the quality matrix below.

## Evidence legend

Every technical claim in this tree is tagged where it matters:

| Tag | Meaning |
|---|---|
| **[V]** | Verified during this work: read from the DAT repository or from an official source fetched on 2026-12-27 (see [25-research/sources.md](25-research/sources.md)). |
| **[R]** | Recommendation: a design choice made by this blueprint. It is not a fact about any product. |
| **[A]** | Assumption: believed true but not verified. A spike or confirmation is required. |
| **[U]** | Unresolved: evidence is insufficient and a decision is needed before implementation. |

## Reading order

1. Product: [00-product](00-product/product-vision.md), [scope](00-product/product-scope.md), [personas](00-product/personas.md), [glossary](00-product/glossary.md)
2. Discovery of DAT: [01-discovery](01-discovery/repository-assessment.md)
3. Requirements: [02-business-analysis](02-business-analysis/requirements-catalog.md)
4. Architecture: [04-system-architecture](04-system-architecture/system-overview.md), [13-backend](13-backend/blood-feasibility.md) (**read the Blood feasibility first**)
5. Domains: 05 → 12, then 15 → 18
6. Cross-cutting: [19-security](19-security/threat-model.md), [20-testing](20-testing/testing-strategy.md), [21-devops](21-devops/deployment-and-operations.md), [22-development-standards](22-development-standards/folder-organization-and-ownership.md)
7. Plan: [23-roadmap](23-roadmap/implementation-roadmap.md), [24-decisions](24-decisions/README.md)

## Index

| Folder | Contents |
|---|---|
| 00-product | Vision, scope, personas, glossary |
| 01-discovery | DAT repository assessment, connector inventory, reusable vs DAT-specific, Azure dependency inventory and replacement strategy, technical debt |
| 02-business-analysis | [Business capabilities](02-business-analysis/business-capabilities.md), requirements catalog (stable IDs), business rules |
| 03-saas-foundation | Multi-tenancy, workspaces and organizations, authorization (RBAC), subscriptions and entitlements, usage metering |
| 04-system-architecture | System overview (context, containers), modular architecture and dependency rules |
| 05-data-platform | Connector framework and SDK, ingestion, orchestration, transformation/ELT, incremental processing and checkpoints, data quality |
| 06-warehouse | PostgreSQL warehouse, medallion layers, tenant isolation, schema management |
| 07-data-workspace | Database explorer, SQL workspace, safe query gateway |
| 08-metadata-and-governance | Metadata model, catalog, lineage |
| 09-semantic-layer | Semantic models, formula engine, metric governance, query compilation |
| 10-analytics-and-bi | Dashboard canvas, schema and runtime, chart registry |
| 11-ai-platform | AI architecture, context graph, NL→SQL, dashboard and formula generation, governance |
| 12-identity-and-access | Authentication, OIDC (Google, KAuth, organization SSO), account linking, sessions |
| 13-backend | Blood feasibility, backend architecture and folder structure, background processing, [API reference](13-backend/api-reference.md), [error codes](13-backend/error-codes.md), [configuration and commands](13-backend/configuration.md) |
| 14-frontend | `/app` and `/platform` architecture and folder trees, [current `/app` screens and flows](14-frontend/app-screens-and-flows.md) |
| 15-platform-administration | Admin feature inventory and coverage map, staff roles and privileged access |
| 16-integrations | SePay, Cloudflare Email, Redis |
| 17-storage-and-messaging | Filesystem storage, outbox and queue, email template engine |
| 18-database | Operational database domains and table ownership, [data dictionary](18-database/data-dictionary.md) of the 35 implemented tables |
| 19-security | Threat model |
| 20-testing | Testing strategy |
| 21-devops | Deployment, environments, observability, backup and recovery |
| 22-development-standards | **Engineering standards** (single responsibility, naming, size guidelines, prohibited practices, workflow, `arch_check`), [backend](22-development-standards/backend-code-organization.md) and [frontend](22-development-standards/frontend-code-organization.md) code organization, [module dependency rules](22-development-standards/module-dependency-rules.md), [database/SQL](22-development-standards/database-and-sql-organization.md), [errors and validation](22-development-standards/error-handling-and-validation.md), [definition of done](22-development-standards/definition-of-done-and-review-checklist.md), [file-tree examples](22-development-standards/feature-file-tree-examples.md), [git workflow and gates](22-development-standards/git-workflow-and-quality-gates.md), [folder ownership](22-development-standards/folder-organization-and-ownership.md) |
| 23-roadmap | Phased implementation roadmap and [implementation status](23-roadmap/implementation-status.md) |
| 24-decisions | ADR index and 25 ADRs |
| development.md | [Development guide](development.md): local setup (target state; backend commands provisional) |
| 26-saas-commercial | **Commercial and entitlement system**: plans, feature registry, entitlements, quotas/buckets, usage metering, subscriptions with SePay, tenant email management and AI templates, consoles, technical design, tests ([index](26-saas-commercial/README.md)) |
| 25-research | Source register: what was fetched, what was recalled, what needs re-verification |

## Documentation quality matrix

| Area | Status | Why |
|---|---|---|
| DAT discovery | **Complete** for architecture, connectors and Azure dependencies. **Partial** for per-table config inventory. | The structure and code paths were read. The several hundred per-source JSON configs were sampled, not enumerated. |
| Blood feasibility | **Complete** as an evidence review. **Unresolved** as a go/no-go. | Facts are verified from the official repository. Spikes S1–S8 are still required ([blood-feasibility](13-backend/blood-feasibility.md)). |
| Data platform (connectors, orchestration, ELT, checkpoints) | **Complete** at design level. | Grounded in DAT lessons. SQL Server and MySQL drivers in Blood are **[U]**. |
| Warehouse and tenant isolation | **Partial** | The strategy is recommended. Schema-count scaling limits need a benchmark. |
| Query gateway | **Complete** at design level. | Defense in depth is specified. There is no PostgreSQL SQL parser in Blood, so the design leans on database-enforced controls. |
| Semantic layer, formula engine | **Complete** at design level. | Grammar and compilation rules are specified. No implementation exists. |
| Dashboard canvas | **Partial** | The schema and architecture are specified. Library choices (grid, drag) need prototypes. |
| AI platform | **Complete** at design level. | Provider choice and evaluation sets are **[U]**. |
| Identity | **Complete** at design level. **Partial** on crypto. | RSA/JWKS verification and AES-GCM availability in Blood are **[A]**. |
| Billing and SePay | **Complete** for the verified webhook, QR and reconciliation features. **Unresolved** for refunds and any automatic recurring collection. | The SePay pages fetched contain no refund API and no recurring-charge feature. |
| Email, Redis, outbox, files | **Complete** at design level. | Redis Streams via raw `cmd_strs` and Redis Cloud TLS compatibility are **[A]**. |
| Platform administration | **Complete** as an inventory. | Coverage map in [admin-feature-inventory](15-platform-administration/admin-feature-inventory.md). |
| Per-table database DDL | **Partial** | Domains, owners and key tables are defined. Full column-level DDL belongs to implementation. |
| SaaS commercial and tenant email (26) | **Complete** at design level for domain model, policies, billing, email, consoles, schema, APIs, tests and ADR-026–037. **Partial**: final plan matrix/prices, SMTP client and HTML sanitizer feasibility in Blood (S11), Cloudflare delivery events, AI provider selection. **Unresolved**: SePay refunds/recurring, e-invoice compliance. | Facts from Postmark and SePay docs are verified; Blood feasibility and several provider capabilities remain **[U]**. |
| ADRs | **Complete** for the 25 required topics plus 12 commercial ADRs (026–037) ADR-038 (engineering standards) and ADR-039–042 (quick-connect sources, warehouse schema layout, visual pipeline builder, MCP for agents). Several have status *Proposed* or *Blocked on approval*. | See the [ADR index](24-decisions/README.md). |
