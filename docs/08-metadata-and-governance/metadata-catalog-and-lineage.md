# Metadata, Catalog and Lineage

## Positioning

OpenMetadata and DataHub are full catalog platforms with their own services, search clusters and ingestion frameworks; OpenLineage is an open *event specification* for lineage (jobs, runs, datasets, facets) ([sources](../25-research/sources.md)). Running either would add heavy infrastructure for a catalog whose metadata the platform already owns. **Decision [R]: an internal metadata model in PostgreSQL, designed to be OpenLineage-compatible at its edges**, so that lineage can later be exported/imported without redesign.

## Entity model

```mermaid
erDiagram
  CONNECTION ||--o{ SOURCE_OBJECT : exposes
  SOURCE_OBJECT ||--o{ DATASET : feeds
  DATASET ||--o{ COLUMN : has
  PIPELINE ||--o{ TASK : contains
  TASK }o--o{ DATASET : reads_writes
  DATASET ||--o{ SEMANTIC_MODEL : backs
  SEMANTIC_MODEL ||--o{ METRIC : defines
  METRIC ||--o{ WIDGET : feeds
  DASHBOARD ||--o{ WIDGET : contains
  ENTITY ||--o{ OWNERSHIP : has
  ENTITY ||--o{ TAG : tagged
  ENTITY ||--o{ GLOSSARY_LINK : described_by
  DATASET ||--o{ QUALITY_RESULT : measured_by
```

Everything is an **entity** in a small generic registry plus typed detail tables: `meta.entity(id, tenant_id, workspace_id, type, key, name, description, status)` with types `connection, source_object, dataset, column, pipeline, task, transformation, semantic_model, dimension, measure, metric, dashboard, widget, glossary_term, query`. Detail lives with the owning module; the metadata module only stores the **graph and search projection**, populated by events (`dataset.registered`, `run.completed`, `metric.published`…). The owning module remains the source of truth.

## Graph store (also used by AI)

`meta.edge(tenant_id, workspace_id, from_entity, to_entity, edge_type, valid_from, valid_to, attributes jsonb)`. Edge types: `produces`, `consumes`, `derived_from`, `contains`, `defines`, `uses`, `owned_by`, `tagged`, `documents`, `related_to`. Traversal with recursive CTEs behind a `GraphTraversal` interface; a dedicated graph database is not introduced ([ADR-020](../24-decisions/adr/ADR-020-ai-context-graph.md)). Index on `(from_entity, edge_type)` and `(to_entity, edge_type)`.

## Lineage

```text
Connection → Source object → Ingestion task → Bronze dataset → Transformation → Silver dataset → Gold dataset
   → Semantic model → Metric → Widget (chart) → Dashboard
```

| Level | Derived from |
|---|---|
| Dataset-level | Orchestration graph: task inputs/outputs ([orchestration](../05-data-platform/orchestration-engine.md)) |
| Column-level (Phase 4, best effort) | Compiled model SQL plan or SQL analysis; marked `confidence: declared \| inferred` |
| Metric/Widget | Semantic compiler and dashboard schema data bindings |
| Query → datasets | Gateway pre-check relation list |

Operations: **upstream** ("where does this number come from"), **downstream** impact ("what breaks if I change this column"), path visualization (UI uses a graph canvas library; React Flow is a candidate for this view **[R]**), and freshness propagation (a dashboard shows the oldest upstream materialization time).

### OpenLineage alignment

Run events (`START`, `COMPLETE`, `FAIL`) carry job, run id, inputs and outputs with namespace-qualified names. The internal `run.*` and `asset.materialized` events contain the same fields, so an exporter can emit OpenLineage events without model changes. Quality results map to the data-quality facets idea. This is design alignment, not an implemented export **[A]** until the spec version is verified.

## Catalog features

| Feature | Notes |
|---|---|
| Search | PostgreSQL full-text (`tsvector`) over name, description, columns, tags, glossary; trigram index for fuzzy names. Embedding search (pgvector) is an option for AI retrieval evaluated in the AI phase **[U]** |
| Ownership | One or more owners per entity; default owner = creator; required before certification |
| Tags / classification | Includes `sensitive` tags that exclude columns from sampling, previews and AI context by policy |
| Glossary | Business terms with definitions, synonyms, links to metrics/columns; **synonyms feed AI term resolution** |
| Certification | Metrics and datasets can be `certified` by users with permission; certification is revoked automatically when the definition changes |
| Documentation | Descriptions editable by owners; AI can propose descriptions (drafts) |
| Profiling and quality | Latest profile and quality score shown on dataset pages ([data quality](../05-data-platform/data-quality.md)) |

## Permission-aware metadata

Catalog queries apply the caller's access context: entities in layers or resources the user cannot access are invisible, including to AI. Edges to invisible entities are hidden or shown as "restricted node" in lineage so the graph does not leak names.

## Operations

Projection rebuild job (full replay from owner modules), consistency check (orphan edges), and metrics: entity count, lag of event projection, search latency.
