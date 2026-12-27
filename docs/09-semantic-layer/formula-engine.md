# Formula Engine

A safe, deterministic expression language for calculated fields, derived metrics, dashboard filters and AI-generated formulas ([ADR-017](../24-decisions/adr/ADR-017-formula-engine.md)). **No raw SQL is accepted as a formula, and no formula can execute arbitrary code.** The engine compiles formulas to a typed AST and then to SQL expressions for a target dialect (PostgreSQL first). Expression evaluation in the browser (for previews of already-fetched data) uses the same AST with a separate evaluator, and parity is covered by shared test vectors.

## Why not accept SQL snippets

Blood has no PostgreSQL parser ([gaps](../13-backend/blood-feasibility.md#gaps), G6), so sanitizing SQL fragments would be unreliable. A small purpose-built language is parseable with a hand-written recursive-descent parser in Blood and gives type checking, safe identifier resolution and portability. **[R]**

## Language

| Element | Rules |
|---|---|
| Literals | numbers (`12`, `3.5`), strings (`'text'`), booleans, `null`, dates via `date('2026-01-31')` |
| References | `[Revenue]` metric/measure/column names resolved in scope; no schema-qualified or arbitrary table references |
| Operators | `+ - * /`, comparison, `AND OR NOT`, `IN`, `BETWEEN`, `IS NULL`; `/` compiles to a division-safe form (`NULLIF`) |
| Conditional | `IF(cond, a, b)`, `CASE` equivalent via nested `IF`/`SWITCH`, `COALESCE`, `NULLIF` |
| Math | `ABS, ROUND, FLOOR, CEIL, POWER, SQRT, LN, LOG, MIN2/MAX2` |
| Text | `CONCAT, UPPER, LOWER, TRIM, LEFT, RIGHT, SUBSTRING, LEN, CONTAINS` |
| Date | `YEAR, MONTH, QUARTER, DAY, DATE_TRUNC(unit, d), DATE_DIFF(unit, a, b), DATE_ADD(unit, n, d)` |
| Aggregates (metric context only) | `SUM, COUNT, COUNT_DISTINCT, AVG, MIN, MAX` over measures with optional `FILTER(cond)` |
| Time intelligence | `PREVIOUS_PERIOD(metric)`, `YOY(metric)`, `RUNNING_TOTAL(metric)` (compile to semantic query features, not raw window SQL) |
| Not supported | subqueries, DDL/DML, user-defined functions, loops, system functions, string-to-SQL execution, cross joins, any identifier not in the scope |

The function list is a registry (`name, arity, arg types, return type, per-dialect template`); adding a function is a code change with tests, never user-supplied.

## Pipeline

```mermaid
flowchart LR
  T[Text] --> L[Lexer] --> P[Parser to AST] --> R[Resolver: scope + permissions]
  R --> TY[Type checker] --> CG[Codegen: dialect SQL + bind params]
  CG --> S[Semantic query compiler]
```

1. **Parse** into an AST; errors carry line/column and a stable error code.
2. **Resolve** identifiers within the declaring model's scope. Unknown names are errors with "did you mean" suggestions drawn from allowed names only.
3. **Type check**: numeric/text/bool/date/timestamp/unknown; implicit casts only where defined (int→decimal); mixing aggregate and row-level expression is rejected unless wrapped properly.
4. **Dependency graph**: derived metrics reference other metrics; cycles are detected at save and publish time with the cycle path shown. Depth limit (default 10) and AST node limit (default 500) bound cost.
5. **Codegen**: literals are emitted as bind parameters, identifiers are quoted from resolved catalog objects, never from raw user text.
6. **Explain**: UI shows the AST as a readable tree and a plain-English rendering ("Net revenue = Gross revenue minus Refunds").

## Safety properties (tested)

| Property | Test |
|---|---|
| Injection impossible: any input string yields either a valid AST or a parse error | Fuzz and property tests; corpus of SQL injection strings |
| Output SQL contains only registry functions and resolved identifiers | Codegen assertions |
| Division by zero never raises | Compiled with `NULLIF`; test vectors |
| Deterministic | Same input + same catalog = same SQL |
| Bounded | Depth/size limits enforced; test with adversarial nesting |
| Permission aware | Resolver refuses columns the user may not read (column-level policy) |

## Preview and validation

The editor calls `POST /semantics/formulas/validate` (parse, resolve, type; returns AST, inferred type, dependencies, rendered explanation). A preview executes the compiled query with `LIMIT` through the gateway on the caller's permissions.

## AI interaction

AI produces formula **text**, which passes the same pipeline before it is shown; AI never writes SQL expressions directly into definitions ([ai-generation-workflows](../11-ai-platform/ai-generation-workflows.md)).

## Implementation note **[U]**

Decimal handling must rely on `pkg/decimal` for exact arithmetic where the engine evaluates constants; this package's maturity is unverified (spike S5 area). SQL-side numeric semantics are PostgreSQL's.
