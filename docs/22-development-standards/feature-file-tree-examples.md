# Feature File-Tree Examples

Worked examples of the "proposed file tree before coding" required by the [workflow](engineering-standards.md#5-implementation-workflow). Names follow Blood conventions (snake_case files, role suffixes); each line states one responsibility. Exact declaration syntax is confirmed during implementation (S8).

## Example 1: Create workspace (with Free plan and ownership limit)

Domain owner: `workspaces.creation`. Collaborates through contracts with `entitlements` and `billing`. Design: [Free plan](../26-saas-commercial/02-policies/free-plan-policy.md), [ownership limit](../26-saas-commercial/02-policies/workspace-ownership-limits.md).

```text
modules/workspaces/creation/
├── application/
│   ├── create_workspace_use_case.blood         # one transaction: lock user, count, insert, outbox
│   ├── create_workspace_command.blood          # validated input struct
│   ├── workspace_repository.blood              # port
│   ├── ownership_counter.blood                 # port: count owned (counting states) under lock
│   └── free_context_provisioner.blood          # port implemented by commercial contract
├── domain/
│   ├── workspace.blood                         # entity + status machine
│   ├── workspace_slug.blood                    # value object + validation
│   └── ownership_limit_policy.blood            # pure: limit vs count → decision
├── infrastructure/
│   ├── workspace_repository_live.blood         # SQL adapter
│   ├── workspace_queries.blood                 # queries for this aggregate only
│   └── ownership_counter_live.blood            # SELECT … FOR UPDATE + count
├── presentation/
│   ├── create_workspace_handler.blood          # thin: parse → use case → map
│   ├── create_workspace_request_validator.blood
│   ├── workspace_response_mapper.blood
│   └── workspace_routes.blood
└── creation_tests.blood                        # domain + application (in-memory ports)
tests/workspaces/                               # concurrency: 50 parallel creates; isolation; authorization
migrations/tenancy/0007_add_workspace_ownership_backstop_trigger.sql
```

Dependencies: `creation → entitlements contract (ProvisionFreeContext, ResolveUserLimit)` through an inverted port; `entitlements` never imports `workspaces`.

## Example 2: Send tenant email via Postmark

Owner: `email.delivery`; provider adapter in its own package. Design: [email architecture](../26-saas-commercial/04-email-management/email-architecture.md).

```text
modules/email/
├── email_service.blood                         # public facade: send(...)
├── domain/
│   ├── email_delivery.blood  delivery_outcome.blood  fallback_policy.blood
├── delivery/
│   ├── application/
│   │   ├── send_email_use_case.blood           # gate.reserve → persist → enqueue
│   │   ├── deliver_email_job_use_case.blood    # select route → provider.send → outcome → commit/release
│   │   └── delivery_repository.blood           # port
│   ├── infrastructure/ delivery_repository_live.blood  delivery_queries.blood
│   └── jobs/ deliver_email_consumer.blood      # queue consumer, thin
├── routing/
│   ├── application/ select_route_use_case.blood
│   └── domain/ routing_rule.blood  provider_health_policy.blood
└── providers/
    ├── port/ email_provider.blood  provider_error_class.blood   # package email.providers.port
    └── postmark/                                                # package email.providers.postmark (caps: Net)
        ├── package.blood
        ├── postmark_provider.blood             # implements port
        ├── postmark_request_builder.blood
        ├── postmark_response_parser.blood
        ├── postmark_error_classifier.blood     # table of error codes → classes
        └── postmark_provider_tests.blood       # runs shared contract suite
```

Provider code knows nothing of plans, quotas or workspaces' subscriptions.

## Example 3: Resolve entitlement

```text
modules/commercial/entitlements/
├── entitlement_gate.blood                      # public contract
├── resolution/
│   ├── application/ resolve_entitlement_use_case.blood  snapshot_repository.blood
│   ├── domain/ layer_merge_policy.blood  platform_cap_policy.blood  subscription_restriction_policy.blood
│   └── infrastructure/ snapshot_repository_live.blood  snapshot_cache_redis.blood
├── quotas/
│   ├── domain/ quota_enforcement_policy.blood  reset_schedule_policy.blood
│   ├── application/ reserve_quota_use_case.blood  commit_reservation_use_case.blood
│   └── infrastructure/ bucket_repository_live.blood  bucket_queries.blood
└── features/ feature_registry_sync_job.blood  feature_definition.blood
```

## Anti-example (rejected in review)

`modules/email/email.blood` (1,800 lines: routes, SQL, Postmark client, template rendering, quota checks) and `shared/helpers.blood` (retry, date, string, quota formatting). Reason: multiple domains and layers in one file, a dumping ground, provider code mixed with subscription logic.
