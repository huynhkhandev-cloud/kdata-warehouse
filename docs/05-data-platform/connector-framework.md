# Connector Framework and SDK

## Goal

Every source is an independent connector implementing one contract. The orchestration engine knows the contract and nothing else: no provider-specific SQL, no provider authentication, no provider error codes ([ADR-009](../24-decisions/adr/ADR-009-connector-sdk.md)).

> Product-level catalog and the non-technical connect flow: [source-catalog](source-catalog.md). Visual authoring: [visual-pipeline-builder](visual-pipeline-builder.md).

## Anatomy

```text
Connector (package)
├── Definition        id, version, category, display name, capabilities, config JSON Schema, secret field list
├── Configuration     validated against the schema; secrets referenced by id, not embedded
├── Authentication    provider-owned (password, token, OAuth, login endpoint)
├── ConnectionTest    cheap reachability + auth + permission probe
├── MetadataDiscovery list namespaces/objects; describe columns, keys, row estimates
├── ExtractionStrategy  full | window | incremental(watermark) | snapshot_diff | cdc
├── CheckpointModel   typed, serializable, opaque to the engine
├── Normalizer        source types → platform types; row envelope
├── ErrorClassifier   transient | rate_limited | auth | config | source_schema_changed | fatal
└── Telemetry         rows, bytes, duration, retries (emitted through the SDK)
```

## Contract (language-neutral; implemented as a Blood `service` with a `layer` per connector)

Blood has no `dyn` or associated types ([blood guide traps](../13-backend/blood-feasibility.md#blood-constraints-that-shape-the-design)); the contract is expressed as a `service` (an effect interface) with one `layer` per connector **[V]** pattern. The registry maps `connector_id@version` to the layer.

| Operation | Input | Output | Idempotent | Notes |
|---|---|---|---|---|
| `describe()` | — | `Definition` | yes | Static |
| `validate_config(cfg)` | config | list of field errors | yes | Before saving |
| `test_connection(cfg, secrets)` | | `ok` or classified error | yes | Time-limited (default 15 s) |
| `discover(cfg, secrets, scope)` | optional namespace | namespaces / objects / columns | yes | Cacheable |
| `propose_extraction(cfg, object, hints)` | object, observed stats | candidate strategies with **evidence** | yes | See below |
| `plan(cfg, object, strategy, checkpoint)` | | `ExtractionPlan` (units of work) | yes | Pure; used for preview and splitting |
| `extract(plan_unit, sink)` | unit, row sink | `unit_result` with *proposed* new checkpoint | no | Streams to sink; never commits a checkpoint |
| `classify(error)` | raw error | class | yes | Drives retry policy |

`extract` **returns** a proposed checkpoint; it never persists it. The ingestion module commits data and checkpoint together ([incremental-and-checkpoints](incremental-and-checkpoints.md)).

## Extraction strategies

| Strategy | Use when | Required evidence |
|---|---|---|
| `full` | Small tables, no reliable modification marker | none |
| `window` | Report-period sources (month-end views) | Period column and the rule for re-extracting past periods |
| `incremental(watermark)` | A modification timestamp or monotone id exists | **Change-coverage check passes** ([below](#watermark-proposal-with-evidence)) |
| `snapshot_diff` | No reliable marker but keys exist | Key columns; deletes only inferred from a *declared full snapshot* (BR-009) |
| `cdc` | Source offers a change log (SQL Server CDC, PostgreSQL logical replication later) | Capture enabled; checkpoint format |

### Watermark proposal with evidence

Productizing DAT's `extract-watermark` study: when a user connects an object, the platform can run a *probe*: extract two snapshots (or one snapshot plus the previous Bronze batch) and compare. For each candidate column it reports how many changed or new rows fall *outside* the window a watermark would have fetched. Only candidates with zero (or user-accepted, recorded) misses are offered as `incremental`. DAT's result is the cautionary tale: of 19 sources, one candidate survived **[V]**.

## Configuration and secrets

- Config is JSON validated by a JSON Schema (draft 2020-12 **[R]**) stored in the definition. The UI renders the form from the schema.
- Fields flagged `secret: true` are written only to the secrets module; the config stores a `secret_ref`. APIs return secret fields as `{ "set": true }`.
- Network egress: connectors run in workers inside the platform network. Private-network sources need either customer-side allowlisting of platform IPs or a customer-hosted agent (**[U]**; out of v1; DAT used a self-hosted ADF integration runtime for the same reason **[V]**).
- SSRF protection: connector hosts are resolved and checked against a deny-list (loopback, link-local, platform-internal ranges) unless the connection is flagged internal by platform staff.

## Row envelope and normalization

Rows are emitted as typed batches (Arrow-like column batches **[R]**; Blood has `pkg/arrow` and `pkg/parquet` **[V]**). Each batch carries `batch_id`, `source_object`, `extracted_at` and a type map using platform types: `bool, int16/32/64, decimal(p,s), float64, text, bytea, date, time, timestamp, timestamptz, json, uuid`. Unknown source types map to `text` with a recorded warning. The Bronze writer adds `_ingested_at`, `_batch_id`, `_source_id`, `_op` ([medallion-layers](../06-warehouse/medallion-layers.md)).

## Error handling

Classes drive the engine's retry manager ([orchestration-engine](orchestration-engine.md#retry-and-recovery)):

| Class | Engine behaviour |
|---|---|
| transient | Retry with exponential backoff and jitter |
| rate_limited | Retry honoring `retry_after` |
| auth | No retry; connection marked `needs_attention`; notify owner |
| config | No retry; fail task with a precise message |
| source_schema_changed | Pause incremental; require schema acknowledgment |
| fatal | Fail |

## Registry and versions

A connector definition has a semantic version. A connection pins a major version; minor/patch updates apply automatically after contract tests pass. Platform staff can disable a connector version (health and enablement in [admin inventory](../15-platform-administration/admin-feature-inventory.md)).

## Initial connector set

| Phase | Connectors | Basis |
|---|---|---|
| 1 | File upload (CSV, Excel, Parquet) | v1 requirement; Blood has `csv`, `parquet` **[V]** |
| 2 | PostgreSQL | Blood `pg` client **[V]**; also lowest-risk connector |
| 3 | REST API; Google Sheets (as REST) | DAT patterns **[V]**; needs outbound TLS ([blood-feasibility](../13-backend/blood-feasibility.md)) |
| 3 **[U]** | SQL Server (full and CDC), MySQL | DAT patterns **[V]**; **no Blood driver exists** |

## Contract tests

Every connector must pass a shared conformance suite: config validation, auth failure classification, discovery on a fixture, full extraction row-count parity, resume from a checkpoint after a mid-extract failure, no-change extraction returning zero rows, and secret non-disclosure in errors ([connector testing](../20-testing/testing-strategy.md#connector-contract-tests)).
