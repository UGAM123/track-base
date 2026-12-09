-- DSA Learning Tracker — coding platform integrations
--
-- Isolated, tracker-scoped integration storage for external coding platforms
-- such as LeetCode. The DSA tracker keeps working when these tables are empty,
-- when a provider is unavailable, or when a user only imports submissions
-- manually. No credentials, session cookies, or tokens are stored.
--
-- Design:
--   * Every row is private to the owner of a DSA user_tracker (RLS).
--   * Provider identifiers are plain text so new platforms can be added
--     without a schema migration.
--   * Imported submissions stay "pending" until the user explicitly verifies
--     a roadmap match and applies the progress update.

create type public.dsa_integration_sync_status as enum ('success', 'partial', 'error');
create type public.dsa_integration_import_status as enum ('pending', 'applied', 'ignored');
create type public.dsa_integration_match_confidence as enum (
  'exact',
  'slug',
  'title',
  'manual',
  'none'
);

-- ---------------------------------------------------------------------------
-- Provider associations
-- ---------------------------------------------------------------------------

create table public.dsa_integration_accounts (
  id uuid primary key default gen_random_uuid(),
  user_tracker_id uuid not null references public.user_trackers (id) on delete cascade,
  provider_id text not null,
  external_username text not null,
  display_name text not null default '',
  profile_url text,
  last_profile_sync_at timestamptz,
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dsa_integration_accounts_provider_key unique (user_tracker_id, provider_id),
  constraint dsa_integration_accounts_provider_format check (
    provider_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  ),
  constraint dsa_integration_accounts_username_length check (
    char_length(external_username) between 1 and 120
  ),
  constraint dsa_integration_accounts_display_name_length check (
    char_length(display_name) <= 160
  ),
  constraint dsa_integration_accounts_profile_url_format check (
    profile_url is null or profile_url ~* '^https?://'
  )
);

comment on table public.dsa_integration_accounts is
  'Public coding-platform usernames linked to a private DSA tracker. Never stores credentials.';

create trigger dsa_integration_accounts_set_updated_at
before update on public.dsa_integration_accounts
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Sync history
-- ---------------------------------------------------------------------------

create table public.dsa_integration_sync_runs (
  id uuid primary key default gen_random_uuid(),
  user_tracker_id uuid not null references public.user_trackers (id) on delete cascade,
  provider_id text not null,
  kind text not null default 'submissions',
  status public.dsa_integration_sync_status not null default 'success',
  message text not null default '',
  error_code text,
  imported_count integer not null default 0,
  matched_count integer not null default 0,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  constraint dsa_integration_sync_runs_provider_format check (
    provider_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  ),
  constraint dsa_integration_sync_runs_kind_check check (
    kind in ('profile', 'submissions', 'manual')
  ),
  constraint dsa_integration_sync_runs_message_length check (char_length(message) <= 2000),
  constraint dsa_integration_sync_runs_error_code_length check (
    error_code is null or char_length(error_code) <= 80
  ),
  constraint dsa_integration_sync_runs_counts check (
    imported_count >= 0 and matched_count >= 0
  )
);

comment on table public.dsa_integration_sync_runs is
  'Human-readable history of profile lookups, sync attempts, and manual imports.';

create index dsa_integration_sync_runs_recent_idx
  on public.dsa_integration_sync_runs (user_tracker_id, provider_id, started_at desc);

-- ---------------------------------------------------------------------------
-- Imported submissions
-- ---------------------------------------------------------------------------

create table public.dsa_integration_imports (
  id uuid primary key default gen_random_uuid(),
  user_tracker_id uuid not null references public.user_trackers (id) on delete cascade,
  sync_run_id uuid references public.dsa_integration_sync_runs (id) on delete set null,
  provider_id text not null,
  external_id text not null,
  problem_slug text not null,
  problem_title text not null default '',
  problem_number text,
  difficulty text,
  status text not null default 'Accepted',
  language text,
  submitted_at timestamptz not null default now(),
  matched_problem_id uuid references public.dsa_problems (id) on delete set null,
  match_confidence public.dsa_integration_match_confidence not null default 'none',
  import_status public.dsa_integration_import_status not null default 'pending',
  raw jsonb not null default '{}'::jsonb,
  applied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dsa_integration_imports_provider_format check (
    provider_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  ),
  constraint dsa_integration_imports_external_key unique (
    user_tracker_id,
    provider_id,
    external_id
  ),
  constraint dsa_integration_imports_slug_length check (char_length(problem_slug) between 1 and 220),
  constraint dsa_integration_imports_title_length check (char_length(problem_title) <= 220),
  constraint dsa_integration_imports_number_length check (
    problem_number is null or char_length(problem_number) <= 32
  ),
  constraint dsa_integration_imports_difficulty_length check (
    difficulty is null or char_length(difficulty) <= 32
  ),
  constraint dsa_integration_imports_status_length check (char_length(status) between 1 and 80),
  constraint dsa_integration_imports_language_length check (
    language is null or char_length(language) <= 64
  ),
  constraint dsa_integration_imports_raw_object check (jsonb_typeof(raw) = 'object'),
  constraint dsa_integration_imports_applied_at check (
    import_status <> 'applied' or applied_at is not null
  )
);

comment on table public.dsa_integration_imports is
  'Imported external submissions awaiting user verification before progress is changed.';

create index dsa_integration_imports_review_idx
  on public.dsa_integration_imports (user_tracker_id, provider_id, import_status, submitted_at desc);
create index dsa_integration_imports_problem_idx
  on public.dsa_integration_imports (matched_problem_id);

create trigger dsa_integration_imports_set_updated_at
before update on public.dsa_integration_imports
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.dsa_integration_accounts enable row level security;
alter table public.dsa_integration_sync_runs enable row level security;
alter table public.dsa_integration_imports enable row level security;

create policy "Users can manage their own DSA integration accounts"
on public.dsa_integration_accounts for all
to authenticated
using (public.is_dsa_tracker_owner(user_tracker_id))
with check (public.is_dsa_tracker_owner(user_tracker_id));

create policy "Users can manage their own DSA sync history"
on public.dsa_integration_sync_runs for all
to authenticated
using (public.is_dsa_tracker_owner(user_tracker_id))
with check (public.is_dsa_tracker_owner(user_tracker_id));

create policy "Users can manage their own DSA imported submissions"
on public.dsa_integration_imports for all
to authenticated
using (public.is_dsa_tracker_owner(user_tracker_id))
with check (public.is_dsa_tracker_owner(user_tracker_id));

-- ---------------------------------------------------------------------------
-- Grants (RLS remains the security boundary)
-- ---------------------------------------------------------------------------

grant select, insert, update, delete on public.dsa_integration_accounts to authenticated;
grant select, insert, update, delete on public.dsa_integration_sync_runs to authenticated;
grant select, insert, update, delete on public.dsa_integration_imports to authenticated;
