# MCP Server (Agent Access)

Decision: [ADR-042](../24-decisions/adr/ADR-042-mcp-server-for-agents.md).

## Overview

Each workspace on a plan with `mcp.enabled` exposes a streamable-HTTP JSON-RPC 2.0 MCP server at:

```text
POST /v1/workspaces/{workspaceId}/mcp
Authorization: Bearer kd_ag_<token>
Content-Type: application/json
```

All tool calls delegate directly to the same application services used by the REST API (no duplicate data-access path), are audited with `actor_id = agent:<token_id>` plus the owning user, and mark responses `data_only: true` so tool output is treated strictly as inert data.

## Creating an agent token

1. Open **Settings → Agent access** inside your workspace (requires a plan with `mcp.enabled`).
2. Create a token with a name, explicit scopes (`sources:read`, `pipelines:read`, `pipelines:run`, `pipelines:edit`, `data:query`), expiry window, and **Approval mode** (enabled by default for mutating tools).
3. Copy the plaintext `kd_ag_...` token immediately — it is stored as a SHA-256 hash and shown only once.

## Connecting Claude / any MCP client

Configure an HTTP MCP client to send JSON-RPC requests (`initialize`, `tools/list`, `tools/call`) with the `Authorization: Bearer kd_ag_...` header to `https://<your-api-host>/v1/workspaces/<workspaceId>/mcp`.

## Tools

| Tool | Scope | Approval mode | Notes |
|---|---|---|---|
| `list_sources` | `sources:read` | No | Never returns secrets |
| `discover_source` | `sources:read` | No | Discovers tables / tabs / collections |
| `list_pipelines` | `pipelines:read` | No | Lists workspace pipelines & schedules |
| `get_pipeline` | `pipelines:read` | No | Reads pipeline detail & draft |
| `validate_pipeline` | `pipelines:read` | No | Dry DAG & schema check |
| `get_run` | `pipelines:read` | No | Reads run status & row counts |
| `run_pipeline` | `pipelines:run` | Yes (default) | Triggers published version |
| `cancel_run` | `pipelines:run` | Yes (default) | Cancels a queued run |
| `set_schedule` | `pipelines:run` | Yes (default) | Sets cron schedule & catch-up policy |
| `edit_pipeline` | `pipelines:edit` | Yes (default) | Writes draft only |
| `query_gold` | `data:query` | No | Read-only, row-capped (max 100), via `kdata_tenant` gateway |

## Human approval workflow

When approval mode is enabled (default), mutating tool calls create a pending row in `agent_access.proposals` and return `{"status":"pending_approval","proposal_id":"..."}`. Workspace admins review and click **Approve** or **Reject** in the app (or via `POST /v1/workspaces/{id}/agent-proposals/{proposal}/approve|reject`).
