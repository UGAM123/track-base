-- TrackBase shared platform schema
-- Profiles, tracker catalog/registrations, preferences, and RLS.
--
-- Shared tables must stay tracker-agnostic. Tracker-specific tables belong in
-- their own migration (see the DSA Learning Tracker migration).

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.app_theme as enum ('dark', 'light', 'system');

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  bio text not null default '',
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length check (char_length(display_name) <= 80),
  constraint profiles_bio_length check (char_length(bio) <= 280),
  constraint profiles_timezone_length check (char_length(timezone) between 1 and 64)
);

comment on table public.profiles is 'Public profile data for each authenticated user.';

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Tracker catalog
-- ---------------------------------------------------------------------------

create table public.tracker_definitions (
  id text primary key,
  name text not null,
  description text not null default '',
  category text not null default 'general',
  icon text not null default 'layers',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tracker_definitions_id_format check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint tracker_definitions_name_length check (char_length(name) between 1 and 80),
  constraint tracker_definitions_description_length check (char_length(description) <= 500)
);

comment on table public.tracker_definitions is
  'Catalog of tracker types. UI implementations are registered in the frontend module registry.';

create trigger tracker_definitions_set_updated_at
before update on public.tracker_definitions
for each row execute function public.set_updated_at();

insert into public.tracker_definitions (id, name, description, category, icon)
values (
  'dsa-learning',
  'DSA Learning Tracker',
  'Organize topics, log practice problems, and track progress through a DSA curriculum.',
  'learning',
  'code'
)
on conflict (id) do update
set name = excluded.name,
    description = excluded.description,
    category = excluded.category,
    icon = excluded.icon,
    is_active = true;

-- ---------------------------------------------------------------------------
-- User tracker registrations
-- ---------------------------------------------------------------------------

create table public.user_trackers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  tracker_id text not null references public.tracker_definitions (id) on delete restrict,
  display_name text,
  is_archived boolean not null default false,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_trackers_user_tracker_key unique (user_id, tracker_id),
  constraint user_trackers_display_name_length check (
    display_name is null or char_length(display_name) between 1 and 80
  ),
  constraint user_trackers_settings_object check (jsonb_typeof(settings) = 'object')
);

comment on table public.user_trackers is
  'A user''s private instance of a registered tracker type.';

create index user_trackers_user_id_idx on public.user_trackers (user_id);
create index user_trackers_tracker_id_idx on public.user_trackers (tracker_id);
create index user_trackers_active_idx
  on public.user_trackers (user_id)
  where is_archived = false;

create trigger user_trackers_set_updated_at
before update on public.user_trackers
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- User preferences
-- ---------------------------------------------------------------------------

create table public.user_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  theme public.app_theme not null default 'dark',
  week_starts_on smallint not null default 1
    constraint user_settings_week_start check (week_starts_on between 0 and 6),
  daily_goal_minutes integer not null default 30
    constraint user_settings_daily_goal check (daily_goal_minutes between 0 and 1440),
  email_notifications boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.user_settings is
  'Preferences shared by every tracker in a user''s workspace.';

create trigger user_settings_set_updated_at
before update on public.user_settings
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Auth bootstrap
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Learner'
    )
  )
  on conflict (id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Backfill accounts that already existed when this migration was applied.
insert into public.profiles (id, display_name)
select
  id,
  coalesce(
    nullif(split_part(coalesce(email, ''), '@', 1), ''),
    'Learner'
  )
from auth.users
on conflict (id) do nothing;

insert into public.user_settings (user_id)
select id from auth.users
on conflict (user_id) do nothing;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.tracker_definitions enable row level security;
alter table public.user_trackers enable row level security;
alter table public.user_settings enable row level security;

create policy "Users can view their own profile"
on public.profiles for select
to authenticated
using ((select auth.uid()) = id);

create policy "Users can create their own profile"
on public.profiles for insert
to authenticated
with check ((select auth.uid()) = id);

create policy "Users can update their own profile"
on public.profiles for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "Authenticated users can view active tracker definitions"
on public.tracker_definitions for select
to authenticated
using (is_active = true);

create policy "Users can manage their own trackers"
on public.user_trackers for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can manage their own settings"
on public.user_settings for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

-- Ownership helper used by tracker-specific RLS policies.
create or replace function public.is_user_tracker_owner(p_user_tracker_id uuid)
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
  );
$$;

comment on function public.is_user_tracker_owner(uuid) is
  'True when the current user owns the given user_tracker row.';

revoke all on function public.is_user_tracker_owner(uuid) from public;
grant execute on function public.is_user_tracker_owner(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Grants (RLS remains the security boundary)
-- ---------------------------------------------------------------------------

grant usage on schema public to authenticated;

grant select on public.tracker_definitions to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.user_trackers to authenticated;
grant select, insert, update, delete on public.user_settings to authenticated;
