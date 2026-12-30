# Visual Pipeline Builder and Agent Access

Decisions: [ADR-041](../24-decisions/adr/ADR-041-visual-pipeline-builder.md), [ADR-042](../24-decisions/adr/ADR-042-mcp-server-for-agents.md). Engine: [orchestration-engine](orchestration-engine.md).

## Document

```json
{
  "nodes": [
    {"id":"n1","type":"source.google_sheets","config":{"source_id":"…","tab":"Orders"},"position":{"x":0,"y":0}},
    {"id":"n2","type":"transform.dedupe","config":{"keys":["order_id"]},"position":{"x":260,"y":0}},
    {"id":"n3","type":"model.table","config":{"name":"fact_orders"},"position":{"x":520,"y":0}}
  ],
  "edges": [{"from":"n1","to":"n2"},{"from":"n2","to":"n3"}],
  "schedule": {"cron":"0 6 * * *","timezone":"Asia/Ho_Chi_Minh","catch_up":"latest_only"}
}
```

Layers follow the node: Source writes `bronzes`, Transform writes `silvers`, Model writes `golds` ([ADR-040](../24-decisions/adr/ADR-040-warehouse-schema-layout.md)). The resolver enforces one-way layers.

## Canvas behaviour

Palette on the left, canvas in the middle, parameter panel on the right. Connecting two nodes checks schema compatibility and shows the failing column. Validate lists all problems before publish. Run shows per-node status, row counts and logs live. Linear flows ship first; branch and join nodes later.

## Schedule

Cron with presets, timezone, catch-up policy (`none | latest_only | all_within(duration)`), max concurrency, timeout. Backed by the existing slot-claim table, so restarts never double-fire.

## MCP access (plan-gated)

| Tool | Scope | Effect |
|---|---|---|
| `list_sources`, `discover_source` | `sources:read` | Read |
| `list_pipelines`, `get_pipeline`, `get_run` | `pipelines:read` | Read |
| `validate_pipeline` | `pipelines:read` | Dry check |
| `run_pipeline`, `cancel_run`, `set_schedule` | `pipelines:run` | Mutating, audited |
| `edit_pipeline` | `pipelines:edit` | Creates a draft; publish still needs a human unless approval mode is off |
| `query_gold` | `data:query` | Read-only, row-capped |

## Phasing

1. Source catalog with PostgreSQL and Google Sheets, bronzes landing. 2. Linear visual builder and schedules. 3. Firebase and ad platforms. 4. MCP server and plan gating. 5. Branching nodes.
