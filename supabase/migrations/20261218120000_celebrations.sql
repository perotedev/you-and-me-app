-- Celebrations: per-person settings on profiles, a log of the daily celebration e-mails,
-- and the hourly job that sends them. Idempotent: safe to run more than once.

-- Profile settings ---------------------------------------------------------------------------
alter table public.profiles add column if not exists time_zone text;
alter table public.profiles add column if not exists country text;
alter table public.profiles
  add column if not exists celebrate_monthiversary boolean not null default true;
alter table public.profiles
  add column if not exists celebration_email boolean not null default true;

alter table public.profiles drop constraint if exists profiles_time_zone_length;
alter table public.profiles add constraint profiles_time_zone_length
  check (time_zone is null or char_length(time_zone) between 1 and 64);
alter table public.profiles drop constraint if exists profiles_country_code;
alter table public.profiles add constraint profiles_country_code
  check (country is null or country ~ '^[A-Z]{2}$');

comment on column public.profiles.time_zone is
  'IANA time zone of the device, used only to send the celebration e-mail at the right hour.';
comment on column public.profiles.country is
  'ISO country code of the device region, used only to pick the general couple''s day.';

-- The existing owner-only update policy covers these columns.
grant update (time_zone, country, celebrate_monthiversary, celebration_email)
  on public.profiles to authenticated;

-- Sent e-mail log ----------------------------------------------------------------------------
create table if not exists public.celebration_emails (
  user_id uuid not null references auth.users (id) on delete cascade,
  couple_id uuid not null references public.couples (id) on delete cascade,
  -- The recipient's local day: one e-mail per person per day.
  local_date date not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, local_date)
);

comment on table public.celebration_emails is
  'One row per celebration e-mail sent. Written only by the send-celebrations function.';

alter table public.celebration_emails enable row level security;

drop policy if exists celebration_emails_select_own on public.celebration_emails;
create policy celebration_emails_select_own on public.celebration_emails
  for select to authenticated
  using (user_id = (select auth.uid()) and public.is_couple_member(couple_id));

revoke all on public.celebration_emails from anon, authenticated;
grant select on public.celebration_emails to authenticated;
grant all on public.celebration_emails to service_role;

-- Recipients ---------------------------------------------------------------------------------
-- Current members of live couples who want the e-mail and whose time zone is known.
create or replace function public.celebration_recipients()
returns table (
  user_id uuid,
  email text,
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
  select p.id, u.email::text, p.locale, p.time_zone, p.country, p.celebrate_monthiversary,
    m.couple_id
  from public.profiles p
  join auth.users u on u.id = p.id
  join public.couple_members m on m.user_id = p.id
  join public.couples c on c.id = m.couple_id
  where p.celebration_email
    and p.time_zone is not null
    and u.email is not null
    and c.deleted_at is null;
$$;

revoke execute on function public.celebration_recipients() from public, anon, authenticated;
grant execute on function public.celebration_recipients() to service_role;

-- Hourly job ---------------------------------------------------------------------------------
-- pg_cron calls the send-celebrations Edge Function. Its URL and secret live in Vault (set
-- by hand, never committed); when either is missing, as on a fresh local stack, the job
-- does nothing.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

create or replace function public.request_celebrations()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target text;
  secret text;
begin
  select s.decrypted_secret into target from vault.decrypted_secrets s
    where s.name = 'celebrations_url';
  select s.decrypted_secret into secret from vault.decrypted_secrets s
    where s.name = 'celebration_secret';
  if target is null or secret is null then
    return;
  end if;
  perform net.http_post(
    url := target,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || secret
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
end;
$$;

revoke execute on function public.request_celebrations() from public, anon, authenticated;

-- Scheduling by name replaces an existing job of the same name.
select cron.schedule('send-celebrations', '5 * * * *', 'select public.request_celebrations()');
