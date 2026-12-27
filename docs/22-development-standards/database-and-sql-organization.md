# Database and SQL Organization

Operational schema design is in [operational database](../18-database/operational-database.md) and the [commercial schema](../26-saas-commercial/07-technical-design/database-schema.md). This page defines **where SQL lives and how it is written**. Blood has no verified SQL mapper or migration tool **[U]**; the ORM-free approach and the migration runner are validated in spike S5 ([Blood feasibility](../13-backend/blood-feasibility.md#spikes-gono-go-gates)). Blood ships a PostgreSQL wire-protocol client package (`pg`) whose package list includes transactions, pipeline and copy support **[V]**; a SQL helper package (`sql.Error` appears in Blood's own style guide) is **[U]** until inspected.

## Separation

| Concern | Location | Rule |
|---|---|---|
| Schema definitions and migrations | `api/migrations/<schema>/NNNN_<purpose>.sql` | forward-only; one concern each |
| Repository write queries | `<module>/<slice>/infrastructure/<aggregate>_queries.blood` (or `.sql` assets loaded at build **[U]**) | owned by the aggregate's repository |
| Read models / list queries | `<slice>/infrastructure/<name>_read_model.blood` | return purpose-built row types, never entities |
| Reporting queries | `<module>/reporting/` | read-only DB role, replica-safe |
| Warehouse transformations | tenant `models` (SQL) in the [transformation module](../05-data-platform/execution-and-transformation.md) | separate from operational migrations |
| Seed data | `api/seeds/<purpose>/` | environment-scoped; feature registry, system roles, system email templates; idempotent upserts |
| Test fixtures | `<module>/tests/fixtures/` | builders, never production seeds |

No file contains "all queries". A queries file belongs to **one aggregate or read model**; if it exceeds ~250 lines it is split by use case.

## Migration rules

1. **One purpose per migration** (`0042_add_email_delivery_attempt.sql`, not `0042_misc_changes.sql`). Unrelated schema changes ship in separate files.
2. Migrations contain DDL and necessary data backfills only; **no application runtime logic** and no calls to business code.
3. Forward-only with an expand/contract pattern; destructive steps are separate, later migrations.
4. Large backfills run as resumable batches via the maintenance queue, not inside a migration transaction.
5. Each migration declares the owning schema; a migration touching two schemas is rejected by `arch_check`.
6. Explicit constraints (PK, FK, UNIQUE, CHECK, NOT NULL) and named indexes; indexes justified by a documented query pattern; RLS or role grants defined next to the table.
7. Reviewed against [tenant isolation tests](../26-saas-commercial/08-testing/tenant-isolation-tests.md): every tenant table carries `workspace_id` (or documented tenant scope) with an index starting with it.

## Query rules

- **Parameterized only**; identifiers from validated allow-lists. No string concatenation of user input.
- **Tenant predicate is explicit and visible** in every tenant query (`WHERE workspace_id = $1 AND …`) and covered by an isolation test; an `arch_check` pattern flags tenant-table queries lacking the predicate **[R]**.
- Transactions wrap operations needing consistency; a use case obtains a unit of work from the `database` infrastructure client, repositories take the transaction handle.
- **No N+1:** list endpoints use joins or batched `ANY($1)` fetches; a repository method that loops queries needs a comment and a test with a query-count assertion.
- **Pagination required** on every collection (keyset by default); unbounded queries are blockers.
- **API never returns DB rows or entities directly**: response mappers produce public DTOs.

## Business rules in SQL vs application

Critical invariants are enforced where they cannot be bypassed (constraints, guarded updates), and **orchestrated** in application code; duplication is allowed only when documented in the owning module doc with the reason.

| Rule | SQL | Application | Why both |
|---|---|---|---|
| Bucket never over-consumed | guarded `UPDATE … WHERE consumed + reserved + n <= allowance` | use case maps result to outcome | atomicity needs SQL; error mapping needs application |
| Max owned workspaces | deferred trigger backstop | `SELECT … FOR UPDATE` count + typed error | trigger catches bugs; application gives friendly error |
| Idempotent usage event | UNIQUE key | pre-check for cheap replay | race safety vs. cheap path |

Any other duplicated rule is a review finding.
