# PostgreSQL Warehouse Architecture

PostgreSQL is the warehouse ([ADR-006](../24-decisions/adr/ADR-006-postgresql-warehouse-architecture.md)). Bronze, Silver and Gold are PostgreSQL **schemas**, but, because this is multi-tenant SaaS, the simple `bronze|silver|gold` picture is not enough ([tenant-isolation](tenant-isolation.md)).

## Physical separation

| Database | Contents | Why separate |
|---|---|---|
| **Operational** (`kdata_app`) | Application metadata (identity, tenancy, orchestration state, billing…) | Different durability, backup, access pattern and blast radius; the application never mixes customer analytics with its own tables ([database architecture](../18-database/operational-database.md)) |
| **Warehouse** (`kdata_wh`, one or more) | Customer data: per-workspace layer schemas and the `_ctl` control schema | Customer queries and heavy transforms must not starve application transactions; can be placed on different hardware, scaled, or sharded |

They may share one PostgreSQL *cluster* at first and be split later without application changes, because connection settings are per database.

## Schema layout inside a warehouse database

```text
kdata_wh
├── _ctl                      platform-owned control schema (checkpoints, batches, ledger, materializations)
├── _sys                      platform-owned helper functions (no customer data)
├── w_<wid>_bronze            workspace <wid>, raw layer
├── w_<wid>_silver
├── w_<wid>_gold
└── w_<wid>_scratch           (optional) temp results for the workspace, capped, auto-purged
```

`<wid>` is the workspace id in a compact, schema-safe form (lowercase base32 of the UUID **[R]**). Schema names are generated, never user-supplied, which removes injection through names.

Logical names (`bronze.orders`) are shown to users. The query gateway rewrites or sets `search_path` so that `bronze`, `silver`, `gold` resolve to the workspace's schemas, and denies any attempt to reference another workspace's schema ([query-gateway](../07-data-workspace/query-gateway.md)).

## Roles

| Role | Login | Privileges |
|---|---|---|
| `kd_app_wh` | yes | Connect; may `SET ROLE` to workspace roles (member of them) but has no direct table privileges. Used by the platform |
| `w_<wid>_reader` | no (NOLOGIN) | `USAGE` on the workspace schemas permitted for the *caller's role tier* (see below); `SELECT` on tables/views |
| `w_<wid>_writer` | no | `CREATE`/DML on the workspace's three layer schemas only |
| `w_<wid>_gold_reader`, `…_silver_reader`, `…_bronze_reader` | no | Tier roles so the gateway can execute as a role that can see only Gold when the user's permission is Gold-only |

Tier roles make the *database* enforce "Analyst reads Gold only" (the gateway selects the role from permissions) instead of trusting query parsing alone.

Defaults applied to every role: `statement_timeout`, `idle_in_transaction_session_timeout`, `lock_timeout`, `temp_file_limit`, `work_mem` cap, `default_transaction_read_only = on` for readers, and `REVOKE ALL ON SCHEMA public FROM PUBLIC` (plus `CREATE` revoked on `public`) **[R]**.

## Table conventions

- Every Bronze table has: `_batch_id uuid`, `_source_id text`, `_extracted_at timestamptz`, `_ingested_at timestamptz default now()`, `_op "char"` (I/U/D/S), and optional `_lsn`/`_seq`; the payload columns follow source names normalized to lowercase snake case.
- Silver and Gold tables carry `_dataset_version bigint` and `_updated_at`; Silver also `_is_deleted`, `_source_version`.
- Large Bronze tables are declaratively **partitioned by `_ingested_at` month** once they pass a size threshold (default proposal 50 GB **[R]**), enabling cheap retention (`DROP PARTITION`).
- Indexing: primary key on declared key (Silver), BRIN on time columns for Bronze, B-tree for join keys, partial indexes for `_is_deleted = false`. Index creation is a platform operation owned by the schema manager, optional per dataset, with suggestions from query history ([indexing in schema-management](schema-management.md)).

## Analytical workload isolation

| Concern | Mechanism |
|---|---|
| Reader vs writer contention | MVCC; long transforms use bounded statement timeouts; heavy backfills are scheduled low priority |
| Runaway queries | Role timeouts, row/size limits in the gateway, cancellation by pid, per-tenant concurrency entitlement |
| Noisy neighbor | Per-workspace concurrent query/task limits; optional dedicated warehouse database for large tenants |
| Read scaling | Streaming replica for the gateway's reader pool (later) |
| Analytical extensions | None required in v1. `pg_stat_statements` for query insight. Columnar/analytical extensions (for example column stores) are not assumed; evaluate after benchmarks **[U]** |

## Backup and recovery

Physical backups with WAL archiving for the cluster; per-workspace logical export (`pg_dump` of `w_<wid>_*` plus the workspace's `_ctl` rows) for tenant-level restore and portability. Restore drills are in [deployment-and-operations](../21-devops/deployment-and-operations.md#backup-and-recovery).

## Capacity facts that need measurement **[U]**

Number of schemas per database before catalog bloat and planning overhead hurt; maximum tables per schema; `pg_dump` times. The design caps schemas per warehouse database by configuration and places new tenants on the next database when the cap is reached ([ADR-008](../24-decisions/adr/ADR-008-multi-tenant-data-isolation.md)). The cap value is set after spike S10.
