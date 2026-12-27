# Data Quality Framework

Generalized from DAT's quarantine and validation practices (`data_quality_rules.json`, `quarantine_bad_records`, required/key column checks **[V]**) and informed by dbt-style tests, Great-Expectations-style rules and OpenLineage data-quality facets ([sources](../25-research/sources.md)).

## Test types

| Test | Definition |
|---|---|
| `not_null(col)` | No nulls |
| `unique(cols)` | No duplicates for the key |
| `relationships(col, ref, col)` | Referential integrity to another dataset |
| `accepted_values(col, set)` | Value in set |
| `range(col, min, max)` | Numeric/date bounds |
| `freshness(col, max_age)` | Newest value not older than limit |
| `row_count(min, max)` / `row_count_reconcile(ref, tolerance)` | Volume bounds; match with a source or another dataset |
| `schema(expected_columns, types)` | Columns present with compatible types |
| `custom_sql` | A `SELECT` returning offending rows (same SQL validation and role as transformations) |
| `business_rule` | A custom_sql with an owner, description and severity, defined by the workspace |

Tests compile to SQL that **returns failing rows (or a count)**, executed as the workspace role, with a row cap on stored samples.

## Severity and failure policy

| Policy | Effect |
|---|---|
| `warn` | Record result, notify, continue |
| `fail_task` | Fail the model's task *after* building into a shadow object; the live table is not swapped (blocking publish of bad data) |
| `quarantine` | For row-level rules in Silver: failing rows are moved to `silver._quarantine_<table>` with the rule id and reason; good rows continue |
| `block_downstream` | Mark the asset `quality_failed` so dependent tasks are skipped by policy |

## Score

For a dataset run: `score = Σ(weight_i × pass_i) / Σ(weight_i)`, where `pass_i` is 1 for a passed test, `1 − min(1, failing_rows / max(row_count, 1))` for row-level tests with `partial: true`, and 0 otherwise. Weights default to 1 (critical tests 3). The score is stored per materialization, trended on the dataset page, and exposed as a catalog facet. The exact formula is configurable but versioned; changing it does not rewrite history.

## Results storage

`quality.test_result(workspace_id, dataset_id, materialization_id, test_id, status, failing_rows, sample jsonb, duration_ms, created_at)`; large samples are truncated and never include columns tagged sensitive.

## Reconciliation

Row-count reconciliation compares extracted-row counts recorded in `_ctl.batch` against Bronze counts, and Bronze → Silver counts adjusted for dedupe and quarantine (`in = out + duplicates + quarantined`). A mismatch is a `fail_task` by default.

## AI assistance

AI may *suggest* tests from profiling (null ratios, uniqueness) as drafts ([AI workflows](../11-ai-platform/ai-generation-workflows.md)). Suggested tests are inert until accepted.
