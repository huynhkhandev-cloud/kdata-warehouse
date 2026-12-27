# Frontend Code Organization (`/app` and `/platform`)

Replaces the folder trees in [app architecture](../14-frontend/app-architecture.md#folder-structure-appsrc) and [platform app architecture](../14-frontend/platform-app-architecture.md); stack decisions (React, TypeScript strict, Vite, TanStack Query/Router, oxlint, Vitest, Playwright) are unchanged. Applies the [engineering standards](engineering-standards.md) to both apps.

## Layout (feature-oriented, same for both apps)

```text
app/src/
├── main.tsx
├── app/                        # application shell only
│   ├── providers/              # query client, router, theme, auth, i18n providers (one file each)
│   ├── routes/                 # route table; lazy imports of feature route modules
│   └── layouts/                # auth-layout.tsx, workspace-shell.tsx
├── features/                   # one folder per business capability
│   ├── email-management/
│   │   ├── index.ts            # PUBLIC surface of the feature (routes, hooks other features may use)
│   │   ├── routes.tsx
│   │   ├── pages/              # thin route components: compose, no business logic
│   │   ├── components/         # feature components (provider-form, provider-health-badge, ...)
│   │   ├── hooks/              # use-email-providers.ts, use-test-connection.ts (TanStack Query wrappers)
│   │   ├── services/           # email-providers.service.ts (API calls only)
│   │   ├── schemas/            # email-provider.schema.ts (zod/valibot form + response schemas)
│   │   ├── types/              # view-model types
│   │   └── utils/              # capability-named pure functions, only if needed
│   ├── subscriptions/  usage-management/  data-sources/  pipelines/  warehouse/
│   ├── sql-workspace/  semantic/  dashboards/  ai/  catalog/  quality/  settings/  auth/  audit/
├── components/                 # cross-feature, business-agnostic only
│   ├── ui/                     # design-system primitives
│   ├── forms/                  # field wrappers, form layout
│   ├── feedback/               # toasts, empty/error states, skeletons
│   ├── navigation/
│   └── charts/                 # ChartAdapter, registry
├── lib/
│   ├── api/                    # fetch client, error mapping, csrf; generated API types
│   ├── query/                  # query-key factories
│   ├── permissions/            # <Can/> and permission checks
│   └── format/                 # number/date/currency/bytes (named by capability)
├── hooks/                      # truly generic hooks (use-debounce, use-reduced-motion)
├── styles/                     # tokens.css, typography.css, global.css
└── test/                       # setup, MSW handlers, fixtures
tests/                          # Playwright e2e + visual (outside src)
```

`/platform/src` uses the same shape with features such as `plans`, `features`, `quotas`, `usage`, `overrides`, `tenants`, `payments`, `email-ops`, `workers`, `audit`, `staff`, `system`.

## Rules

| Rule | Detail |
|---|---|
| Thin pages | A page composes feature components and hooks; it contains no fetching, no business calculations, no form schemas |
| API separated | Only `services/` files call the fetch client; components use hooks; hooks wrap services |
| Reusable schemas | One schema per form/response in `schemas/`, reused for validation, types and tests; UX validation only (backend validates authoritatively) |
| No duplicated calculations | Business formulas (quota percent, proration preview, units) come from the backend response or one feature-level function; never recomputed per component |
| Feature boundaries | Features import other features only through their `index.ts`; features never import from `app/`; `/app` and `/platform` never import each other (shared code goes to a workspace package only when truly shared, such as generated API types and the design-system) |
| State ownership | Server state: TanStack Query; URL state: router search params; form state: form library; client state: local to a feature, minimal. No global store containing server data |
| Component size | Typical 100–250 lines; > 300 review; one dialog, table or form per component; extract hooks (`use-…`) for state machines and polling |
| Reusable UI independence | `components/ui` knows nothing of features, API or permissions |
| Authorization in UI | Permission checks hide/disable for UX only; the backend decides |
| Generic abstractions | None unless used by ≥ 2 features and simpler than duplicating |
| Naming | kebab-case files, role suffixes (`.service.ts`, `.schema.ts`, `use-*.ts`), PascalCase components; no `utils.ts`/`helpers.ts` dumping files |

## Checks

`arch_check` frontend rules (eslint-plugin-boundaries or equivalent configured in oxlint/ESLint **[U]**: oxlint plugin coverage must be confirmed): feature isolation via `index.ts`, no `fetch` outside `services/`, no `app` ↔ `platform` imports, file size advice/fail thresholds, forbidden file names, and a test for each page's loading, empty and error state.
