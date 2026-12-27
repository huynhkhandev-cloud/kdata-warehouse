# Orchestration Engine

Replaces Azure Data Factory. It is not a cron wrapper. It is an **asset-aware workflow engine** built from DAT's proven NestJS orchestration ([dat-architecture-analysis](../01-discovery/dat-architecture-analysis.md)) and the asset/DAG ideas of Dagster and Airflow ([sources](../25-research/sources.md)).

## Workflow-oriented vs asset-oriented

| Aspect | Workflow-oriented (Airflow) | Asset-oriented (Dagster) | Decision **[R]** |
|---|---|---|---|
| Unit of thought | Tasks and their order | The datasets that should exist and their freshness | Pipelines are authored as tasks that **declare the assets they produce and consume** |
| Dependencies | Explicit edges | Derived from asset inputs | **Derived from asset I/O**, with optional explicit edges (as DAT did with `dependsOnStepKeys`) |
| Lineage | Add-on | Native | Native: the same graph feeds the catalog |
| Partial rebuilds | Re-run subsets manually | Materialize an asset and its stale downstream | Supported |
| Dynamic work | Dynamic task mapping | Partitions | Dynamic tasks (fan-out over tables/partitions) via runtime expansion |

## Concepts

- **Pipeline definition**: a draft document: tasks, parameters, schedule, triggers, concurrency and timeout policy.
- **Pipeline version**: an immutable snapshot created by `publish`. A run references `(pipeline_id, version)`.
- **Task**: `extract`, `transform`, `quality_test`, `maintenance`, `notify`, or `custom_sql`. Declares `inputs: [asset_key]`, `outputs: [asset_key]`, resources, timeout, retry policy.
- **Asset**: a dataset or file identified by a stable key (`ws/layer/name`). Has a materialization history.
- **Task graph resolver**: validates the graph (no cycles, exactly one producer per asset, inputs resolvable), expands dynamic tasks, produces an execution plan.

## Dataset-level dependencies

```mermaid
flowchart LR
  SA[Source A] --> BA[Bronze A] --> SiA[Silver A]
  SB[Source B] --> BB[Bronze B] --> SiB[Silver B]
  SiA --> GA[Gold A]
  SiA --> GB[Gold B]
  SiB --> GB
```

`Gold B` becomes ready when `Silver A` and `Silver B` are materialized *for this run or fresh enough per policy*. It never waits for `Gold A`. Where lineage is unknown (a `custom_sql` task with undeclared inputs), the engine falls back to the DAT rule: a conservative barrier on earlier tasks of the same execution group, and the task is flagged in the UI as "lineage incomplete".

**Freshness policy** per dependency: `this_run` (must be produced earlier in this run), `max_age(duration)`, or `any_materialization`. External inputs with no producer in the plan are checked against persisted materialization state rather than blocking on unrelated stages (the DAT behaviour **[V]**).

**Invalidation**: a materialization records the hash of the task definition, the pipeline version, and the input materialization ids. If a definition or upstream materialization changes, downstream assets are marked `stale`.

## Execution model

```mermaid
flowchart LR
  REG[Pipeline registry] --> RES[Graph resolver]
  RES --> PLAN[Execution planner]
  TR[Triggers: schedule, manual, event, source] --> RUNS[Run creator]
  RUNS --> PLAN --> READY[Ready-task selector]
  READY -->|outbox| Q[(Redis stream: tasks.*)]
  Q --> EX[Task executor on worker]
  EX --> STATE[State manager]
  STATE --> READY
  EX --> CKPT[Checkpoint manager]
  EX --> LOGS[Logs and metrics]
  STATE --> EVT[Event publisher]
```

| Component | Role |
|---|---|
| Scheduler | Computes due schedule slots; persists each slot as a claim row (unique on `(schedule, slot_time)`) so a restart or second instance cannot double-fire or skip. Catch-up window and per-tick cap as DAT (50 per tick, 20-minute catch-up) **[V]** as starting values |
| Run creator | Pins the pipeline version, snapshots the access context owner, creates run and task rows in one transaction |
| Ready-task selector | Transactionally selects tasks whose dependencies are satisfied and concurrency slots are free; marks them `queued` and writes outbox rows |
| Task executor | Claims a task by **lease** (`lease_owner`, `lease_expires_at` using database time), runs it, heartbeats, finishes |
| State manager | Only component allowed to change task/run state; applies the transition table; every transition is an event row |
| Checkpoint manager | See [incremental-and-checkpoints](incremental-and-checkpoints.md) |
| Retry manager | Applies the retry policy by error class |
| Concurrency controller | Limits: per workspace, per connection, per warehouse, global; priority-ordered |
| Event publisher | Emits `task.*`, `run.*`, `asset.materialized` through the outbox |

PostgreSQL is the source of truth for state. Redis streams carry *notifications to look at state*, not state; a lost message is repaired by a periodic sweeper that re-enqueues ready tasks ([outbox-and-queue](../17-storage-and-messaging/outbox-and-queue.md)).

### Process roles

Scheduler and workers are **process roles of the same `/api` binary**, not new services. The scheduler role is active on one instance, chosen by a PostgreSQL advisory lock; workers scale horizontally. Rationale and alternatives: [ADR-012](../24-decisions/adr/ADR-012-scheduler-and-worker-deployment-model.md).

## State machines

### Task run

```mermaid
stateDiagram-v2
  [*] --> scheduled
  scheduled --> queued: dependencies ready, slot free
  scheduled --> skipped: upstream failed/skipped by policy
  queued --> running: lease claimed
  queued --> cancelled: cancel requested
  running --> succeeded
  running --> failed: non-retryable or retries exhausted
  running --> retrying: retryable error
  running --> timed_out: deadline passed
  running --> cancelled: cancel acknowledged
  running --> queued: lease expired (worker lost)
  retrying --> queued: after backoff
  timed_out --> retrying: policy allows
  timed_out --> failed
```

Run state is derived: `draft` (only for pipeline definitions, not runs), `scheduled`, `queued`, `running`, `succeeded`, `failed` (any required task failed), `cancelled`, `needs_attention` (unknown outcome requiring a person). Valid transitions are encoded in a single table and unit-tested exhaustively (no transition outside the table is possible).

### Unknown outcomes (carried from DAT's `SubmissionUnknown`)

Most tasks run *inside* the platform and have a definite outcome from the database. When a task triggers an external side effect (for example a connector call that is not idempotent), the engine records `side_effect_started` before it and `side_effect_confirmed` after. A lease expiry between the two puts the task in `needs_attention` unless the connector declares the side effect safe to repeat. DAT's recovery policy (bounded checks, bounded requeues, escalate to review) is the template **[V]**.

## Retry and recovery

- Retry policy per task: `max_attempts`, backoff (exponential with jitter; Blood's `pkg/schedule` provides retry schedules and jitter **[V]**), per error class overrides.
- **Worker crash**: lease expires → sweeper moves the task back to `queued` with attempt incremented. Tasks must be idempotent or declare side effects as above.
- **Cancellation**: sets `cancel_requested`; workers check between batches and at statement boundaries; a running SQL statement is cancelled via PostgreSQL cancel request.
- **Timeout**: absolute per-task deadline enforced by the worker; the sweeper enforces it too.
- **Backfill**: a run with an explicit partition range creates partitioned task instances; concurrency limited by policy; backfills are lower priority than scheduled runs by default.
- **Resume**: "retry from failed" creates a new *attempt* of failed tasks inside the same run; successful tasks' materializations are reused.

## Pipeline versioning

`draft → published` produces an immutable version number. Publishing validates the graph, SQL and entitlements. **Rollback** publishes an earlier version's content as a *new* version (history stays linear and auditable). A run in progress is never altered by publishing (BR-007) because it reads only its pinned version. Change history records author, diff, and reason.

## Triggers

| Trigger | Mechanism |
|---|---|
| Schedule | Cron (5-field; `pkg/schedule` has cron parsing **[V]**), timezone-aware |
| Manual | API with parameters |
| Event | Subscription to platform events (`asset.materialized`, `file.uploaded`) |
| Source-triggered | A connector's cheap `has_changes` probe on an interval; run only if true (DAT's "check has new changes" pattern **[V]**) |

## Concurrency, priority, resources

Limits are entitlements and policies: per-tenant concurrent runs and tasks, per-connection concurrency (protect the customer's source), per-warehouse writer slots, global worker capacity (DAT's `REFRESH_MAX_CONCURRENCY` idea **[V]**). Priority classes: `interactive` (manual), `scheduled`, `backfill`. Resource hints (`cpu`, `memory_mb`, `warehouse_slots`) are admission-control inputs, not enforced cgroup limits in v1 **[R]**.

## Observability

Per task: structured logs (stored with size caps, rotated), metrics (rows, bytes, duration, attempts), and an event timeline. Platform dashboards show queue depth, lease expiries, retry rates and the oldest ready task ([admin inventory](../15-platform-administration/admin-feature-inventory.md)).
