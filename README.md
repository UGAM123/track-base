# TrackBase

TrackBase is a personal tracking platform built around focused, independently owned tracker
modules. The first module is the **DSA Learning Tracker**; the core platform is intentionally
tracker-agnostic so future modules (projects, certifications, reading, goals) can be added without
rewriting the shell.

The platform foundation and the full **DSA Learning Tracker** module are implemented: a seeded
phase → topic → problem roadmap, private problem progress with notes and attempt history, and a
configurable spaced-repetition revision queue. Additional tracker modules can follow the same module
contract without changing the core shell.

## What is included

- React 19 + TypeScript (strict) + Vite
- Tailwind CSS v4 + Material UI v9 with one shared dark-first design system
- React Router, Zustand, Supabase JS
- Supabase PostgreSQL schema, seed data, triggers, indexes, and Row Level Security
- Email/password authentication with protected and public-only routes
- Responsive sidebar/topbar layout, trackers catalog, dashboard, and settings
- DSA roadmap seeded across 5 phases and 14 topics, with prerequisites, difficulty, platform, and
  search/status filters
- DSA problem log with statuses (Not started, Attempted, Solved, Needs revision), notes, approach,
  time/space complexity, external links, attempt history, and a searchable/sortable/paginated table
- Spaced-repetition revisions with default 1/3/7/14/30-day intervals, configurable settings,
  scheduling, rescheduling, completion outcomes, and history
- Reusable cards, progress bars, section headers, stat cards, data table, dialogs, text fields,
  empty/error/loading states, and toast feedback
- Vitest + React Testing Library tests for shared utilities, the tracker registry, the data table,
  DSA progress calculations, roadmap filtering, and revision scheduling
- Recharts installed for a future analytics page (not wired yet)

## Architecture

```text
src/
├── app/                        # Core platform (no DSA business logic)
│   ├── config/                 # Primary navigation
│   ├── layouts/                # App shell, auth shell, sidebar, topbar
│   ├── pages/                  # Dashboard, trackers overview, settings, setup, auth pages
│   ├── providers/              # App, auth lifecycle, session data providers
│   ├── routes/                 # Protected/public-only route guards
│   ├── theme/                  # MUI theme + theme mode store
│   └── router.tsx              # Route composition
├── components/                 # Shared presentation components
│   ├── brand/
│   ├── feedback/               # Toast store/viewport
│   ├── layout/                 # PageHeader
│   ├── trackers/               # Generic tracker icon
│   └── ui/                     # Cards, tables, dialogs, form fields, states
├── features/
│   ├── account/                # Profile + preferences (shared platform domain)
│   ├── auth/                   # Supabase auth store and forms
│   ├── trackers/               # Tracker catalog, registrations, module registry
│   ├── dsa/                    # DSA module: layout, pages, API, store, components, lib
│       ├── components/         # Roadmap, progress, chips, dialogs, history lists
│       ├── lib/                # Pure progress + revision calculations (tested)
│       └── pages/              # Overview, roadmap, problems, detail, revisions
├── lib/                        # Env validation, error normalization, formatting
├── services/supabase/          # Supabase client + typed schema
├── test/                       # Vitest setup
├── App.tsx
├── index.css                   # Tailwind v4 theme tokens and base styles
└── main.tsx
```

### Boundaries

- **Core platform** (`app/`, `components/`) renders the workspace and shared UI. It has no DSA table
  access or DSA-specific rules.
- **Tracker modules** (`features/dsa`, and future `features/<tracker>`) own their pages, API calls,
  stores, types, and components. A module exposes one `TrackerModuleDefinition` and is registered in
  `src/features/trackers/registry.ts`. The DSA module mounts its own descendant routes
  (overview/roadmap/problems/detail/revisions) behind the module entry route.
- **Shared services** (`services/`, `lib/`, `features/auth`, `features/account`,
  `features/trackers`) provide Supabase access, authentication, account data, the tracker catalog,
  and reusable utilities.
- **Composition root** is `src/features/trackers/registry.ts`. This is the one place where the core
  learns which tracker modules exist; it does not import tracker table details.

### Adding a future tracker

1. Create `src/features/<tracker>/` with its page, API, types, and components.
2. Export a `TrackerModuleDefinition` (id, name, summary, category, icon, route, component).
3. Add the module to `src/features/trackers/registry.ts`.
4. Add a row to `public.tracker_definitions` in a migration if the tracker needs a database catalog
   entry.
5. Create the tracker-specific tables in a separate migration and scope RLS to ownership of the
   matching `user_trackers.tracker_id`.

The overview, sidebar, settings, registration flow, and dashboard will pick up the new module
without DSA-specific changes.

## Tech stack

| Area        | Choice                                            |
| ----------- | ------------------------------------------------- |
| UI          | React 19, TypeScript 6 (strict), Vite 8           |
| Styling     | Tailwind CSS 4 + Material UI 9 (+ Emotion)        |
| Routing     | React Router 7                                    |
| State       | Zustand 5                                         |
| Backend     | Supabase PostgreSQL, Auth, PostgREST, RLS         |
| Analytics   | Recharts 3 (reserved for the analytics milestone) |
| Tests       | Vitest 5 + React Testing Library + jest-dom       |
| Lint/format | ESLint 10 + Prettier 3                            |
| Package mgr | pnpm 10                                           |

## Getting started

### 1. Prerequisites

- Node.js **22.12+** (the repo uses Node 22)
- pnpm **10** (enable through Corepack if needed: `corepack enable`)
- A Supabase project (hosted or local)

### 2. Install dependencies

```bash
pnpm install
```

### 3. Configure environment

```bash
cp .env.example .env.local
```

Fill in the values from **Supabase Dashboard → Project Settings → API**:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

Only the **anon/public** key belongs in the browser. The service-role key must never be added to a
`VITE_*` variable or committed. If the variables are missing, the app renders a setup screen instead
of failing with a blank page.

### 4. Apply the database migrations

The migrations are in `supabase/migrations` and must be applied in filename order:

1. `20261206090000_create_shared_platform.sql` — profiles, tracker catalog, registrations,
   preferences, auth trigger, RLS.
2. `20261206090100_create_dsa_learning_tracker.sql` — foundation-stage DSA placeholder tables and
   ownership helper.
3. `20261206100000_redesign_dsa_learning_tracker.sql` — replaces the placeholder tables with the
   global roadmap (`dsa_phases`, `dsa_topics`, `dsa_problems`, link/prerequisite tables) and
   private user state (`dsa_settings`, `dsa_user_progress`, `dsa_attempts`, `dsa_revisions`), with
   indexes, constraints, triggers, grants, and RLS.
4. `20261206100100_seed_dsa_roadmap.sql` — idempotent roadmap seed: 5 phases, 14 topics,
   prerequisites, and 68 LeetCode problems with cross-topic links.

**Option A — Supabase CLI (recommended)**

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

**Option B — SQL editor**

Open the Supabase SQL editor and run all four files in filename order. The DSA redesign migration
drops the unused foundation-stage DSA placeholder tables before creating the roadmap/progress model,
so it is safe for existing deployments. The shared migration backfills profile and settings rows for
existing auth users, and the roadmap seed is idempotent.

### 5. Configure Auth

In Supabase Auth, enable the **Email** provider. For local development you can disable “Confirm
email” so sign-up immediately creates a session. With confirmation enabled, the register form tells
the user to check their inbox after sign-up.

For hosted deployments, add your application origin to the Supabase Auth **Site URL / Redirect URLs**
list.

### 6. Run the app

```bash
pnpm dev
```

Open <http://localhost:5173>. The default theme is dark; appearance can be changed in **Settings →
Preferences**.

## Scripts

| Command              | Description                           |
| -------------------- | ------------------------------------- |
| `pnpm dev`           | Start the Vite dev server             |
| `pnpm build`         | Typecheck and build production assets |
| `pnpm preview`       | Preview the production build          |
| `pnpm typecheck`     | Run TypeScript project references     |
| `pnpm lint`          | Run ESLint                            |
| `pnpm lint:fix`      | Auto-fix ESLint issues                |
| `pnpm format`        | Format with Prettier                  |
| `pnpm format:check`  | Verify formatting                     |
| `pnpm test`          | Run the Vitest suite once             |
| `pnpm test:watch`    | Run Vitest in watch mode              |
| `pnpm test:coverage` | Run tests with V8 coverage            |

## Database model

### Shared platform tables

| Table                 | Purpose                                                                    |
| --------------------- | -------------------------------------------------------------------------- |
| `profiles`            | One row per auth user: display name, bio, timezone, avatar URL             |
| `tracker_definitions` | Catalog of tracker types (id, name, category, icon, active flag)           |
| `user_trackers`       | A user's private instance of a tracker; unique per `(user_id, tracker_id)` |
| `user_settings`       | One shared preference row per user: theme, week start, goal, email flag    |

All primary keys are UUIDs except `tracker_definitions.id`, which is a stable human-readable module
id (for example `dsa-learning`). `profiles.id` references `auth.users(id)` and cascades on user
deletion. `user_trackers` references both the owner and the tracker definition. Timestamps are
`timestamptz`, and mutable tables have `updated_at` triggers.

The shared migration seeds the DSA tracker definition:

```text
dsa-learning — DSA Learning Tracker — learning — code
```

### DSA roadmap tables (global)

These tables hold curriculum metadata only. They are readable by any authenticated user, contain no
progress data, and never change when a user studies.

| Table                     | Purpose                                                              |
| ------------------------- | -------------------------------------------------------------------- |
| `dsa_phases`              | Ordered phases (Foundations → Expert Practice)                       |
| `dsa_topics`              | Topics inside a phase, with descriptions and ordering                |
| `dsa_problems`            | Shared problem catalog: platform, number, URL, difficulty            |
| `dsa_topic_problems`      | Ordered many-to-many links so a problem can appear in several topics |
| `dsa_topic_prerequisites` | Directed topic prerequisites used for roadmap guidance               |

Roadmap content is seeded by a separate migration, so curriculum updates do not touch user rows.

### DSA user tables (private)

These tables are scoped to a `user_trackers` row whose `tracker_id` is `dsa-learning`:

| Table               | Purpose                                                                |
| ------------------- | ---------------------------------------------------------------------- |
| `dsa_settings`      | Per-tracker revision intervals (defaults to `{1,3,7,14,30}` days)      |
| `dsa_user_progress` | Status, notes, approach, complexities, last attempt, solved date       |
| `dsa_attempts`      | Immutable attempt history (attempted/solved/needs revision)            |
| `dsa_revisions`     | Scheduled/completed/skipped reviews with outcome and interval position |

`dsa_user_progress` is unique per `(user_tracker_id, problem_id)`. A partial unique index guarantees
at most one active `scheduled` revision per problem. A database check enforces that completed
revisions carry an outcome and completion timestamp while other statuses do not.

Indexes cover status and solved-date views, attempt recency, revision due dates, problem histories,
topic ordering, and problem membership. Difficulty, problem status, attempt outcome, revision status,
and revision outcome use Postgres enums.

### Row Level Security

RLS is enabled on every table:

- Authenticated users can select active `tracker_definitions`.
- `profiles` and `user_settings` rows are readable/writable only when the row id matches
  `auth.uid()`.
- `user_trackers` rows are readable/writable only when `user_id = auth.uid()`.
- Global DSA roadmap tables are select-only for authenticated users; clients cannot mutate
  curriculum data.
- Private DSA tables use `public.is_dsa_tracker_owner(user_tracker_id)`, which verifies both
  ownership and `tracker_id = 'dsa-learning'`.
- The ownership helpers are `security definer` functions with an empty `search_path`, and execute is
  granted only to `authenticated`.

The frontend never uses the service-role key. All authorization is enforced by RLS at the database.

## Frontend data flow

1. `AuthProvider` subscribes to `supabase.auth.onAuthStateChange` and restores the session.
2. `SessionProvider` loads the profile/preferences and the tracker catalog/registrations once the
   user is authenticated, and clears them on sign-out.
3. Pages read Zustand stores (`auth`, `account`, `trackers`, `theme`, `dsa`) and call feature APIs.
4. Opening the DSA tracker calls `ensureUserTracker` (an idempotent upsert) to register the tracker,
   then `useDsaStore.load` fetches the global roadmap and the user's private snapshot in parallel.
5. The DSA store keeps a `Map<problemId, progress>` for fast joins with roadmap problems. A solved
   attempt upserts progress, writes an immutable attempt, and creates the first scheduled revision
   when none exists.
6. Completing a revision records its outcome, advances or repeats the configured interval, and
   schedules the next review. `again`/`hard` repeat the interval; `good` advances one step and
   `easy` advances two; the cycle ends after the final interval for `good`/`easy`.
7. Errors are normalized by `src/lib/errors.ts`, which also maps missing-table/permission errors to
   actionable setup guidance.

## Environment and security notes

- `.env.local` is ignored by git. Only `.env.example` is committed.
- `VITE_*` variables are public by definition. Never place privileged keys in them.
- RLS is the security boundary; the anon key alone cannot read another user's rows.
- If you regenerate Supabase types with the CLI, replace
  `src/services/supabase/database.types.ts` and keep the exported helpers
  (`Tables`, `TablesInsert`, `TablesUpdate`, `Enums`) used by the feature APIs.

## Testing

The suite covers:

- Error normalization (auth, Postgrest missing-table, unknown errors)
- Formatting helpers (initials, display names, dates, pluralization)
- Tracker registry contract (ids, routes, DSA registration, uniqueness)
- Reusable `DataTable` rendering, empty state, loading skeleton, and pagination
- DSA progress totals, topic/difficulty grouping, deduplicated problem views, recent activity
- Roadmap search, status/difficulty/platform filters, solved hiding, and unique problem counts
- Revision interval validation, first/next scheduling, outcomes, and overdue/today/upcoming
  classification

Run `pnpm test`. The tests do not require a Supabase project.

### Persistence verification

The DSA data layer is wired to the new tables and the typed Supabase schema, but this repository
does not ship credentials or a bundled database. To verify persistence end to end, apply the four
migrations to a Supabase project, add the two public environment variables, then:

1. Open the DSA tracker and confirm the seeded 5 phases / 14 topics / 68 problems load.
2. Log an attempt, edit notes, and refresh the page to confirm the problem detail is retained.
3. Mark a problem solved and confirm a revision appears with the first configured interval.
4. Complete that revision with an outcome and confirm the next due date advances (or the cycle ends
   after the final interval), then refresh to confirm revision history persists.

`pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` pass locally without a database.

## Scope and next steps

Implemented:

- Project scaffold, design system, responsive app shell
- Supabase client + typed schema + migrations/RLS
- Email/password auth, protected routes, profile/settings
- Tracker catalog, registration/removal, dashboard
- DSA overview, phase/topic/problem roadmap, problem table and detail view
- Problem statuses, notes/approach/complexities, attempt history, external links
- Configurable spaced-repetition revisions with scheduling, rescheduling, outcomes, and history
- Reusable loading/empty/error/dialog/table/form components

Deliberately deferred:

- LeetCode synchronization or automatic submission import
- User-created/custom problems (the seeded roadmap is the trackable set)
- Background email/push reminders (intervals and due dates are stored)
- Streaks and time-series analytics pages
- Additional tracker modules (projects, certifications, reading, goals)
- Avatar uploads

## Deployment

Build with `pnpm build` and deploy `dist/` to any static host (Vercel, Netlify, Cloudflare Pages,
etc.). Configure the two public Supabase environment variables in the host, and add the deployed
origin to Supabase Auth redirect URLs. Because the app uses client-side routing, configure an SPA
fallback that serves `index.html` for unknown paths.
