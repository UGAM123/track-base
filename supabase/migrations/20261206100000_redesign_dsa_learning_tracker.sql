-- DSA Learning Tracker — full module schema
--
-- Replaces the foundation-stage placeholder tables. Those tables were never
-- written by the application (the first milestone only read counts), so this
-- migration resets them safely.
--
-- Design:
--   * Roadmap content (phases, topics, problems, links) is global and
--     read-only to clients. It can be updated independently of user progress.
--   * User state (progress, attempts, revisions, settings) is scoped to a
--     user_trackers row whose tracker_id is 'dsa-learning'.
--   * Roadmap problems may belong to multiple topics through a join table.

drop table if exists public.dsa_problems cascade;
drop table if exists public.dsa_topics cascade;
drop type if exists public.dsa_problem_status;
drop type if exists public.dsa_difficulty;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.dsa_difficulty as enum ('easy', 'medium', 'hard');
create type public.dsa_problem_status as enum (
  'not_started',
  'attempted',
  'solved',
  'needs_revision'
);
create type public.dsa_attempt_outcome as enum ('attempted', 'solved', 'needs_revision');
create type public.dsa_revision_status as enum ('scheduled', 'completed', 'skipped');
create type public.dsa_revision_outcome as enum ('again', 'hard', 'good', 'easy');

-- ---------------------------------------------------------------------------
-- Global roadmap content
-- ---------------------------------------------------------------------------

create table public.dsa_phases (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dsa_phases_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint dsa_phases_title_length check (char_length(title) between 1 and 80),
  constraint dsa_phases_description_length check (char_length(description) <= 600),
  constraint dsa_phases_sort_order check (sort_order >= 0)
);

comment on table public.dsa_phases is
  'Global DSA roadmap phases. Roadmap content is independent of user progress.';

create trigger dsa_phases_set_updated_at
before update on public.dsa_phases
for each row execute function public.set_updated_at();

create table public.dsa_topics (
  id uuid primary key default gen_random_uuid(),
  phase_id uuid not null references public.dsa_phases (id) on delete cascade,
  slug text not null unique,
  title text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dsa_topics_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint dsa_topics_title_length check (char_length(title) between 1 and 100),
  constraint dsa_topics_description_length check (char_length(description) <= 800),
  constraint dsa_topics_sort_order check (sort_order >= 0)
);

comment on table public.dsa_topics is 'Global roadmap topics grouped into phases.';

create index dsa_topics_phase_idx on public.dsa_topics (phase_id, sort_order);

create trigger dsa_topics_set_updated_at
before update on public.dsa_topics
for each row execute function public.set_updated_at();

create table public.dsa_problems (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  platform text not null default 'LeetCode',
  problem_number text,
  url text,
  difficulty public.dsa_difficulty not null default 'medium',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dsa_problems_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint dsa_problems_title_length check (char_length(title) between 1 and 200),
  constraint dsa_problems_platform_length check (char_length(platform) between 1 and 80),
  constraint dsa_problems_number_length check (
    problem_number is null or char_length(problem_number) <= 32
  ),
  constraint dsa_problems_url_format check (url is null or url ~* '^https?://')
);

comment on table public.dsa_problems is
  'Global roadmap problems. A problem can be linked to several topics.';

create index dsa_problems_difficulty_idx on public.dsa_problems (difficulty);
create index dsa_problems_platform_idx on public.dsa_problems (platform);

create trigger dsa_problems_set_updated_at
before update on public.dsa_problems
for each row execute function public.set_updated_at();

create table public.dsa_topic_problems (
  topic_id uuid not null references public.dsa_topics (id) on delete cascade,
  problem_id uuid not null references public.dsa_problems (id) on delete cascade,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (topic_id, problem_id),
  constraint dsa_topic_problems_sort_order check (sort_order >= 0)
);

comment on table public.dsa_topic_problems is
  'Ordered many-to-many links between roadmap topics and problems.';

create index dsa_topic_problems_problem_idx on public.dsa_topic_problems (problem_id);
create index dsa_topic_problems_order_idx
  on public.dsa_topic_problems (topic_id, sort_order);

create table public.dsa_topic_prerequisites (
  topic_id uuid not null references public.dsa_topics (id) on delete cascade,
  prerequisite_topic_id uuid not null references public.dsa_topics (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (topic_id, prerequisite_topic_id),
  constraint dsa_topic_prerequisites_not_self check (topic_id <> prerequisite_topic_id)
);

comment on table public.dsa_topic_prerequisites is
  'Topics that should be studied before a given roadmap topic.';

create index dsa_topic_prerequisites_prerequisite_idx
  on public.dsa_topic_prerequisites (prerequisite_topic_id);

-- ---------------------------------------------------------------------------
-- User-specific DSA state
-- ---------------------------------------------------------------------------

create table public.dsa_settings (
  user_tracker_id uuid primary key references public.user_trackers (id) on delete cascade,
  revision_intervals integer[] not null default '{1,3,7,14,30}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dsa_settings_interval_count check (cardinality(revision_intervals) between 1 and 10),
  constraint dsa_settings_interval_values check (0 < all (revision_intervals))
);

comment on table public.dsa_settings is
  'Per-tracker revision preferences. Intervals are expressed in days.';

create trigger dsa_settings_set_updated_at
before update on public.dsa_settings
for each row execute function public.set_updated_at();

create table public.dsa_user_progress (
  id uuid primary key default gen_random_uuid(),
  user_tracker_id uuid not null references public.user_trackers (id) on delete cascade,
  problem_id uuid not null references public.dsa_problems (id) on delete cascade,
  status public.dsa_problem_status not null default 'not_started',
  notes text not null default '',
  approach text not null default '',
  time_complexity text not null default '',
  space_complexity text not null default '',
  last_attempted_at timestamptz,
  solved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dsa_user_progress_user_problem_key unique (user_tracker_id, problem_id),
  constraint dsa_user_progress_notes_length check (char_length(notes) <= 10000),
  constraint dsa_user_progress_approach_length check (char_length(approach) <= 20000),
  constraint dsa_user_progress_time_length check (char_length(time_complexity) <= 40),
  constraint dsa_user_progress_space_length check (char_length(space_complexity) <= 40),
  constraint dsa_user_progress_not_started_dates check (
    status <> 'not_started' or (solved_at is null and last_attempted_at is null)
  )
);

comment on table public.dsa_user_progress is
  'Private per-user state for a global roadmap problem.';

create index dsa_user_progress_status_idx
  on public.dsa_user_progress (user_tracker_id, status);
create index dsa_user_progress_solved_idx
  on public.dsa_user_progress (user_tracker_id, solved_at desc);

create trigger dsa_user_progress_set_updated_at
before update on public.dsa_user_progress
for each row execute function public.set_updated_at();

create table public.dsa_attempts (
  id uuid primary key default gen_random_uuid(),
  user_tracker_id uuid not null references public.user_trackers (id) on delete cascade,
  problem_id uuid not null references public.dsa_problems (id) on delete cascade,
  outcome public.dsa_attempt_outcome not null,
  notes text not null default '',
  attempted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint dsa_attempts_notes_length check (char_length(notes) <= 4000)
);

comment on table public.dsa_attempts is 'Immutable history of a user''s problem attempts.';

create index dsa_attempts_user_time_idx
  on public.dsa_attempts (user_tracker_id, attempted_at desc);
create index dsa_attempts_problem_time_idx
  on public.dsa_attempts (user_tracker_id, problem_id, attempted_at desc);

create table public.dsa_revisions (
  id uuid primary key default gen_random_uuid(),
  user_tracker_id uuid not null references public.user_trackers (id) on delete cascade,
  problem_id uuid not null references public.dsa_problems (id) on delete cascade,
  due_at timestamptz not null,
  interval_days integer not null,
  interval_index integer not null default 0,
  status public.dsa_revision_status not null default 'scheduled',
  outcome public.dsa_revision_outcome,
  notes text not null default '',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dsa_revisions_interval_days check (interval_days between 1 and 365),
  constraint dsa_revisions_interval_index check (interval_index between 0 and 9),
  constraint dsa_revisions_notes_length check (char_length(notes) <= 4000),
  constraint dsa_revisions_completed_outcome check (
    (status = 'completed' and outcome is not null and completed_at is not null)
    or (status <> 'completed' and outcome is null and completed_at is null)
  )
);

comment on table public.dsa_revisions is
  'Scheduled spaced-repetition revisions and their outcomes.';

create unique index dsa_revisions_one_scheduled_idx
  on public.dsa_revisions (user_tracker_id, problem_id)
  where status = 'scheduled';
create index dsa_revisions_due_idx
  on public.dsa_revisions (user_tracker_id, status, due_at);
create index dsa_revisions_problem_idx
  on public.dsa_revisions (user_tracker_id, problem_id, created_at desc);

create trigger dsa_revisions_set_updated_at
before update on public.dsa_revisions
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.dsa_phases enable row level security;
alter table public.dsa_topics enable row level security;
alter table public.dsa_problems enable row level security;
alter table public.dsa_topic_problems enable row level security;
alter table public.dsa_topic_prerequisites enable row level security;
alter table public.dsa_settings enable row level security;
alter table public.dsa_user_progress enable row level security;
alter table public.dsa_attempts enable row level security;
alter table public.dsa_revisions enable row level security;

create policy "Authenticated users can view DSA phases"
on public.dsa_phases for select
to authenticated
using (true);

create policy "Authenticated users can view DSA topics"
on public.dsa_topics for select
to authenticated
using (true);

create policy "Authenticated users can view DSA problems"
on public.dsa_problems for select
to authenticated
using (true);

create policy "Authenticated users can view DSA topic problems"
on public.dsa_topic_problems for select
to authenticated
using (true);

create policy "Authenticated users can view DSA prerequisites"
on public.dsa_topic_prerequisites for select
to authenticated
using (true);

create policy "Users can manage their own DSA settings"
on public.dsa_settings for all
to authenticated
using (public.is_dsa_tracker_owner(user_tracker_id))
with check (public.is_dsa_tracker_owner(user_tracker_id));

create policy "Users can manage their own DSA progress"
on public.dsa_user_progress for all
to authenticated
using (public.is_dsa_tracker_owner(user_tracker_id))
with check (public.is_dsa_tracker_owner(user_tracker_id));

create policy "Users can manage their own DSA attempts"
on public.dsa_attempts for all
to authenticated
using (public.is_dsa_tracker_owner(user_tracker_id))
with check (public.is_dsa_tracker_owner(user_tracker_id));

create policy "Users can manage their own DSA revisions"
on public.dsa_revisions for all
to authenticated
using (public.is_dsa_tracker_owner(user_tracker_id))
with check (public.is_dsa_tracker_owner(user_tracker_id));

-- ---------------------------------------------------------------------------
-- Grants (RLS remains the security boundary)
-- ---------------------------------------------------------------------------

grant select on public.dsa_phases to authenticated;
grant select on public.dsa_topics to authenticated;
grant select on public.dsa_problems to authenticated;
grant select on public.dsa_topic_problems to authenticated;
grant select on public.dsa_topic_prerequisites to authenticated;

grant select, insert, update, delete on public.dsa_settings to authenticated;
grant select, insert, update, delete on public.dsa_user_progress to authenticated;
grant select, insert, update, delete on public.dsa_attempts to authenticated;
grant select, insert, update, delete on public.dsa_revisions to authenticated;
