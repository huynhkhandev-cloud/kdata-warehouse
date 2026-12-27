# Medallion Layers: Bronze, Silver, Gold

Pattern reference: the Databricks "medallion architecture" description (Bronze raw, Silver validated, Gold curated) ([sources](../25-research/sources.md)); DAT's three-layer implementation **[V]**. Here the layers are PostgreSQL schemas per workspace ([postgresql-warehouse](postgresql-warehouse.md)).

```mermaid
flowchart LR
  S[(Source)] -->|connector, COPY| B[bronze.*\nappend-only, source-shaped]
  B -->|Silver models: cast, dedupe, validate| Si[silver.*\ncleaned, keyed]
  Si -->|Gold models: customer SQL| G[gold.*\nfacts, dimensions, marts]
  G --> SM[Semantic models]
```

## Bronze — raw (BRONZE-FR-001)

| Aspect | Rule |
|---|---|
| Content | Source rows as received, minimal type mapping; one table per extracted object, named from the connection/object |
| Mutability | **Append-only** by the ingestion role. No updates. Corrections arrive as new rows |
| Metadata columns | `_batch_id`, `_source_id`, `_extracted_at`, `_ingested_at`, `_op`, optional `_lsn`/`_seq` |
| Batch identity | One `_ctl.batch` row per committed extraction unit; the batch id ties rows to the run and to the checkpoint advance |
| Schema evolution | New source columns added as nullable; dropped columns retained; incompatible type change stops the extraction ([checkpoints](../05-data-platform/incremental-and-checkpoints.md#schema-evolution)) |
| Deduplication | Not done in Bronze. Repeated extraction windows legitimately produce duplicates; Silver resolves them |
| Reprocessing | Silver can be rebuilt from retained Bronze batches |
| Retention | Policy per workspace (plan entitlement `retention.bronze_days`; DAT's template used 90 days **[V]** as an illustration). Implemented as partition drop or batch delete task. Files uploaded for ingestion follow [file retention](../17-storage-and-messaging/file-storage.md) |
| Access | Data engineers; others only if granted `warehouse:browse:bronze` |

## Silver — cleaned (SILVER-FR-001)

| Aspect | Rule |
|---|---|
| Content | One row per business key; typed columns; standardized names; quarantined bad rows excluded |
| Operations | Type normalization, trimming, null handling, rename, unpivot, deduplicate by `(key)` choosing the latest `_source_version` |
| Keys | Declared per model; validated as non-null and unique after dedupe (quality tests) |
| Deletes | Soft: `_is_deleted`, `_deleted_at` from CDC delete or declared snapshot semantics |
| Incremental | Merge by key with a version guard so late rows cannot clobber newer data |
| Referential validation | `relationships` tests; failures follow policy (warn/quarantine/fail) |
| Transformation versioning | Each Silver table records the pipeline version and model hash of its last build; reprocessing with a new version is an explicit run |
| Access | Data engineers and analysts with `warehouse:browse:silver` |

## Gold — analytics-ready (GOLD-FR-001)

Gold is **defined by the customer**: facts, dimensions, marts, aggregates, reporting models, business entities. The platform ships *no* domain models (nothing from DAT). It offers:

- Model scaffolds (fact/dimension/aggregate skeletons) and AI-assisted drafting ([AI workflows](../11-ai-platform/ai-generation-workflows.md)).
- Semantic dependencies: a Gold dataset registered in a semantic model gets its columns classified as dimensions, measures or keys. Changing or dropping a column used by a published metric is blocked or warns with the impact list ([lineage](../08-metadata-and-governance/metadata-catalog-and-lineage.md)).
- Full-refresh swap and shadow-build for safe replacement.

## Cross-layer rules

1. Direction is one-way: Bronze → Silver → Gold. A model may read the same or lower layers (Gold may read Gold and Silver; Silver may read Bronze and Silver) but never write to a lower layer than its own.
2. Each dataset has an owner, producing pipeline and task, source connection(s) and a layer; the metadata catalog is the registry ([schema-management](schema-management.md)).
3. Layer access is separately permissioned (`warehouse:browse:<layer>`) and enforced by tier roles.
4. Dataset names are unique within a layer in a workspace.
