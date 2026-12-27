# ADR-033: AI template generation and AI provider abstraction

| Field | Value |
|---|---|
| ID | ADR-033 |
| Status | Proposed |
| Date | 2026-12-27 |
| Part of | [SaaS commercial and entitlement system](../../26-saas-commercial/README.md) |

## Context

Tenants want natural-language template creation; platform pays for AI and must meter it per workspace without exposing credentials.

## Problem

Integrate AI into email without coupling the email module to a vendor or letting AI output become an attack vector.

## Options considered

(1) Call a vendor SDK inside the email module. (2) Use the platform `ai` module's provider abstraction with structured outputs, validators, quotas and usage records. (3) Tenant-supplied AI keys now (premature).

## Decision

Option 2: schema-constrained generation, variable allow-list, HTML sanitizer, draft-only results, entitlement gate for requests and tokens (shared bucket optional), `AIUsageRecord` with provider/model/tokens/cost, manual editing independent of AI entitlement; tenant AI providers later through the same abstraction.

## Trade-offs

Cost and quality depend on the provider choice (unresolved); one repair round adds latency.

## Security implications

Prompts contain no tenant data values; output untrusted; platform credentials never exposed.

## Operational implications

AI cost dashboards; circuit breakers; evaluation set.

## Migration implications

Extends the AI workflow family; requires `ai_model_price` seed.

## References

- [AI templates](../../26-saas-commercial/04-email-management/ai-template-generation.md)
- [AI architecture](../../11-ai-platform/ai-architecture.md)

Evidence tags: [V] verified, [R] recommendation, [A] assumption, [U] unresolved ([legend](../../README.md)).
