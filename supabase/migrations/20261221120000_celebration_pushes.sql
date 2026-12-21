-- Celebration reminders by web push: a log of the reminders sent (one per person per local
-- day) and the function that lists who gets them. The hourly send-celebrations job writes
-- the log and calls the function with the service role. Idempotent: safe to run more than
-- once.

-- Sent reminder log --------------------------------------------------------------------------
create table if not exists public.celebration_pushes (
  user_id uuid not null references auth.users (id) on delete cascade,
  couple_id uuid not null references public.couples (id) on delete cascade,
  -- The recipient's local day: one reminder per person per day, on all their devices.
  local_date date not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, local_date)
);

comment on table public.celebration_pushes is
  'One row per celebration reminder sent by web push. Written only by the send-celebrations function.';

alter table public.celebration_pushes enable row level security;

drop policy if exists celebration_pushes_select_own on public.celebration_pushes;
create policy celebration_pushes_select_own on public.celebration_pushes
  for select to authenticated
  using (user_id = (select auth.uid()) and public.is_couple_member(couple_id));

revoke all on public.celebration_pushes from anon, authenticated;
grant select on public.celebration_pushes to authenticated;
grant all on public.celebration_pushes to service_role;

-- Recipients ---------------------------------------------------------------------------------
-- Current members of live couples whose time zone is known and who registered at least one
-- device for that same couple. A device registered for a couple the person has left matches
-- no membership, so it gets nothing.
create or replace function public.celebration_push_recipients()
returns table (
  user_id uuid,
  locale text,
  time_zone text,
  country text,
  celebrate_monthiversary boolean,
  couple_id uuid
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.locale, p.time_zone, p.country, p.celebrate_monthiversary, m.couple_id
  from public.profiles p
  join public.couple_members m on m.user_id = p.id
  join public.couples c on c.id = m.couple_id
  where p.time_zone is not null
    and c.deleted_at is null
    and exists (
      select 1 from public.push_subscriptions s
      where s.user_id = p.id and s.couple_id = m.couple_id
    );
$$;

revoke execute on function public.celebration_push_recipients() from public, anon, authenticated;
grant execute on function public.celebration_push_recipients() to service_role;
