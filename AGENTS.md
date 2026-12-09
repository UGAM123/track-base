# AGENTS.md

TrackBase is a personal tracking platform built from independently owned tracker modules. Two modules
ship today: the **DSA Learning Tracker** (fundamentals) and the **Advanced DSA Tracker** (advanced
algorithms). The core shell is tracker-agnostic; future trackers register through the module registry
instead of modifying the shell.

This file is the fast orientation map for coding agents. Prefer it over scanning the whole repository,
then open only the files relevant to the task.

## Quick facts

- Package manager: **pnpm 10** through Corepack. Run `corepack pnpm ...`; `pnpm` is not on PATH.
- Runtime: **Node 22.12+**
- Stack: React 19, TypeScript 6 strict, Vite 8, Tailwind CSS 4, Material UI 9, React Router 7,
  Zustand 5, Supabase JS 2, Vitest 5 + React Testing Library.
- Recharts powers the DSA analytics page.
- App entry: `src/App.tsx` → `src/app/router.tsx`.
- Path alias: `@/` → `src/`.
- TypeScript enforces `strict`, `noUnusedLocals`, `noUnusedParameters`, and
  `verbatimModuleSyntax` (use `import type` for type-only imports).

## Commands

```bash
corepack pnpm dev           # Vite dev server, http://localhost:5173
corepack pnpm build         # tsc -b + production build
corepack pnpm typecheck     # TypeScript project references
corepack pnpm lint          # ESLint
corepack pnpm lint:fix
corepack pnpm format        # Prettier write
corepack pnpm format:check
corepack pnpm test          # Vitest once
corepack pnpm test:watch
corepack pnpm test:coverage
```

Run `format:check`, `lint`, `typecheck`, `test`, and `build` before declaring work complete.

## Project map

```text
src/
├── app/                       # Core shell: router, layouts, providers, pages, theme, guards
│   ├── config/                # Primary navigation
│   ├── layouts/               # App shell (sidebar/topbar) and auth layout
│   ├── pages/                 # Dashboard, trackers, settings, setup, auth pages
│   ├── providers/             # AppProviders, AuthProvider, SessionProvider
│   ├── routes/                # ProtectedRoute, PublicOnlyRoute
│   ├── theme/                 # MUI theme, tokens, theme mode store
│   └── router.tsx             # Composes core pages + tracker module routes
├── components/                # Shared presentation only
│   ├── feedback/              # Toast store + viewport
│   ├── layout/                # PageHeader
│   ├── trackers/              # Generic tracker icons/cards
│   └── ui/                    # Cards, DataTable, dialogs, fields, progress, states
├── features/
│   ├── account/               # Shared profile + preferences domain
│   ├── auth/                  # Supabase auth store and forms
│   ├── trackers/              # Tracker catalog/registrations + module registry
│   ├── dsa/                   # DSA Learning module (all fundamentals logic lives here)
│   └── advanced-dsa/          # Advanced DSA module (independent tables, logic, routes)
├── lib/                       # env, error normalization, formatting helpers
├── services/supabase/         # Supabase client + handwritten typed schema
└── test/                      # Vitest setup
supabase/
├── functions/leetcode-proxy/  # Deno Edge Function: public LeetCode reads
├── migrations/                # Apply in filename order
├── config.toml                # Edge Function config (JWT verification on)
└── README.md                  # Database application notes
```

## Architecture boundaries

- **Core platform** (`src/app`, `src/components`) must not import tracker APIs/tables or contain
  tracker-specific business rules.
- **Tracker modules** own their pages, components, API calls, Zustand store, types, and pure logic.
  Each exports one `TrackerModuleDefinition` and is registered in
  `src/features/trackers/registry.ts`. The advanced module is fully independent of `features/dsa` and
  must not import its business logic or tables.
- **Composition root** is `src/features/trackers/registry.ts`. It is the only place the core learns
  which tracker modules exist.
- **Shared services** (`src/services`, `src/lib`, `features/auth`, `features/account`,
  `features/trackers`) provide Supabase access, auth, account data, the tracker catalog, and
  utilities.
- Do not duplicate Supabase query logic in pages/components. Put queries/mappers in a feature
  `api.ts`; put orchestration in the feature store.

## Routing

`src/app/router.tsx` maps every registered tracker module to `<module.route>/*`. The DSA module
therefore owns its descendant routes inside `DsaTrackerLayout`:

| Route                                        | Page                         |
| -------------------------------------------- | ---------------------------- |
| `/trackers/dsa-learning`                     | Overview dashboard           |
| `/trackers/dsa-learning/roadmap`             | Phase/topic/problem roadmap  |
| `/trackers/dsa-learning/problems`            | Searchable problem table     |
| `/trackers/dsa-learning/problems/:problemId` | Problem detail               |
| `/trackers/dsa-learning/revisions`           | Revision manager             |
| `/trackers/dsa-learning/analytics`           | Recharts analytics           |
| `/trackers/dsa-learning/settings`            | Tracker + integration config |

Route constants live in `src/features/dsa/constants.ts` (`DSA_ROUTES`, `DSA_NAV_ITEMS`). Unknown
DSA child routes redirect to the overview.

The advanced module owns its descendants inside `AdvancedDsaTrackerLayout`:

| Route                                        | Page                       |
| -------------------------------------------- | -------------------------- |
| `/trackers/advanced-dsa`                     | Overview dashboard         |
| `/trackers/advanced-dsa/roadmap`             | Phase/category roadmap     |
| `/trackers/advanced-dsa/problems`            | Searchable problem table   |
| `/trackers/advanced-dsa/problems/:problemId` | Problem detail             |
| `/trackers/advanced-dsa/revisions`           | Revision manager           |
| `/trackers/advanced-dsa/progress`            | Progress analytics         |
| `/trackers/advanced-dsa/settings`            | Intervals + provider panel |

Route constants live in `src/features/advanced-dsa/constants.ts` (`ADVANCED_ROUTES`,
`ADVANCED_NAV_ITEMS`). Unknown advanced child routes redirect to the overview.

## DSA module

Key files:

| Path                                                        | Responsibility                                        |
| ----------------------------------------------------------- | ----------------------------------------------------- |
| `src/features/dsa/module.ts`                                | Module registration contract                          |
| `src/features/dsa/constants.ts`                             | Routes, labels, status/difficulty/outcome options     |
| `src/features/dsa/types.ts`                                 | Entity/domain types                                   |
| `src/features/dsa/api.ts`                                   | Supabase queries + row→domain mappers                 |
| `src/features/dsa/store.ts`                                 | Roadmap/snapshot state, attempts, revisions, settings |
| `src/features/dsa/lib/progress.ts`                          | Pure totals, grouping, views, activity calculations   |
| `src/features/dsa/lib/analytics.ts`                         | Pure attempt/revision/timeline/streak/weak-topic math |
| `src/features/dsa/components/DsaAnalyticsCharts.tsx`        | Recharts chart components                             |
| `src/features/dsa/integrations/`                            | Provider-agnostic public submission import            |
| `src/features/dsa/integrations/providers/leetcode.ts`       | Public LeetCode profile/submission adapter            |
| `src/features/dsa/integrations/providers/leetcode-proxy.ts` | Edge Function client + error mapping                  |
| `supabase/functions/leetcode-proxy/index.ts`                | Deno proxy for public LeetCode GraphQL reads          |
| `src/features/dsa/lib/roadmap.ts`                           | Pure roadmap search/filter/platform/count helpers     |
| `src/features/dsa/lib/revision-schedule.ts`                 | Pure interval validation + scheduling                 |
| `src/features/dsa/pages/DsaTrackerLayout.tsx`               | Tracker header, nav, data loading, nested routes      |
| `src/features/dsa/components/`                              | Roadmap, progress, history, chips, dialogs, filters   |

DSA behavior:

- Statuses: `not_started`, `attempted`, `solved`, `needs_revision`.
- Changing status to anything except `not_started` writes an attempt and updates progress.
- Resetting to `not_started` clears solved/last-attempted dates and skips the active scheduled
  revision after confirmation; attempts and notes are kept.
- Solving a problem schedules its first revision if none is active.
- Attempt outcomes: `attempted`, `solved`, `needs_revision`.
- Revision outcomes: `again`, `hard`, `good`, `easy`.
  - `again` / `hard` repeat the current interval.
  - `good` advances one step.
  - `easy` advances two steps.
  - At the final interval, `good` / `easy` ends the cycle; `again` / `hard` keeps the final interval.
- Default revision intervals: `1, 3, 7, 14, 30` days. They are configurable per tracker in
  `dsa_settings`.
- Only one **scheduled** revision may exist per problem (partial unique index). Scheduling again
  replaces the active revision.
- The trackable set is the seeded roadmap. There is no user-created problem workflow.
- Optional LeetCode import lives under `src/features/dsa/integrations/`. It only uses a public
  username and public submissions, keeps imports pending until manual review unless the user
  enables per-tracker `auto_sync` (which automatically syncs the saved username and marks matched
  roadmap problems solved without manual approval), and always offers a local manual-import
  fallback. Automatic lookup/sync goes through the optional `supabase/functions/leetcode-proxy`
  Edge Function (browser CORS blocks direct LeetCode calls). Only accepted submissions that match a
  seeded roadmap problem are stored, newest per problem; the review queue defaults to roadmap
  matches and supports one-click accept-all.
  No credentials are stored. Manual import works when the function is not deployed.

## Advanced DSA module

Key files:

| Path                                                           | Responsibility                                       |
| -------------------------------------------------------------- | ---------------------------------------------------- |
| `src/features/advanced-dsa/module.ts`                          | Module registration contract                         |
| `src/features/advanced-dsa/constants.ts`                       | Routes, nav, labels, status/difficulty/outcome sets  |
| `src/features/advanced-dsa/types.ts`                           | Entity/domain types                                  |
| `src/features/advanced-dsa/api.ts`                             | Supabase queries + row→domain mappers                |
| `src/features/advanced-dsa/store.ts`                           | Snapshot state, attempts, revisions, settings        |
| `src/features/advanced-dsa/lib/progress.ts`                    | Totals, category/difficulty/platform grouping, views |
| `src/features/advanced-dsa/lib/roadmap.ts`                     | Pure roadmap search and combined filtering           |
| `src/features/advanced-dsa/lib/analytics.ts`                   | Attempt/revision/timeline/streak/weak-category math  |
| `src/features/advanced-dsa/lib/revision-schedule.ts`           | Interval validation + scheduling                     |
| `src/features/advanced-dsa/lib/duplicates.ts`                  | Cross-tracker duplicate detection                    |
| `src/features/advanced-dsa/integrations/providers.ts`          | LeetCode/CSES/Codeforces/AtCoder reference parsing   |
| `src/features/advanced-dsa/integrations/codeforces.ts`         | Official problemset API mapper (best-effort)         |
| `src/features/advanced-dsa/pages/AdvancedDsaTrackerLayout.tsx` | Header, nav, data loading, nested routes             |
| `src/features/advanced-dsa/components/`                        | Roadmap, progress, history, dialogs, charts, panel   |

Advanced behavior:

- Internal difficulties: `advanced`, `very_advanced`, `expert`. Platform difficulty is preserved
  (`Easy`/`Medium`/`Hard`, a Codeforces rating, or `Unrated`).
- Problems support multiple categories, techniques, prerequisites, an estimated time, and optional
  provider sources. One source per problem may be primary.
- Statuses and revision rules mirror the fundamentals tracker: `not_started`, `attempted`, `solved`,
  `needs_revision`; `again`/`hard` repeat the interval, `good` advances one, `easy` advances two,
  and `good`/`easy` end the cycle at the final interval. Defaults are `1, 3, 7, 14, 30` days in
  `advanced_settings`.
- Attempts are immutable and store approach, solution, notes, time/space complexity, minutes spent,
  hints used, and solved-independently. Progress mirrors the latest values.
- Providers are optional. LeetCode supports optional public username sync (including optional
  per-tracker `auto_sync` to auto-mark matched LeetCode problems solved without manual approval)
  and manual submission import for the LeetCode problems in the advanced roadmap (via
  `leetcode-proxy` + review queue, with an explicit notice that CSES, Codeforces, and AtCoder
  problems are tracked manually); Codeforces may also refresh problem metadata through its
  documented read-only `problemset.problems` API. The module works fully offline and stores no
  credentials.
- The trackable set is the seeded advanced roadmap; there is no user-created problem workflow.
- The seed migration raises an exception if any advanced problem collides with an existing
  `dsa_problems` row by platform+number, slug, normalized title, or URL. Do not weaken this guard.

## Database model

Migrations must be applied in filename order:

1. `20261206090000_create_shared_platform.sql`
2. `20261206090100_create_dsa_learning_tracker.sql` — foundation-stage placeholder DSA tables
3. `20261206100000_redesign_dsa_learning_tracker.sql` — replaces placeholders with the real model
4. `20261206100100_seed_dsa_roadmap.sql` — idempotent roadmap seed
5. `20261206110000_add_dsa_integrations.sql` — optional integration accounts, sync history, imports
6. `20261209090000_create_advanced_dsa_tracker.sql` — advanced tracker tables, helper, triggers, RLS
7. `20261209090100_seed_advanced_dsa_roadmap.sql` — idempotent advanced seed + duplicate guard
8. `20261209100000_add_advanced_dsa_integrations.sql` — optional advanced integration accounts, sync history, imports
9. `20261209110000_add_integration_auto_sync.sql` — optional `auto_sync` boolean on `dsa_integration_accounts` and `advanced_integration_accounts`

Global roadmap content (select-only for authenticated users):

- `dsa_phases`
- `dsa_topics`
- `dsa_problems`
- `dsa_topic_problems`
- `dsa_topic_prerequisites`

Private user state (scoped to a `user_trackers` row with `tracker_id = 'dsa-learning'`):

- `dsa_settings`
- `dsa_user_progress` (unique per tracker + problem)
- `dsa_attempts` (immutable history)
- `dsa_revisions`
- `dsa_integration_accounts`, `dsa_integration_sync_runs`, `dsa_integration_imports` (optional; no
  credential columns)

RLS uses `public.is_dsa_tracker_owner(user_tracker_id)`, which checks both `auth.uid()` ownership and
the DSA tracker id. The frontend uses only the public anon key; RLS is the security boundary.

Seed content is **5 phases / 14 topics / 68 LeetCode problems**, with cross-topic links and topic
prerequisites. Roadmap metadata is independent of user progress.

Advanced global roadmap content (select-only for authenticated users):

- `advanced_phases`
- `advanced_problem_categories`
- `advanced_problems` (unique on `(platform, external_id)`, unique slug, case-insensitive URL index,
  GIN index on `techniques`)
- `advanced_problem_category_mapping`
- `advanced_problem_sources` (at most one primary source per problem)

Advanced private user state (scoped to `tracker_id = 'advanced-dsa'`):

- `advanced_settings`
- `advanced_problem_progress` (unique per tracker + problem)
- `advanced_problem_attempts` (immutable via trigger)
- `advanced_problem_revisions` (one scheduled revision per problem)

Advanced RLS uses `public.is_advanced_dsa_tracker_owner(user_tracker_id)`. Advanced seed content is
**7 phases / 33 categories / 60 problems** (LeetCode, CSES, Codeforces, AtCoder). It does not read or
write any fundamentals table.

Schema types are handwritten in `src/services/supabase/database.types.ts`. If the schema changes,
update this file and all affected `Tables`/`Enums` usages. Add a new migration rather than editing an
already-applied migration.

## State and data flow

1. `AuthProvider` subscribes to Supabase auth changes and restores the session.
2. `SessionProvider` loads profile/preferences and the tracker catalog/registrations.
3. Pages read Zustand stores and call feature APIs.
4. Opening the DSA tracker idempotently ensures the user tracker row, then `useDsaStore.load`
   fetches the roadmap and the user's progress snapshot in parallel.
5. The DSA store keeps `Map<problemId, progress>` for fast joins with roadmap problems.
6. Opening the advanced tracker ensures its own `user_trackers` row, then
   `useAdvancedDsaStore.load` fetches the advanced roadmap and user snapshot for tracker
   `advanced-dsa`.
7. All errors shown to users should go through `getErrorMessage` from `src/lib/errors.ts`.

Shared stores:

- `features/auth/store.ts` — `useAuthStore`
- `features/account/store.ts` — account profile/preferences
- `features/trackers/store.ts` — `useTrackersStore` (`ensureTracker`, registrations)
- `features/dsa/store.ts` — `useDsaStore`
- `features/advanced-dsa/store.ts` — `useAdvancedDsaStore`
- `app/theme/store.ts` — theme mode
- `components/feedback/toast-store.ts` — `useToastStore`

## UI conventions

- Prefer existing shared components:
  - `PageHeader`, `SurfaceCard`, `SectionCard`, `StatCard`
  - `DataTable` (row click, loading skeleton, empty state, pagination, responsive hidden columns)
  - `ConfirmDialog`, `AppTextField`, `ProgressBar`
  - `EmptyState`, `ErrorState`, `LoadingState`, `PageLoader`
- Feature-specific reusable pieces stay in `src/features/<feature>/components`.
- Use Tailwind utility classes with design tokens (`bg-surface`, `border-line`, `text-ink`,
  `text-muted`, `text-brand-strong`, etc.) and MUI for complex controls.
- Space stacked MUI form controls with `flex flex-col gap-*`, not `space-y-*`. MUI's
  `FormControl` resets `margin` at the same specificity as Tailwind's `space-y` utilities and its
  runtime styles load later, so `space-y` silently collapses to zero spacing.
- Responsive behavior matters: hide secondary table columns below `sm`/`md`/`lg`, stack grids on
  mobile, and keep dialogs usable on narrow screens.
- Use MUI dialogs for forms, show inline `Alert` errors inside dialogs, and use toast feedback after
  successful mutations.
- Confirm destructive actions with `ConfirmDialog`.
- Use named exports for components/utilities. Use `import type` for type-only imports.
- Format user-facing dates with helpers from `src/lib/format.ts`; do not hand-roll date formatting.

## Testing conventions

- Vitest + React Testing Library; setup is `src/test/setup.ts`.
- Tests are colocated (`*.test.ts` / `*.test.tsx`) next to pure logic or shared components.
- Existing coverage includes error normalization, formatting, tracker registry, `DataTable`,
  DSA progress calculations, roadmap filtering, revision scheduling, analytics, import matching,
  manual import parsing, LeetCode response mapping, Edge Function proxy error mapping, advanced
  progress/roadmap/revision/analytics logic, provider parsing, Codeforces mapping, and cross-tracker
  duplicate detection.
- Tests must not require a Supabase project. Mock the data layer/store when testing UI behavior.
- For pure tracker logic, add tests next to the helper (`src/features/dsa/lib/*.test.ts`,
  `src/features/advanced-dsa/lib/*.test.ts`, `src/features/advanced-dsa/integrations/*.test.ts`).
- The Deno Edge Function is not part of the Vite/TypeScript build; ESLint config adds the `Deno`
  global. Run `corepack pnpm test` before finishing.

## Environment

- Copy `.env.example` to `.env.local`.
- Required public variables:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
- If env vars are missing, the app renders `SetupRequiredPage` instead of the router.
- Never put the service-role key in a `VITE_*` variable or commit `.env.local`.
- Hosted deployments need an SPA fallback to `index.html` and Supabase Auth redirect URLs for the
  deployed origin.

## Known environment limitation

Live Supabase persistence cannot be verified in this workspace unless a project/database is
configured. `README.md` contains the manual verification checklist. Do not claim persistence was
verified without actually applying the migrations and exercising the UI/API against Supabase.

## Verification checklist

```bash
corepack pnpm format:check
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build
```

Then confirm any changed route still renders loading/empty/error states appropriately and that
responsive layouts do not regress on narrow screens. If the change touches shared code, verify both
`/trackers/dsa-learning` and `/trackers/advanced-dsa` still load their own roadmap and stats.
