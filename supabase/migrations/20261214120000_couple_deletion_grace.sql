-- couple-space-deletion-grace: when the last member leaves, the space is marked as deleted,
-- can be restored by that person for 24 hours, and is then purged (rows here, files through
-- the purge-deleted-couples Edge Function).
-- Idempotent: safe to run more than once.

-- Columns -----------------------------------------------------------------------------------

alter table public.couples add column if not exists deleted_at timestamptz;
-- No foreign key on purpose, like former_partner_id: if that account is deleted, nobody can
-- restore the space and the purge still runs.
alter table public.couples add column if not exists deleted_by uuid;

alter table public.couples drop constraint if exists couples_deleted_pair;
alter table public.couples add constraint couples_deleted_pair
  check ((deleted_at is null) = (deleted_by is null));

create index if not exists couples_deleted on public.couples (deleted_at)
  where deleted_at is not null;

-- Clients get no grant on the new columns: only the functions below write them.

-- Leaving -----------------------------------------------------------------------------------

create or replace function public.leave_couple(couple_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if not public.is_couple_member(leave_couple.couple_id) then
    raise exception 'not_member' using errcode = 'P0001';
  end if;

  perform 1 from public.couples c where c.id = leave_couple.couple_id for update;

  delete from public.couple_members m
    where m.couple_id = leave_couple.couple_id and m.user_id = uid;

  if not exists (select 1 from public.couple_members m where m.couple_id = leave_couple.couple_id) then
    -- Kept for 24 hours so the person who left can restore it; purged after that.
    update public.couples c
      set deleted_at = now(), deleted_by = uid
      where c.id = leave_couple.couple_id;
    delete from public.couple_invites i
      where i.couple_id = leave_couple.couple_id and i.accepted_at is null;
    return 'deleted';
  end if;
  -- The member who stays may invite the person who left, and only them, back.
  update public.couples c
    set former_partner_id = uid, partner_joined_at = null
    where c.id = leave_couple.couple_id;
  return 'left';
end;
$$;

-- Accepting an invite: a deleted space takes nobody in --------------------------------------

create or replace function public.accept_invite(code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  normalized text := public.normalize_invite_code(code);
  invite public.couple_invites%rowtype;
  target public.couples%rowtype;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  if (select count(*) from public.invite_attempts a
      where a.user_id = uid and a.attempted_at > now() - interval '1 hour') >= 10 then
    raise exception 'too_many_attempts' using errcode = 'P0001';
  end if;

  -- Not guessing, so not counted as an attempt.
  if exists (select 1 from public.couple_members m where m.user_id = uid) then
    raise exception 'already_in_couple' using errcode = 'P0001';
  end if;

  if normalized ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{8}$' then
    select * into invite from public.couple_invites i
      where i.code_hash = extensions.digest(normalized, 'sha256')
      for update;
  end if;

  if invite.id is not null and invite.accepted_at is null and invite.revoked_at is null
     and invite.expires_at > now() then
    select * into target from public.couples c where c.id = invite.couple_id for update;
  end if;

  -- A deleted space answers like an invalid code, so nothing about it leaks.
  if target.id is null
     or target.deleted_at is not null
     or target.partner_joined_at is not null
     or (select count(*) from public.couple_members m where m.couple_id = target.id) >= 2 then
    delete from public.invite_attempts a where a.attempted_at < now() - interval '1 day';
    insert into public.invite_attempts (user_id) values (uid);
    return null;
  end if;

  -- A space whose partner left takes back only that person. The caller holds a real code,
  -- so this is not counted as guessing, and the invite stays usable.
  if target.former_partner_id is not null and target.former_partner_id <> uid then
    raise exception 'invite_reserved' using errcode = 'P0001';
  end if;

  begin
    insert into public.couple_members (couple_id, user_id) values (target.id, uid);
  exception
    when unique_violation then
      raise exception 'already_in_couple' using errcode = 'P0001';
  end;

  update public.couples c
    set partner_joined_at = now(), former_partner_id = null
    where c.id = target.id;
  update public.couple_invites i
    set accepted_at = now(), accepted_by = uid, email = null
    where i.id = invite.id;

  return target.id;
end;
$$;

-- Restoring ---------------------------------------------------------------------------------

-- The caller's space deleted less than 24 hours ago, if any: onboarding offers to restore it.
create or replace function public.my_deleted_couple()
returns table (id uuid, name text, deleted_at timestamptz, restore_until timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.name, c.deleted_at, c.deleted_at + interval '24 hours'
  from public.couples c
  where c.deleted_by = (select auth.uid())
    and c.deleted_at > now() - interval '24 hours'
    and not exists (select 1 from public.couple_members m where m.couple_id = c.id)
  order by c.deleted_at desc
  limit 1;
$$;

create or replace function public.restore_couple(couple_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  target public.couples%rowtype;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  select * into target from public.couples c where c.id = restore_couple.couple_id for update;
  -- Wrong person, unknown id or already purged: one answer, so others learn nothing.
  if target.id is null or target.deleted_at is null or target.deleted_by is distinct from uid then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  if target.deleted_at <= now() - interval '24 hours' then
    raise exception 'expired' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.couple_members m where m.user_id = uid) then
    raise exception 'already_in_couple' using errcode = 'P0001';
  end if;

  begin
    insert into public.couple_members (couple_id, user_id) values (target.id, uid);
  exception
    when unique_violation then
      raise exception 'already_in_couple' using errcode = 'P0001';
  end;
  update public.couples c
    set deleted_at = null, deleted_by = null
    where c.id = target.id;
  return target.id;
end;
$$;

-- Purging (service role only) ---------------------------------------------------------------

create or replace function public.expired_deleted_couples()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select c.id
  from public.couples c
  where c.deleted_at <= now() - interval '24 hours'
    and not exists (select 1 from public.couple_members m where m.couple_id = c.id)
  order by c.deleted_at;
$$;

-- Deletes the space and, through the foreign keys' cascades, every row linked to it. New
-- tables that reference couples keep `on delete cascade`, so they are covered too.
create or replace function public.purge_couple(couple_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.couples c
    where c.id = purge_couple.couple_id
      and c.deleted_at <= now() - interval '24 hours'
      and not exists (select 1 from public.couple_members m where m.couple_id = c.id);
  return found;
end;
$$;

-- Grants ------------------------------------------------------------------------------------

revoke execute on function public.leave_couple(uuid) from public, anon;
revoke execute on function public.accept_invite(text) from public, anon;
revoke execute on function public.my_deleted_couple() from public, anon;
revoke execute on function public.restore_couple(uuid) from public, anon;
revoke execute on function public.expired_deleted_couples() from public, anon, authenticated;
revoke execute on function public.purge_couple(uuid) from public, anon, authenticated;
grant execute on function public.leave_couple(uuid) to authenticated;
grant execute on function public.accept_invite(text) to authenticated;
grant execute on function public.my_deleted_couple() to authenticated;
grant execute on function public.restore_couple(uuid) to authenticated;
grant execute on function public.expired_deleted_couples() to service_role;
grant execute on function public.purge_couple(uuid) to service_role;

-- Hourly purge ------------------------------------------------------------------------------
-- pg_cron calls the purge-deleted-couples Edge Function, which removes the files and then
-- calls purge_couple. Its URL and secret live in Vault (set by hand, never committed); when
-- either is missing, as on a fresh local stack, the job does nothing.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

create or replace function public.request_couple_purge()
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
    where s.name = 'purge_function_url';
  select s.decrypted_secret into secret from vault.decrypted_secrets s
    where s.name = 'purge_secret';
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

revoke execute on function public.request_couple_purge() from public, anon, authenticated;

-- Scheduling by name replaces an existing job of the same name.
select cron.schedule('purge-deleted-couples', '17 * * * *', 'select public.request_couple_purge()');
