# Repository Assessment — DAT Data Warehouse

Inspection date: 2026-12-27. Root inspected: `dat-poc-app/` **[V]**. Findings are read-only observations; nothing was modified.

## Repository map

| Path | What it is | Evidence |
|---|---|---|
| `dat-poc/adf` | Azure Data Factory definitions: 21 pipelines, 15 datasets, 11 linked services, 8 triggers | file listing **[V]** |
| `dat-poc/scripts/databricks` | 26 PySpark entry scripts plus `utils/` (about 15,000 lines including tests): raw/API/SQL → Bronze, Bronze → Silver, Silver → Gold, CDC merge, maintenance | file listing and `wc -l` **[V]** |
| `dat-poc/config` | JSON configuration per source and per table: `productions/finances/{bronze_api_sources, bronze_sql_sources, silver_api_sources, silver_staging_datasets, gold_tables}`, `bu_energy`, `hrm_api`, `hrm_sql`, `technology_sql`, `manual_input`, `medallion_config.json` | listing **[V]** |
| `dat-poc/infrastructure` | `az-resource.bicep` (Azure resource deployment) | listing **[V]** |
| `dat-poc/{azure-pipelines.yml, Jenkinsfile}` | CI/CD that deploys Azure resources and ADF | `JENKINS_PARAMETERS.md` **[V]** |
| `api` | NestJS + TypeORM service, about 50 module directories under `src/modules`, plus `infrastructure/{adf,databricks,gold,graph,powerbi,database}`; the orchestration brain | `package.json`, tree **[V]** |
| `app` | Web front end for DAT operations and dashboards | listing **[V]** |
| `extract-watermark` | Evidence-based study of incremental-load watermarks for 19 Finance sources (Parquet profiling, change-coverage checks) | `README.md` **[V]** |
| `dss-schema`, `appscripts` | CRM/DSS API integration notes and Google Apps Script syncs (Facebook, TikTok, GA4, YouTube, leads) | listing **[V]** |
| `infra-content` | Presentation and notes describing the Azure data flow | listing **[V]** |
| `powerbi-visuals`, `outputs`, `config-exports` | Power BI visuals and exports | listing **[V]**, not analyzed in depth |

## What the system does

Source systems (SQL Server including SAP views, MySQL, PostgreSQL, REST APIs, Google Sheets, Excel, manual forms) are extracted by ADF pipelines or Databricks jobs into Bronze Parquet on Azure storage. Databricks normalizes to Silver (Parquet/Delta) and builds Gold tables that Synapse and Power BI read. A NestJS API owns *when* and *in what order* things run: it holds refresh definitions, schedules, run state, dispatch queues, recovery and notifications, and calls ADF and Databricks.

## Findings that shape the new platform

1. **The orchestration that matters lives in the NestJS API, not in ADF.** ADF is used as a task executor. Plan, dependency derivation, concurrency, leases and recovery are application code ([dat-architecture-analysis](dat-architecture-analysis.md)). This is the most reusable knowledge.
2. **Connector logic is encoded as ADF pipeline parameters plus per-table JSON.** There is no connector abstraction; generic and DAT-specific parts are mixed in config ([connector-inventory](connector-inventory.md)).
3. **Incremental loading is evidence-driven.** The watermark study found that only 1 of 19 Finance sources had an `UpdateDate` that survived verification, and that `DataVers` is not a table-wide high-water mark. The new platform must make watermark choice an explicit, testable, per-source decision rather than a default.
4. **CDC for SQL Server is implemented with LSN windows** and a ledger that is advanced only after the Silver merge succeeds ([dat-architecture-analysis](dat-architecture-analysis.md#cdc)).
5. **Azure coupling is deep**: ADF, Databricks, Blob/ADLS, Key Vault, Synapse, Power BI, Bicep and Azure service principals in CI ([azure-dependency-inventory](azure-dependency-inventory.md)).
6. **DAT already started leaving Azure for PostgreSQL** (scripts that migrate Synapse Gold and CRM tables to PostgreSQL, and a `DW_PostgreSQL_To_Gold` pipeline) **[V]**. That supports the PostgreSQL warehouse direction, but the DAT implementation still depends on Databricks and ADF for processing.
7. **Business logic is heavy**: Finance (P&L, cashflow, AR/AP aging, SAP journal views), HRM, Marketing, CRM, Technology and BU Energy transformations make up most of the 15k Databricks lines ([dat-specific-components](dat-specific-components.md)). None of it is carried over.

## Migration considerations

- The new platform does not migrate DAT workloads. If DAT becomes a customer, onboarding means recreating connections and pipelines through the connector framework.
- Reusable knowledge is carried as *design* (state machines, recovery policy, checkpoint rules, watermark methodology), not as code.
- Hygiene findings (credentials in documentation examples, a hardcoded storage-account fallback, Azure service-principal secrets in CI) are listed in [technical-debt](technical-debt.md) so the new design does not repeat them.

## Limits of this assessment **[A]**

The several hundred per-table JSON configs were sampled, not enumerated. Statements about "all connectors" refer to the ADF linked services and the pipeline set, which were enumerated. Power BI assets in `powerbi-visuals` and `outputs` were not analyzed.
