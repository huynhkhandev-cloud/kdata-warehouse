# Native Dashboard Canvas

KData ships its own dashboard builder; there is no Power BI, PBIR, or third-party BI embedding ([ADR-018](../24-decisions/adr/ADR-018-dashboard-canvas-technology.md)). DAT's `dashboard-builder` generated Power BI report definitions; that approach is discarded ([dat-specific components](../01-discovery/dat-specific-components.md)). Superset, Metabase, Lightdash, Evidence were assessed only as references for UX (recalled; [sources](../25-research/sources.md)) and none is embedded.

## Capabilities

| Capability | MVP | Later |
|---|---|---|
| Grid layout (12-col, drag/resize, snap) | ✔ | Free-form canvas, layers |
| Widgets: KPI card, table, pivot (basic), bar, line, area, pie/donut, scatter, combo, heatmap, text/markdown, image | ✔ (core subset) | funnel, map, waterfall, gauge |
| Global filters and widget-level filters, cross-filtering | ✔ | Drill-through pages |
| Parameters (date range, select, multi-select, text) | ✔ | |
| Tabs/pages within a dashboard | ✔ | |
| Theming (light/dark, palette) | ✔ | Custom theme packs |
| Versioning, draft/publish, restore | ✔ | |
| Sharing: user/group grants, workspace-wide | ✔ | Public links with token (explicit approval flow) |
| Scheduled export / email snapshot | | ✔ |
| Mobile layout | responsive reflow | dedicated layouts |
| Edit with AI | draft proposals | |

## Rendering technology

- **React** (the `/app` scaffold) with a grid layout library (react-grid-layout is the candidate; final choice after a prototype) **[R]**.
- **Charts: Apache ECharts** as the default renderer, wrapped behind a `ChartAdapter` interface so the dashboard schema never mentions ECharts options directly ([chart registry](chart-registry.md)). ECharts is chosen for breadth, Canvas/SVG renderers and dataset-oriented API (recalled, to be re-verified). **[R]**
- Tables use a virtualized grid component (TanStack Table + virtualizer candidate).
- The canvas keeps editor state in a normalized store with undo/redo (command history), and serializes to the dashboard schema ([schema](dashboard-schema-and-runtime.md)).

## Editor structure

```text
Canvas ─ Widget palette ─ Data panel (models, metrics, dimensions) ─ Property panel ─ Filter bar ─ Version/Share
```

Widget configuration is a **binding** from semantic objects to visual channels (x, y, series, color, size, tooltip), never a SQL box. Users with SQL permission may attach a saved query as a data source (`source: saved_query`), executed through the gateway with parameters.

## Interaction rules

- Every widget shows loading, empty, error and stale states, with the failing query's error class and a retry.
- Cross-filter events update the filter context; each widget declares which dimensions it accepts (`interactions`).
- Keyboard and screen reader support: widgets expose a data-table alternative and descriptive labels; color palettes are checked for contrast and color-blind safety.
- Performance budget: first meaningful widget under 2 s on cached data, ≤ 8 concurrent widget queries per dashboard view with prioritization of visible widgets (lazy-load below the fold).

## Security

- A dashboard stores definitions only; **data access happens per viewer through the gateway** ([dashboard runtime](dashboard-schema-and-runtime.md)).
- Markdown/text widgets are sanitized; no raw HTML or script; images only from the file store with signed short-lived URLs.
- Exports respect `data:export`.
