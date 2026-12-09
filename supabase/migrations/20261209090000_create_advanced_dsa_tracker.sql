-- Advanced DSA Tracker — schema
--
-- A second, independent tracker module. It does not read or write any of the
-- DSA Learning Tracker tables and does not change the existing roadmap. Global
-- roadmap content (phases, categories, problems, sources) is read-only to
-- clients. User state is scoped to a user_trackers row whose tracker_id is
-- 'advanced-dsa'.
--
-- Design:
--   * Problems belong to one advanced phase and can belong to many categories.
--   * A problem can have several provider sources. One source is primary.
--   * Progress, attempts, and revisions mirror the learning tracker's proven
--     shape but carry richer attempt metadata (approach, solution, time spent,
--     hints used, solved independently).
--   * Attempts are immutable: a trigger rejects updates.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.advanced_difficulty as enum ('advanced', 'very_advanced', 'expert');
create type public.advanced_problem_status as enum (
  'not_started',
  'attempted',
  'solved',
  'needs_revision'
);
create type public.advanced_attempt_outcome as enum ('attempted', 'solved', 'needs_revision');
create type public.advanced_revision_status as enum ('scheduled', 'completed', 'skipped');
create type public.advanced_revision_outcome as enum ('again', 'hard', 'good', 'easy');

-- ---------------------------------------------------------------------------
-- Ownership helper
-- ---------------------------------------------------------------------------

create or replace function public.is_advanced_dsa_tracker_owner(p_user_tracker_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_trackers ut
    where ut.id = p_user_tracker_id
      and ut.user_id = (select auth.uid())
      and ut.tracker_id = 'advanced-dsa'
  );
$$;

comment on function public.is_advanced_dsa_tracker_owner(uuid) is
  'True when the current user owns the given user_tracker row and it is the advanced-dsa tracker.';

revoke all on function public.is_advanced_dsa_tracker_owner(uuid) from public;
grant execute on function public.is_advanced_dsa_tracker_owner(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Global roadmap content
-- ---------------------------------------------------------------------------

create table public.advanced_phases (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint advanced_phases_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint advanced_phases_title_length check (char_length(title) between 1 and 100),
  constraint advanced_phases_description_length check (char_length(description) <= 800),
  constraint advanced_phases_sort_order check (sort_order >= 0)
);

comment on table public.advanced_phases is
  'Global advanced DSA roadmap phases. Content is independent of user progress.';

create trigger advanced_phases_set_updated_at
before update on public.advanced_phases
for each row execute function public.set_updated_at();

create table public.advanced_problem_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint advanced_problem_categories_slug_format check (
    slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  ),
  constraint advanced_problem_categories_title_length check (char_length(title) between 1 and 100),
  constraint advanced_problem_categories_description_length check (char_length(description) <= 600),
  constraint advanced_problem_categories_sort_order check (sort_order >= 0)
);

comment on table public.advanced_problem_categories is
  'Cross-cutting advanced DSA categories. A problem can belong to several categories.';

create trigger advanced_problem_categories_set_updated_at
before update on public.advanced_problem_categories
for each row execute function public.set_updated_at();

create table public.advanced_problems (
  id uuid primary key default gen_random_uuid(),
  phase_id uuid not null references public.advanced_phases (id) on delete restrict,
  slug text not null unique,
  title text not null,
  platform text not null,
  external_id text not null,
  url text,
  platform_difficulty text,
  internal_difficulty public.advanced_difficulty not null,
  description text not null default '',
  techniques text[] not null default '{}',
  prerequisites text[] not null default '{}',
  estimated_minutes integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint advanced_problems_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint advanced_problems_title_length check (char_length(title) between 1 and 200),
  constraint advanced_problems_platform_length check (char_length(platform) between 1 and 80),
  constraint advanced_problems_external_id_length check (char_length(external_id) between 1 and 64),
  constraint advanced_problems_platform_difficulty_length check (
    platform_difficulty is null or char_length(platform_difficulty) <= 48
  ),
  constraint advanced_problems_url_format check (url is null or url ~* '^https?://'),
  constraint advanced_problems_description_length check (char_length(description) <= 1200),
  constraint advanced_problems_techniques_count check (cardinality(techniques) between 1 and 20),
  constraint advanced_problems_prerequisites_count check (cardinality(prerequisites) <= 20),
  constraint advanced_problems_estimated_minutes check (
    estimated_minutes is null or estimated_minutes between 5 and 10000
  ),
  constraint advanced_problems_platform_external_key unique (platform, external_id)
);

comment on table public.advanced_problems is
  'Global advanced problem library. Problems are never shared with the learning tracker.';

create index advanced_problems_phase_idx on public.advanced_problems (phase_id);
create index advanced_problems_platform_idx on public.advanced_problems (platform);
create index advanced_problems_difficulty_idx on public.advanced_problems (internal_difficulty);
create index advanced_problems_techniques_idx on public.advanced_problems using gin (techniques);
create unique index advanced_problems_url_key
  on public.advanced_problems (lower(url))
  where url is not null;

create trigger advanced_problems_set_updated_at
before update on public.advanced_problems
for each row execute function public.set_updated_at();

create table public.advanced_problem_category_mapping (
  problem_id uuid not null references public.advanced_problems (id) on delete cascade,
  category_id uuid not null references public.advanced_problem_categories (id) on delete cascade,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (problem_id, category_id),
  constraint advanced_problem_category_mapping_sort_order check (sort_order >= 0)
);

comment on table public.advanced_problem_category_mapping is
  'Many-to-many links between advanced problems and categories.';

create index advanced_problem_category_mapping_category_idx
  on public.advanced_problem_category_mapping (category_id, sort_order);
create index advanced_problem_category_mapping_problem_idx
  on public.advanced_problem_category_mapping (problem_id);

create table public.advanced_problem_sources (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.advanced_problems (id) on delete cascade,
  provider_id text not null,
  external_id text not null,
  url text,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  constraint advanced_problem_sources_provider_format check (
    provider_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  ),
  constraint advanced_problem_sources_external_id_length check (
    char_length(external_id) between 1 and 128
  ),
  constraint advanced_problem_sources_url_format check (url is null or url ~* '^https?://'),
  constraint advanced_problem_sources_provider_external_key unique (
    problem_id,
    provider_id,
    external_id
  )
);

comment on table public.advanced_problem_sources is
  'Provider references for an advanced problem. No credentials or private data are stored.';

create unique index advanced_problem_sources_one_primary_idx
  on public.advanced_problem_sources (problem_id)
  where is_primary;
create index advanced_problem_sources_provider_idx
  on public.advanced_problem_sources (provider_id, external_id);

-- ---------------------------------------------------------------------------
-- User-specific advanced DSA state
-- ---------------------------------------------------------------------------

create table public.advanced_settings (
  user_tracker_id uuid primary key references public.user_trackers (id) on delete cascade,
  revision_intervals integer[] not null default '{1,3,7,14,30}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint advanced_settings_interval_count check (
    cardinality(revision_intervals) between 1 and 10
  ),
  constraint advanced_settings_interval_values check (0 < all (revision_intervals))
);

comment on table public.advanced_settings is
  'Per-tracker revision preferences for the advanced DSA module.';

create trigger advanced_settings_set_updated_at
before update on public.advanced_settings
for each row execute function public.set_updated_at();

create table public.advanced_problem_progress (
  id uuid primary key default gen_random_uuid(),
  user_tracker_id uuid not null references public.user_trackers (id) on delete cascade,
  problem_id uuid not null references public.advanced_problems (id) on delete cascade,
  status public.advanced_problem_status not null default 'not_started',
  approach text not null default '',
  solution text not null default '',
  notes text not null default '',
  time_complexity text not null default '',
  space_complexity text not null default '',
  time_spent_minutes integer,
  hints_used integer not null default 0,
  solved_independently boolean not null default false,
  last_attempted_at timestamptz,
  solved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint advanced_problem_progress_user_problem_key unique (user_tracker_id, problem_id),
  constraint advanced_problem_progress_approach_length check (char_length(approach) <= 20000),
  constraint advanced_problem_progress_solution_length check (char_length(solution) <= 30000),
  constraint advanced_problem_progress_notes_length check (char_length(notes) <= 10000),
  constraint advanced_problem_progress_time_length check (char_length(time_complexity) <= 60),
  constraint advanced_problem_progress_space_length check (char_length(space_complexity) <= 60),
  constraint advanced_problem_progress_time_spent check (
    time_spent_minutes is null or time_spent_minutes between 0 and 100000
  ),
  constraint advanced_problem_progress_hints check (hints_used between 0 and 100),
  constraint advanced_problem_progress_not_started_dates check (
    status <> 'not_started' or (solved_at is null and last_attempted_at is null)
  )
);

comment on table public.advanced_problem_progress is
  'Private per-user state for a global advanced problem, including reasoning and solution notes.';

create index advanced_problem_progress_status_idx
  on public.advanced_problem_progress (user_tracker_id, status);
create index advanced_problem_progress_solved_idx
  on public.advanced_problem_progress (user_tracker_id, solved_at desc);

create trigger advanced_problem_progress_set_updated_at
before update on public.advanced_problem_progress
for each row execute function public.set_updated_at();

create table public.advanced_problem_attempts (
  id uuid primary key default gen_random_uuid(),
  user_tracker_id uuid not null references public.user_trackers (id) on delete cascade,
  problem_id uuid not null references public.advanced_problems (id) on delete cascade,
  outcome public.advanced_attempt_outcome not null,
  approach text not null default '',
  solution text not null default '',
  notes text not null default '',
  time_complexity text not null default '',
  space_complexity text not null default '',
  time_spent_minutes integer,
  hints_used integer not null default 0,
  solved_independently boolean not null default false,
  attempted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint advanced_problem_attempts_approach_length check (char_length(approach) <= 20000),
  constraint advanced_problem_attempts_solution_length check (char_length(solution) <= 30000),
  constraint advanced_problem_attempts_notes_length check (char_length(notes) <= 10000),
  constraint advanced_problem_attempts_time_length check (char_length(time_complexity) <= 60),
  constraint advanced_problem_attempts_space_length check (char_length(space_complexity) <= 60),
  constraint advanced_problem_attempts_time_spent check (
    time_spent_minutes is null or time_spent_minutes between 0 and 100000
  ),
  constraint advanced_problem_attempts_hints check (hints_used between 0 and 100)
);

comment on table public.advanced_problem_attempts is
  'Immutable history of advanced problem attempts, including approach and solution snapshots.';

create index advanced_problem_attempts_user_time_idx
  on public.advanced_problem_attempts (user_tracker_id, attempted_at desc);
create index advanced_problem_attempts_problem_time_idx
  on public.advanced_problem_attempts (user_tracker_id, problem_id, attempted_at desc);

create or replace function public.reject_advanced_attempt_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Advanced DSA attempts are immutable and cannot be updated';
end;
$$;

create trigger advanced_problem_attempts_immutable
before update on public.advanced_problem_attempts
for each row execute function public.reject_advanced_attempt_update();

create table public.advanced_problem_revisions (
  id uuid primary key default gen_random_uuid(),
  user_tracker_id uuid not null references public.user_trackers (id) on delete cascade,
  problem_id uuid not null references public.advanced_problems (id) on delete cascade,
  due_at timestamptz not null,
  interval_days integer not null,
  interval_index integer not null default 0,
  status public.advanced_revision_status not null default 'scheduled',
  outcome public.advanced_revision_outcome,
  notes text not null default '',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint advanced_problem_revisions_interval_days check (interval_days between 1 and 365),
  constraint advanced_problem_revisions_interval_index check (interval_index between 0 and 9),
  constraint advanced_problem_revisions_notes_length check (char_length(notes) <= 4000),
  constraint advanced_problem_revisions_completed_outcome check (
    (status = 'completed' and outcome is not null and completed_at is not null)
    or (status <> 'completed' and outcome is null and completed_at is null)
  )
);

comment on table public.advanced_problem_revisions is
  'Scheduled spaced-repetition revisions for advanced problems and their outcomes.';

create unique index advanced_problem_revisions_one_scheduled_idx
  on public.advanced_problem_revisions (user_tracker_id, problem_id)
  where status = 'scheduled';
create index advanced_problem_revisions_due_idx
  on public.advanced_problem_revisions (user_tracker_id, status, due_at);
create index advanced_problem_revisions_problem_idx
  on public.advanced_problem_revisions (user_tracker_id, problem_id, created_at desc);

create trigger advanced_problem_revisions_set_updated_at
before update on public.advanced_problem_revisions
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.advanced_phases enable row level security;
alter table public.advanced_problem_categories enable row level security;
alter table public.advanced_problems enable row level security;
alter table public.advanced_problem_category_mapping enable row level security;
alter table public.advanced_problem_sources enable row level security;
alter table public.advanced_settings enable row level security;
alter table public.advanced_problem_progress enable row level security;
alter table public.advanced_problem_attempts enable row level security;
alter table public.advanced_problem_revisions enable row level security;

create policy "Authenticated users can view advanced DSA phases"
on public.advanced_phases for select
to authenticated
using (true);

create policy "Authenticated users can view advanced DSA categories"
on public.advanced_problem_categories for select
to authenticated
using (true);

create policy "Authenticated users can view advanced DSA problems"
on public.advanced_problems for select
to authenticated
using (true);

create policy "Authenticated users can view advanced DSA category links"
on public.advanced_problem_category_mapping for select
to authenticated
using (true);

create policy "Authenticated users can view advanced DSA problem sources"
on public.advanced_problem_sources for select
to authenticated
using (true);

create policy "Users can manage their own advanced DSA settings"
on public.advanced_settings for all
to authenticated
using (public.is_advanced_dsa_tracker_owner(user_tracker_id))
with check (public.is_advanced_dsa_tracker_owner(user_tracker_id));

create policy "Users can manage their own advanced DSA progress"
on public.advanced_problem_progress for all
to authenticated
using (public.is_advanced_dsa_tracker_owner(user_tracker_id))
with check (public.is_advanced_dsa_tracker_owner(user_tracker_id));

create policy "Users can manage their own advanced DSA attempts"
on public.advanced_problem_attempts for all
to authenticated
using (public.is_advanced_dsa_tracker_owner(user_tracker_id))
with check (public.is_advanced_dsa_tracker_owner(user_tracker_id));

create policy "Users can manage their own advanced DSA revisions"
on public.advanced_problem_revisions for all
to authenticated
using (public.is_advanced_dsa_tracker_owner(user_tracker_id))
with check (public.is_advanced_dsa_tracker_owner(user_tracker_id));

-- ---------------------------------------------------------------------------
-- Grants (RLS remains the security boundary)
-- ---------------------------------------------------------------------------

grant select on public.advanced_phases to authenticated;
grant select on public.advanced_problem_categories to authenticated;
grant select on public.advanced_problems to authenticated;
grant select on public.advanced_problem_category_mapping to authenticated;
grant select on public.advanced_problem_sources to authenticated;

grant select, insert, update, delete on public.advanced_settings to authenticated;
grant select, insert, update, delete on public.advanced_problem_progress to authenticated;
grant select, insert, delete on public.advanced_problem_attempts to authenticated;
grant select, insert, update, delete on public.advanced_problem_revisions to authenticated;
