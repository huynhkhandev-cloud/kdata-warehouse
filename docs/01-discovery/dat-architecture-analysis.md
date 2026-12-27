# DAT Architecture Analysis

## End-to-end flow **[V]**

```mermaid
flowchart LR
  subgraph Sources
    SQL[(SQL Server / SAP views)]
    MY[(MySQL)]
    PG[(PostgreSQL)]
    API[REST APIs]
    GS[Google Sheets]
    XL[Excel / forms]
  end
  ADF[ADF pipelines]
  DBX[Databricks PySpark]
  B[(Bronze Parquet)]
  S[(Silver Parquet/Delta)]
  G[(Gold)]
  SYN[Synapse external tables]
  PBI[Power BI]
  NEST[NestJS orchestration API]
  Sources --> ADF --> B
  Sources --> DBX --> B
  B --> DBX --> S --> DBX --> G --> SYN --> PBI
  NEST -- dispatch, recover --> ADF
  NEST -- jobs --> DBX
  NEST -- refresh --> PBI
```

## Layers

| Layer | DAT implementation | Lesson for the new platform |
|---|---|---|
| Bronze | Parquet/CSV/JSON by source and date; `retention_days: 90` in `medallion_config.json` (template with `<env>` placeholders) | Keep Bronze immutable and batch-addressable; retention is policy, not code |
| Silver | `bronze_to_silver.py` (857 lines) with parameters `keyColumns`, `requiredColumns`, `renameColumns`, `unpivotParams`, `loadMode`, `snapshotDate`, `rollingWindowJson`; quarantine of bad records; `retention_days: 365` | Generalize key/required/rename/unpivot as declarative transformation options |
| Gold | `silver_to_gold.py` (1,113 lines) and domain-specific scripts; Synapse external tables updated by ADF | Gold is customer-defined in the new platform |

## Orchestration (NestJS `refresh-orchestration`) **[V]**

- **Plan model**: a `RefreshPlan` has stages; each stage has `maxConcurrency` and steps. A step names an executor (`adf` or `powerbi`) and an input parameter bag.
- **Run and step states**: run = `Queued, Running, Finalizing, NeedsAttention, Cancelling, Succeeded, Failed, Cancelled`; step = `Queued, Submitting, SubmissionUnknown, Running, Succeeded, Failed, Cancelled, Skipped`.
- **Dependency derivation by data location** (`refresh-dependencies.ts`): the producer of an output path becomes a dependency of any step that reads that path; duplicate producers for one output are rejected; unknown lineage falls back to a conservative stage barrier within the same execution group. External inputs with no producer in the plan are checked against persisted *materialization state* instead of waiting for unrelated stages. This is exactly the "Gold B must not wait for unrelated datasets" requirement, solved in application code.
- **Baselines invalidated by config change**: a step's materialization is invalidated if its config or an upstream config changes (hash over parameters minus run-scoped keys such as `snapshotDate`, `runDate`).
- **Concurrency**: `REFRESH_MAX_CONCURRENCY`, default 20, validated as a positive integer.
- **Dispatch with leases**: an `adf-dispatch` bus, store and worker; rows carry `leaseOwner` and `leaseExpiresAt`; recovery queries use `clock_timestamp()` to ensure the lease is still held.
- **`SubmissionUnknown`**: if a worker cannot prove whether a submission reached the executor, the step enters this state instead of guessing. Recovery (`recovery-decision.ts`) inventories the executor's runs and decides `attach` (matched an existing run), `requeued`, `wait`, `review` or `observed`. Policy constants: 6 checks, 10-minute timeout, at most 3 requeues; each blocking condition (cancel requested, compute exists, target busy, correlation conflict, and others) forces human `review`.
- **Scheduling**: a cron-driven scheduler claims `refresh_schedule_execution` rows (max 50 per tick, 20-minute catch-up window) so a restart cannot double-fire a slot.
- **Completion callbacks**: pipelines notify completion through an HTTP bridge (`useCompletionCallback`, `notificationUrl`), authenticated by a Key Vault secret reference.

<a id="cdc"></a>

## CDC **[V]**

SQL Server CDC is read in checkpointed LSN windows by `SQL_CDC_to_Bronze_Pipeline`: validate config, look up the checkpoint, look up min LSN and current max LSN, skip if there are no new changes, otherwise extract the window; failures are recorded and the pipeline fails explicitly. In Silver (`bronze_cdc_to_silver.py`, 757 lines):

- Operation codes are mapped 1→D, 2→I, 4→U; code 3 (update before-image) is dropped.
- Rows are collapsed per key by the greatest `(__cdc_start_lsn, __cdc_seqval)`.
- Deletes become soft deletes (`is_deleted`, `deleted_at`).
- Key columns are validated (non-empty, no nulls, no reserved names, identifier-safe).
- A **processed-run ledger** (`from_lsn`, `to_lsn`, `event_count`, `run_id`) is written only when `should_mark_run_processed(silver_merge_succeeded)` is true. This is the "checkpoint after commit" rule in executable form.

Bootstrap sequence: baseline full load → initialize checkpoint → recurring incremental runs.

## Watermarks (`extract-watermark`) **[V]**

For 19 Finance sources (38 Parquet snapshots, 3,041,493 rows in the newer snapshot): 1 usable update-date candidate, 2 update-date columns that miss changes (196 changed rows outside the month for one source), 8 report-period-only sources, 3 business-date-only, 2 created-date-only, 3 with no usable column. `DataVers` was shown not to be a table-wide high-water mark. Conclusions carried forward:

1. A watermark must be *proven* per source with a change-coverage check, not assumed from a column name.
2. Sources without a reliable modification column need full or windowed re-extraction plus key-based diff.
3. A row missing from an incremental batch is not proof of deletion.

## What DAT does not have (and the new platform must add)

Multi-tenancy, a user-facing connector abstraction, a self-service SQL workspace with a safe gateway, a semantic layer, a native dashboard runtime, subscription and billing, and AI grounded in governed metadata.
