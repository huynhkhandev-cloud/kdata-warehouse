# Prompt 06 - Frontend: connect-a-source wizard (`/app`). Needs prompt 02 API (mock until ready).

Read `00-shared-context.md`, `source-catalog.md`, and `app/src/features/` conventions (feature folders: pages/components/hooks/services/schemas/types, API calls only in services, TanStack Query, react-hook-form + zod, react-i18next VI+EN in `app/src/lib/i18n/vi.ts` and `en.ts`). Use the Ktask glass design language (`/ktask-design` skill) already used by the dashboard shell, Be Vietnam Pro, one accent, light and dark, reduced-motion respected, 320/768/1024/1440 without horizontal overflow. No new UI libraries without checking `app/package.json` first.

Deliver at `/app/sources` (add to the shell nav and command palette):
1. Source list with status chips (connected, needs attention, disabled), last import, row counts, empty state with CTA.
2. Wizard: pick connector from a visual catalog (PostgreSQL, Google Sheets, Firebase, Google Ads, Meta Ads, TikTok Ads, CSV) -> connect (OAuth button opening the consent flow and returning to the wizard; Firebase JSON drop zone; PostgreSQL form with Test connection and connection-string paste) -> pick objects from the discovered tree -> preview 50 rows -> name and schedule -> done. Plain-language errors, never raw keys shown after sealing, secret fields as "set".
3. Needs-attention banner with a one-click Reconnect.
4. Tests (vitest) for the wizard steps with mocked services; tsc, oxlint, prettier clean. Check it in a real browser at the four widths and both themes and say what you did not check.
