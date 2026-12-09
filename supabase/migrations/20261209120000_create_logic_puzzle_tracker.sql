-- Logic Puzzle Tracker — schema
--
-- A completely independent tracker module for logical reasoning practice.
-- It does not read or write any DSA Learning Tracker or Advanced DSA Tracker
-- tables and shares no problem schema with them.
--
-- Design:
--   * Seeded categories and puzzles have user_tracker_id IS NULL and are
--     read-only to authenticated users.
--   * Users can also create private custom categories and manual puzzles
--     scoped to their own logic-puzzles user_trackers row.
--   * Progress, immutable attempt logs, and spaced-repetition revisions are
--     strictly isolated to the authenticated owner via RLS.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.logic_puzzle_difficulty as enum (
  'beginner',
  'intermediate',
  'advanced',
  'expert'
);

create type public.logic_puzzle_status as enum (
  'not_started',
  'attempted',
  'solved',
  'needs_revision'
);

create type public.logic_puzzle_attempt_outcome as enum (
  'attempted',
  'solved',
  'needs_revision'
);

create type public.logic_puzzle_revision_status as enum (
  'scheduled',
  'completed',
  'skipped'
);

create type public.logic_puzzle_revision_outcome as enum (
  'again',
  'hard',
  'good',
  'easy'
);

create type public.logic_puzzle_provenance as enum (
  'original',
  'adapted_classic',
  'independently_authored',
  'external_reference'
);

create type public.logic_puzzle_workspace_type as enum (
  'none',
  'truth_table',
  'deduction_grid',
  'weighing_scale',
  'water_jugs',
  'crossing_tracker'
);

-- ---------------------------------------------------------------------------
-- Ownership and visibility helpers
-- ---------------------------------------------------------------------------

create or replace function public.is_logic_puzzle_tracker_owner(p_user_tracker_id uuid)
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
      and ut.tracker_id = 'logic-puzzles'
  );
$$;

comment on function public.is_logic_puzzle_tracker_owner(uuid) is
  'True when the current user owns the given user_tracker row and it is the logic-puzzles tracker.';

revoke all on function public.is_logic_puzzle_tracker_owner(uuid) from public;
grant execute on function public.is_logic_puzzle_tracker_owner(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Categories (global seeded + user-configurable custom categories)
-- ---------------------------------------------------------------------------

create table public.logic_puzzle_categories (
  id uuid primary key default gen_random_uuid(),
  user_tracker_id uuid references public.user_trackers (id) on delete cascade,
  slug text not null,
  title text not null,
  description text not null default '',
  example_topics text[] not null default '{}',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint logic_puzzle_categories_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint logic_puzzle_categories_title_length check (char_length(title) between 1 and 100),
  constraint logic_puzzle_categories_description_length check (char_length(description) <= 800),
  constraint logic_puzzle_categories_examples_count check (cardinality(example_topics) <= 20),
  constraint logic_puzzle_categories_sort_order check (sort_order >= 0)
);

comment on table public.logic_puzzle_categories is
  'Configurable logic puzzle categories. Rows with user_tracker_id IS NULL are global; non-null rows are user-defined.';

create unique index logic_puzzle_categories_global_slug_key
  on public.logic_puzzle_categories (slug)
  where user_tracker_id is null;

create unique index logic_puzzle_categories_user_slug_key
  on public.logic_puzzle_categories (user_tracker_id, slug)
  where user_tracker_id is not null;

create index logic_puzzle_categories_owner_sort_idx
  on public.logic_puzzle_categories (user_tracker_id, sort_order, title);

create trigger logic_puzzle_categories_set_updated_at
before update on public.logic_puzzle_categories
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Puzzles (global curated library + user-created manual puzzles)
-- ---------------------------------------------------------------------------

create table public.logic_puzzles (
  id uuid primary key default gen_random_uuid(),
  user_tracker_id uuid references public.user_trackers (id) on delete cascade,
  primary_category_id uuid not null references public.logic_puzzle_categories (id) on delete restrict,
  slug text not null,
  title text not null,
  summary text not null default '',
  statement text not null,
  difficulty public.logic_puzzle_difficulty not null,
  puzzle_type text not null,
  provenance public.logic_puzzle_provenance not null default 'adapted_classic',
  source_platform text not null default 'TrackBase Curated',
  source_url text,
  constraints_assumptions text[] not null default '{}',
  expected_answer_format text not null default '',
  canonical_answer text not null default '',
  accepted_answers text[] not null default '{}',
  hints text[] not null default '{}',
  solution_explanation text not null default '',
  estimated_minutes integer,
  related_puzzle_slugs text[] not null default '{}',
  tags text[] not null default '{}',
  workspace_type public.logic_puzzle_workspace_type not null default 'none',
  visual_prompt text,
  workspace_config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint logic_puzzles_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint logic_puzzles_title_length check (char_length(title) between 1 and 200),
  constraint logic_puzzles_summary_length check (char_length(summary) <= 600),
  constraint logic_puzzles_statement_length check (char_length(statement) between 1 and 20000),
  constraint logic_puzzles_type_length check (char_length(puzzle_type) between 1 and 64),
  constraint logic_puzzles_source_platform_length check (char_length(source_platform) between 1 and 120),
  constraint logic_puzzles_source_url_format check (source_url is null or source_url ~* '^https?://'),
  constraint logic_puzzles_constraints_count check (cardinality(constraints_assumptions) <= 25),
  constraint logic_puzzles_answer_format_length check (char_length(expected_answer_format) <= 400),
  constraint logic_puzzles_canonical_answer_length check (char_length(canonical_answer) <= 2000),
  constraint logic_puzzles_accepted_answers_count check (cardinality(accepted_answers) <= 30),
  constraint logic_puzzles_hints_count check (cardinality(hints) <= 10),
  constraint logic_puzzles_explanation_length check (char_length(solution_explanation) <= 30000),
  constraint logic_puzzles_estimated_minutes check (
    estimated_minutes is null or estimated_minutes between 1 and 10000
  ),
  constraint logic_puzzles_related_count check (cardinality(related_puzzle_slugs) <= 20),
  constraint logic_puzzles_tags_count check (cardinality(tags) <= 25),
  constraint logic_puzzles_visual_prompt_length check (
    visual_prompt is null or char_length(visual_prompt) <= 8000
  ),
  constraint logic_puzzles_workspace_config_object check (jsonb_typeof(workspace_config) = 'object')
);

comment on table public.logic_puzzles is
  'Curated global logic puzzle library (user_tracker_id IS NULL) and private user-authored puzzles.';

create unique index logic_puzzles_global_slug_key
  on public.logic_puzzles (slug)
  where user_tracker_id is null;

create unique index logic_puzzles_user_slug_key
  on public.logic_puzzles (user_tracker_id, slug)
  where user_tracker_id is not null;

create index logic_puzzles_primary_category_idx on public.logic_puzzles (primary_category_id);
create index logic_puzzles_difficulty_idx on public.logic_puzzles (difficulty);
create index logic_puzzles_puzzle_type_idx on public.logic_puzzles (puzzle_type);
create index logic_puzzles_owner_idx on public.logic_puzzles (user_tracker_id);
create index logic_puzzles_tags_idx on public.logic_puzzles using gin (tags);

create trigger logic_puzzles_set_updated_at
before update on public.logic_puzzles
for each row execute function public.set_updated_at();

-- Helper predicates referencing logic_puzzles and logic_puzzle_categories
create or replace function public.can_read_logic_puzzle(p_puzzle_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.logic_puzzles lp
    where lp.id = p_puzzle_id
      and (
        lp.user_tracker_id is null
        or public.is_logic_puzzle_tracker_owner(lp.user_tracker_id)
      )
  );
$$;

revoke all on function public.can_read_logic_puzzle(uuid) from public;
grant execute on function public.can_read_logic_puzzle(uuid) to authenticated;

create or replace function public.can_write_logic_puzzle(p_puzzle_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.logic_puzzles lp
    where lp.id = p_puzzle_id
      and lp.user_tracker_id is not null
      and public.is_logic_puzzle_tracker_owner(lp.user_tracker_id)
  );
$$;

revoke all on function public.can_write_logic_puzzle(uuid) from public;
grant execute on function public.can_write_logic_puzzle(uuid) to authenticated;

create or replace function public.can_use_logic_puzzle_category(
  p_category_id uuid,
  p_user_tracker_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.logic_puzzle_categories c
    where c.id = p_category_id
      and (
        c.user_tracker_id is null
        or c.user_tracker_id = p_user_tracker_id
      )
  );
$$;

revoke all on function public.can_use_logic_puzzle_category(uuid, uuid) from public;
grant execute on function public.can_use_logic_puzzle_category(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Category mappings and source attribution
-- ---------------------------------------------------------------------------

create table public.logic_puzzle_category_mapping (
  puzzle_id uuid not null references public.logic_puzzles (id) on delete cascade,
  category_id uuid not null references public.logic_puzzle_categories (id) on delete cascade,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (puzzle_id, category_id),
  constraint logic_puzzle_category_mapping_sort_order check (sort_order >= 0)
);

comment on table public.logic_puzzle_category_mapping is
  'Many-to-many links between logic puzzles and categories.';

create index logic_puzzle_category_mapping_category_idx
  on public.logic_puzzle_category_mapping (category_id, sort_order);
create index logic_puzzle_category_mapping_puzzle_idx
  on public.logic_puzzle_category_mapping (puzzle_id);

create table public.logic_puzzle_sources (
  id uuid primary key default gen_random_uuid(),
  puzzle_id uuid not null references public.logic_puzzles (id) on delete cascade,
  source_id text not null,
  source_label text not null,
  provenance public.logic_puzzle_provenance not null default 'adapted_classic',
  url text,
  attribution_note text not null default '',
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  constraint logic_puzzle_sources_source_id_format check (source_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint logic_puzzle_sources_label_length check (char_length(source_label) between 1 and 160),
  constraint logic_puzzle_sources_url_format check (url is null or url ~* '^https?://'),
  constraint logic_puzzle_sources_note_length check (char_length(attribution_note) <= 800),
  constraint logic_puzzle_sources_unique_entry unique (puzzle_id, source_id, source_label)
);

comment on table public.logic_puzzle_sources is
  'Provenance and external reference metadata for logic puzzles. No scraped content or credentials.';

create unique index logic_puzzle_sources_one_primary_idx
  on public.logic_puzzle_sources (puzzle_id)
  where is_primary;
create index logic_puzzle_sources_source_idx
  on public.logic_puzzle_sources (source_id);

-- ---------------------------------------------------------------------------
-- User-specific logic puzzle state
-- ---------------------------------------------------------------------------

create table public.logic_puzzle_settings (
  user_tracker_id uuid primary key references public.user_trackers (id) on delete cascade,
  revision_intervals integer[] not null default '{1,3,7,14,30}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint logic_puzzle_settings_interval_count check (
    cardinality(revision_intervals) between 1 and 10
  ),
  constraint logic_puzzle_settings_interval_values check (0 < all (revision_intervals))
);

comment on table public.logic_puzzle_settings is
  'Per-tracker spaced-repetition preferences for the Logic Puzzle Tracker.';

create trigger logic_puzzle_settings_set_updated_at
before update on public.logic_puzzle_settings
for each row execute function public.set_updated_at();

create table public.logic_puzzle_progress (
  id uuid primary key default gen_random_uuid(),
  user_tracker_id uuid not null references public.user_trackers (id) on delete cascade,
  puzzle_id uuid not null references public.logic_puzzles (id) on delete cascade,
  status public.logic_puzzle_status not null default 'not_started',
  reasoning_draft text not null default '',
  workspace_state jsonb not null default '{}'::jsonb,
  submitted_answer text not null default '',
  is_correct boolean,
  hints_revealed integer not null default 0,
  hints_used integer not null default 0,
  time_spent_minutes integer,
  solved_independently boolean not null default false,
  solution_revealed boolean not null default false,
  notes text not null default '',
  last_attempted_at timestamptz,
  solved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint logic_puzzle_progress_user_puzzle_key unique (user_tracker_id, puzzle_id),
  constraint logic_puzzle_progress_reasoning_length check (char_length(reasoning_draft) <= 30000),
  constraint logic_puzzle_progress_workspace_object check (jsonb_typeof(workspace_state) = 'object'),
  constraint logic_puzzle_progress_answer_length check (char_length(submitted_answer) <= 4000),
  constraint logic_puzzle_progress_hints_revealed check (hints_revealed between 0 and 50),
  constraint logic_puzzle_progress_hints_used check (hints_used between 0 and 50),
  constraint logic_puzzle_progress_time_spent check (
    time_spent_minutes is null or time_spent_minutes between 0 and 100000
  ),
  constraint logic_puzzle_progress_notes_length check (char_length(notes) <= 15000),
  constraint logic_puzzle_progress_not_started_dates check (
    status <> 'not_started' or (solved_at is null and last_attempted_at is null)
  )
);

comment on table public.logic_puzzle_progress is
  'Private per-user state for a logic puzzle, including reasoning workspace, hints revealed, and latest attempt summary.';

create index logic_puzzle_progress_status_idx
  on public.logic_puzzle_progress (user_tracker_id, status);
create index logic_puzzle_progress_solved_idx
  on public.logic_puzzle_progress (user_tracker_id, solved_at desc);

create trigger logic_puzzle_progress_set_updated_at
before update on public.logic_puzzle_progress
for each row execute function public.set_updated_at();

create table public.logic_puzzle_attempts (
  id uuid primary key default gen_random_uuid(),
  user_tracker_id uuid not null references public.user_trackers (id) on delete cascade,
  puzzle_id uuid not null references public.logic_puzzles (id) on delete cascade,
  outcome public.logic_puzzle_attempt_outcome not null,
  reasoning text not null default '',
  submitted_answer text not null default '',
  is_correct boolean,
  hints_used integer not null default 0,
  time_spent_minutes integer,
  solved_independently boolean not null default false,
  notes text not null default '',
  attempted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint logic_puzzle_attempts_reasoning_length check (char_length(reasoning) <= 30000),
  constraint logic_puzzle_attempts_answer_length check (char_length(submitted_answer) <= 4000),
  constraint logic_puzzle_attempts_hints check (hints_used between 0 and 50),
  constraint logic_puzzle_attempts_time_spent check (
    time_spent_minutes is null or time_spent_minutes between 0 and 100000
  ),
  constraint logic_puzzle_attempts_notes_length check (char_length(notes) <= 15000)
);

comment on table public.logic_puzzle_attempts is
  'Immutable history of logic puzzle attempts, capturing the user''s reasoning process and lessons learned.';

create index logic_puzzle_attempts_user_time_idx
  on public.logic_puzzle_attempts (user_tracker_id, attempted_at desc);
create index logic_puzzle_attempts_puzzle_time_idx
  on public.logic_puzzle_attempts (user_tracker_id, puzzle_id, attempted_at desc);

create or replace function public.reject_logic_puzzle_attempt_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Logic puzzle attempts are immutable and cannot be updated';
end;
$$;

create trigger logic_puzzle_attempts_immutable
before update on public.logic_puzzle_attempts
for each row execute function public.reject_logic_puzzle_attempt_update();

create table public.logic_puzzle_revisions (
  id uuid primary key default gen_random_uuid(),
  user_tracker_id uuid not null references public.user_trackers (id) on delete cascade,
  puzzle_id uuid not null references public.logic_puzzles (id) on delete cascade,
  due_at timestamptz not null,
  interval_days integer not null,
  interval_index integer not null default 0,
  status public.logic_puzzle_revision_status not null default 'scheduled',
  outcome public.logic_puzzle_revision_outcome,
  notes text not null default '',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint logic_puzzle_revisions_interval_days check (interval_days between 1 and 365),
  constraint logic_puzzle_revisions_interval_index check (interval_index between 0 and 9),
  constraint logic_puzzle_revisions_notes_length check (char_length(notes) <= 4000),
  constraint logic_puzzle_revisions_completed_outcome check (
    (status = 'completed' and outcome is not null and completed_at is not null)
    or (status <> 'completed' and outcome is null and completed_at is null)
  )
);

comment on table public.logic_puzzle_revisions is
  'Scheduled spaced-repetition reviews for logic puzzles and their outcomes.';

create unique index logic_puzzle_revisions_one_scheduled_idx
  on public.logic_puzzle_revisions (user_tracker_id, puzzle_id)
  where status = 'scheduled';
create index logic_puzzle_revisions_due_idx
  on public.logic_puzzle_revisions (user_tracker_id, status, due_at);
create index logic_puzzle_revisions_puzzle_idx
  on public.logic_puzzle_revisions (user_tracker_id, puzzle_id, created_at desc);

create trigger logic_puzzle_revisions_set_updated_at
before update on public.logic_puzzle_revisions
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.logic_puzzle_categories enable row level security;
alter table public.logic_puzzles enable row level security;
alter table public.logic_puzzle_category_mapping enable row level security;
alter table public.logic_puzzle_sources enable row level security;
alter table public.logic_puzzle_settings enable row level security;
alter table public.logic_puzzle_progress enable row level security;
alter table public.logic_puzzle_attempts enable row level security;
alter table public.logic_puzzle_revisions enable row level security;

-- Categories: global readable by authenticated; user-custom managed only by owner
create policy "Authenticated users can view global or own logic puzzle categories"
on public.logic_puzzle_categories for select
to authenticated
using (
  user_tracker_id is null
  or public.is_logic_puzzle_tracker_owner(user_tracker_id)
);

create policy "Users can create custom logic puzzle categories"
on public.logic_puzzle_categories for insert
to authenticated
with check (
  user_tracker_id is not null
  and public.is_logic_puzzle_tracker_owner(user_tracker_id)
);

create policy "Users can update their own custom logic puzzle categories"
on public.logic_puzzle_categories for update
to authenticated
using (
  user_tracker_id is not null
  and public.is_logic_puzzle_tracker_owner(user_tracker_id)
)
with check (
  user_tracker_id is not null
  and public.is_logic_puzzle_tracker_owner(user_tracker_id)
);

create policy "Users can delete their own custom logic puzzle categories"
on public.logic_puzzle_categories for delete
to authenticated
using (
  user_tracker_id is not null
  and public.is_logic_puzzle_tracker_owner(user_tracker_id)
);

-- Puzzles: global readable by authenticated; user-custom managed only by owner
create policy "Authenticated users can view global or own logic puzzles"
on public.logic_puzzles for select
to authenticated
using (
  user_tracker_id is null
  or public.is_logic_puzzle_tracker_owner(user_tracker_id)
);

create policy "Users can create custom logic puzzles"
on public.logic_puzzles for insert
to authenticated
with check (
  user_tracker_id is not null
  and public.is_logic_puzzle_tracker_owner(user_tracker_id)
  and public.can_use_logic_puzzle_category(primary_category_id, user_tracker_id)
);

create policy "Users can update their own custom logic puzzles"
on public.logic_puzzles for update
to authenticated
using (
  user_tracker_id is not null
  and public.is_logic_puzzle_tracker_owner(user_tracker_id)
)
with check (
  user_tracker_id is not null
  and public.is_logic_puzzle_tracker_owner(user_tracker_id)
  and public.can_use_logic_puzzle_category(primary_category_id, user_tracker_id)
);

create policy "Users can delete their own custom logic puzzles"
on public.logic_puzzles for delete
to authenticated
using (
  user_tracker_id is not null
  and public.is_logic_puzzle_tracker_owner(user_tracker_id)
);

-- Category mappings
create policy "Authenticated users can view accessible logic puzzle category links"
on public.logic_puzzle_category_mapping for select
to authenticated
using (public.can_read_logic_puzzle(puzzle_id));

create policy "Users can manage category links on their custom logic puzzles"
on public.logic_puzzle_category_mapping for insert
to authenticated
with check (
  public.can_write_logic_puzzle(puzzle_id)
  and exists (
    select 1
    from public.logic_puzzles lp
    where lp.id = puzzle_id
      and public.can_use_logic_puzzle_category(category_id, lp.user_tracker_id)
  )
);

create policy "Users can delete category links on their custom logic puzzles"
on public.logic_puzzle_category_mapping for delete
to authenticated
using (public.can_write_logic_puzzle(puzzle_id));

-- Puzzle sources
create policy "Authenticated users can view accessible logic puzzle sources"
on public.logic_puzzle_sources for select
to authenticated
using (public.can_read_logic_puzzle(puzzle_id));

create policy "Users can manage sources on their custom logic puzzles"
on public.logic_puzzle_sources for all
to authenticated
using (public.can_write_logic_puzzle(puzzle_id))
with check (public.can_write_logic_puzzle(puzzle_id));

-- User-specific state
create policy "Users can manage their own logic puzzle settings"
on public.logic_puzzle_settings for all
to authenticated
using (public.is_logic_puzzle_tracker_owner(user_tracker_id))
with check (public.is_logic_puzzle_tracker_owner(user_tracker_id));

create policy "Users can manage their own logic puzzle progress"
on public.logic_puzzle_progress for all
to authenticated
using (public.is_logic_puzzle_tracker_owner(user_tracker_id))
with check (
  public.is_logic_puzzle_tracker_owner(user_tracker_id)
  and public.can_read_logic_puzzle(puzzle_id)
);

create policy "Users can manage their own logic puzzle attempts"
on public.logic_puzzle_attempts for all
to authenticated
using (public.is_logic_puzzle_tracker_owner(user_tracker_id))
with check (
  public.is_logic_puzzle_tracker_owner(user_tracker_id)
  and public.can_read_logic_puzzle(puzzle_id)
);

create policy "Users can manage their own logic puzzle revisions"
on public.logic_puzzle_revisions for all
to authenticated
using (public.is_logic_puzzle_tracker_owner(user_tracker_id))
with check (
  public.is_logic_puzzle_tracker_owner(user_tracker_id)
  and public.can_read_logic_puzzle(puzzle_id)
);

-- ---------------------------------------------------------------------------
-- Grants (RLS remains the security boundary)
-- ---------------------------------------------------------------------------

grant select, insert, update, delete on public.logic_puzzle_categories to authenticated;
grant select, insert, update, delete on public.logic_puzzles to authenticated;
grant select, insert, delete on public.logic_puzzle_category_mapping to authenticated;
grant select, insert, update, delete on public.logic_puzzle_sources to authenticated;
grant select, insert, update, delete on public.logic_puzzle_settings to authenticated;
grant select, insert, update, delete on public.logic_puzzle_progress to authenticated;
grant select, insert, delete on public.logic_puzzle_attempts to authenticated;
grant select, insert, update, delete on public.logic_puzzle_revisions to authenticated;
