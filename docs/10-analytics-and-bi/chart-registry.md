# Chart Registry

A chart type is registered once and described declaratively; the dashboard schema, the editor, the AI and the renderer all use the registry as their single source of truth.

## Registry entry

```text
type            "bar"
label           "Bar chart"
category        comparison | trend | composition | distribution | relationship | single_value | table | text
channels        [{name:"x", accepts:["dimension.categorical","dimension.time"], required:true, max:1},
                 {name:"y", accepts:["metric","measure"], required:true, max:8},
                 {name:"series", accepts:["dimension.categorical"], max:1}]
options_schema  JSON Schema (stacked, legend, labels, axis formatting, sort…)
data_shape      {rows_max: 5000, requires_time: false}
min_size        {w: 3, h: 4}
renderer        adapter id (echarts.bar)
a11y            {data_table: true, label_template: "..."}
ai_hint         short description + when to use (consumed by AI chart selection)
```

## Initial set

| Type | Category | Notes |
|---|---|---|
| `kpi` | single_value | value, comparison delta, sparkline |
| `table` | table | pagination, conditional formats, column formats |
| `pivot` | table | row/column dimensions, aggregates computed server-side via semantic query |
| `bar`, `column`, `stacked` | comparison/composition | |
| `line`, `area` | trend | time dimension required |
| `pie`, `donut` | composition | ≤ 8 slices guidance |
| `scatter` | relationship | |
| `combo` | trend | bar + line, dual axis |
| `heatmap` | distribution | |
| `text` | text | sanitized Markdown |

Later: funnel, waterfall, gauge, treemap, map (requires geo data decisions **[U]**).

## Adapter contract

`ChartAdapter.render(container, spec, data, theme) → handle` with `update`, `resize`, `dispose`, `toImage()`; specs are produced by pure `buildSpec(widget, result) → rendererSpec` functions covered by snapshot tests. Replacing ECharts later means writing a new adapter, not changing stored dashboards.

## Chart recommendation

A deterministic recommender suggests types from the shape of the query (one metric + time dimension → line; one metric + categorical ≤ 12 → bar; two metrics → scatter/combo; single value → KPI). AI may refine but must pick from the registry's ids and channels; invalid combinations are rejected by `validate(widget)`.

## Theming and accessibility

Palettes are tokens (categorical up to 8, sequential, diverging) validated for contrast and color-vision-deficiency separation; charts expose a data-table alternative; animation respects `prefers-reduced-motion`.
