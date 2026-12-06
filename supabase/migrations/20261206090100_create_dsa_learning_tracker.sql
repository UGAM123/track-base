-- DSA Learning Tracker schema
--
-- Everything here belongs to the DSA module. The shared platform migration has
-- no knowledge of these tables, and every row is scoped to a user_trackers row
-- whose tracker_id is 'dsa-learning'.

create type public.dsa_difficulty as enum ('easy', 'medium', 'hard');
create type public.dsa_problem_status as enum ('not_started', 'in_progress', 'solved', 'review');

-- ---------------------------------------------------------------------------
-- Topics
-- ---------------------------------------------------------------------------

create table public.dsa_topics (
  id uuid primary key default gen_random_uuid(),
  user_tracker_id uuid not null references public.user_trackers (id) on delete cascade,
  name text not null,
  description text not null default '',
  color text not null default '#6366f1',
  target_problems integer not null default 0,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dsa_topics_id_user_tracker_key unique (id, user_tracker_id),
  constraint dsa_topics_user_tracker_name_key unique (user_tracker_id, name),
  constraint dsa_topics_name_length check (char_length(name) between 1 and 80),
  constraint dsa_topics_description_length check (char_length(description) <= 500),
  constraint dsa_topics_color_format check (color ~ '^#[0-9a-fA-F]{6}$'),
  constraint dsa_topics_target_problems check (target_problems between 0 and 10000)
);

comment on table public.dsa_topics is 'DSA curriculum topics owned by one DSA tracker instance.';

create index dsa_topics_user_tracker_idx
  on public.dsa_topics (user_tracker_id, sort_order);

create trigger dsa_topics_set_updated_at
before update on public.dsa_topics
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Problems
-- ---------------------------------------------------------------------------

create table public.dsa_problems (
  id uuid primary key default gen_random_uuid(),
  user_tracker_id uuid not null references public.user_trackers (id) on delete cascade,
  topic_id uuid,
  title text not null,
  platform text not null default '',
  difficulty public.dsa_difficulty not null default 'medium',
  status public.dsa_problem_status not null default 'not_started',
  url text,
  notes text not null default '',
  solved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dsa_problems_topic_owner_fkey
    foreign key (topic_id, user_tracker_id)
    references public.dsa_topics (id, user_tracker_id)
    on delete set null (topic_id),
  constraint dsa_problems_title_length check (char_length(title) between 1 and 200),
  constraint dsa_problems_platform_length check (char_length(platform) <= 80),
  constraint dsa_problems_notes_length check (char_length(notes) <= 10000),
  constraint dsa_problems_url_format check (url is null or url ~* '^https?://'),
  constraint dsa_problems_solved_at_check check (solved_at is null or status = 'solved')
);

comment on table public.dsa_problems is
  'Practice problems logged against a DSA tracker, optionally grouped by topic.';

create index dsa_problems_user_tracker_idx
  on public.dsa_problems (user_tracker_id, created_at desc);
create index dsa_problems_topic_idx
  on public.dsa_problems (topic_id);
create index dsa_problems_status_idx
  on public.dsa_problems (user_tracker_id, status);

create trigger dsa_problems_set_updated_at
before update on public.dsa_problems
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- DSA-specific ownership helper
-- ---------------------------------------------------------------------------

create or replace function public.is_dsa_tracker_owner(p_user_tracker_id uuid)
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
      and ut.tracker_id = 'dsa-learning'
  );
$$;

comment on function public.is_dsa_tracker_owner(uuid) is
  'True when the current user owns a DSA tracker instance with this id.';

revoke all on function public.is_dsa_tracker_owner(uuid) from public;
grant execute on function public.is_dsa_tracker_owner(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.dsa_topics enable row level security;
alter table public.dsa_problems enable row level security;

create policy "Users can manage their own DSA topics"
on public.dsa_topics for all
to authenticated
using (public.is_dsa_tracker_owner(user_tracker_id))
with check (public.is_dsa_tracker_owner(user_tracker_id));

create policy "Users can manage their own DSA problems"
on public.dsa_problems for all
to authenticated
using (public.is_dsa_tracker_owner(user_tracker_id))
with check (public.is_dsa_tracker_owner(user_tracker_id));

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

grant select, insert, update, delete on public.dsa_topics to authenticated;
grant select, insert, update, delete on public.dsa_problems to authenticated;
