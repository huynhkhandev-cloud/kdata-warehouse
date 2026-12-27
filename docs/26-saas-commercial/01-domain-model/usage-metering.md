# Usage Metering (Commercial View)

Extends [usage metering](../../03-saas-foundation/usage-metering.md) (event schema, meters, aggregation) with idempotency, reservation integration and attribution. Module: `metering` (owns `usage_event`, `usage_aggregate`).

## Event schema (extends the baseline)

| Field | Notes |
|---|---|
| `id` | ULID |
| `idempotency_key` | **Deterministic** from the operation, e.g. `email:{delivery_id}:accepted`, `ai:{request_id}:final`, `pipeline:{run_id}:start`; `UNIQUE(workspace_id, idempotency_key)` |
| `tenant_id`, `workspace_id` | Mandatory |
| `user_id` | Actor, when one exists (null for scheduled/system operations) |
| `feature_key`, `dimension` | What was consumed |
| `bucket_id`, `period_start` | Where it was charged |
| `quantity`, `unit` | Positive for consumption; negative only for **corrections** |
| `operation` | e.g. `email.submit`, `ai.generate`, `pipeline.start` |
| `provider` | e.g. `postmark`, `cloudflare`, `smtp`, AI provider id |
| `resource_ref` | `delivery_id`, `run_id`, `query_id`… |
| `status` | `committed`, `corrected` |
| `dimensions` | Small JSON (model, category, template id, layer) |
| `occurred_at`, `recorded_at` | Event time vs. insert time |
| `correction_of` | Event id for corrections |
| `source_event_id` | Outbox/consumer message id (diagnostics) |

Immutable: no UPDATE/DELETE grants on the table for the app role; corrections are new rows.

## Pipeline

```mermaid
flowchart LR
  OP[Operation] -->|reserve| BK[(bucket + reservation)]
  OP -->|commit, same txn| UE[(usage_event)]
  UE -->|outbox| AGG[Aggregator]
  AGG --> UA[(usage_aggregate)]
  UE --> RECON[Nightly reconciliation]
  BK --> RECON
  UA --> RPT[Reports / export / invoicing]
```

Two paths exist deliberately:

1. **Enforcement path (synchronous)**: reservation/commit updates the bucket and inserts the event in **one transaction**, so the counter and ledger cannot diverge by a crash.
2. **Reporting path (asynchronous)**: aggregator consumes events (idempotent upserts into `usage_aggregate` by `(workspace, feature, dimension, grain, bucket_start)`) — dashboards read aggregates, never mutable counters.

Gauges (storage, connection count) are **sampling events** (`operation=sample`, quantity = current value) taken by scheduled jobs and on significant changes.

## Dimensions supported

Workspace, tenant, user, feature, resource, provider, period, operation, status (`dimensions` JSON plus indexed columns for the first six).

## Reconciliation

Nightly job per active workspace: for each open and last closed period, compare `bucket.consumed` with `SUM(usage_event.quantity)`; mismatch → record `reconciliation_discrepancy`, fix counter from the ledger (ledger wins), raise an alert when |Δ| exceeds threshold. Also compares email `delivery` accepted counts with usage events, AI usage records with events, and pipeline run starts with events (cross-check from owner records).

## Export and billing attribution

`GET /v1/usage/export` produces CSV for a period (workspace admin), and the platform console exports across tenants. Invoicing reads **closed period aggregates** only ([payment lifecycle](../03-billing/payment-lifecycle.md)); each event stores `plan_version_id` of the period for attribution if the plan changed mid-period.

## Retention

Raw events 25 months **[R]** (covers annual disputes), then rolled into monthly aggregates and archived/deleted; aggregates retained 7 years for accounting **[A]** (legal review **[U]**). Events carry no email content, no prompts, no PII beyond ids.
