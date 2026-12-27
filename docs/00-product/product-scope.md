# Product Scope

Scope is stated as capability areas. Detailed requirements are in the [requirements catalog](../02-business-analysis/requirements-catalog.md).

## In scope (v1 target, phased in the [roadmap](../23-roadmap/implementation-roadmap.md))

| Area | Capabilities |
|---|---|
| Identity and tenancy | Email/password, Google OIDC, KAuth (K-SSO) OIDC, organization OIDC, account linking, personal and organization workspaces, RBAC, audit log |
| Data integration | Connector framework and SDK; connection test, schema discovery, full and incremental extraction; CDC where the source supports it; file upload sources |
| Warehouse | PostgreSQL warehouse with Bronze, Silver, Gold schemas per workspace; incremental processing, backfill, retention |
| Orchestration | Versioned pipelines, asset-level dependencies, schedules, manual and event triggers, retry, cancel, backfill, concurrency, run history, logs |
| Transformation | SQL-first ELT with a transformation contract, data-quality tests |
| Data workspace | Database explorer, SQL editor with a safe query gateway, query history, saved queries |
| Catalog and lineage | Unified metadata, search, ownership, glossary, lineage and impact analysis |
| Semantic layer | Semantic models, dimensions, measures, metrics, formula engine, governed publishing |
| BI | Dashboard canvas, chart registry, filters and cross-filtering, draft/publish/version, sharing |
| AI | NL→SQL, NL→dashboard, NL→formula, dataset discovery, AI documentation; all grounded and approval-gated |
| SaaS | Plans, entitlements, usage metering, SePay bank-transfer payments, manual-renewal subscription lifecycle, transactional email, platform administration |

## Out of scope for v1

- Streaming (event) sources. They are a connector category in the framework but not a v1 deliverable.
- Automatic card-based recurring payment (not verified for SePay; see [sepay](../16-integrations/sepay.md)).
- External object storage for files (explicit constraint).
- A dedicated graph database, a dedicated vector database, a separate email worker service, separate microservices per module.
- Migration of DAT's business datasets (Finance, HRM, CRM, Marketing, Technology, BU Energy). DAT may later become a *customer* of the platform; that is a tenant onboarding exercise, not a platform feature.
- Power BI report import/export. The DAT dashboard-builder generated PBIR for Power BI. That code path is dropped ([reusable-components](../01-discovery/reusable-components.md)).
- SCIM provisioning (reserved in the OIDC model; not v1).
- Passkeys and MFA (reserved; interim TOTP depends on Blood crypto verification, see [authentication](../12-identity-and-access/authentication-and-oidc.md)).

## Three applications

| App | Audience | Directory |
|---|---|---|
| Customer workspace | Individuals and organization members | `/app` |
| Platform administration | Platform staff only | `/platform` |
| Backend | Both applications and webhooks | `/api` (Blood) |

## Boundaries that must hold

- `/platform` is a separate application with its own routing, session, permission model and navigation. It is not a role-gated section of `/app`.
- Nothing in `/docs` implies code exists. Existing `/app` and `/platform` directories contain only Vite + React scaffolds **[V]**; `/api` is empty **[V]**.
