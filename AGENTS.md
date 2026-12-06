# AGENTS.md

TrackBase is a personal tracking platform built from independently owned tracker modules. The first
shipped module is the **DSA Learning Tracker**. The core shell is tracker-agnostic; future trackers
register through the module registry instead of modifying the shell.

This file is the fast orientation map for coding agents. Prefer it over scanning the whole repository,
then open only the files relevant to the task.

## Quick facts

- Package manager: **pnpm 10** through Corepack. Run `corepack pnpm ...`; `pnpm` is not on PATH.
- Runtime: **Node 22.12+**
- Stack: React 19, TypeScript 6 strict, Vite 8, Tailwind CSS 4, Material UI 9, React Router 7,
  Zustand 5, Supabase JS 2, Vitest 5 + React Testing Library.
- Recharts is installed but not used by a page yet.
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
│   └── dsa/                   # DSA module (all DSA business logic lives here)
├── lib/                       # env, error normalization, formatting helpers
├── services/supabase/         # Supabase client + handwritten typed schema
└── test/                      # Vitest setup
supabase/
├── migrations/                # Apply in filename order
└── README.md                  # Database application notes
```

## Architecture boundaries

- **Core platform** (`src/app`, `src/components`) must not import DSA APIs/tables or contain DSA
  business rules.
- **Tracker modules** own their pages, components, API calls, Zustand store, types, and pure logic.
  Each exports one `TrackerModuleDefinition` and is registered in
  `src/features/trackers/registry.ts`.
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

| Route                                        | Page                        |
| -------------------------------------------- | --------------------------- |
| `/trackers/dsa-learning`                     | Overview dashboard          |
| `/trackers/dsa-learning/roadmap`             | Phase/topic/problem roadmap |
| `/trackers/dsa-learning/problems`            | Searchable problem table    |
| `/trackers/dsa-learning/problems/:problemId` | Problem detail              |
| `/trackers/dsa-learning/revisions`           | Revision manager            |

Route constants live in `src/features/dsa/constants.ts` (`DSA_ROUTES`, `DSA_NAV_ITEMS`). Unknown
DSA child routes redirect to the overview.

## DSA module

Key files:

| Path                                          | Responsibility                                        |
| --------------------------------------------- | ----------------------------------------------------- |
| `src/features/dsa/module.ts`                  | Module registration contract                          |
| `src/features/dsa/constants.ts`               | Routes, labels, status/difficulty/outcome options     |
| `src/features/dsa/types.ts`                   | Entity/domain types                                   |
| `src/features/dsa/api.ts`                     | Supabase queries + row→domain mappers                 |
| `src/features/dsa/store.ts`                   | Roadmap/snapshot state, attempts, revisions, settings |
| `src/features/dsa/lib/progress.ts`            | Pure totals, grouping, views, activity calculations   |
| `src/features/dsa/lib/roadmap.ts`             | Pure roadmap search/filter/platform/count helpers     |
| `src/features/dsa/lib/revision-schedule.ts`   | Pure interval validation + scheduling                 |
| `src/features/dsa/pages/DsaTrackerLayout.tsx` | Tracker header, nav, data loading, nested routes      |
| `src/features/dsa/components/`                | Roadmap, progress, history, chips, dialogs, filters   |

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
- The trackable set is the seeded roadmap. There is no user-created problem workflow and no LeetCode
  synchronization.

## Database model

Migrations must be applied in filename order:

1. `20261206090000_create_shared_platform.sql`
2. `20261206090100_create_dsa_learning_tracker.sql` — foundation-stage placeholder DSA tables
3. `20261206100000_redesign_dsa_learning_tracker.sql` — replaces placeholders with the real model
4. `20261206100100_seed_dsa_roadmap.sql` — idempotent roadmap seed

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

RLS uses `public.is_dsa_tracker_owner(user_tracker_id)`, which checks both `auth.uid()` ownership and
the DSA tracker id. The frontend uses only the public anon key; RLS is the security boundary.

Seed content is **5 phases / 14 topics / 68 LeetCode problems**, with cross-topic links and topic
prerequisites. Roadmap metadata is independent of user progress.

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
6. All errors shown to users should go through `getErrorMessage` from `src/lib/errors.ts`.

Shared stores:

- `features/auth/store.ts` — `useAuthStore`
- `features/account/store.ts` — account profile/preferences
- `features/trackers/store.ts` — `useTrackersStore` (`ensureTracker`, registrations)
- `features/dsa/store.ts` — `useDsaStore`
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
  DSA progress calculations, roadmap filtering, and revision scheduling.
- Tests must not require a Supabase project. Mock the data layer/store when testing UI behavior.
- For pure DSA logic, add tests in `src/features/dsa/lib/*.test.ts`.
- Run `corepack pnpm test` before finishing.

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
responsive layouts do not regress on narrow screens.
