# ADR-004: Feature-first React architecture; two separate frontend apps

| Field | Value |
|---|---|
| ID | ADR-004 |
| Title | Feature-first React architecture; two separate frontend apps |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

`/app` and `/platform` are scaffolds with React 19, TypeScript, Vite and oxlint [V]. Customer and operator audiences differ in risk and cadence.

## Decision

Feature-first folders with public `index.ts` boundaries; TanStack Query for server state; URL state for shareable views; typed API client; separate deployables and origins for app and platform; no cross-imports between them.

## Alternatives considered

Single app with role-gated admin routes (larger blast radius, admin code shipped to customers); micro-frontends (overkill); Next.js SSR (not required; adds Node runtime).

## Advantages

Clear ownership; smaller bundles; stronger admin isolation.

## Disadvantages

Some UI duplication between apps.

## Impact

- **Operational:** Two static deployments behind the proxy.
- **Security:** Origin separation, separate cookies and CSP for admin.
- **Scalability:** CDN-friendly static assets.

## Consequences

Shared UI package deferred until duplication justifies it.

## References

- [app architecture](../../14-frontend/app-architecture.md)
- [platform app](../../14-frontend/platform-app-architecture.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
