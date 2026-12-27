# Platform Console: Usage Management

## Views

| View | Content |
|---|---|
| Workspace usage | Per workspace: every dimension with allowance, consumed, reserved, reset date, history chart; provenance of allowance (plan/add-on/override); subscription state; ownership info |
| Tenant rollup | Aggregate across the tenant's workspaces |
| Feature adoption | Active workspaces per feature, usage distribution, percentile bars |
| Cost and margin | AI cost per workspace (estimated/actual), email volume per provider (platform default provider cost), storage; cost vs. plan revenue **[A]** |
| User ownership | Users with their owned workspaces and limit/overrides; users at the limit; recent deletions (abuse signal) |
| Anomalies | Spikes vs trailing baseline, sudden AI token burn, email bounce/complaint rate, suspicious creation patterns |
| Email operations | Platform provider health, queue age, deliveries by category, suppression/complaint stats ([email security and observability](../04-email-management/email-security-and-observability.md)) |
| Ledger explorer | Search `usage_event` by workspace, idempotency key, feature, time; corrections history |
| Export | CSV/Parquet export of events/aggregates for finance (permission `platform:usage:export`), streamed via file store |

## Actions

Post correction event (negative quantity), backfill/recompute aggregate for a period, mark event as test (excluded from billing), open workspace in support view (metadata only).

## Privacy

Views never show email content, recipients (hash only/partial), prompts, or warehouse data; only counts, ids, costs and metadata.

## Performance

Backed by `usage_aggregate` and rollups; ledger explorer limited to a time window with indexed filters; exports run as background jobs.
