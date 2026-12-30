# Prompt 04 - Visual pipeline model, validation, execution, schedules (backend). Needs prompts 01-02.

Read `00-shared-context.md`, ADR-041, `visual-pipeline-builder.md`, `orchestration-engine.md`, existing `api/modules/pipelines`.

Deliver in `api/modules/pipelines`:
1. Graph document: nodes `{id,type,config,position}`, edges, params, schedule. Store drafts and immutable published versions; runs pin `(pipeline_id, version)`. Migrate existing one-step copy pipelines to a two-node graph without losing run history.
2. Node type registry with parameter JSON Schema per type: `source.*` (-> bronzes), `transform.rename|cast|filter|dedupe|join|sql` (-> silvers), `model.table` (-> golds, created through the platform table builder from prompt 01), `quality.*`, `publish.refresh_reports`, `control.schedule|webhook|wait`, `notify`. Start with source, transform (rename, cast, filter, dedupe), model.table, schedule; leave branch/join as typed stubs rejected by validation with a clear message.
3. `POST .../pipelines/{id}/validate` returns all problems at once: cycles, missing inputs, one producer per asset, schema incompatibility across edges with the failing column, one-way layer rule (bronzes -> silvers -> golds), unknown params. `publish`, `dry-run` (row counts + 20-row sample, no writes).
4. Executor: resolve the graph into the existing run/step engine, per-node status, row counts, logs, retry per error class, cancellation, checkpoint commit with data in one transaction, `app.tenant_id` set per task via the gateway. SQL transform node runs only as the tenant role with the deny rules from ADR-040.
5. Schedules: cron + friendly presets, timezone, catch-up policy `none|latest_only|all_within(duration)`, max concurrency, timeout; reuse slot claims so restarts never double-fire; webhook trigger with a signed per-pipeline token.
6. Endpoints for all of the above with permissions, audit, pagination, and api-reference rows.
7. Tests: validation matrix, executor happy path and failure/retry, schedule slots, tenant isolation across two workspaces, migration of old pipelines.

Out of scope: the canvas UI, MCP.
