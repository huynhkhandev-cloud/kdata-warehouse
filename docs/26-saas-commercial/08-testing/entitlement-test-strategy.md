# Entitlement Test Strategy

## Layers

| Level | Targets |
|---|---|
| Unit | Resolver merge rules per kind/precedence; decision outcomes; plan-version validation; state machines (subscription, reservation, delivery); proration math; ownership counting policy |
| Property-based | Resolver: result independent of source ordering where specified; `consumed + reserved ≤ allowance` always; applying events in any order converges for the delivery reducer |
| Persistence integration (real PostgreSQL) | Guarded updates, advisory-lock counting, partial unique indexes, immutability triggers, RLS, partition handling |
| API/contract | Structured denial bodies and status codes for all seven outcomes; permission matrix per endpoint |
| Registry/CI checks | Every bucket/rate dimension has metering policy; plan seeds reference known dimensions; `gate.*` call sites ⊂ registry |
| End-to-end | Signup → Free workspace → hit limits → upgrade via fake SePay → limits lifted |
| Migration | Pinned subscriptions unaffected by publish; migration dry-run equals execution outcome |

## Key scenarios

1. Resolution precedence: plan < add-on(sum) < contract < grant < override; `deny` wins; platform cap clamps; suspended state restricts paid dimensions; expired resolves to Free.
2. Revocation immediacy: after override `deny`, the next write call is refused without waiting for cache TTL.
3. Independent features: exhaust `email.send:monthly_accepted` → AI generation, dashboards, pipelines, manual template editing all still `allowed`.
4. Over-limit after downgrade: reads allowed, mutations blocked, nothing deleted.
5. New feature without enforcement code: add a declared dummy feature `test.widget` with a bucket; plan seed gives 3 units; fourth call denied — no changes in gate/UI code (acceptance #24).

## Acceptance criteria traceability

| # | Criterion | Primary tests |
|---|---|---|
| 1 | New workspace auto-receives Free | E2E + persistence test: subscription, snapshot, buckets exist in the creation transaction; crash-injection before commit leaves nothing |
| 2 | Max 3 owned workspaces by default | [Concurrency](quota-concurrency-tests.md#ownership-limit-race) with 10 parallel creations → exactly 3 succeed |
| 3 | Membership doesn't consume ownership | Invite user to 5 workspaces; creation still allowed up to 3 owned |
| 4 | Workspace A uses Postmark independent of B | [Provider contract + isolation](tenant-isolation-tests.md): A and B connections, send routes to own provider |
| 5 | B uses Cloudflare independent of A | same |
| 6 | Custom SMTP when plan allows | Entitlement test: denied on Starter (`feature_not_entitled`), allowed on Professional; SMTP contract test against test SMTP server |
| 7 | No cross-workspace credential/template access | [Tenant isolation matrix](tenant-isolation-tests.md) |
| 8 | Manual template create/edit | API + UI e2e; also with AI quota 0 |
| 9 | AI generation with entitlement | Fake AI provider contract test; denial without entitlement |
| 10 | AI metered to correct workspace | Usage event workspace/user attribution assertions with two workspaces generating concurrently |
| 11 | Email metering per policy | Accept → commit; definitive reject → release; uncertain → resolve; fallback uses one unit ([contract tests](email-provider-contract-tests.md)) |
| 12 | Email exhaustion blocks only email consumption | Scenario 3 |
| 13 | Other features operational | Scenario 3 |
| 14 | AI exhaustion keeps manual editing | Exhaust AI buckets → manual endpoints 2xx, AI endpoints 402 |
| 15 | Concurrent quota correctness | [Quota concurrency tests](quota-concurrency-tests.md) |
| 16 | No double count on retries | Replay each consumer; duplicate keys; reconciliation equality |
| 17 | Admins publish plan versions | Platform API + audit assertions; four-eyes |
| 18 | Edits don't silently change subscriptions | Publish v2; existing workspace snapshot unchanged |
| 19 | Upgrade/downgrade policies | Proration math tests; scheduled downgrade; over-limit handling |
| 20 | SePay events verified, idempotent | [Billing tests](billing-reconciliation-tests.md) |
| 21 | Recovery after restart | Kill/restart injection for each scenario in [failure recovery](../07-technical-design/failure-recovery.md) |
| 22 | Admin changes auditable | For every platform mutation endpoint: audit row exists with actor/reason/diff |
| 23 | Tenant config isolation | [Isolation tests](tenant-isolation-tests.md) |
| 24 | New feature w/o duplicating enforcement | Scenario 5 |

Each criterion maps to a named automated test; a release gate requires all 24 green plus the 72 h soak ([testing strategy](../../20-testing/testing-strategy.md)).
