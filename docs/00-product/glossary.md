# Glossary

| Term | Definition |
|---|---|
| **Tenant** | The ownership boundary for data, billing and policy. A tenant is either a *personal* tenant (one user) or an *organization* tenant. |
| **Workspace** | A working environment inside a tenant. v1: one default workspace per tenant, with room for several later. All data assets belong to a workspace. |
| **Connection** | Configured access to a source system (credentials in the secret store). |
| **Connector** | Code implementing the connector contract for one kind of source. |
| **Dataset** | A table or view registered in the catalog with an owner, a layer and lineage. |
| **Asset** | A materialized dataset produced by a pipeline task. The orchestration unit. |
| **Pipeline** | A versioned definition of tasks and the assets they produce. |
| **Run / Task run** | One execution of a pipeline version / one execution of a task within it. |
| **Checkpoint** | Persisted extraction progress (watermark, LSN, cursor) committed only after the data it describes is committed. |
| **Bronze / Silver / Gold** | Raw / cleaned and validated / analytics-ready layers, as PostgreSQL schemas. |
| **Semantic model** | Governed description of entities, dimensions, measures and relationships over Gold datasets. |
| **Metric** | A named, versioned business calculation defined by the formula language. |
| **Formula** | An expression in the platform's restricted formula language. Never executed as code. |
| **Query gateway** | The only path through which user, dashboard or AI SQL reaches warehouse data. |
| **Entitlement** | A capability or limit granted by a plan, enforced by the backend. |
| **Usage event** | An immutable, idempotent record of consumption, input to meters. |
| **Outbox** | PostgreSQL table written in the same transaction as business data; a dispatcher publishes its rows to Redis. |
| **Shared worker** | The background process role in the `/api` codebase that runs email, outbox, notification, scheduled and pipeline jobs. |
| **K-SSO / KAuth** | The KWork single sign-on service used as an OIDC identity provider. |
| **DAT** | The existing Data Warehouse repository studied in discovery. Source of lessons only. |
