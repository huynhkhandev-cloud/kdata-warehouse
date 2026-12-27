# Customer Application (`/app`)

React 19 + TypeScript + Vite (existing scaffold, verified) for tenant users: data engineers, analysts, workspace admins ([ADR-004](../24-decisions/adr/ADR-004-frontend-feature-architecture.md)). No source is changed by this documentation.

## Principles

- **Feature-first organization** (one folder per business capability), shared UI kit below features, no feature imports another feature's internals; cross-feature use goes through each feature's public `index.ts`.
- **Server state** via TanStack Query; **client/UI state** local or Zustand; **URL state** for filters, tabs, selected workspace/dataset; forms via React Hook Form + schema validation (Zod) generated from/aligned with API contracts.
- **Typed API client** generated from the OpenAPI spec when available (**[U]**, see [backend](../13-backend/backend-architecture.md)); otherwise hand-written typed wrappers with runtime validation of responses.
- **Never** holds database credentials or builds SQL for semantic widgets; permission checks in UI are hints only, the API enforces.
- Accessibility (WCAG 2.2 AA target), i18n-ready (English first, Vietnamese second **[A]**), keyboard-first editors.
- Design direction: follows the existing Ktask/Kworks design language skill if the product owner confirms; otherwise a distinct data-tool identity is chosen during UX discovery **[U]**.

## Route map

| Area | Routes |
|---|---|
| Auth | `/login`, `/auth/callback`, `/signup`, `/invite/:token` |
| Workspace shell | `/w/:workspace/...` |
| Home | overview, recent, onboarding checklist |
| Connections | `/connections`, `/connections/:id` |
| Pipelines | `/pipelines`, `/pipelines/:id`, `/runs/:id` |
| Warehouse explorer | `/data`, `/data/:layer/:dataset` |
| SQL workspace | `/sql`, `/sql/saved/:id` |
| Semantic layer | `/semantic/models`, `/semantic/metrics` |
| Dashboards | `/dashboards`, `/dashboards/:id`, `/dashboards/:id/edit` |
| AI assistant | panel available everywhere + `/ai` history |
| Catalog and lineage | `/catalog`, `/lineage/:entity` |
| Quality | `/quality` |
| Settings | members, roles, API tokens, secrets (names only), usage, billing, audit log |

## Folder structure (`app/src`)

> **Superseded by [frontend code organization](../22-development-standards/frontend-code-organization.md)** ([ADR-038](../24-decisions/adr/ADR-038-engineering-standards-and-code-organization.md)): feature folders with `pages/components/hooks/services/schemas/types`, public `index.ts` boundaries, no fetching outside `services/`.

Policy: no file lives outside these folders without an entry in [folder organization](../22-development-standards/folder-organization-and-ownership.md); `utils.ts`/`helpers.ts` dumping files are banned.

## Key behaviors

| Concern | Decision |
|---|---|
| Auth | Cookie session; CSRF header from a bootstrap endpoint; 401 → redirect to login with return path |
| Errors | Boundary per route and per widget; API problem codes → localized messages; request id shown for support |
| Performance | Route-level code splitting; heavy libs (editor, charts, graph) dynamically imported; bundle budget app page < 300 kB gz JS |
| Realtime | SSE for run status and query progress; polling fallback |
| Large data | Virtualized tables; server paging; no unbounded in-memory arrays |
| Testing | Vitest + Testing Library for logic/components; Playwright for critical flows; visual snapshots for dashboard widgets at 320/768/1024/1440 ([testing](../20-testing/testing-strategy.md)) |
| Lint | oxlint (already scaffolded) + TypeScript strict |
