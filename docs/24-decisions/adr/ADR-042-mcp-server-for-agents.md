# ADR-042: MCP server for AI-agent orchestration (paid tier)

| Field | Value |
|---|---|
| ID | ADR-042 |
| Title | Workspace MCP server so AI agents can operate pipelines |
| Status | Implemented (backend `api/modules/agent_access`, migration `2026123005`, routes `1600-1606`) |
| Date | 2026-12-30 |
| Deciders | Product owner, architecture team |

## Context

Higher plans should let an AI agent (Claude, others) orchestrate the workspace: inspect sources, run and schedule pipelines, read results.

## Decision

1. Expose a **Model Context Protocol server** over HTTPS (streamable HTTP) per workspace, as a thin layer over the same application services the REST API uses. No second code path, so every permission and audit check applies unchanged.
2. Auth: per-workspace **agent tokens** with an explicit scope list (`pipelines:read`, `pipelines:run`, `pipelines:edit`, `sources:read`, `data:query`). Tokens are hashed at rest, revocable, expiring, and tied to a human owner. Agents never receive source credentials.
3. Tools (initial): `list_sources`, `discover_source`, `list_pipelines`, `get_pipeline`, `validate_pipeline`, `run_pipeline`, `get_run`, `cancel_run`, `set_schedule`, `query_gold` (read-only, row-capped). Destructive tools (delete, edit published pipeline) require the `edit` scope and are off by default.
4. **Entitlement**: gated by plan feature `mcp.enabled` (Business and above, by default), with per-plan rate and monthly call quotas through [ADR-036](ADR-036-subscription-plan-versioning.md). Lapsed plans stop token use immediately; data is untouched.
5. Every agent call is audited with `actor = agent token` and the owning user.
6. Prompt-injection stance: tool results contain data, never instructions; run and edit tools support a **human-approval** mode where the agent proposes and a person confirms.

## Disadvantages

New attack surface (token theft, injected data steering an agent); mitigated by scopes, quotas, approval mode and audit.
