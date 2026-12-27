# Reusable Components

What is carried forward as **design knowledge**. No DAT source file is copied; the platform is re-implemented in Blood.

| DAT component | Reusable idea | Where it lands |
|---|---|---|
| `refresh-dependencies.ts` | Derive step dependencies from produced/consumed asset locations; reject duplicate producers; fall back to a conservative barrier only when lineage is unknown | [orchestration-engine](../05-data-platform/orchestration-engine.md) (asset graph resolver) |
| Materialization state and config-hash invalidation | A baseline is stale when its definition or an upstream definition changes | orchestration: freshness and invalidation |
| Step state `SubmissionUnknown` and `recovery-decision.ts` | Never guess whether a side-effecting submission happened; reconcile against the executor and escalate to a person after bounded retries | orchestration: recovery |
| Lease columns (`leaseOwner`, `leaseExpiresAt`) with `clock_timestamp()` checks | Database-time leases for exactly-one task ownership | orchestration and [background worker](../17-storage-and-messaging/outbox-and-queue.md) |
| `refresh_schedule_execution` claim rows, catch-up window, per-tick cap | Persist each scheduled slot so restarts cannot double-fire or skip | scheduler |
| `REFRESH_MAX_CONCURRENCY` (validated positive integer) | Config values validated at start-up | worker config |
| CDC protocol (`cdc_utils.py`, `bronze_cdc_to_silver.py`, ledger) | Window by LSN, collapse by latest `(lsn, seqval)`, soft delete, ledger written only after merge | [cdc and checkpoints](../05-data-platform/incremental-and-checkpoints.md) |
| `extract-watermark` methodology | Prove a watermark by comparing snapshots (change-coverage); record evidence | connector SDK `propose_watermark` |
| `api_retry.py`, `api_disk_rows.py`, `api_snapshot_fingerprint.py` | Retry with classification, spill large API results to disk, fingerprint snapshots to detect no-change | REST connector |
| Bronze → Silver options (`keyColumns`, `requiredColumns`, `renameColumns`, `unpivotParams`, quarantine) | Declarative cleansing options and bad-record quarantine | [transformation engine](../05-data-platform/execution-and-transformation.md) |
| `data_quality_rules.json` idea, "quarantine bad records" | Quality rules separate from transformation code | [data quality](../05-data-platform/data-quality.md) |
| `dw-mcp` services (catalog, lineage, quality, runs, queue, recovery, cost, schedules) | Operator-facing introspection surface over the pipeline system | platform administration and AI tools |
| Audit logs, notifications, permissions modules | Cross-cutting capabilities that every module needs | audit, notifications, authorization |
| Test layout: `no-cloud-network.cjs`, integration tests per orchestration concern | A test that fails if code reaches a cloud network address | [testing strategy](../20-testing/testing-strategy.md) |

## Explicitly not reused

- `dashboard-builder` PBIR generation and Power BI publish/refresh (replaced by the native canvas).
- ADF, Databricks and Synapse clients.
- Seed scripts that hardcode DAT business configs (`seedHrm*`, `seedCrm*`, `seedFinance*`, and so on).
