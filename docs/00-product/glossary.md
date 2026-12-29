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

## Terms used by the implemented backend and UI

| Term | Definition |
|---|---|
| **Member / role** | A user's place in a workspace: owner, admin, editor or viewer. See the matrix in [api-reference](../13-backend/api-reference.md#roles). |
| **Soft delete / purge** | Deleting a workspace hides it and keeps it restorable for 30 days; the worker then purges its data. |
| **Suspended workspace** | A workspace an operator has frozen; it answers 404 to its members until reactivated. |
| **Operator** | A platform staff user in `platform_admin.operators`, granted with `kdata grant-operator`. |
| **Column / row / cell** | A typed field of a dataset / one record / one value. Rows store cells as text in column order. |
| **Sensitive column** | A column flagged so its values can be treated with extra care. |
| **Data source** | A registered external origin (`postgres`, `csv`, `http_json`) with an endpoint and a sealed credential. |
| **Import** | One queued fetch from a data source into a dataset, with a state (`queued`, `done`, `failed`) and `rows_loaded`. |
| **Copy step** | The one pipeline step available today: copy all rows of one dataset into a structurally identical one. |
| **Schedule** | A fixed repeat interval (300 seconds to a year) on a pipeline. |
| **Run event** | One line of a run's step log; never contains row or provider data. |
| **Aggregation** | How a metric reduces rows: `count`, `sum`, `min`, `max` or `avg`. |
| **Filter** | An equality test on one text column that restricts the rows a metric reads. |
| **Breakdown** | A metric grouped by one text column (top 100 groups). |
| **Dashboard** | A named ordered list of up to 24 metrics, computed live on each read. |
| **Dimension** | One entitlement or quota key in a plan, of kind `switch`, `limit` or `bucket`. |
| **Bucket** | A quota allowance for one dimension and one period, tracking consumed and reserved amounts. |
| **Reservation** | A hold on bucket capacity taken before work starts; committed on success, released on failure or cancel. |
| **Idempotency key** | A client-chosen header value that makes a retried request return the same result instead of repeating work. |
| **Sealed secret** | A credential encrypted with the master key before storage. |
| **Draft (AI)** | An email template generated from a brief; useful only after a person accepts it. |
| **Worker pass** | One round of `kdata work` or `work-once` over queued jobs, due schedules and expiries. |
