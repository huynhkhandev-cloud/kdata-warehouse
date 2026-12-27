# Semantic Layer Architecture

The semantic layer gives business meaning to Gold (and, by permission, Silver) data: governed definitions of entities, dimensions, measures and metrics that dashboards, SQL users and AI all share. It is the contract between data engineering and analytics ([ADR-016](../24-decisions/adr/ADR-016-semantic-layer.md)).

## Position in the platform

```mermaid
flowchart LR
  G[Gold datasets] --> M[Semantic models]
  M --> ME[Metrics + dimensions + measures]
  F[Formula engine] --> ME
  ME --> C[Query compiler]
  C --> GW[Query gateway]
  GW --> W[(Warehouse)]
  D[Dashboards / AI / API] --> C
```

dbt's semantic layer and MetricFlow (semantic models, measures, dimensions, metrics, joins resolved by entity) and Cube/Lightdash-style models are the reference designs ([sources](../25-research/sources.md), recalled, to be re-verified). We take the *concepts*, not the products: those need their own runtimes in other languages, which conflicts with the single-binary modular monolith ([ADR-002](../24-decisions/adr/ADR-002-backend-modular-monolith.md)). **[R]**

## Objects

| Object | Meaning | Key fields |
|---|---|---|
| Semantic model | Business view of one dataset (or a SQL-defined view over datasets) | dataset ref, primary entity (grain), description, owner, status |
| Entity | Join key concept (e.g. `customer`) | name, type `primary \| foreign`, column |
| Dimension | Attribute for grouping/filtering | name, type `categorical \| time \| geo`, expression, time granularities, format, synonyms |
| Measure | Aggregatable expression on a model | name, `agg` (sum, count, count_distinct, min, max, avg, median/percentile where supported), expression, filter, unit |
| Metric | Business KPI built from measures | name, kind, definition, format, unit, owner, certification, synonyms, time-dimension default |
| Relationship | Join between models via entities | cardinality (`one_to_many` etc.), join type, validated |
| Calculated field | Row-level expression in a model | formula (see [formula engine](formula-engine.md)) |
| Filter / segment | Named reusable predicate | expression, description |

### Metric kinds

| Kind | Definition |
|---|---|
| `simple` | One measure, optional filter |
| `ratio` | numerator measure ÷ denominator measure (division-safe) |
| `derived` | Formula over other metrics (resolved by the formula engine) |
| `cumulative` | Running total over a time window |
| `period_over_period` | Compare with previous period / year (offset) |

Window and semi-additive behavior (e.g. balances) are **[U]** for MVP: only the kinds above ship in the first release; semi-additive measures are an explicit later item.

## Definition format and storage

Definitions are **structured data** (JSON documents validated by schema) stored in `semantics.*` tables of the operational DB, versioned per object. A YAML projection is offered for Git-style export/import in Phase 3 **[R]**. The UI editor and AI both produce the same structured form; no free text is executed as SQL except calculated expressions that pass the formula parser.

```json
{
  "kind": "metric", "name": "net_revenue", "label": "Net revenue",
  "type": "derived", "formula": "gross_revenue - refunds",
  "format": {"type": "currency", "code": "VND"},
  "owner": "user_01HX...", "synonyms": ["revenue after refunds"]
}
```

(Illustrative; the authoritative schema is defined in the semantic module and versioned.)

## Lifecycle and governance

`draft → in_review → published → deprecated`; edits create a new version. Publish requires: all references resolve, dependency graph acyclic, a compile test against the warehouse (`EXPLAIN` through the gateway) succeeds, owner assigned. Certified metrics lose certification when their definition changes. A published definition referenced by a dashboard cannot be deleted; it can be deprecated with a replacement pointer. Details: [metric governance](metric-governance-and-query-compilation.md).

## Entities in the metadata graph

Every semantic object registers in the metadata graph ([catalog](../08-metadata-and-governance/metadata-catalog-and-lineage.md)): `dataset → semantic_model → measure → metric → widget → dashboard`. Impact analysis answers "which dashboards break if I change this column".

## Boundaries

- The semantic layer **compiles** queries; it never executes them. Execution is the gateway's job.
- Visibility follows Gold-layer permissions and semantic grants; a user lacking access to a model sees neither it nor its metrics.
- Tenancy: all semantic objects carry `tenant_id` and `workspace_id`; there is no cross-workspace reference.
