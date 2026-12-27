# Engineering Standards

Applies to `/api` (Blood), `/app`, `/platform`, database schemas/migrations/seeds/queries, background jobs, shared libraries, integrations, tests and infrastructure config. It refines [folder organization](folder-organization-and-ownership.md) and is enforced by the checks in [definition of done](definition-of-done-and-review-checklist.md) ([ADR-038](../24-decisions/adr/ADR-038-engineering-standards-and-code-organization.md)).

> Evidence: Blood conventions below were read from Blood's own `docs/style.md`, `AGENTS.md`, `workspace.blood` and `pkg/pg` layout **[V]** (source F9 in [sources](../25-research/sources.md)). Where the project brief's illustrative layout differs from verified Blood conventions, **Blood's conventions win** and the mapping is documented in [backend code organization](backend-code-organization.md#mapping-from-the-briefs-illustration).

## 1. Principles

1. **One responsibility per file.** A file is understandable without reading unrelated modules. Do not optimize for fewer files; do not split mechanically to hit a number.
2. **Domain-oriented, module-owned.** Code is grouped by business domain, never by global technical type (no global `services/` or `repositories/`).
3. **Explicit boundaries.** Each module has a public contract; everything else is private. Dependencies point downward through the [layer matrix](backend-code-organization.md#dependency-layers).
4. **Dependency inversion at the edges.** Application code depends on ports; adapters implement them; composition happens only in `bootstrap`.
5. **No dumping grounds.** `util`, `utils`, `helpers`, `common`, `misc`, `manager`, `base_service` and `data/process/handler` as names are rejected in review. Blood's own style guide independently forbids `util/`, `misc/`, `helpers/`, `common/` folders **[V]**.
6. **Configuration over constants.** No magic numbers; quotas and limits come from the [entitlement system](../26-saas-commercial/README.md); technical thresholds are named constants or `Options`/`Config` fields.
7. **Simplicity.** No abstraction without a second concrete use or a boundary reason (testing seam, provider variation, capability isolation). An extra file must buy cohesion.

## 2. File size and complexity (review guidelines, not hard limits)

| Metric | Guideline | Action |
|---|---|---|
| Typical source file | 100–250 lines | none |
| File > 300 lines | needs review | reviewer asks "which second responsibility is here?" |
| File > 500 lines | decomposition assessment | author documents why it stays, or splits |
| Function / method | prefer 20–40 lines | longer needs justification |
| Complex conditionals | extract into a named policy or function | e.g. `quota_enforcement_policy` |
| Long parameter lists | pass a validated input struct (`Params`/`Options`) | |
| Repeated logic | extract when reuse is real (rule of three or a business rule duplicated) | |

Never split a file only to satisfy a number. **Legitimate large files** are generated code, declarative tables (e.g. a feature registry declaration list, provider error-code mapping table), and long test tables. They carry a header marker:

```text
// size-exception: <reason>; owner: <module>; reviewed: <date>
```

`tools/arch_check` (see below) reports files > 300 lines as *advice*, > 500 lines as *failing unless a `size-exception` header exists*. Blood's linter has no formatting or size rules (`compiler/print/` owns formatting) **[V]**, so this check is ours. This **replaces** the earlier 800-line/50-line limits in MAINT-NFR-002 and the global rule defaults for this repository.

## 3. Naming

### Backend (Blood): verified conventions

| Item | Rule |
|---|---|
| Packages and folders | `snake_case`; a child package has its own `package.blood` |
| Source files | `snake_case.blood`; tests `*_tests.blood` (batch `tests`) |
| Types and enum variants | `UpperCamel`; functions and fields `snake_case`; constants `SCREAMING_SNAKE_CASE` |
| Service implementations | `Service.Live`, `.Memory`, `.None`, `.Test`, `.Stub` (not `FooServiceImpl`) |
| Errors | `Error` (package contract), `Owner.Error`, never `*Err` |
| Apps/tools | `kebab-case` directories and package names |
| Visibility | write `pub` on exports and `priv` on hidden items; never leave new helpers bare |
| No file-scope prefixes | no `em_`/`qe_` prefixes simulating scope; put operations on types |

File names state the **business responsibility** with a role suffix when it clarifies, e.g. `resolve_entitlement.blood` (use case), `quota_enforcement_policy.blood`, `email_template_repository.blood` (port) / `email_template_repository_live.blood` (PostgreSQL adapter), `postmark_provider.blood`, `subscription_renewal_job.blood`, `create_workspace_handler.blood`. The brief's dotted names (`email-provider.service`) are mapped to snake_case file names.

### Frontend (TypeScript)

Files `kebab-case.ts(x)` with an optional role suffix (`email-provider-form.tsx`, `use-email-providers.ts`, `email-provider.service.ts`, `email-provider.schema.ts`); exported symbols `PascalCase` for components/types, `camelCase` for functions/hooks (`use…`).

### Avoid

`common`, `helpers`, `utils`, `manager`, `base`, `data`, `process`, `handler` (alone), `misc`, `stuff`, `temp`. Allowed alternative: name the capability (`format_quota_units`, `email_address_normalizer`, `retry_backoff_policy`). A feature-local `utils/` folder is permitted in the frontend only if each file inside is named for its capability and holds ≤ ~100 lines; otherwise it is a smell.

## 4. Prohibited practices (review blockers)

- A whole module (or controllers + services + repositories + models + validators) in one file.
- A giant service owning several domains.
- SQL inside route handlers or UI code; business logic in UI pages.
- Copy-pasted business rules; a rule that must exist in SQL **and** application code needs a documented reason ([database organization](database-and-sql-organization.md)).
- Circular dependencies; files without a clear owner; global utility dumping files; hidden business logic in generic helpers.
- Magic numbers, hardcoded quotas/limits/prices/plan values.
- Returning success before asynchronous work succeeded; catching and ignoring errors; swallowing exceptions ([errors](error-handling-and-validation.md)).
- Over-abstraction; one-function-per-file without architectural reason.
- Unsupported or invented Blood syntax/capabilities. Anything not found in Blood docs/source is tagged **[U]** and validated by a spike before use.
- Adding a dependency without checking license, maintenance status, compatibility and security (record in the PR; Blood packages come from the pinned workspace).

## 5. Implementation workflow

1. Inspect the existing module structure and public contracts.
2. Identify the owning business domain/module.
3. Find reusable contracts and services (search before writing).
4. List files with one-line responsibilities (the **proposed file tree**, required for substantial features; see [examples](feature-file-tree-examples.md)).
5. Define dependencies and data flow; check them against the layer matrix.
6. Identify migrations and API contracts.
7. List test cases (unit, application, repository, contract, isolation, authorization, concurrency, recovery, e2e as relevant).
8. Implement in separated files; do not modify unrelated modules.
9. Review boundaries (`arch_check`).
10. Run available checks: for Blood `blood check`, `blood lint`, `blood test` (commands used by Blood's own workflow **[V]**; project-level formatting command to be confirmed in S8); frontend `oxlint`, TypeScript, Vitest/Playwright.
11. Update documentation and ADRs.

When touching an existing large file, first assess decomposition instead of appending unrelated logic.

## 6. Architecture check tool

A small repository tool (written in Blood, following Blood's own preference for Blood-language tooling **[V]**, or TypeScript for the frontend part) that fails CI on:

| Check | Source of truth |
|---|---|
| Package dependency direction and cycles | parses `package.blood` `Dep` edges; compares with the [layer matrix](backend-code-organization.md#dependency-layers) (Blood may already refuse cycles; unverified **[U]**) |
| Cross-module access to private paths | `internal/` packages are refused by Blood outside the owner **[V]**; plus our rule that only a module's contract files are importable |
| Domain purity | `domain` packages declare no capabilities (`caps: []`) and depend only on `shared` kernel packages **[A]** (semantics of an empty `caps` list to confirm in S8) |
| Forbidden names | `util/helpers/common/misc/manager` files or folders |
| File and function size | thresholds above; `size-exception` headers |
| Orphans | files not in any package; packages not in `workspace.blood`; docs not linked from README |
| SQL in forbidden places | SQL keywords in `presentation`/`handlers` files |
| Frontend boundaries | feature imports only via `index.ts`; no `app`↔`platform` imports; pages without fetch calls |
| Migrations | one concern per file, naming, no runtime code, forward-only |

Results are published as CI annotations; the tool is part of the finish gate ([definition of done](definition-of-done-and-review-checklist.md)).
