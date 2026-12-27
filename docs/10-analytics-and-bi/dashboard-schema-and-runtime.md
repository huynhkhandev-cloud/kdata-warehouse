# Dashboard Schema and Runtime

Persistence decision: **versioned JSON document with relational indexes** ([ADR-019](../24-decisions/adr/ADR-019-dashboard-persistence-model.md)). The document is the unit of editing/versioning; relational side tables make dependencies queryable.

## Storage

| Table (operational DB, domain `analytics`) | Purpose |
|---|---|
| `dashboard` | id, tenant, workspace, name, description, owner, status, current_version_id, folder_id |
| `dashboard_version` | id, dashboard_id, number, `schema_version`, `document jsonb`, created_by, created_at, state `draft \| published` |
| `dashboard_dependency` | version_id, kind (`metric \| dimension \| saved_query \| dataset`), ref_key; rebuilt on save, feeds lineage and impact analysis |
| `dashboard_share` | principal, role, expires_at |
| `dashboard_snapshot` (later) | cached rendered data for scheduled exports |

A published version is immutable. Draft edits happen on a draft version with optimistic concurrency (`updated_at`/ETag); real-time co-editing is out of scope (**[U]** later: operational transform/CRDT).

## Document schema (v1, abridged)

```json
{
  "schema_version": 1,
  "pages": [{
    "id": "p1", "title": "Overview",
    "layout": {"type": "grid", "columns": 12, "rowHeight": 32},
    "widgets": [{
      "id": "w1", "type": "bar", "title": "Net revenue by month",
      "frame": {"x": 0, "y": 0, "w": 6, "h": 8},
      "data": {"source": "semantic",
               "query": {"metrics": ["net_revenue"], "dimensions": ["order_date.month"], "limit": 1000}},
      "encoding": {"x": "order_date.month", "y": ["net_revenue"]},
      "options": {"stacked": false, "legend": true},
      "interactions": {"emits": ["order_date.month"], "accepts": ["region"]}
    }]
  }],
  "filters": [{"id": "f1", "label": "Region", "dimension": "region", "control": "multi_select"}],
  "parameters": [],
  "theme": {"mode": "light", "palette": "default"}
}
```

Validation: JSON Schema per `schema_version`, plus semantic validation (references exist and are accessible to the saver, no duplicate ids, frames inside the grid, widget type in registry). Schema migrations: pure functions `vN → vN+1` applied on read and persisted on next save; each migration has fixtures.

## Runtime request flow

```mermaid
sequenceDiagram
  participant B as Browser
  participant API as Dashboard API
  participant SEM as Semantic compiler
  participant GW as Query gateway
  participant C as Redis cache
  B->>API: GET dashboard (version, filters)
  API-->>B: document + accessible-objects hints
  B->>API: POST widget data (widget id, filter context)
  API->>SEM: compile semantic query with filters + caller permissions
  SEM->>C: lookup (hash incl. permission fingerprint)
  alt hit
    C-->>API: rows
  else miss
    SEM->>GW: SQL + params (source=semantic)
    GW-->>API: rows (capped)
    API->>C: store (TTL, dataset-version tags)
  end
  API-->>B: rows + meta (as_of, truncated, cached)
```

- The browser never sends SQL for semantic widgets; it sends a widget id and a filter context, and the server rebuilds the query from the stored document (prevents tampering).
- **Cache**: Redis key includes workspace, compiled-SQL hash, permission fingerprint (hash of policies applying to the caller). Entries expire by TTL (default 5 min) and are invalidated by dataset materialization events. If Redis is unavailable, queries run uncached with stricter concurrency.
- **Concurrency**: duplicate in-flight identical queries are coalesced (single-flight) per key.
- **Errors per widget** do not break the page.
- **Metering**: dashboard views and query seconds recorded ([usage metering](../03-saas-foundation/usage-metering.md)).

## Dashboard and AI

NL→dashboard generates a document **draft** validated by the same schema; it is never auto-published ([ai-generation-workflows](../11-ai-platform/ai-generation-workflows.md)).

## Import/export

Export document as JSON (definitions only, no data) for backup and promotion between workspaces; references are re-resolved on import with a mapping report.
