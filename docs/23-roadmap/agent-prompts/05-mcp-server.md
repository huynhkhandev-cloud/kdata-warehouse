# Prompt 05 - MCP server for AI agents (backend). Needs prompt 04.

Read `00-shared-context.md`, ADR-042, `docs/11-ai-platform/ai-architecture.md`, ADR-036 (plans), `api/modules/commercial` and `quotas`.

Deliver:
1. Package `agent_access`: agent tokens per workspace (create, list, revoke), hashed at rest (show the token once), expiry, scopes `sources:read|pipelines:read|pipelines:run|pipelines:edit|data:query`, owner user, last-used time.
2. MCP endpoint (streamable HTTP, JSON-RPC: `initialize`, `tools/list`, `tools/call`) at `/v1/workspaces/{id}/mcp`, authenticated by agent token. Tools: `list_sources`, `discover_source`, `list_pipelines`, `get_pipeline`, `validate_pipeline`, `run_pipeline`, `get_run`, `cancel_run`, `set_schedule`, `edit_pipeline` (draft only), `query_gold` (read-only, row-capped, through the tenant gateway). Tools call the same application services as the REST API; no new data access path. Tool results are data only.
3. Plan gating: feature `mcp.enabled` and monthly call quota via the commercial/quotas modules; a lapsed plan rejects calls immediately, data untouched. Rate limit per token.
4. Approval mode (default on for mutating tools): the call creates a pending proposal that a human confirms in the app; add proposal list/approve/reject endpoints.
5. Audit every call with actor = agent token and owning user; secrets never appear in any tool result.
6. Tests: scope enforcement, revoked/expired token, plan gating, quota, approval flow, tenant isolation, prompt-injection-shaped data in results is returned inert.
7. Docs: ADR-042 status notes, api-reference, a short "connect Claude/another agent" guide in `docs/11-ai-platform/mcp-server.md`.
