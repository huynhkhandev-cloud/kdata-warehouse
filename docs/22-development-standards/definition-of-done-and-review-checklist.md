# Definition of Done and Review Checklist

Part of the [engineering standards](engineering-standards.md). Both lists are required in every PR description for non-trivial changes; a PR template in `.github/` carries them **[R]**.

## Definition of done (feature)

| # | Criterion | Evidence |
|---|---|---|
| 1 | Belongs to an appropriate business module | module named in PR; no files in global dumping folders |
| 2 | Each file has one clear responsibility | file tree with one-line responsibilities ([examples](feature-file-tree-examples.md)) |
| 3 | Business logic separated from infrastructure and presentation | layer rules pass in `arch_check` |
| 4 | Public contracts explicit | module facade files updated; contract docs/API schema updated |
| 5 | Validation and error handling implemented | boundary validators, typed errors, mapping tests ([errors](error-handling-and-validation.md)) |
| 6 | Authorization and tenant isolation enforced | authorization and isolation tests listed and green |
| 7 | DB changes via migrations | one-purpose migrations, constraints, indexes, rollback plan |
| 8 | Relevant tests implemented | matrix below; regression test for bug fixes |
| 9 | No unrelated module modified | diff scoped; reviewer checks |
| 10 | Documentation updated | module doc, API contract, ADR if a decision changed |
| 11 | Formatting, lint, static analysis, tests pass | Blood: `blood check`, `blood lint`, `blood test`; frontend: oxlint, `tsc`, Vitest, Playwright for flows **[V for Blood commands; project formatter to confirm in S8]** |
| 12 | No new circular dependencies or orphan files | `arch_check` green |

"It compiles" is never completion evidence.

## Required test matrix

| Layer | Required when |
|---|---|
| Unit (domain rules) | any business rule/policy/state machine |
| Application service (with in-memory ports) | any use case |
| Repository integration (real PostgreSQL) | any new/changed query |
| API contract | any endpoint |
| Provider adapter contract | any provider integration ([email contract tests](../26-saas-commercial/08-testing/email-provider-contract-tests.md)) |
| Tenant isolation | any tenant-scoped data ([isolation tests](../26-saas-commercial/08-testing/tenant-isolation-tests.md)) |
| Authorization | any protected action (allow, deny, cross-tenant) |
| Quota concurrency | any metered operation ([concurrency tests](../26-saas-commercial/08-testing/quota-concurrency-tests.md)) |
| Background job recovery | any job (crash/retry/duplicate) |
| E2E | critical user workflows only |

Tests assert behavior, not implementation details; titles are sentences (Blood style **[V]**).

## Final review checklist

- [ ] Does every file have one clear primary responsibility?
- [ ] Are business domains isolated (no cross-module table access)?
- [ ] Are route handlers thin (one use case call, ≤ ~25 lines)?
- [ ] Are services cohesive and repositories persistence-only?
- [ ] Are external integrations behind adapters; are SDK/provider types absent from domain and application?
- [ ] Do dependencies flow downward; any new same-layer edge justified in the allow-list?
- [ ] Any circular dependency?
- [ ] Any duplicated business rule (SQL vs application only when documented)?
- [ ] Any file > 300 lines or function > 40 lines without justification; any `size-exception` valid?
- [ ] Any unnecessary abstraction or one-function file?
- [ ] Errors typed, mapped centrally, none swallowed; async success never reported early?
- [ ] No hardcoded quotas, prices, limits or magic numbers?
- [ ] Tests cover the important business rules and failure paths?
- [ ] Tenant isolation enforced and tested?
- [ ] Can another developer understand the module without reading the whole codebase?

If any answer reveals an architectural problem, refactor before declaring completion.
