# ADR-041: Visual (n8n-style) pipeline builder

| Field | Value |
|---|---|
| ID | ADR-041 |
| Title | Drag-and-drop pipeline builder on the existing orchestration engine |
| Status | Proposed |
| Date | 2026-12-30 |
| Deciders | Product owner, architecture team |

## Context

Pipelines today have one step (copy a dataset into another). Users want to design flows visually and tune parameters, like n8n. The engine in [orchestration-engine](../../05-data-platform/orchestration-engine.md) already models tasks, assets, schedules and runs; it lacks a node-level authoring surface.

## Decision

1. A pipeline definition is a **graph document**: `nodes[{id,type,config,position}]`, `edges[{from,to}]`, `schedule`, `params`. The canvas edits this document; the engine resolves it with the existing graph resolver. The canvas is only an editor, never the source of truth for execution.
2. Node families: **Source** (extract from a connected source into `bronzes`), **Transform** (clean to `silvers`: rename, cast, dedupe, filter, join; SQL node for advanced users), **Model** (write `golds`), **Quality** (tests), **Publish** (refresh reports), **Control** (schedule, webhook trigger, branch, wait), **Notify**.
3. Every node exposes a **typed parameter form** generated from a JSON Schema, so users tune values (window, key columns, cron) without code. Edges are type-checked against dataset schemas before publish.
4. Authoring is draft → **validate** → **publish** (immutable version) → run, per the engine. A dry-run previews row counts and samples.
5. **Schedules**: cron plus friendly presets ("every day at 06:00"), timezone, catch-up policy; per-slot claims already exist.
6. Frontend uses a node-graph library (React Flow is the candidate; confirm its licence and bundle size against the 300 kB app budget before adoption).
7. Existing one-step copy pipelines migrate to a two-node graph (Dataset → Dataset).

## Alternatives considered

Embed n8n (separate runtime, licence limits for SaaS resale, no tenant model); form-only pipeline editor (cannot express branching, rejected by the owner's brief).

## Disadvantages

A graph editor is a large frontend surface; validation and undo/redo need care. Phase it: linear flow first, branching later.
