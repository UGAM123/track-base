# TrackBase

TrackBase is a personal tracking platform built around focused, independently owned tracker modules.
The core shell is tracker-agnostic: future modules (projects, certifications, reading, goals) register
through the module registry without changing the shell. Two learning modules ship today:

- **DSA Learning Tracker** — the fundamentals roadmap, analytics, and optional LeetCode import.
- **Advanced DSA Tracker** — a separate advanced roadmap (graphs, flow, DP, range queries, trees,
  strings, geometry) with richer attempt records and its own tables, navigation, and analytics.

The current release adds a real analytics surface (Recharts), an isolated and provider-abstracted
LeetCode integration with a server-side proxy and a manual-import fallback, tracker-specific
settings, the independent advanced tracker, and a broader test suite.

## What is included

- React 19 + TypeScript (strict) + Vite 8, Tailwind CSS 4, Material UI 9, React Router 7, Zustand 5,
  and Supabase JS.
- Supabase PostgreSQL schema, seed data, triggers, indexes, and Row Level Security.
- Email/password authentication with protected and public-only routes.
- Responsive sidebar/topbar shell, tracker catalog, dashboard, account settings, and tracker settings.
- **DSA roadmap** seeded across 5 phases and 14 topics, with prerequisites, difficulty, platform, and
  search/status filters.
- **DSA problem log** with statuses, notes, approach, time/space complexity, external links, attempt
  history, and a searchable/sortable/paginated table.
- **Spaced repetition** with configurable intervals (default `1, 3, 7, 14, 30` days), scheduling,
  rescheduling, completion outcomes, and history.
- **Analytics** powered by Recharts and computed from the current user's own tracker data: solved
  trend, activity trend, topic completion, difficulty balance, attempt success rate, revision
  completion rate, weak topics, and consistency streaks.
- **Optional LeetCode integration**: public username association, public profile lookup and
  submission sync through an optional Supabase Edge Function proxy, roadmap matching, optional
  auto-sync (to automatically sync and mark matched problems solved without manual review), and
  sync history.
- **Manual import** that always works without contacting LeetCode or deploying the proxy.
- **Advanced DSA roadmap** seeded across 7 phases / 33 categories / 60 curated problems, with
  internal difficulty (`Advanced`, `Very Advanced`, `Expert`), multi-category tagging, techniques,
  and prerequisites.
- **Independent advanced tracking**: own statuses, immutable attempts with approach, solution,
  complexity, time spent, hints used, and solved-independently flag, plus spaced-repetition
  revisions and progress analytics by category, difficulty, and platform.
- **Optional provider references** for LeetCode, CSES, Codeforces, and AtCoder. No provider is
  required; every problem can be tracked manually, and Codeforces metadata can be refreshed through
  its documented public API.
- Reusable cards, charts, progress bars, data tables, dialogs, text fields, empty/error/loading
  states, and toast feedback.
- Vitest + React Testing Library coverage for shared utilities, the registry, the data table, DSA
  progress and revision logic, analytics, integration parsing/matching, and advanced tracker logic
  including cross-tracker duplicate detection.

## Architecture

```text
src/
├── app/                        # Core platform shell (no DSA business logic)
│   ├── config/                 # Primary navigation
│   ├── layouts/                # App shell, auth shell, sidebar, topbar
│   ├── pages/                  # Dashboard, trackers overview, settings, setup, auth
│   ├── providers/              # App, auth lifecycle, session data providers
│   ├── routes/                 # Protected/public-only guards
│   ├── theme/                  # MUI theme + theme mode store
│   └── router.tsx              # Route composition
├── components/                 # Shared presentation only
│   ├── brand/
│   ├── feedback/               # Toast store/viewport
│   ├── layout/                 # PageHeader
│   ├── trackers/               # Generic tracker icon
│   └── ui/                     # Cards, ChartCard, DataTable, dialogs, states, fields
├── features/
│   ├── account/                # Profile + shared preferences
│   ├── auth/                   # Supabase auth store and forms
│   ├── trackers/               # Tracker catalog, registrations, module registry
│   ├── dsa/                    # DSA Learning module (owns all fundamentals behaviour)
│   │   ├── components/         # Roadmap, progress, history, chips, dialogs, charts
│   │   ├── integrations/       # Provider-neutral coding-platform integration
│   │   │   ├── components/     # Integration panel + manual import dialog
│   │   │   ├── lib/            # Matching and manual-import parsing (tested)
│   │   │   ├── providers/      # LeetCode provider + Edge Function client
│   │   │   ├── api.ts          # Connection, import, and sync-run queries
│   │   │   ├── registry.ts     # Provider registry
│   │   │   └── store.ts        # Integration state and review/apply flow
│   │   ├── lib/                # Pure progress, roadmap, revision, analytics helpers
│   │   └── pages/              # Overview, roadmap, problems, detail, revisions, analytics, settings
│   └── advanced-dsa/           # Advanced DSA module (independent tables and logic)
│       ├── components/         # Advanced roadmap, progress, history, dialogs, charts, provider panel
│       ├── integrations/       # Provider adapters + Codeforces public API mapper
│       ├── lib/                # Duplicates, progress, roadmap, revision, analytics helpers
│       └── pages/              # Overview, roadmap, problems, detail, revisions, progress, settings
├── lib/                        # Env validation, error normalization, formatting
├── services/supabase/          # Supabase client + typed schema
├── test/                       # Vitest setup
├── App.tsx
├── index.css                   # Tailwind v4 theme tokens
└── main.tsx

supabase/
├── functions/leetcode-proxy/   # Deno Edge Function: public LeetCode reads (server-to-server)
├── migrations/                 # Apply in filename order
└── config.toml                 # Edge Function configuration
```

### Boundaries

- **Core platform** (`app/`, `components/`) renders the workspace and shared UI. It has no DSA table
  access and no DSA-specific rules.
- **Tracker modules** own their pages, API calls, stores, types, and components. A module exposes one
  `TrackerModuleDefinition` and is registered in `src/features/trackers/registry.ts`. The DSA module
  mounts its descendants (overview, roadmap, problems, detail, revisions, analytics, settings) behind
  the module entry route. The advanced module does the same under `/trackers/advanced-dsa` and never
  imports fundamentals logic or tables.
- **Shared services** (`services/`, `lib/`, `features/auth`, `features/account`,
  `features/trackers`) provide Supabase access, authentication, account data, the tracker catalog,
  and utilities.
- **Composition root** is `src/features/trackers/registry.ts`. It is the only place the core learns
  which tracker modules exist.
- The **integration module stays inside the DSA feature** and talks to the DSA store through a small
  public action (`applyExternalSolves`). It does not leak provider code into the core shell.

### Adding a future tracker

1. Create `src/features/<tracker>/` with its page, API, types, and components.
2. Export a `TrackerModuleDefinition` (id, name, summary, category, icon, route, component).
3. Add the module to `src/features/trackers/registry.ts`.
4. Add a row to `public.tracker_definitions` in a migration if it needs a catalog entry.
5. Create tracker-specific tables in a separate migration and scope RLS to ownership of the matching
   `user_trackers.tracker_id`.

The overview, sidebar, settings, registration flow, and dashboard pick up the module without
DSA-specific changes.

## Tech stack

| Area        | Choice                                      |
| ----------- | ------------------------------------------- |
| UI          | React 19, TypeScript 6 (strict), Vite 8     |
| Styling     | Tailwind CSS 4 + Material UI 9 (+ Emotion)  |
| Routing     | React Router 7                              |
| State       | Zustand 5                                   |
| Backend     | Supabase PostgreSQL, Auth, PostgREST, RLS   |
| Analytics   | Recharts 3                                  |
| Tests       | Vitest 5 + React Testing Library + jest-dom |
| Lint/format | ESLint 10 + Prettier 3                      |
| Package mgr | pnpm 10 (through Corepack)                  |

## Getting started

### 1. Prerequisites

- Node.js **22.12+**
- pnpm **10** through Corepack (`corepack enable` once)
- A Supabase project (hosted or local)

### 2. Install dependencies

```bash
corepack pnpm install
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
`VITE_*` variable or committed. If the Supabase variables are missing, the app renders a setup screen
instead of failing with a blank page.

There is no LeetCode credential to configure. Integration data uses the public username only.
Automatic profile lookup and submission sync additionally require the optional `leetcode-proxy`
Edge Function; see [LeetCode integration](#leetcode-integration). Manual import needs nothing extra.

### 4. Apply the database migrations

The migrations are in `supabase/migrations` and must be applied in filename order:

1. `20261206090000_create_shared_platform.sql` — profiles, tracker catalog, registrations,
   preferences, auth trigger, RLS.
2. `20261206090100_create_dsa_learning_tracker.sql` — foundation-stage DSA placeholder tables and the
   `is_dsa_tracker_owner` helper.
3. `20261206100000_redesign_dsa_learning_tracker.sql` — replaces the placeholders with the global
   roadmap (`dsa_phases`, `dsa_topics`, `dsa_problems`, link/prerequisite tables) and private user
   state (`dsa_settings`, `dsa_user_progress`, `dsa_attempts`, `dsa_revisions`), with indexes,
   constraints, triggers, grants, and RLS.
4. `20261206100100_seed_dsa_roadmap.sql` — idempotent roadmap seed: 5 phases, 14 topics,
   prerequisites, and 68 LeetCode problems with cross-topic links.
5. `20261206110000_add_dsa_integrations.sql` — provider-neutral integration tables
   (`dsa_integration_accounts`, `dsa_integration_sync_runs`, `dsa_integration_imports`) plus enums,
   indexes, triggers, grants, and RLS.
6. `20261209090000_create_advanced_dsa_tracker.sql` — independent advanced tracker schema: phases,
   categories, problems, sources, settings, progress, immutable attempts, revisions, ownership
   helper, indexes, and RLS.
7. `20261209090100_seed_advanced_dsa_roadmap.sql` — idempotent advanced seed: 7 phases, 33
   categories, 60 problems, category mappings, provider sources, and a cross-tracker duplicate guard.
8. `20261209100000_add_advanced_dsa_integrations.sql` — optional advanced LeetCode integration
   tables (`advanced_integration_accounts`, `advanced_integration_sync_runs`,
   `advanced_integration_imports`) with RLS.
9. `20261209110000_add_integration_auto_sync.sql` — optional `auto_sync` flag on
   `dsa_integration_accounts` and `advanced_integration_accounts`.

**Option A — Supabase CLI (recommended)**

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

**Option B — SQL editor**

Open the Supabase SQL editor and run all seven files in filename order. The DSA redesign migration
drops the unused foundation-stage placeholder tables before creating the real model, so it is safe
for existing deployments. The shared migration backfills profile and settings rows for existing auth
users, and both roadmap seeds are idempotent.

### 5. Configure Auth

In Supabase Auth, enable the **Email** provider. For local development you can disable “Confirm email”
so sign-up immediately creates a session. With confirmation enabled, the register form tells the user
to check their inbox after sign-up.

For hosted deployments, add your application origin to the Supabase Auth **Site URL / Redirect URLs**
list.

### 6. Run the app

```bash
corepack pnpm dev
```

Open <http://localhost:5173>. The default theme is dark; appearance can be changed in
**Settings → Preferences**.

## Scripts

| Command                       | Description                           |
| ----------------------------- | ------------------------------------- |
| `corepack pnpm dev`           | Start the Vite dev server             |
| `corepack pnpm build`         | Typecheck and build production assets |
| `corepack pnpm preview`       | Preview the production build          |
| `corepack pnpm typecheck`     | Run TypeScript project references     |
| `corepack pnpm lint`          | Run ESLint                            |
| `corepack pnpm lint:fix`      | Auto-fix ESLint issues                |
| `corepack pnpm format`        | Format with Prettier                  |
| `corepack pnpm format:check`  | Verify formatting                     |
| `corepack pnpm test`          | Run the Vitest suite once             |
| `corepack pnpm test:watch`    | Run Vitest in watch mode              |
| `corepack pnpm test:coverage` | Run tests with V8 coverage            |

## Database model

### Shared platform tables

| Table                 | Purpose                                                                    |
| --------------------- | -------------------------------------------------------------------------- |
| `profiles`            | One row per auth user: display name, bio, timezone, avatar URL             |
| `tracker_definitions` | Catalog of tracker types (id, name, category, icon, active flag)           |
| `user_trackers`       | A user's private instance of a tracker; unique per `(user_id, tracker_id)` |
| `user_settings`       | One shared preference row per user: theme, week start, goal, email flag    |

All primary keys are UUIDs except `tracker_definitions.id`, a stable human-readable module id (for
example `dsa-learning`). `profiles.id` references `auth.users(id)` and cascades on user deletion.
`user_trackers` references both the owner and the tracker definition. Timestamps are `timestamptz`,
and mutable tables have `updated_at` triggers.

### DSA roadmap tables (global, read-only)

These tables hold curriculum metadata only. They are readable by authenticated users, contain no
progress data, and never change when a user studies.

| Table                     | Purpose                                                              |
| ------------------------- | -------------------------------------------------------------------- |
| `dsa_phases`              | Ordered phases (Foundations → Expert Practice)                       |
| `dsa_topics`              | Topics inside a phase, with descriptions and ordering                |
| `dsa_problems`            | Shared problem catalog: platform, number, URL, difficulty            |
| `dsa_topic_problems`      | Ordered many-to-many links so a problem can appear in several topics |
| `dsa_topic_prerequisites` | Directed topic prerequisites used for roadmap guidance               |

### DSA user tables (private)

Scoped to a `user_trackers` row whose `tracker_id` is `dsa-learning`:

| Table               | Purpose                                                                |
| ------------------- | ---------------------------------------------------------------------- |
| `dsa_settings`      | Per-tracker revision intervals (defaults to `{1,3,7,14,30}` days)      |
| `dsa_user_progress` | Status, notes, approach, complexities, last attempt, solved date       |
| `dsa_attempts`      | Immutable attempt history (attempted/solved/needs revision)            |
| `dsa_revisions`     | Scheduled/completed/skipped reviews with outcome and interval position |

`dsa_user_progress` is unique per `(user_tracker_id, problem_id)`. A partial unique index guarantees
at most one active `scheduled` revision per problem. A check enforces that completed revisions carry
an outcome and completion timestamp while other statuses do not.

### Integration tables (private, provider-neutral)

| Table                       | Purpose                                                                  |
| --------------------------- | ------------------------------------------------------------------------ |
| `dsa_integration_accounts`  | Public username + public profile URL per provider; no credentials        |
| `dsa_integration_sync_runs` | Human-readable history of profile lookups, syncs, and manual imports     |
| `dsa_integration_imports`   | Imported submissions, roadmap match, confidence, and apply/ignore status |

These tables use plain-text `provider_id` values (for example `leetcode`) so another coding platform
can be added without a schema change. Enums cover sync status (`success`, `partial`, `error`), import
status (`pending`, `applied`, `ignored`), and match confidence (`exact`, `slug`, `title`, `manual`,
`none`). Imported rows stay `pending` until the user verifies a match and applies them.

### Advanced DSA tables (independent module)

The advanced tracker never reads or writes the fundamentals tables. Global curriculum content is
read-only to clients:

| Table                               | Purpose                                                                |
| ----------------------------------- | ---------------------------------------------------------------------- |
| `advanced_phases`                   | Ordered advanced phases (graphs → geometry)                            |
| `advanced_problem_categories`       | Reusable categories such as Graph Traversal, Tree DP, Network Flow     |
| `advanced_problems`                 | Problem metadata: platform, external id, slug, URL, difficulties, time |
| `advanced_problem_category_mapping` | Many-to-many problem ↔ category links (multi-category support)         |
| `advanced_problem_sources`          | Optional provider sources per problem, with one primary source         |

Private user state is scoped to a `user_trackers` row whose `tracker_id` is `advanced-dsa`:

| Table                        | Purpose                                                                |
| ---------------------------- | ---------------------------------------------------------------------- |
| `advanced_settings`          | Per-tracker revision intervals (defaults to `{1,3,7,14,30}` days)      |
| `advanced_problem_progress`  | Status plus latest approach, solution, complexity, time, hint metadata |
| `advanced_problem_attempts`  | Immutable attempt history; an update trigger rejects edits             |
| `advanced_problem_revisions` | Scheduled/completed/skipped reviews with outcome and interval position |

`advanced_problems` is unique on `(platform, external_id)` and on `slug`, with a case-insensitive
partial unique index on `url` and a GIN index on `techniques`. Progress is unique per
`(user_tracker_id, problem_id)`. A partial unique index allows at most one `scheduled` revision per
problem, and a check enforces that completed revisions carry an outcome and completion timestamp.
Attempts snapshot the approach, final solution, notes, time/space complexity, minutes spent, hints
used, and the solved-independently flag.

### Row Level Security

RLS is enabled on every table:

- Authenticated users can select active `tracker_definitions`.
- `profiles` and `user_settings` rows are readable/writable only when the row id matches `auth.uid()`.
- `user_trackers` rows are readable/writable only when `user_id = auth.uid()`.
- Global DSA roadmap tables are select-only for authenticated users.
- Private DSA tables use `public.is_dsa_tracker_owner(user_tracker_id)`, which verifies both
  ownership and `tracker_id = 'dsa-learning'`. Integration tables use the same helper.
- Advanced roadmap tables are select-only for authenticated users. Advanced user tables use
  `public.is_advanced_dsa_tracker_owner(user_tracker_id)`, which verifies ownership and
  `tracker_id = 'advanced-dsa'`.
- Ownership helpers are `security definer` functions with an empty `search_path`; execute is granted
  only to `authenticated`.

The frontend never uses the service-role key. RLS is the security boundary, so analytics and imports
can only touch the current user's rows.

### Seed data

The roadmap seed is idempotent and currently contains **5 phases / 14 topics / 68 LeetCode
problems**, with ordered topic links and topic prerequisites. The advanced seed is also idempotent
and contains **7 phases / 33 categories / 60 problems** across LeetCode, CSES, Codeforces, and
AtCoder. Roadmap metadata is independent of user progress, so re-running either seed does not reset a
user's tracker.

## Analytics

Analytics are computed in the browser from the DSA store's existing roadmap, progress, attempt, and
revision snapshot. No extra request is made when opening the analytics page, and empty states explain
what is needed to unlock each chart.

- **Problems solved over time** — cumulative first-solve trend with a 30/90-day range.
- **Topic-wise completion** — solved percentage per topic, with low-completion topics highlighted.
- **Difficulty-wise completion** — solved vs. remaining in Easy/Medium/Hard.
- **Attempt success rate** — solved attempts divided by all logged attempts.
- **Revision completion rate** — completed reviews divided by completed + skipped reviews.
- **Weak topics** — the lowest-completion topics, with revision pressure as a tiebreaker.
- **Consistency** — active days, current streak, longest streak, and recent activity.

Pure calculations live in `src/features/dsa/lib/analytics.ts` and are covered by tests.

## LeetCode integration

The integration is intentionally isolated under `src/features/dsa/integrations/`. It is optional and
never required for the DSA tracker to work.

### How automatic access works

Browsers cannot call `https://leetcode.com/graphql` directly because LeetCode does not send
permissive CORS headers. TrackBase therefore calls an optional Supabase Edge Function
(`supabase/functions/leetcode-proxy`), which performs the public request server-to-server:

```text
Browser → supabase.functions.invoke('leetcode-proxy')
        → Supabase Edge Function → https://leetcode.com/graphql
```

The function only accepts the two fixed public queries (`profile` and `submissions`), validates the
username, clamps the submission limit, requires a signed-in Supabase user, and returns JSON. It never
accepts credentials or arbitrary GraphQL from the caller.

Deploy it once per Supabase project:

```bash
supabase login
supabase link --project-ref <your-project-ref>
supabase functions deploy leetcode-proxy
```

No secrets are required; Edge Functions receive `SUPABASE_URL` and `SUPABASE_ANON_KEY` automatically.
`supabase/config.toml` keeps JWT verification enabled for the function. Free-tier Supabase projects
include a monthly allowance of Edge Function invocations that is far above normal personal use, but
free-tier limits and project pausing can change; verify current limits before relying on them.

If the function is not deployed, automatic lookup and sync fail with a clear message that points to
manual import. The tracker itself is unaffected.

### What it does

- Associates a **public** LeetCode username with the private DSA tracker.
- Looks up the public profile (display name, avatar, solved counts, ranking) through the proxy.
- Imports recent accepted submissions through the proxy, or via manual import.
- Keeps only submissions that match the seeded roadmap, with the newest submission per problem.
  Solved problems outside the roadmap are reported and ignored.
- Matches submissions against the seeded roadmap by problem number, then slug, then normalized title.
- Stores imports as `pending` by default and shows a review queue. The user can change the match,
  ignore a row, accept one row, or **Accept all** matched imports at once.
- Supports an optional **Auto-sync solved problems** toggle: when enabled by the user, TrackBase
  automatically syncs the saved username when opening the tracker (or saving/enabling) and marks
  matched roadmap problems solved without manual approval.
- Applies only user-verified, accepted, matched imports. Applying marks the problem solved through the
  normal DSA workflow, writes an attempt, and schedules the first revision when needed.
- Records sync history with status, counts, and error codes.

### What it never does

- It never asks for or stores a LeetCode password, session cookie, OAuth token, or scraped
  authenticated session.
- It does not bypass authentication or use private endpoints.
- It does not assume LeetCode availability: automatic access is best-effort and manual import is the
  guaranteed fallback.

### Limitations

- LeetCode's public GraphQL endpoint is **undocumented and not officially supported**; it may change,
  rate-limit, or disappear even through the proxy.
- The proxy must be deployed to the same Supabase project, and the caller must be signed in. If either
  is missing, automatic sync fails with a clear message and manual import remains available.
- Only public accepted-submission summaries are imported. Private submissions, submission code, and
  account credentials are out of scope.
- Matching is heuristic. Always review the proposed roadmap match before applying an import.

### Manual import format

Manual import accepts either JSON or a newline-separated list. Parsing never touches the network.

JSON examples:

```json
[{ "titleSlug": "two-sum", "title": "Two Sum", "timestamp": 1735689600 }]
```

```json
{ "submissions": [{ "slug": "valid-parentheses", "title": "Valid Parentheses" }] }
```

Newline examples:

```text
#1 Two Sum
valid-parentheses
Two Sum
```

`# comment` lines are skipped; `#1 Two Sum` is treated as a problem line. Duplicate external ids are
deduplicated. Malformed rows are reported instead of throwing.

## Advanced DSA tracker

The advanced tracker is a second, fully independent module. It shares the auth, theme, layout, and
Supabase client with the platform but owns its tables, seed, routes, navigation, store, and business
logic. It never imports the fundamentals module, reuses its problem rows, or inserts duplicates into
the existing roadmap.

### Routes and navigation

| Route                                        | Page                       |
| -------------------------------------------- | -------------------------- |
| `/trackers/advanced-dsa`                     | Overview dashboard         |
| `/trackers/advanced-dsa/roadmap`             | Phase/category roadmap     |
| `/trackers/advanced-dsa/problems`            | Searchable problem table   |
| `/trackers/advanced-dsa/problems/:problemId` | Problem detail             |
| `/trackers/advanced-dsa/revisions`           | Revision manager           |
| `/trackers/advanced-dsa/progress`            | Progress analytics         |
| `/trackers/advanced-dsa/settings`            | Intervals + provider panel |

The sidebar exposes Overview, Roadmap, Problems, Revisions, and Progress. Settings is reachable from
the Revisions page and is intentionally not a sixth nav item. Unknown child routes redirect to the
overview.

### Problem and progress model

- Internal difficulty is `advanced`, `very_advanced`, or `expert`; platform difficulty is kept as
  reported by the provider (`Easy`/`Medium`/`Hard`, a Codeforces rating, or `Unrated`).
- Each problem has techniques and prerequisites, a short description, an estimated time, and one or
  more categories, so filters and analytics can count it in every category it belongs to.
- Statuses match the fundamentals tracker (`not_started`, `attempted`, `solved`,
  `needs_revision`), but attempts are richer: approach, final solution, notes, time and space
  complexity, minutes spent, hints used, and a solved-independently flag. Attempts are immutable.
- Solving a problem schedules the first revision when none is active. Revision outcomes are
  `again`, `hard`, `good`, and `easy`; intervals are configurable per tracker and default to
  `1, 3, 7, 14, 30` days. Only one scheduled revision may exist per problem.
- Analytics stay separate from the fundamentals analytics and cover totals, status counts, category,
  difficulty, and platform completion, recent attempts, upcoming revisions, activity, attempts,
  revision rate, streaks, and weak categories.

### Providers

Every provider is optional and every problem is fully usable offline. Provider adapters only parse
public links/ids and never store credentials.

| Provider   | Links/ids | Manual entry | Automatic lookup | Notes                                                   |
| ---------- | --------- | ------------ | ---------------- | ------------------------------------------------------- |
| LeetCode   | Yes       | Yes          | No               | Link/id parsing only; no undocumented API calls         |
| CSES       | Yes       | Yes          | No               | No official problemset API                              |
| Codeforces | Yes       | Yes          | Yes              | Documented read-only `problemset.problems` metadata API |
| AtCoder    | Yes       | Yes          | No               | Adapter prepared; no official problemset API            |

Automatic Codeforces lookup is best-effort and non-blocking. The Settings provider panel resolves
pasted references locally and can fetch read-only Codeforces metadata on demand. The module remains
usable if the API is unreachable or the request is blocked.

### Seed and duplicate audit

The advanced seed contains **7 phases / 33 categories / 60 problems**:

| Phase                                    | Problems |
| ---------------------------------------- | -------- |
| Advanced Graph Algorithms                | 9        |
| Network Flow & Advanced Graph Theory     | 9        |
| Advanced Dynamic Programming             | 9        |
| Advanced Data Structures & Range Queries | 8        |
| Advanced Tree Algorithms                 | 8        |
| Advanced String Algorithms               | 9        |
| Computational Geometry                   | 8        |

Problems: 31 LeetCode, 20 CSES, 7 Codeforces, 2 AtCoder. Internal difficulty: 10 Advanced,
19 Very Advanced, 31 Expert. The 60 problems produce 109 category mappings.

Before writing the seed, every candidate was compared with the 68 fundamentals problems by
platform + external id, slug, normalized title, normalized URL, and known equivalent statements.
**Zero duplicates were found, so nothing was skipped or replaced.** The seed migration still
contains a guard that raises an exception if any advanced problem ever collides with a fundamentals
problem, and the same signals are covered by `src/features/advanced-dsa/lib/duplicates.ts` tests.
All LeetCode ids/slugs, CSES task ids, Codeforces contest/index pairs, and AtCoder task ids were
checked against public datasets or official pages; nothing was left unverified.

## Frontend data flow

1. `AuthProvider` subscribes to `supabase.auth.onAuthStateChange` and restores the session.
2. `SessionProvider` loads the profile/preferences and tracker catalog/registrations once the user is
   authenticated, and clears them on sign-out.
3. Pages read Zustand stores (`auth`, `account`, `trackers`, `theme`, `dsa`, `advanced-dsa`,
   integration) and call feature APIs.
4. Opening the DSA tracker calls `ensureUserTracker` (idempotent upsert), then `useDsaStore.load`
   fetches the global roadmap and the user's private snapshot in parallel.
5. The DSA store keeps a `Map<problemId, progress>` for fast joins with roadmap problems. A solved
   attempt upserts progress, writes an immutable attempt, and creates the first scheduled revision
   when none exists.
6. Completing a revision records its outcome, advances or repeats the configured interval, and
   schedules the next review. `again`/`hard` repeat the interval; `good` advances one step and `easy`
   advances two; the cycle ends after the final interval for `good`/`easy`.
7. The integration store loads the connection, imports, and sync runs for the active tracker. Applying
   verified imports calls `useDsaStore.applyExternalSolves`, then marks the import rows applied.
8. Opening the advanced tracker ensures a `user_trackers` row with `tracker_id = 'advanced-dsa'`, then
   `useAdvancedDsaStore.load` fetches the advanced roadmap and the user's snapshot (progress,
   attempts, revisions, settings) in one snapshot request. Mutations update the store optimistically
   through explicit actions and refresh derived state from the returned rows.
9. Errors are normalized by `src/lib/errors.ts`, which also maps missing-table/permission errors to
   actionable setup guidance.

## Environment and security notes

- `.env.local` is ignored by git. Only `.env.example` is committed.
- `VITE_*` variables are public by definition. Never place privileged keys in them.
- RLS is the security boundary; the anon key alone cannot read another user's rows.
- Analytics and integration queries are scoped to the current user's tracker row.
- If you regenerate Supabase types with the CLI, replace
  `src/services/supabase/database.types.ts` and keep the exported helpers (`Tables`, `TablesInsert`,
  `TablesUpdate`, `Enums`) used by the feature APIs.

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
- Analytics attempt/revision rates, solved timeline, activity buckets, consistency streaks, and weak
  topics
- Integration slug/title/number matching, roadmap-only selection and newest-per-problem
  deduplication, manual-import parsing and deduplication, LeetCode profile/submission mapping, and
  Edge Function proxy error handling
- Advanced progress totals, multi-category aggregation, difficulty/platform grouping, problem views,
  and recent activity
- Advanced roadmap search and combined category/difficulty/platform/status/technique filters
- Advanced revision scheduling, interval validation, and due-date classification
- Advanced attempt/revision analytics, solved timeline, activity buckets, consistency, and weak
  categories
- Advanced provider reference parsing, provider capability detection, Codeforces problemset mapping,
  and cross-tracker duplicate detection by platform id, slug, title, URL, and equivalent statement

Run:

```bash
corepack pnpm test
```

Tests do not require a Supabase project.

## Deployment

TrackBase is a static SPA backed by hosted Supabase.

### Vercel frontend

1. Import the repository into Vercel.
2. Framework preset: **Vite**. Build command: `corepack pnpm build`. Output directory: `dist`.
3. Add the two public environment variables in **Vercel → Project → Settings → Environment
   Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Because the app uses client-side routing, ensure an SPA fallback serves `index.html` for unknown
   paths. Vercel's Vite preset usually handles this; if not, add a rewrite:

   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```

5. Add the deployed origin (for example `https://your-app.vercel.app`) to **Supabase Auth → URL
   Configuration → Site URL / Redirect URLs**.

### GitHub Actions deployment

`.github/workflows/deploy.yml` runs the local checks on every push and pull request, then deploys
`main` to Vercel. The deploy job builds with `vercel build`, which pulls the project's environment
variables from Vercel, so the Supabase values only need to be configured there.

Add these repository secrets (**Settings → Secrets and variables → Actions**):

| Secret              | Where to find it                                       |
| ------------------- | ------------------------------------------------------ |
| `VERCEL_TOKEN`      | Vercel → Account Settings → Tokens                     |
| `VERCEL_ORG_ID`     | Vercel project → Settings → General → Team/Project IDs |
| `VERCEL_PROJECT_ID` | Vercel project → Settings → General → Team/Project IDs |

The workflow runs `format:check`, `lint`, `typecheck`, `test`, and `build` with Node 22 and pnpm 10
before any deploy, so a red check blocks production. `vercel.json` keeps the Vite build command,
`dist` output directory, and SPA rewrite used by both the CLI and the Vercel dashboard.

### Hosted Supabase

1. Create a project and wait for the database to be ready.
2. Copy the project URL and anon key into the Vercel environment variables.
3. Apply all migrations in filename order with `supabase db push` or the SQL editor.
4. Enable the Email auth provider and configure the production redirect URLs.
5. Deploy the optional LeetCode proxy with `supabase functions deploy leetcode-proxy` if you want
   automatic profile lookup and submission sync. Manual import works without it.
6. Confirm that the `dsa-learning` tracker definition and 68-problem roadmap are present, plus the
   `advanced-dsa` tracker definition and its 60-problem advanced roadmap.

### Free-tier guidance

Supabase and Vercel offer free tiers that are sufficient for personal use, but quotas and policies
change. A free Supabase project may pause after inactivity, and free-tier limits apply to database
size, bandwidth, and auth usage. Treat free tiers as a starting point, verify current limits before
relying on them, and keep a plan for backups or a paid tier if the tracker becomes important to you.

## Persistence verification checklist

This repository does not ship credentials or a bundled database. To verify persistence end to end,
apply the migrations, add the environment variables, then:

1. Open the DSA tracker and confirm the seeded 5 phases / 14 topics / 68 problems load.
2. Open **Analytics** and confirm empty states appear before activity, then fill in after logging an
   attempt.
3. Log an attempt, edit notes, and refresh to confirm the problem detail is retained.
4. Mark a problem solved and confirm a revision appears with the first configured interval.
5. Complete that revision with an outcome and confirm the next due date advances (or the cycle ends
   after the final interval).
6. In **Settings**, save the LeetCode username. If the `leetcode-proxy` function is deployed, run a
   profile lookup and submission sync; otherwise use manual import. Match an import and apply it, then
   confirm the problem becomes solved, an attempt is recorded, and sync history shows the run.
7. Confirm a second user cannot read the first user's progress or integration rows (RLS).
8. Register the **Advanced DSA Tracker**, confirm 7 phases / 33 categories / 60 problems load, and
   confirm the fundamentals roadmap and stats are unchanged.
9. Log an advanced attempt with approach, solution, complexities, minutes, and hints; refresh and
   confirm the snapshot fields persist. Mark it solved and confirm a revision is scheduled.
10. Complete the advanced revision and confirm the next interval follows the configured list. From
    **Revisions → Intervals**, change the intervals and confirm new reviews use them.
11. Confirm advanced category/difficulty/platform/status filters and the Progress page update, and
    confirm a second user cannot read the first user's advanced rows (RLS).

`corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test`, and `corepack pnpm build` pass
locally without a database.

## Scope, limitations, and future improvements

Implemented:

- Project scaffold, design system, responsive app shell
- Supabase client, typed schema, migrations, and RLS
- Email/password auth, protected routes, profile and preferences
- Tracker catalog, registration/removal, dashboard
- DSA overview, roadmap, problem table, detail view, attempts, notes, revisions
- Recharts analytics with useful empty states
- Provider-abstracted LeetCode integration, optional Supabase Edge Function proxy, manual import, and
  verified application
- Tracker-specific settings and consistent navigation
- Independent **Advanced DSA Tracker**: 7-phase roadmap, 60 curated problems, multi-category
  metadata, rich immutable attempts, revisions, provider adapters, and separate analytics
- Reusable loading/empty/error/dialog/table/chart components and toast feedback

Deliberately deferred or limited:

- Live Supabase persistence is not verified in this workspace unless a project/database is configured.
- LeetCode automatic lookup depends on an unofficial public endpoint and on deploying the Edge
  Function proxy; manual import is the guaranteed path.
- No background email/push reminders (intervals and due dates are stored).
- No user-created/custom problems; the seeded roadmap is the trackable set.
- No submission-code storage, private data, or credential handling.
- Advanced providers are link/manual first. Only Codeforces uses a documented API and only for
  metadata; LeetCode, CSES, and AtCoder have no automatic sync.
- Advanced problems are seeded content; there is no user-created advanced problem workflow.
- Additional tracker modules (projects, certifications, reading, goals) are not implemented, but the
  module registry and shared shell are ready for them.

Future improvements:

- Add more coding-platform providers through the existing provider registry.
- Expand advanced provider support if stable, documented APIs become available.
- Add background reminder delivery.
- Add export/import for user data and broader analytics date ranges.
