# Connector Inventory

Enumerated from ADF linked services, datasets and pipelines **[V]**. "Generic" means the integration capability is independent of DAT's business; "DAT-bound" means the configuration or SQL is business-specific.

| # | Connector capability | DAT evidence | Capabilities seen | Generic part | DAT-bound part | New-platform priority |
|---|---|---|---|---|---|---|
| 1 | **SQL Server (full)** | `SqlServer_External_LinkedService`, `SQL_to_Bronze_Pipeline` (params `schemaName`, `tableName`, `bronzeFolder`), self-hosted IR recommended | Table extract, schema/table params, TLS options | Connection, table extract, schema discovery | Table lists, SAP view names | P1 |
| 2 | **SQL Server CDC** | `SQL_CDC_to_Bronze_Pipeline`, `Initialize_SQL_CDC_Checkpoint_Pipeline`, `bronze_cdc_to_silver.py`, `cdc_utils.py` | LSN window, capture instance, checkpoint, soft delete | Whole CDC protocol | Allowed database names (`CDC_SOURCE_DATABASES = DAT, DAT_2025, DAT_CRM`) | P1 |
| 3 | **MySQL (full and incremental)** | `MySQL_to_Bronze_Pipeline`, `MySQL_Incremental_to_Bronze_Pipeline` (lookup of watermark columns, `lowerBound`/`upperBound`, `batchId`) | Window extraction, `created_at` detection | Window-bounded extract | Source queries | P2 |
| 4 | **PostgreSQL source** | `PostgreSQL_External_LinkedService`, `PostgreSQL_to_Bronze_Pipeline`, `DW_PostgreSQL_To_Gold` | Table/query extract | Extract | Gold sync config | P1 (also the platform's own DB family) |
| 5 | **REST API (authenticated)** | `DAT_API_REST_LinkedService`, `dat_api_to_bronze.py` (2,264 lines): login endpoint auth, credentials from a secret scope, `endpoint`, `requestMethod`, `responseRoot`, `selectFields`, `fieldAliases`, `fieldTypes`, `payload`, pagination, retry (`api_retry.py`), snapshot fingerprints, disk spill (`api_disk_rows.py`), `allowEmpty` | Auth, pagination, schema mapping, retry, spill | The mechanics | Endpoints, field maps | P1 |
| 6 | **Google Sheets** | `GoogleSheets_REST_LinkedService`, `GoogleSheets_to_Bronze_Pipeline` | REST read by spreadsheet ID and range, API key or service account | Read | Sheet IDs | P2 |
| 7 | **File upload (CSV/Excel/Parquet)** | `CSV_*`, `Parquet_*` datasets, `raw_to_bronze.py`, `cashflow_excel_table_to_gold.py`, manual-form flows | Parse, types, snapshot | Parse and load | Excel layouts for cashflow/PBIX | P1 (file uploads are a v1 requirement) |
| 8 | **Google Apps Script syncs** | `appscripts/*.gs` (Facebook, TikTok, GA4, YouTube, leads) | Push from SaaS ad platforms to sheets/DB | None directly | All | P3: informs future SaaS connectors |
| 9 | **DSS API** | `dss-schema`, `DAT_API_*` | Internal API variant | Pattern is the same as #5 | Internal service | Not carried |
| 10 | **PostgreSQL → Gold sync** | `DW_PostgreSQL_Source_Dataset`, `dw_postgresql_to_gold.py` | Version and soft-delete tracking from forms | Replication-style sync | Marketing cost form | Folded into #4 |

## Capability matrix for the new Connector SDK

Derived from what DAT had to implement repeatedly, in all connectors:

| Contract capability | Needed because (DAT evidence) |
|---|---|
| `test_connection` | Linked service validation before any run |
| `discover_schema` / `discover_metadata` | DAT hand-wrote column lists; watermark study had to profile Parquet to find candidate columns |
| `plan_extraction(strategy, checkpoint)` | Full, windowed, CDC and snapshot-diff strategies all existed |
| `extract(plan) → batches` | Spill to disk for large APIs, chunked windows for MySQL |
| `propose_watermark` with coverage evidence | The watermark study is a manual version of this |
| `classify_error` | Retry policy differed for auth, rate-limit and transient errors |
| `checkpoint` shape per connector | LSN pairs, `lowerBound/upperBound`, run dates |

Design is in [connector-framework](../05-data-platform/connector-framework.md). **Open item [U]:** Blood has no SQL Server or MySQL client library ([blood-feasibility](../13-backend/blood-feasibility.md#gaps)). P1 priority for SQL Server holds only if that gap is closed.

## Status in the KData backend

The `data_sources` module stores a source with a kind, a name and an endpoint, and sealed credentials **[V]**. Three kinds exist: `postgres`, `csv` and `http_json`. They map to rows 4, 7 and 5 above. No extraction runs yet: nothing in the backend connects to a source and pulls data, so the SDK contract above is design only. Rows 1 to 3, 6 and 8 to 10 have no counterpart. Endpoint rules (for example, `http_json` must use https) are listed in [business rules](../02-business-analysis/business-rules.md#rules-enforced-in-the-running-backend).
