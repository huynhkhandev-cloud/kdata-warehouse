# Azure Dependency Inventory and Replacement Strategy

> **Historical.** Kdata does not use Azure. This file records what DAT's legacy estate used and how each piece was replaced; no Azure service is, or will be, a dependency of the platform.

## Inventory **[V]**

| Azure service | Where used | Evidence |
|---|---|---|
| Azure Data Factory | Pipelines, triggers, datasets, linked services; invoked and polled by NestJS | `adf/*`, `api/src/infrastructure/adf/*` |
| Azure Databricks | PySpark jobs, job clusters, secret scopes | `scripts/databricks/*`, `databricks.yml`, `AzureDatabricks_*LinkedService` |
| Delta Lake (on ADLS) | Silver/Gold tables, `Delta_Maintenance_Pipeline` | `Delta_Bronze_Dataset`, `delta_maintenance.py` |
| Azure Blob Storage / ADLS Gen2 | Bronze/Silver/Gold files | `AzureBlobStorage_LinkedService`, `medallion_config.json` |
| Azure Synapse | Gold external tables and SQL serving; being migrated to PostgreSQL | `AzureSynapse_LinkedService`, `migrateSynapse*ToPostgres.ts` |
| Azure Key Vault | Connection strings, API secrets, completion-callback secret URLs | `AzureKeyVault_LinkedService`, pipeline params `notificationKeyVaultSecretUrl` |
| Microsoft Graph | Notifications | `infrastructure/graph` |
| Power BI service | Dataset refresh, PBIR publish | `infrastructure/powerbi`, `dashboard-builder` |
| Azure identity | Service principals in CI, token services | `adf-token.service.ts`, `JENKINS_PARAMETERS.md` |
| Bicep / Azure DevOps / Jenkins | Infrastructure and delivery | `infrastructure/az-resource.bicep`, `azure-pipelines.yml`, `Jenkinsfile` |

Not found in the code sampled: Azure Service Bus, Azure Container Apps/App Service, Azure Redis Cache and Azure AI Foundry as runtime dependencies **[A]**. They appear in the brief's list; the replacement table covers them anyway.

## Replacement strategy

For each: what the old service did, what must be preserved, what is redesigned, proposed technology, why, operational responsibility, limits, migration needs.

| Old service | Did | Preserve | Redesign | New technology **[R]** | Why suitable | Operates it | Scalability limit | Migration need |
|---|---|---|---|---|---|---|---|---|
| ADF | Run extraction pipelines on triggers; orchestrate Databricks and copy activities | Scheduling, parameters, dependencies, retries, run history | Move orchestration fully into the app: pipelines as versioned definitions, asset-level dependencies, leases, recovery | **Self-managed orchestration engine** in the Blood backend, state in PostgreSQL | DAT already proved the model in NestJS; one source of truth | Platform team | Scheduler is a single leader; worker fleet scales out | Recreate pipelines through the UI/API; no ADF JSON import |
| Databricks | Spark transform and API ingestion | Idempotent merges, quarantine, key validation, CDC collapse | Replace Spark with SQL ELT inside PostgreSQL and a Blood extraction runtime | **SQL-first ELT on PostgreSQL**; bulk load via `COPY`; DuckDB as an optional later executor ([ADR-011](../24-decisions/adr/ADR-011-etl-elt-execution-model.md)) | Removes a cluster; data stays where it is queried | Platform team | Single-node PostgreSQL limits very large transforms; partitioning and per-tenant dedicated databases are the escape hatch | Port transformation *intent* to SQL |
| Delta Lake | ACID tables on files, merge/upsert, time travel, maintenance | Upserts, soft deletes, history | PostgreSQL gives ACID and `MERGE`/`INSERT … ON CONFLICT`; dataset versioning becomes explicit | PostgreSQL tables plus dataset version metadata ([schema management](../06-warehouse/schema-management.md)) | Native ACID | Platform | No time travel; use versioned snapshots only where required | None for new tenants |
| Blob / ADLS | Hold raw and curated files | Durable raw storage | Files are uploads and extraction spill only; warehouse data lives in PostgreSQL | **Backend-managed persistent filesystem** ([file storage](../17-storage-and-messaging/file-storage.md)) | Constraint of the brief | Platform | Multi-instance needs shared volume | None |
| Service Bus | Decouple dispatch | At-least-once with retry/dead-letter | Idempotent consumers, outbox for atomic publication | **Redis Streams + transactional outbox** ([outbox and queue](../17-storage-and-messaging/outbox-and-queue.md)) | Configurable; same code on Redis Cloud and Docker Redis | Platform | Redis memory; single-connection Blood client per consumer | None |
| Azure Redis Cache | Cache | — | Provider-agnostic URL config | Redis (Cloud or Docker) | Brief | Platform | — | None |
| Key Vault | Hold secrets | Secrets never in config or logs | App-level secret store with envelope encryption; environment/file-mounted master key | **Secrets module** ([credential security](../19-security/threat-model.md)) | No Azure | Platform | Master-key custody is on the operator | Re-enter credentials |
| Synapse | SQL serving of Gold | Read-optimized access for BI | Direct PostgreSQL access through the query gateway and semantic layer | **PostgreSQL warehouse database** ([postgresql architecture](../06-warehouse/postgresql-warehouse.md)) | DAT already migrating Gold to PostgreSQL | Platform | Single node; read replicas later | Re-point |
| Power BI | BI and refresh | Interactive dashboards, filters, sharing | Native web canvas on the semantic layer | **Dashboard canvas** ([10-analytics-and-bi](../10-analytics-and-bi/dashboard-canvas.md)) | Product differentiator | Platform | Rendering cost on client | Rebuild dashboards |
| Azure AI Foundry | LLM access | Model access with metering | Provider-agnostic interface | **AI provider abstraction** ([AI architecture](../11-ai-platform/ai-architecture.md)) | Avoid lock-in | Platform | Provider limits | None |
| Microsoft Graph | Notifications | Email/alerts | In-app notifications and Cloudflare email | [cloudflare-email](../16-integrations/cloudflare-email.md) | Brief | Platform | — | None |
| Azure Monitor | Monitoring | Metrics, logs, traces | OpenTelemetry-style instrumentation and Prometheus-format metrics | Blood `otel` and `metrics` packages ([observability](../21-devops/deployment-and-operations.md)) **[A]** maturity | Open standards | Platform | Collector/storage choices left to ops | None |
| Bicep, Azure DevOps, Jenkins | Deploy | Reproducible deploys | Docker Compose, container images, CI of the team's choice | [deployment](../21-devops/deployment-and-operations.md) | Independence | Platform | — | None |

## No hidden Azure dependency

Acceptance check: with outbound traffic to `*.azure.com`, `*.windows.net`, `*.microsoft.com` and `*.databricks.net` blocked, the platform's end-to-end test suite passes. DAT already has a similar guard (`test/no-cloud-network.cjs`) **[V]**.

Optional external integrations (all outside the core data path): Cloudflare Email Service, SePay, Google OIDC, KAuth, AI model providers. Each is behind an interface and can be disabled or replaced.
