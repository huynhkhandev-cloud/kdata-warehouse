# Metric Governance and Query Compilation

## Governance

| Control | Rule |
|---|---|
| Ownership | Every published metric has a named owner and a steward group |
| Naming | Unique per workspace, `snake_case` key plus human label; reserved words rejected |
| Review | Draft → review → publish; reviewer ≠ author when workspace policy `require_review` is on |
| Certification | `certified` flag set by users with `metric:certify`; shown in UI, preferred by AI retrieval; cleared on definition change |
| Versioning | Immutable versions; dashboards reference metric **key + version policy** (`latest_published` default, or pinned) |
| Deprecation | `deprecated` with replacement; usage report lists dashboards still using it |
| Change impact | Before publish, the metadata graph lists dependent metrics and widgets; breaking changes (type/grain change) require explicit confirmation |
| Audit | All state changes audited with before/after hash |

## Query compilation

Input: a **semantic query** (JSON):

```json
{
  "metrics": ["net_revenue", "orders"],
  "dimensions": ["order_date.month", "region"],
  "filters": [{"field": "region", "op": "in", "values": ["North", "South"]}],
  "time_range": {"dimension": "order_date", "preset": "last_12_months"},
  "order_by": [{"field": "order_date.month", "dir": "asc"}],
  "limit": 1000
}
```

Compiler steps:

1. **Resolve** requested objects against published definitions the caller can access.
2. **Plan joins**: find the semantic models that own each measure/dimension; connect them through declared relationships by shortest valid path; refuse ambiguous paths (error lists candidates) and fan-out traps (a one-to-many join before aggregation of a measure from the "one" side) by pre-aggregating each measure at the query grain in a CTE, then joining CTEs on dimensions.
3. **Expand** derived metrics via the formula engine, ratio metrics as `SUM(num)/NULLIF(SUM(den),0)` over the same grain.
4. **Apply filters**: user filters as bind parameters; time-range presets resolved server-side using the workspace time zone.
5. **Apply permission filters** (see below).
6. **Emit SQL** for the gateway with bind parameters, stable column aliases and a `LIMIT` cap.
7. **Cache key** = hash(compiled SQL, params, definition versions, permission fingerprint); results cached short-term (see [dashboard runtime](../10-analytics-and-bi/dashboard-schema-and-runtime.md)).

The output is always a gateway request with `source = semantic`; nothing bypasses gateway controls ([query gateway](../07-data-workspace/query-gateway.md)).

## Permission filters

<a id="permission-filters"></a>

Row- and column-level access can be attached to semantic models:

- **Column policies**: a dimension/measure is hidden or masked (e.g. hashed, partial) for roles lacking `semantics:read_sensitive`.
- **Row policies**: a predicate template bound to attributes of the caller (e.g. `region IN (:user.regions)`), defined by workspace admins; the compiler injects it in the model's base CTE so it applies to every aggregation and join path.
- Policies are compiled from the structured form; the user attribute set is derived from membership/group data, never from client input.
- A query that would use a model for which a policy cannot be evaluated (missing attribute) **fails closed**.
- Direct SQL users do not get these policies automatically: access to the underlying Gold tables is governed by tier roles and, if required, PostgreSQL RLS provisioned for the workspace role by the schema manager **[R]**. Workspaces that rely on row policies should grant business users the semantic path only; this limitation is documented in the UI and in [tenant isolation](../06-warehouse/tenant-isolation.md).

## Caching and freshness

Metric results are tagged with the max `materialized_at` of their upstream datasets so dashboards can display "data as of". Cache entries are invalidated by `dataset.materialized` events, not only TTL.

## Testing

Golden compile tests (semantic query → SQL snapshot) per feature; execution tests against a seeded PostgreSQL verifying numbers, fan-out cases, null handling, time zones and policy filters ([testing](../20-testing/testing-strategy.md)).
