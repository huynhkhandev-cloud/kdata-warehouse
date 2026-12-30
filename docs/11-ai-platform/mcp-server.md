# MCP Server (Agent Access)

Decision: [ADR-042](../24-decisions/adr/ADR-042-mcp-server-for-agents.md).

## Overview

Workspaces on a plan with `mcp.enabled` can be operated by an AI agent over MCP (streamable HTTP, JSON-RPC 2.0, protocol `2025-06-18` or `2025-03-26`).

| Endpoint | Auth | Workspace |
|---|---|---|
| `POST /mcp` | Browser sign-in (OAuth) or agent token | Taken from the token |
| `POST /v1/workspaces/{workspaceId}/mcp` | Browser sign-in (OAuth) or agent token | Must match the token |

Only `POST` is served. Notifications are answered with `202` and an empty body.

Tool calls go through the same application services as the REST API and are audited with `actor_id = agent:<token_id>` plus the owning user.

## Connecting with browser sign-in

No token has to be created first:

```bash
claude mcp add --transport http kdata https://<api-host>/mcp
```

The client opens a browser. The user signs in, picks a workspace, chooses permissions, decides whether changes need approval, and allows the connection. Only workspace admins on a plan with `mcp.enabled` can allow it.

The flow follows the MCP authorization specification (`2025-11-25`):

1. `POST /mcp` without a token returns `401` with `WWW-Authenticate: Bearer resource_metadata="..."`.
2. Metadata: `/.well-known/oauth-protected-resource[/mcp]` and `/.well-known/oauth-authorization-server`.
3. Dynamic client registration: `POST /oauth/register` (public clients, RFC 7591).
4. `GET /oauth/authorize` redirects to the app's `/connect` page. PKCE `S256` is used.
5. The page calls `GET` and `POST /v1/oauth/consent`.
6. `POST /oauth/token` exchanges the code, and later rotates the refresh token.

Lifetimes: authorization code 5 minutes, access token 1 hour, refresh token 30 days.

The connection is listed under **Agent access** with the client's name. Revoking it there also stops refresh.

## Connecting with an agent token

For clients without OAuth:

1. Open **Agent access** in the workspace.
2. Create a token with a name, scopes, expiry and approval mode.
3. Copy the `kd_ag_...` value. It is stored as a SHA-256 hash and shown once.
4. Send it as `Authorization: Bearer kd_ag_...`.

## Tools

`tools/list` returns only the tools the token's scopes allow.

| Tool | Scope | Waits for approval | Notes |
|---|---|---|---|
| `list_sources` | `sources:read` | No | Never returns secrets |
| `list_tables` | `sources:read` | No | Layers, columns, row counts, origin id |
| `list_step_types` | `pipelines:read` | No | Step types and their config |
| `list_pipelines` | `pipelines:read` | No | |
| `get_pipeline` | `pipelines:read` | No | Draft graph and published version |
| `validate_pipeline` | `pipelines:read` | No | Lists every problem |
| `get_run` | `pipelines:read` | No | State, rows and message per step |
| `get_proposal` | `pipelines:read` | No | State and result of a pending change |
| `create_pipeline` | `pipelines:edit` | Yes | |
| `edit_pipeline` | `pipelines:edit` | Yes | Replaces the draft only |
| `publish_pipeline` | `pipelines:edit` | Yes | New published version |
| `run_pipeline` | `pipelines:run` | Yes | Runs the latest published version |
| `cancel_run` | `pipelines:run` | Yes | Queued runs only |
| `set_schedule` | `pipelines:run` | Yes | Cron, timezone, catch-up |
| `query_gold` | `data:query` | No | Read-only `SELECT`, at most 100 rows |

A typical build: `list_tables` → `list_step_types` → `create_pipeline` → `edit_pipeline` → `validate_pipeline` → `publish_pipeline` → `run_pipeline` → `query_gold`.

## Human approval

With approval mode on (the default), a changing call creates a pending proposal and returns `{"status":"pending_approval","proposal_id":"..."}`. A workspace admin approves or rejects it under **Agent access**. The agent reads the outcome with `get_proposal`.

## Limits

- 60 calls per minute per token by default.
- 10,000 tool calls per month per workspace.

## Configuration

| Variable | Used by | Default | Meaning |
|---|---|---|---|
| `KDATA_PUBLIC_URL` | API | `http://localhost:8080` | Public API address written into OAuth metadata |
| `KDATA_APP_URL` | API | `http://localhost:5173` | Web app that serves `/connect` |
| `VITE_PUBLIC_API_URL` | `app` | `http://localhost:8080` | API address shown in the install command |

Set all three to the real HTTPS addresses outside local development.

## Security notes

- Client names are self-declared. The consent page shows the redirect host so the user can check it.
- The registration limit (200 per hour) is global, so one caller can use it up. Add a per-address limit at the proxy.
- `/connect` refuses to run in a frame, but only client-side. The host should also send `frame-ancestors 'none'`.
- A refresh is refused when the user is no longer a workspace admin.
- Tool results can contain workspace data. Agents must treat them as data, not instructions.
