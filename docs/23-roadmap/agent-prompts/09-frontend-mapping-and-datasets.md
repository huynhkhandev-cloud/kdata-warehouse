# Prompt 09 - Frontend: object selection, sheet/ads mapping, Datasets registry, pipeline modeling

Read `00-shared-context.md`, ADR-043, the existing `app/src/features/sources`, `datasets`, `pipelines` code and `docs/05-data-platform/visual-pipeline-builder.md`. Same frontend rules as prompts 06-07 (Ktask glass design, VI + EN i18n, a11y, 320/768/1024/1440, reduced motion, vitest, tsc, oxlint, prettier, real-browser check and say what you did not check). Needs prompt 08 API; mock until ready.

Deliver:
1. Wizard steps after connect: **Select objects** (searchable checklist of tables/collections/sheets/reports). PostgreSQL/Firebase: selected objects show columns with optional rename and type.
2. **Mapping step** for Google Sheets and ad platforms: spreadsheet -> tab -> preview grid (first 100 rows, virtualised), click a row to set it as the header, per column: include toggle, editable display name, type select, sensitive flag; show a note that the original sheet is never changed. Ad platforms: choose account and preset/fields, same column editor.
3. **Confirm**: runs the first sync, shows per-table progress and rows loaded, then lands on the source detail with tables, drift badges ("new column", "removed") and a remap action (creates a new mapping version).
4. **Datasets page** (`/app/datasets`): list the registry grouped by layer (bronze, silver, gold) with origin (source or pipeline) and gold kind (dim/fact/mart); detail with columns, sample rows, lineage link. No manual create form. Empty state links to `/app/sources`.
5. **Pipeline builder**: node palette grouped by layer. Source-table node picks a bronze dataset; Silver nodes (trim, cast, dedupe, null rule, filter, rename) with a before/after preview; Gold nodes (join with key pickers, aggregate with group-by and function pickers, calculated column, surrogate key) and an Output node asking kind (dim/fact/mart), grain and keys. Inline validation with plain-language messages.
