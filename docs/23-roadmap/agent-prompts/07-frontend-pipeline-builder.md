# Prompt 07 - Frontend: n8n-style pipeline builder (`/app/pipelines`). Needs prompt 04 API (mock until ready).

Read `00-shared-context.md`, ADR-041, `visual-pipeline-builder.md`, and the frontend conventions in prompt 06.

Before adopting a node-graph library (React Flow / `@xyflow/react` is the candidate) check its licence for a commercial SaaS and its gzipped size against the 300 kB app budget; lazy-load the route. Report the numbers.

Deliver:
1. Pipeline list + create. Canvas page: node palette (grouped Source / Transform / Model / Quality / Publish / Control / Notify), canvas with pan/zoom/minimap, drag to add, connect with type-checked edges (reject incompatible schemas and show the failing column), parameter panel generated from each node's JSON Schema (select source, pick columns, cron presets with timezone), undo/redo, autosave draft, keyboard accessible (add, move, connect, delete without a mouse).
2. Validate (list all problems, click to focus the node), Dry run (counts and sample), Publish (immutable version), Run now, live run view with per-node status, row counts, logs.
3. Schedule editor: friendly presets, cron, timezone, catch-up policy.
4. Layer colouring: bronze/silver/gold on nodes; one-way flow enforced visually.
5. Agent access settings page: create/revoke agent tokens (show once), scopes, pending proposals to approve/reject, shown only when the plan has MCP (otherwise an upgrade prompt).
6. Tests, tsc, oxlint, prettier clean; verify in a real browser at 1024 and 375 (mobile gets a read-only list + run view, editing at >= 768), both themes; state what you did not check.
