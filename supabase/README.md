# Supabase

Apply the SQL files in `migrations/` in filename order. They are written for a fresh Supabase
project:

1. `20261206090000_create_shared_platform.sql`
2. `20261206090100_create_dsa_learning_tracker.sql`
3. `20261206100000_redesign_dsa_learning_tracker.sql`
4. `20261206100100_seed_dsa_roadmap.sql`
5. `20261206110000_add_dsa_integrations.sql`
6. `20261209090000_create_advanced_dsa_tracker.sql`
7. `20261209090100_seed_advanced_dsa_roadmap.sql` — idempotent advanced seed + cross-tracker duplicate guard
8. `20261209100000_add_advanced_dsa_integrations.sql` — optional advanced LeetCode integration tables
9. `20261209110000_add_integration_auto_sync.sql` — optional `auto_sync` preference on integration accounts
10. `20261209120000_create_logic_puzzle_tracker.sql` — independent Logic Puzzle Tracker schema, ownership helpers, triggers, and RLS
11. `20261209120100_seed_logic_puzzle_library.sql` — idempotent seed for 8 configurable categories, 33 logic puzzles, mappings, provenance sources, and duplicate guards

Using the Supabase CLI:

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

Or paste each file into the Supabase SQL editor, in order.

The shared migration creates the auth bootstrap trigger, so new users automatically receive a
`profiles` row and a `user_settings` row. It also backfills those rows for existing auth users.

The DSA migration is intentionally separate from the shared platform schema. The redesign migration
replaces the foundation-stage DSA placeholder tables with global roadmap metadata (`dsa_phases`,
`dsa_topics`, `dsa_problems`, topic/problem links, and prerequisites) and private user state
(`dsa_settings`, `dsa_user_progress`, `dsa_attempts`, `dsa_revisions`). The seed migration is
idempotent and can be re-run to refresh roadmap content without touching user progress.

The optional integration migration adds tracker-scoped `dsa_integration_accounts`,
`dsa_integration_sync_runs`, and `dsa_integration_imports` tables with RLS. They store only a public
username, public submission summaries, and sync history — never passwords, cookies, or tokens. The
DSA tracker remains fully functional if the table is empty or the migration is skipped.

The advanced migrations create a second, independent tracker. The schema migration adds
`advanced_phases`, `advanced_problem_categories`, `advanced_problems`,
`advanced_problem_category_mapping`, `advanced_problem_sources`, `advanced_settings`,
`advanced_problem_progress`, `advanced_problem_attempts` (immutable), and
`advanced_problem_revisions`, plus `public.is_advanced_dsa_tracker_owner(uuid)` and RLS scoped to
`tracker_id = 'advanced-dsa'`. The seed migration is idempotent and inserts 7 phases, 33 categories,
60 problems, category mappings, and provider sources. It also raises an exception if any advanced
problem collides with a fundamentals problem by platform+number, slug, normalized title, or URL, so
the two roadmaps can never silently overlap. It never reads or modifies a `dsa_*` row.

## Edge Functions

`functions/leetcode-proxy/index.ts` is an optional Deno Edge Function that performs public LeetCode
GraphQL reads server-to-server, because the browser cannot call `leetcode.com/graphql` directly.
It only supports two fixed public queries (`profile` and `submissions`), validates the username,
requires a signed-in Supabase user, and never accepts credentials or arbitrary GraphQL.

Deploy it once per project:

```bash
supabase login
supabase link --project-ref <your-project-ref>
supabase functions deploy leetcode-proxy
```

`config.toml` keeps JWT verification enabled (`verify_jwt = true`), and no function secrets are
needed: `SUPABASE_URL` and `SUPABASE_ANON_KEY` are injected automatically. Manual submission import
in the app works whether or not the function is deployed.

Future tracker modules should follow the same pattern: keep tracker-specific tables in their own
migration and scope RLS to ownership of a `user_trackers` row with the matching tracker id.

The frontend only uses the public anon key. Never add the service-role key to `VITE_*` variables.
