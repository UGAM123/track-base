# Supabase

Apply the SQL files in `migrations/` in filename order. They are written for a fresh Supabase
project:

1. `20261206090000_create_shared_platform.sql`
2. `20261206090100_create_dsa_learning_tracker.sql`
3. `20261206100000_redesign_dsa_learning_tracker.sql`
4. `20261206100100_seed_dsa_roadmap.sql`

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

Future tracker modules should follow the same pattern: keep tracker-specific tables in their own
migration and scope RLS to ownership of a `user_trackers` row with the matching tracker id.

The frontend only uses the public anon key. Never add the service-role key to `VITE_*` variables.
