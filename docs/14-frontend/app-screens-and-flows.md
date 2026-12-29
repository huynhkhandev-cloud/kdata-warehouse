# `/app` Screens and Flows (current build)

> Status: **temporary customer UI**, built on `develop` to exercise the backend end to end and to be redesigned later. Read from `app/src` (routes in `app/src/app/app.tsx`). Architecture target: [app-architecture](app-architecture.md). Backend routes: [api-reference](../13-backend/api-reference.md).

## Routes

| Path | Screen | Access |
|---|---|---|
| `/` | Landing page (separate feature, owned by the landing work) | public |
| `/login` | Sign in | guests only; signed-in users are sent to `/workspaces` |
| `/signup` | Create an account | guests only |
| `/workspaces` | Workspace list and creation | signed-in |
| `/workspaces/:workspaceId` | One workspace: datasets, metrics, dashboards, members, usage | signed-in |
| anything else | redirect to `/` | |

A signed-out visit to a signed-in route goes to `/login`.

## Screens and the API calls behind them

| Screen | What the user does | Calls |
|---|---|---|
| Sign up | email, display name, password (at least 12 characters) | `POST /v1/auth/register`, then sign in |
| Sign in | email and password; the token is kept in the session store | `POST /v1/auth/login`, `GET /v1/me` |
| Sign out | ends the session and clears the token | `POST /v1/auth/logout` |
| Workspace list | list, create (name, slug) | `GET /v1/workspaces`, `POST /v1/workspaces` |
| Workspace page | header with name, status and the caller's role; five tabs: datasets, metrics, dashboards, members, usage | `GET /v1/workspaces/{id}`, `GET /v1/workspaces/{id}/usage` |
| Datasets | create a dataset with typed columns, list, open a detail panel, add rows | `.../datasets` |
| Metrics | define count, sum, min, max or avg over a dataset, list with live values | `.../metrics` |
| Dashboards | name a dashboard and pick metrics, list | `.../dashboards` |
| Members | list members and roles | `.../members` |

## Structure of the code

| Folder | Purpose |
|---|---|
| `lib/api` | `client.ts` (fetch wrapper that adds the bearer token and turns `{code,message}` errors into typed errors) and `session.ts` (token storage) |
| `lib/query/keys.ts` | one place for query keys |
| `lib/i18n` | `en.ts`, `vi.ts`, `index.ts`; every visible string comes from here |
| `app/providers` | theme provider (light and dark) and session provider |
| `components/ui`, `components/layouts` | shared controls, app shell, language and theme switch |
| `features/<name>` | `components`, `pages`, `services` (API calls), `schemas` (validation) for auth, workspaces, datasets, metrics, dashboards |
| `styles/dashboard.css` | styles of the dashboard screens |

## Behaviour rules

- All text is translatable; English and Vietnamese exist.
- Light and dark themes both work; the theme applies to the signed-in screens.
- Forms validate before sending; a server error code is shown as a readable message, never raw JSON.
- The role from the workspace response decides which controls are enabled; the backend remains the real check.
- Layout is responsive; no horizontal overflow was found at 375 px.

## Verified and not verified

Verified in the built-in browser against the real backend: sign up, sign in, create a workspace, create a dataset `orders` with columns `region` (text) and `amount` (integer), add two rows, define metric sum(amount) = 350, dashboard "Overview" shows 350; light theme; 375 px width. `vite build` passes and the linter reports no errors.

Not verified: English language run-through, CSV upload screen, widths 320, 768 and 1440, delete flows. Known issue: `tsc -b` reports two errors in the landing feature files (see [technical debt](../01-discovery/technical-debt.md#debt-in-this-repository)).

## Not in this build

Pipelines, data sources, email, AI drafts, billing and plans, audit view, workspace settings (rename, delete, transfer), password change and session list, and the `/platform` console. All have backend routes.
