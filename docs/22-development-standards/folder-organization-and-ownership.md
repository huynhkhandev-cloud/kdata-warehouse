# Folder Organization and Ownership

Purpose: keep three codebases and the docs tree coherent, with no orphan files and no generic dumping folders.

## Repository map

Code organization inside each area: [backend](backend-code-organization.md), [frontend](frontend-code-organization.md), [database](database-and-sql-organization.md), [errors](error-handling-and-validation.md), [definition of done](definition-of-done-and-review-checklist.md), [file-tree examples](feature-file-tree-examples.md).

```text
kdata-warehouse/
├── api/        Blood backend            (owner: Backend)
├── app/        Customer web app         (owner: Frontend)
├── platform/   Platform admin web app   (owner: Frontend/Platform)
└── docs/       Architecture and decisions (owner: Architecture; every PR touching behavior updates docs)
```

Each top-level area has one owner team; modules inside `api/modules/*` and features inside `app/src/features/*` have named code owners listed in a `CODEOWNERS` file at implementation start **[R]**.

## Docs tree ownership

| Folder | Content | Owner |
|---|---|---|
| `00-product` … `02-business-analysis` | Product, discovery, requirements | Product/Architecture |
| `03` – `06` | SaaS foundation, system, data platform, warehouse | Architecture + Data platform |
| `07` – `12` | Workspace, metadata, semantic, BI, AI, identity | Respective module owners |
| `13` – `15` | Backend, frontend, platform admin | Backend / Frontend |
| `16` – `19` | Integrations, messaging, database, security | Backend / Security |
| `20` – `23` | Testing, DevOps, standards, roadmap | Engineering management |
| `24-decisions` | ADRs (immutable once accepted; superseded by new ADR) | Architecture |
| `25-research` | Source register | Architecture |
| `development.md` | Setup and run instructions (kept separate from README) | Engineering |

## No-orphan-file policy

1. **Every file has a home and a referrer.** Docs: reachable from `docs/README.md` via links; code: belongs to exactly one package/feature.
2. **No dumping folders**: names like `misc`, `common`, `utils`, `helpers`, `stuff`, `temp`, `old` are rejected in review. Shared code goes in `shared/<capability>` (backend) or `lib/<capability>` / `components/ui` (frontend) with a clear name.
3. **No placeholder files**: a file without real content is not committed.
4. **No generated or vendored artifacts** committed without a stated reason; build outputs ignored.
5. **Dead code removal**: a CI check lists unreferenced modules/files; exceptions require a comment with an owner and expiry.
6. **Docs link check** runs in CI: broken links, missing anchors, and unreferenced docs fail the build.
7. **ADR numbering** is sequential and permanent; status changes by editing the status line and adding "superseded by".

## Naming

> Detailed, Blood-verified conventions and prohibited names: [engineering standards](engineering-standards.md#3-naming).

Backend packages `snake_case`; Blood types PascalCase per language convention (verify in compiler docs during S8); frontend components PascalCase, hooks `useX`, CSS kebab-case; docs file names kebab-case; ADR files `ADR-NNN-title.md`; migrations `NNNN_description.sql`; environment variables `UPPER_SNAKE`.

## Boundaries enforced by tooling

> Rules and the `arch_check` tool are specified in [engineering standards](engineering-standards.md#6-architecture-check-tool) and [module dependency rules](module-dependency-rules.md).

| Rule | Enforcement |
|---|---|
| Module A may not use module B's internals | Blood package capability grants **[V]** + CI import-graph lint |
| Domain layer has no infrastructure dependencies | Lint on package deps |
| `/app` and `/platform` do not import each other | TS path rules + lint |
| Features import siblings only through `index.ts` | ESLint/oxlint boundary rule |
| No secrets in repo | Secret scanning pre-commit and CI |
| DAT-specific names/values (e.g., storage account names, example passwords) | Deny-list grep in CI ([DAT-specific components](../01-discovery/dat-specific-components.md)) |

## Documentation conventions

README: overview/architecture only; run/setup instructions in `docs/development.md`. Evidence tags **[V]/[R]/[A]/[U]** are used for non-obvious claims; every external fact cites an entry in [sources](../25-research/sources.md). Mermaid diagrams for flows and structure; one concept per document; split above ~600 lines.

## Change process

Architecture-affecting change → ADR (or amendment) → implementation PR links the ADR → docs updated in the same PR. Requirement changes update the [catalog](../02-business-analysis/requirements-catalog.md) with stable IDs (never reused).
