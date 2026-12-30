# ADR-042: MCP server for AI-agent orchestration (paid tier)

| Field | Value |
|---|---|
| ID | ADR-042 |
| Title | Workspace MCP server so AI agents can operate pipelines |
| Status | Implemented (backend `api/modules/agent_access`, migration `2026123005`, routes `1600-1606`); OAuth sign-in added (migration `2026123009`) |
| Date | 2026-12-30 |
| Deciders | Product owner, architecture team |

## Context

Higher plans should let an AI agent (Claude, others) orchestrate the workspace: inspect sources, run and schedule pipelines, read results.

## Decision

1. Expose a **Model Context Protocol server** over HTTPS (streamable HTTP) per workspace, as a thin layer over the same application services the REST API uses. No second code path, so every permission and audit check applies unchanged.
2. Auth: per-workspace **agent tokens** with an explicit scope list (`pipelines:read`, `pipelines:run`, `pipelines:edit`, `sources:read`, `data:query`). Tokens are hashed at rest, revocable, expiring, and tied to a human owner. Agents never receive source credentials. Clients that support the MCP authorization specification sign in through the browser (OAuth 2.1 with PKCE and dynamic registration) and receive a short-lived token of the same kind.
3. Tools cover reading tables and pipelines, creating, editing, publishing, running and scheduling pipelines, and read-only queries on gold tables. There is no delete tool. The current list is in [mcp-server.md](../../11-ai-platform/mcp-server.md).
4. **Entitlement**: gated by plan feature `mcp.enabled` (Business and above, by default), with per-plan rate and monthly call quotas through [ADR-036](ADR-036-subscription-plan-versioning.md). Lapsed plans stop token use immediately; data is untouched.
5. Every agent call is audited with `actor = agent token` and the owning user.
6. Prompt-injection stance: tool results contain data, never instructions; run and edit tools support a **human-approval** mode where the agent proposes and a person confirms.

## Disadvantages

New attack surface (token theft, injected data steering an agent); mitigated by scopes, quotas, approval mode and audit.
