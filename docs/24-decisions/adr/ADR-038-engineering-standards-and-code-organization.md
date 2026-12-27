# ADR-038: Engineering standards and code organization

| Field | Value |
|---|---|
| ID | ADR-038 |
| Status | Proposed |
| Date | 2026-12-27 |
| Part of | [Engineering standards](../../22-development-standards/engineering-standards.md) |
| Amends | [ADR-002](ADR-002-backend-modular-monolith.md), [ADR-003](ADR-003-minimal-api-and-clean-architecture.md), [ADR-004](ADR-004-frontend-feature-architecture.md) |

## Context

The platform spans a Blood backend, two React apps, migrations, jobs and provider integrations built over a long period by people and agents. Without enforceable structure, features collapse into large multi-purpose files with unclear ownership. The brief mandates strict single responsibility, domain-oriented modules, thin handlers, layered dependencies, SQL separation, typed errors and a definition of done.

## Problem

Choose a structure and a verification mechanism that fit Blood's verified package model (workspace manifest, per-package `package.blood`, capability grants, `snake_case`, no imports, effects and service layers) and that stay maintainable without over-fragmenting files.

## Options considered

1. **Technical-type layout** (global `services/`, `repositories/`): rejected, hides ownership and invites cross-domain coupling.
2. **Flat module files**: rejected, reproduces the large-file problem.
3. **Domain packages with internal layers, public facade contracts, and an architecture check tool** (chosen).
4. **One package per layer per module**: finer capability isolation but more manifests; used only where capability isolation is needed (provider adapters, domain purity).

## Decision

- Modular monolith with a domain-grouped package tree; each existing module is a package owning one DB schema and exposing only facade contract files.
- Inside a package: `domain / application / infrastructure / presentation / jobs` folders per feature slice, created only when real code exists; provider adapters and domain code are child packages so capability grants (`caps`) enforce isolation.
- Dependency layers L0–L9 with downward-only edges, events or inverted ports for upward interaction, and an explicit allow-list for same-layer edges.
- Blood naming and visibility conventions verified from Blood's style guide override the brief's illustrative kebab-case names.
- File-size guidelines are review thresholds with documented `size-exception` headers; they replace the earlier 800/50 hard limits.
- `tools/arch_check` enforces direction, cycles, forbidden names, size, orphans, SQL placement, migration hygiene and frontend boundaries in CI.
- Frontend: feature folders with `pages/components/hooks/services/schemas/types`, public `index.ts` boundaries, API calls only in services.
- A definition of done and review checklist are mandatory for every feature PR.

## Trade-offs

More files and folders than a flat layout; mitigated by creating layers on demand and by thresholds that discourage mechanical splitting. Package-per-provider adds manifests but gives capability isolation. Tooling cost for `arch_check`. Some verification depends on Blood behaviors not yet confirmed (package cycles, `caps: []` semantics, SQL helpers).

## Security implications

Capability-restricted packages limit what provider and domain code can reach (network, filesystem). Thin handlers centralize authorization and tenant context. Isolation tests are part of every tenant-scoped feature.

## Operational implications

CI gains `blood check`, `blood lint`, `blood test`, `arch_check` and frontend lint/type/test gates. Documentation changes ship with the feature. Dependency graph artifacts aid onboarding.

## Migration implications

`api/` and the frontend apps are largely empty today, so the structure applies from the first commit. Existing scaffolding in `/app` and `/platform` is reorganized into feature folders before new features are added. The [backend tree](../../13-backend/backend-architecture.md#folder-structure) and frontend trees are superseded by [backend](../../22-development-standards/backend-code-organization.md) and [frontend](../../22-development-standards/frontend-code-organization.md) organization docs.

## References

- [Engineering standards](../../22-development-standards/engineering-standards.md), [dependency rules](../../22-development-standards/module-dependency-rules.md), [database organization](../../22-development-standards/database-and-sql-organization.md), [errors](../../22-development-standards/error-handling-and-validation.md), [definition of done](../../22-development-standards/definition-of-done-and-review-checklist.md)
- Blood style guide and repository layout (source F9 in [sources](../../25-research/sources.md))
