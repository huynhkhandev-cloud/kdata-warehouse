# ADR-018: Native React dashboard canvas with ECharts behind an adapter

| Field | Value |
|---|---|
| ID | ADR-018 |
| Title | Native React dashboard canvas with ECharts behind an adapter |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

DAT generated Power BI PBIR artifacts [V]; the new platform needs its own canvas.

## Decision

Build a grid-based canvas in React with a chart registry and a `ChartAdapter` interface; use Apache ECharts as the first renderer; virtualized tables; accessibility alternatives. Candidate libraries (react-grid-layout, TanStack Table) are confirmed after prototype.

## Alternatives considered

Embed Superset/Metabase (separate stacks, tenancy mismatch); Power BI Embedded (Azure/Microsoft dependency); Recharts/Highcharts (license or breadth tradeoffs).

## Advantages

Full control over permissions and UX; AI can target a schema.

## Disadvantages

Large UI build effort.

## Impact

- **Operational:** Bundle budgets, lazy loading.
- **Security:** Sanitized markdown, no raw HTML.
- **Scalability:** Client rendering with server-side paging.

## Consequences

Renderer replaceable via adapter.

## References

- [dashboard canvas](../../10-analytics-and-bi/dashboard-canvas.md)
- [chart registry](../../10-analytics-and-bi/chart-registry.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
