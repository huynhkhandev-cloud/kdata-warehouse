# Safe Query Gateway

Every SQL statement that touches warehouse data, whether typed by a user, issued by a dashboard widget, compiled from a metric, or drafted by AI, passes through this module (`query`). There is no other path. PostgreSQL credentials never reach a browser, and AI has no private path ([ADR-021](../24-decisions/adr/ADR-021-ai-sql-security.md)).

## Design principle

**The database is the enforcement point; parsing is a convenience.** Blood has no PostgreSQL SQL parser **[V]** (no such package in `pkg/`; gap G6). Therefore security rests on PostgreSQL privileges, role settings, read-only transactions and the extended-query protocol. The validator reduces mistakes and cost, but a validator bypass must still be harmless.

## Pipeline

```mermaid
flowchart LR
  R[Request: sql, params, source=user/dashboard/semantic/ai] --> A[Authenticate, build AccessContext]
  A --> P[Authorize: query:execute + layer tier]
  P --> E[Entitlements: concurrency, max seconds, rows]
  E --> V[Validate: tokenizer rules]
  V --> X[Pre-check: EXPLAIN as reader role]
  X --> Q[Admission: per-workspace concurrency slot]
  Q --> D[Execute in READ ONLY txn on tier login role]
  D --> S[Stream rows with caps to result spool]
  S --> L[Audit + usage event + history]
```

## 1. Roles: one login role per workspace tier

**The `SET ROLE` trap.** If the gateway used one login role that is a member of every workspace's roles and switched with `SET LOCAL ROLE`, hostile SQL could issue `SET ROLE w_other_reader` and read another tenant. Blocking `SET` by string matching is not a sufficient control. Instead:

- Each workspace has **login roles per tier**: `w_<wid>_gold_login`, `w_<wid>_silver_login`, `w_<wid>_bronze_login`. Each is a member only of its own cumulative tier role (`gold` < `silver` < `bronze` by privileges).
- The gateway connects as the login role chosen by the caller's highest allowed layer permission. A hostile `SET ROLE` can only reach roles that login role is a member of, which are within the same workspace and tier.
- Credentials for login roles are generated at provisioning, stored in the secrets module, and used with SCRAM-SHA-256 (supported by Blood `pg`; MD5 is rejected **[V]**).
- Pools are keyed by `(workspace, tier)` using Blood's `pkg/pool` `KeyedPool` **[V]** with small caps and idle eviction, so many tenants do not mean many idle connections.
- Connections are never shared across keys. When returned to the pool: transaction ended, `DISCARD ALL` executed; a connection that errors during reset is discarded.

Residual risk: enumerating pooled-connection state is limited to a single workspace tier; accepted.

## 2. Execution rules (PostgreSQL side)

| Control | Setting |
|---|---|
| Protocol | **Extended query protocol only** with a single `Parse`; this makes multi-statement injection impossible at the protocol level (a Parse message carries one statement) **[R]** based on the PostgreSQL protocol; `simple_query` is never used for user SQL |
| Statement kind | Statement is wrapped as `DECLARE gw_cur NO SCROLL CURSOR FOR <user sql>`; PostgreSQL only accepts `SELECT`/`VALUES`/`WITH … SELECT` there, so DML/DDL fail structurally. `WITH … INSERT … RETURNING` data-modifying CTEs are rejected by the read-only transaction as well |
| Transaction | `BEGIN READ ONLY` (+ `SET LOCAL transaction_read_only = on` is implied); rolled back at the end, never committed |
| Timeouts | `SET LOCAL statement_timeout`, `lock_timeout = 2s`, `idle_in_transaction_session_timeout` from entitlement `query.max_seconds` and platform caps |
| Memory/temp | Role-level `work_mem`, `temp_file_limit`, `max_parallel_workers_per_gather` caps (values tuned in spike S10 **[A]**) |
| Visibility | `search_path` fixed to the workspace schemas (`bronze, silver, gold` mapping per tier); no `public` |
| Privileges | Login roles have `SELECT` only; `PUBLIC` has no `EXECUTE` on dangerous functions (`pg_read_file`, `lo_*`, `dblink*` are absent or ungranted); no untrusted languages, no `file_fdw`/`dblink`/`postgres_fdw` installed ([tenant-isolation](../06-warehouse/tenant-isolation.md)) |
| Row-level security | Not used for tenant separation; used for intra-workspace data policies compiled by the semantic layer |
| Cancellation | Backend pid recorded per query; a cancel call uses a short-lived platform connection calling `pg_cancel_backend(pid)` (the platform role is a member of `pg_signal_backend`, allowing cancel of non-superuser backends) **[A]**; native `CancelRequest` support in Blood `pg` is unverified |

## 3. Validator (pre-flight, advisory plus cost control)

Implemented in Blood as a tokenizer-level checker:

1. Reject empty input, input longer than the limit (default 100 KB), non-UTF-8, NUL bytes.
2. Reject a leading keyword other than `SELECT`, `WITH`, `VALUES`, `TABLE`, and reject `;` separated multiple statements and comments hiding keywords from other checks.
3. Deny-list tokens: `SET`, `RESET`, `DISCARD`, `COPY`, `LISTEN`, `NOTIFY`, `DO`, `CALL`, `PREPARE`, `EXECUTE`, `LOAD`, `SECURITY DEFINER`, `pg_sleep` over a threshold, and references to `pg_catalog`/`information_schema` other than allow-listed views.
4. Parameters: user parameters are bound values (`$1…`), never concatenated.
5. Cost pre-check: `EXPLAIN (FORMAT JSON)` on the login role in a rolled-back read-only transaction. Reject when estimated total cost or estimated rows exceed entitlement-based ceilings, or when the plan contains a nested-loop/cross join without a join condition over large inputs (Cartesian). The estimate can be wrong; the timeout and row caps remain the hard stops.
6. Report which relations the plan touches (for audit and for the lineage "used by query" edge).

A validator rejection returns an explicit, actionable error. A validator miss still hits layers in §2.

## 4. Results, exfiltration and limits

| Limit | Default **[R]** | Notes |
|---|---|---|
| Rows returned to UI | 10,000 | Server-side cursor `FETCH` loop stops at the cap and marks result `truncated` |
| Export rows | By entitlement `export.rows_max` and `data:export` permission | Exports are asynchronous jobs writing to the file store with audit |
| Result bytes | 50 MB | Counted as rows are received |
| Concurrency | Per workspace by entitlement; global per warehouse | Excess queued briefly then rejected with a clear message |
| Rate limit | Token bucket per user and per workspace (Blood `pkg/ratelimit` **[V]**) | |
| Pagination | The first fetch is spooled to a capped result file with a TTL (default 1 hour) so paging is consistent without keeping a transaction open | |
| Hidden exfiltration | Per-user daily row budget; audit of row counts; alerts on spikes; export permission is separate from query permission | |

## 5. Audit and metering

Every execution writes `query.execution(id, tenant, workspace, user, source, sql_hash, sql_text (policy-controlled retention), relations, status, rows, bytes, duration, error_class)` and a usage event (`query_seconds`). Sensitive literal values can be masked in stored text by policy. History is per user and visible to workspace admins according to permission.

## 6. AI, dashboards and semantic queries use the same gateway

The `source` field tells the audit trail the origin; permissions are those of the **end user**. A published dashboard runs semantic queries as the *viewer*, not as the dashboard's author, except where a dashboard is explicitly shared with a service-mode policy approved by an owner (Phase 4, with an audit marker).

## 7. Threats covered

| Threat | Control |
|---|---|
| Cross-tenant access | Per-workspace login roles, schema privileges, no shared-role switching |
| SQL injection | Parameters bound; single-statement protocol; read-only cursor; validator |
| Destructive SQL | Read-only transaction and `SELECT`-only privileges |
| Unauthorized schema | `search_path` plus privileges; catalog access constrained |
| Expensive joins / resource exhaustion | Cost pre-check, timeouts, temp file caps, concurrency and rate limits |
| Data exfiltration | Row/byte caps, export permission, audit and anomaly alerts |
| Frontend bypass | Nothing about security depends on the client |

Tests: [security tests](../20-testing/testing-strategy.md#security-tests) (a corpus of hostile SQL must all be harmless).
