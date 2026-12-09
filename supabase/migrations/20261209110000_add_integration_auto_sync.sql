-- Optional auto-sync preference for external coding-platform accounts.
--
-- Off by default. When explicitly enabled by the tracker owner, TrackBase
-- automatically syncs public submissions for the linked username and marks
-- matched roadmap problems solved without manual review.

alter table public.dsa_integration_accounts
  add column if not exists auto_sync boolean not null default false;

alter table public.advanced_integration_accounts
  add column if not exists auto_sync boolean not null default false;
