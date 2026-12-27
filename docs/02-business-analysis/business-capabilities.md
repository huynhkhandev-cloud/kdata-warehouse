# Business Capabilities

Capability map used to check platform-administration coverage and module boundaries.

| Capability group | Capabilities | Backend module(s) | Customer surface | Platform surface |
|---|---|---|---|---|
| Identity and access | Sign-in, linking, sessions, SSO, RBAC, audit | `identity`, `access`, `audit` | Account security, members, roles | Users, IdPs, sessions, staff access |
| Tenancy | Personal and organization tenants, workspaces, membership, quotas | `tenancy` | Workspace switcher, members | Tenants, quotas, suspension |
| Data integration | Connections, connectors, discovery, extraction | `connectors`, `ingestion` | Data sources | Connector registry, health |
| Orchestration | Pipelines, versions, schedules, runs, recovery | `orchestration` | Pipelines, runs | Scheduler, workers, failed-run triage |
| Transformation | Models, quality tests | `transformation`, `quality` | Models, quality | Quality monitoring |
| Warehouse | Schemas, datasets, retention | `warehouse` | Explorer | Capacity, schema monitoring |
| Query | SQL workspace, gateway, history | `query` | SQL editor | Query monitor, kill |
| Metadata | Catalog, lineage, glossary, ownership | `metadata` | Catalog, lineage | Catalog health |
| Semantics | Models, metrics, formulas | `semantics` | Semantic layer | — (governance via audit) |
| BI | Dashboards, charts, sharing | `dashboards` | Dashboards | Dashboard usage |
| AI | Assistant, generation, governance | `ai` | AI assistant | Providers, models, quotas, policies |
| Commerce | Plans, entitlements, metering, invoices, payments | `billing` | Subscription, usage | Plans, payments, reconciliation |
| Messaging | Email templates, notifications, outbox, queues | `messaging`, `notifications` | Notification center | Templates, delivery logs, queues |
| Files | Upload, download, quotas | `files` | Files | Storage monitor |
| Platform | Feature flags, config, maintenance | `platform_admin` | — | System |

Module names are final only in [modular-architecture](../04-system-architecture/modular-architecture.md).
