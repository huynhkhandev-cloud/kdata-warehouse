# Incremental Processing, CDC and Checkpoints

## The core rule

> A checkpoint is advanced only in the same database transaction that commits the data it describes. (BR-008)

DAT enforced this in code for CDC: the processed-run ledger row (`from_lsn`, `to_lsn`, `event_count`) is written only if the Silver merge succeeded **[V]**. The new platform makes it structural.

## Where checkpoints live

The data (Bronze) and the checkpoint must be in one PostgreSQL transaction. Operational metadata and warehouse data are in **different databases** ([database architecture](../18-database/operational-database.md)), so a cross-database transaction is impossible (and two-phase commit is not wanted). Therefore:

- A **control schema `_ctl`** exists in each warehouse database. It holds `checkpoint`, `batch`, `load_ledger`.
- The ingestion worker writes Bronze rows, the `batch` row and the `checkpoint` update in **one warehouse transaction**.
- The operational database receives a **mirror** via outbox/event (`ingestion.batch_committed`) for UI and lineage. The mirror is derived and rebuildable from `_ctl`.

```mermaid
sequenceDiagram
  participant W as Worker
  participant C as Connector
  participant WH as Warehouse DB
  participant OP as Operational DB
  W->>WH: read checkpoint(object)
  W->>C: extract(unit, checkpoint)
  C-->>W: row batches + proposed_checkpoint
  W->>WH: BEGIN
  W->>WH: COPY rows INTO bronze.stage_<batch>
  W->>WH: INSERT batch(id, rows, bytes, status=committed)
  W->>WH: UPDATE checkpoint SET value = proposed WHERE value = previous
  W->>WH: COMMIT
  W->>OP: outbox: ingestion.batch_committed
```

The `WHERE value = previous` makes the update a compare-and-swap: two workers extracting the same object cannot both advance it. A lost race rolls back its own transaction, so its rows never become visible.

If the worker crashes **before** `COMMIT`, nothing changed; the retry re-extracts from the old checkpoint. If it crashes **after** `COMMIT` but before reporting success, the lease expires; the retry sees the checkpoint already advanced, re-extracts from the new position and finds nothing (idempotent). Duplicates are additionally prevented by Silver key-deduplication.

## Checkpoint model

`checkpoint(workspace_id, connection_id, object_key, kind, value jsonb, version, updated_at, batch_id)`. `kind` is connector-defined (`timestamp`, `id`, `lsn`, `cursor`, `period`). The engine never interprets `value`.

## Strategies

| Strategy | Checkpoint | Boundaries |
|---|---|---|
| Updated-at watermark | `max(updated_at)` actually received minus a **safety lag** (default 5 minutes **[R]**, per object) | Re-extracts the lag window each run; deduplicated in Silver |
| Monotone id | `max(id)` | Misses updates to old rows; only for append-only sources |
| Composite `(updated_at, id)` | Both | Avoids ties dropping rows at the boundary |
| Primary-key checkpointing | Last key for resumable *full* extraction over big tables | Resumes after failure without restarting |
| Window/period | Set of closed periods plus re-extract policy for open ones | For month-end style sources (DAT's aging views **[V]**) |
| Snapshot diff | Hash per key from the previous snapshot | Detects changes and (only for a declared full snapshot) deletes |
| CDC | LSN/position pair | Below |

Upper bound rule: windowed extraction fixes an **upper bound captured before extraction starts** and extracts `(checkpoint, upper]`. Rows arriving during extraction are picked up next run. The next checkpoint is `upper` (or the max seen if a source guarantees ordering), never "now".

## CDC (SQL Server, as in DAT; others later)

1. **Bootstrap**: full baseline load → record the CDC start LSN → initialize checkpoint → recurring incremental runs (the DAT bootstrap sequence **[V]**).
2. **Window**: read `(from_lsn, to_lsn]` where `to_lsn` is the current max; skip when equal.
3. **Land**: append raw change rows to Bronze with `_op` and `_lsn`, `_seqval`.
4. **Collapse in Silver**: group by key, keep the greatest `(lsn, seqval)`; map operations (insert/update-after → upsert, delete → soft delete); discard update-before images **[V]** mapping.
5. **Ledger**: record `(run_id, from_lsn, to_lsn, event_count)` only after the Silver merge commits.
6. **Retention caveat**: if the checkpoint falls behind the source's change-retention horizon, the engine detects `min_lsn > from_lsn`, stops, and requires a re-baseline (DAT's pipeline looked up min LSN for this reason **[V]**).

## Upsert, deduplication, late data

- Silver merge: `INSERT … ON CONFLICT (key) DO UPDATE … WHERE excluded._source_version >= target._source_version` so out-of-order/late rows cannot overwrite newer ones.
- Late-arriving records (older `updated_at` than the checkpoint) are accepted by the merge if their version is newer than the stored one; they are *found* only if the safety lag or a periodic re-sweep covers them. Each object has an optional **re-sweep policy** (for example a full-window re-extraction weekly) because DAT's evidence shows modification columns are not always trustworthy **[V]**.
- Deletes: only with a delete marker, CDC delete event, or a declared full snapshot (BR-009).

## Reprocessing and backfill

- **Reprocess Silver** from Bronze for a batch range: re-runs the transformation over retained Bronze batches; idempotent through the merge.
- **Backfill extraction**: a run with an explicit range ignores the checkpoint for reading but records its batches; the live checkpoint is advanced only if the backfill range ends beyond it (otherwise untouched).
- **Re-baseline**: truncating Silver/Gold lineage downstream is a visible operation that marks dependent assets stale ([orchestration](orchestration-engine.md)).

## Schema evolution

Detected at discovery and at each extraction: added column (auto-add nullable column to Bronze, warn), dropped column (keep, null-fill, warn), type change (widen if safe, else stop with `source_schema_changed`). Silver and Gold models see changes through their declared column lists and fail validation if a required column vanishes.

## Failure matrix

| Failure | Result |
|---|---|
| Source error mid-extract | Transaction never opened or rolled back; checkpoint unchanged |
| Warehouse error during `COPY` | Rollback; unchanged |
| Crash after commit, before ack | Idempotent retry finds nothing new |
| Two workers on one object | CAS makes one lose; connection-level concurrency limit prevents it normally |
| Checkpoint behind CDC horizon | Run fails with explicit re-baseline requirement |
