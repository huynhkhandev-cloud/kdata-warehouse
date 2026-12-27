# Execution and Transformation Engine (ELT)

Replaces Databricks. Heavy work does not run synchronously in the HTTP process: transformations execute as **tasks on worker processes**, inside PostgreSQL ([ADR-011](../24-decisions/adr/ADR-011-etl-elt-execution-model.md)).

## Options evaluated

| Option | Strengths | Limits | Verdict **[R]** |
|---|---|---|---|
| **PostgreSQL-native SQL (ELT)** | One system; ACID; `COPY`, `MERGE`/`ON CONFLICT`, partitioning, window functions; data is already where queries run | Single node; row store; very large scans slower than columnar | **Default engine** |
| DuckDB | Fast columnar analytics; reads Parquet/CSV; embeddable | Needs a way to call it from Blood (FFI or subprocess); extra memory and ops; moving results back to PostgreSQL | **Not in v1.** Evaluate after benchmarks (spike S9) for file-heavy ingestion and very large aggregations. It is adopted only after measured benefit and a verified integration path from Blood. |
| Spark/Databricks-like cluster | Scale-out | New infrastructure; the thing being replaced | Rejected |
| Streaming engines | Low latency | No v1 streaming sources | Out of scope |
| Parallelism inside PostgreSQL | `max_parallel_workers_per_gather`, partitioned tables | Tuning needed | Used |

Escape hatches when a tenant outgrows shared infrastructure: dedicated warehouse database (hybrid tenancy, [tenant-isolation](../06-warehouse/tenant-isolation.md)), declarative partitioning of Bronze by ingestion month, read replicas for the query gateway.

## Transformation contract

A transformation is a **model**: one SQL `SELECT` (or a restricted DDL-free statement set) that defines one output dataset.

| Field | Description |
|---|---|
| `transformation_id`, `name`, `version` | Identity; version = pipeline version content hash |
| `inputs` | Declared `ref('dataset')` calls, resolved by the compiler (also extracted from SQL; mismatch is an error) |
| `outputs` | Exactly one dataset (layer, name, columns, key) per model in v1 |
| `execution_strategy` | `view`, `table_full_refresh`, `incremental_merge`, `incremental_append`, `snapshot_scd2` (later) |
| `sql` | The `SELECT`, restricted grammar below |
| `parameters` | Typed, bound values (`{{ param('name') }}` resolves to a bind parameter, never string concatenation) |
| `incremental` | Key columns, version column, lookback window, deletion handling |
| `validation` | Quality tests attached to the output ([data-quality](data-quality.md)) |
| `resources` | `warehouse_slots`, statement timeout, work_mem hint within caps |
| `metadata` | Description, owner, tags, column docs (feeds catalog) |

### Templating without arbitrary code

A tiny template language with exactly two functions: `ref('name')` → fully qualified, quoted identifier in the workspace; `param('name')` → bound parameter. No loops, conditionals or user-defined macros in v1 (dbt-style Jinja is deliberately not copied: it executes arbitrary expressions). Conditionals on incremental vs full are expressed through the strategy, not in SQL.

### SQL validation before execution

1. Tokenize (Blood-side tokenizer **[R]**; no PostgreSQL parser exists in Blood **[V]**, see gap G6 in the [feasibility doc](../13-backend/blood-feasibility.md#gaps)).
2. Reject multiple statements, `COPY`, `CREATE ROLE`, `SET ROLE`, `DO`, `LOAD`, file functions (`pg_read_file`, `lo_import`…), `dblink`, and any identifier outside the allowed schemas.
3. Ask PostgreSQL to plan it: `PREPARE` + `EXPLAIN (FORMAT JSON)` as the **workspace role** inside a rolled-back transaction. The plan reveals referenced relations, estimated cost, and syntax errors; relations must be in the declared inputs.
4. Execution runs as a per-workspace **writer role** that can only write its own `bronze|silver|gold` schemas.

Defense stays at the database: validation catches mistakes early, but privileges prevent damage.

## Execution of an incremental model

```text
BEGIN (warehouse, workspace writer role, statement_timeout)
  CREATE TEMP TABLE _delta AS <model SELECT restricted to new/changed input rows>
  INSERT INTO target SELECT ... FROM _delta ON CONFLICT (key) DO UPDATE ... WHERE version guard
  record materialization row (_ctl.materialization) with input batch ids, row counts
COMMIT
```

Input selection for incremental models uses the Bronze `_batch_id` high-water mark per input, stored in `_ctl.load_ledger`, advanced in the same transaction (the checkpoint rule again).

## Layer-specific behaviour

| Layer | Standard model types provided by the platform |
|---|---|
| Bronze | Not authored by users; written by ingestion (append-only) |
| Silver | Templates: typed projection, dedupe by key, rename, unpivot (generalized from DAT `keyColumns/requiredColumns/renameColumns/unpivotParams` **[V]**), quarantine of rows failing required-column rules |
| Gold | User-authored SQL models: facts, dimensions, marts, aggregates |

## Batch, parallelism and resources

Independent models run in parallel tasks bounded by warehouse slots. Within one model, PostgreSQL parallel query applies. Large backfills can partition by period into separate tasks (dynamic task expansion). Statement timeouts and `lock_timeout` are set per task. Temp-file and memory use are bounded by role-level settings (`work_mem`, `temp_file_limit`) **[A]** to be tuned in benchmarks.

## Dataset versioning

Each materialization writes a `dataset_version` (monotonic number, input versions, pipeline version, row count, time). Consumers (semantic models, dashboards) reference the dataset by name and may display "as of version N". Full-refresh models build into a shadow table and swap by rename in one transaction so readers never see a half-built table.
