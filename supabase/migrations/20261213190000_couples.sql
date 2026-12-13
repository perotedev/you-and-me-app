-- Couples: the shared space, its two members, partner invites and invite-guessing limits.
-- Reads go through RLS (members only); every write goes through a security-definer
-- function below that keeps the invariants under concurrent calls.
-- Idempotent: safe to run more than once.

-- Tables ----------------------------------------------------------------------------------

create table if not exists public.couples (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  started_on date not null,
  created_by uuid references auth.users (id) on delete set null,
  -- Set when the second member joins and never cleared: a space accepts one partner ever.
  partner_joined_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.couple_members (
  couple_id uuid not null references public.couples (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (couple_id, user_id),
  -- One couple per person.
  constraint couple_members_one_couple_per_user unique (user_id)
);

create table if not exists public.couple_invites (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  -- sha256 of the normalized code; the code itself is never stored.
  code_hash bytea not null unique,
  -- Kept only while the invite is pending.
  email text check (char_length(email) <= 254),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by uuid references auth.users (id) on delete set null,
  revoked_at timestamptz
);

create index if not exists couple_invites_couple_created
  on public.couple_invites (couple_id, created_at);

-- At most one usable invite per couple (expiry is checked when accepting).
create unique index if not exists couple_invites_one_pending
  on public.couple_invites (couple_id)
  where accepted_at is null and revoked_at is null;

-- Failed accept attempts, for the 10-per-hour limit.
create table if not exists public.invite_attempts (
  user_id uuid not null references auth.users (id) on delete cascade,
  attempted_at timestamptz not null default now()
);

create index if not exists invite_attempts_user_time
  on public.invite_attempts (user_id, attempted_at);

comment on table public.couples is 'A couple''s shared space. Readable by its members only.';
comment on table public.couple_members is 'Members of a couple: at most two, one couple per person.';
comment on table public.couple_invites is 'Partner invites. Codes are stored only as hashes.';
comment on table public.invite_attempts is 'Failed invite accepts, for rate limiting. No client access.';

drop trigger if exists couples_set_updated_at on public.couples;
create trigger couples_set_updated_at
  before update on public.couples
  for each row execute function public.set_updated_at();

-- Membership helpers (used by policies; security definer avoids recursive RLS) ------------

create or replace function public.is_couple_member(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.couple_members m
    where m.couple_id = target and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.shares_couple_with(other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.couple_members mine
    join public.couple_members theirs on theirs.couple_id = mine.couple_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = other
  );
$$;

-- RLS and grants --------------------------------------------------------------------------

alter table public.couples enable row level security;
alter table public.couple_members enable row level security;
alter table public.couple_invites enable row level security;
alter table public.invite_attempts enable row level security;

-- Supabase grants every privilege (including TRUNCATE, which ignores RLS) to anon and
-- authenticated by default. Start from nothing; clients only read, through these grants.
revoke all on public.couples from anon, authenticated;
revoke all on public.couple_members from anon, authenticated;
revoke all on public.couple_invites from anon, authenticated;
revoke all on public.invite_attempts from anon, authenticated;

grant select on public.couples to authenticated;
grant select on public.couple_members to authenticated;
-- Every column except code_hash.
grant select (id, couple_id, email, created_by, created_at, expires_at, accepted_at, accepted_by, revoked_at)
  on public.couple_invites to authenticated;

drop policy if exists couples_select_member on public.couples;
create policy couples_select_member on public.couples
  for select to authenticated
  using (public.is_couple_member(id));

drop policy if exists couple_members_select_member on public.couple_members;
create policy couple_members_select_member on public.couple_members
  for select to authenticated
  using (public.is_couple_member(couple_id));

drop policy if exists couple_invites_select_member on public.couple_invites;
create policy couple_invites_select_member on public.couple_invites
  for select to authenticated
  using (public.is_couple_member(couple_id));

-- The partner in the same couple reads the profile; only the owner updates it.
drop policy if exists profiles_select_partner on public.profiles;
create policy profiles_select_partner on public.profiles
  for select to authenticated
  using (public.shares_couple_with(id));

comment on table public.profiles is
  'Per-account profile. Readable by its owner and their partner; editable only by its owner.';

-- Write functions -------------------------------------------------------------------------
-- Errors use SQLSTATE P0001 with a fixed message the app maps to a translation key.

-- Shared validation for the couple name and start date. The date may be up to one day
-- ahead of the database's UTC date, since "today" on the device can already be tomorrow
-- in UTC; the app also blocks future dates in the device's own time zone.
create or replace function public.validate_couple_details(name text, started_on date)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  trimmed text := btrim(coalesce(name, ''));
begin
  if char_length(trimmed) not between 1 and 80 then
    raise exception 'invalid_name' using errcode = 'P0001';
  end if;
  if started_on is null or started_on > (now() at time zone 'utc')::date + 1 then
    raise exception 'future_date' using errcode = 'P0001';
  end if;
  return trimmed;
end;
$$;

create or replace function public.create_couple(name text, started_on date)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  clean_name text;
  new_id uuid;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.couple_members where user_id = uid) then
    raise exception 'already_in_couple' using errcode = 'P0001';
  end if;
  clean_name := public.validate_couple_details(name, started_on);

  insert into public.couples (name, started_on, created_by)
    values (clean_name, started_on, uid)
    returning id into new_id;
  insert into public.couple_members (couple_id, user_id) values (new_id, uid);
  return new_id;
exception
  when unique_violation then
    -- A concurrent call already made this person a member.
    raise exception 'already_in_couple' using errcode = 'P0001';
end;
$$;

create or replace function public.update_couple(couple_id uuid, name text, started_on date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_name text;
begin
  if not public.is_couple_member(couple_id) then
    raise exception 'not_member' using errcode = 'P0001';
  end if;
  clean_name := public.validate_couple_details(name, started_on);

  update public.couples c
    set name = clean_name, started_on = update_couple.started_on
    where c.id = update_couple.couple_id;
end;
$$;

-- Normalizes a typed code: upper case, without spaces and dashes.
create or replace function public.normalize_invite_code(code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select upper(regexp_replace(coalesce(code, ''), '[\s-]', '', 'g'));
$$;

create or replace function public.create_invite(couple_id uuid, email text default null)
returns table (code text, invite_id uuid, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- 31 symbols without 0, O, 1, I and L.
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  uid uuid := auth.uid();
  target public.couples%rowtype;
  bytes bytea;
  new_code text;
  new_id uuid;
  new_expiry timestamptz := now() + interval '7 days';
begin
  if not public.is_couple_member(create_invite.couple_id) then
    raise exception 'not_member' using errcode = 'P0001';
  end if;

  -- Serializes invite changes for this couple.
  select * into target from public.couples c where c.id = create_invite.couple_id for update;

  if target.partner_joined_at is not null
     or (select count(*) from public.couple_members m where m.couple_id = target.id) >= 2 then
    raise exception 'partner_already' using errcode = 'P0001';
  end if;

  if (select count(*) from public.couple_invites i
      where i.couple_id = target.id and i.created_at > now() - interval '24 hours') >= 10 then
    raise exception 'invite_limit' using errcode = 'P0001';
  end if;

  -- The previous pending invite stops working; its address is no longer kept.
  update public.couple_invites i
    set revoked_at = now(), email = null
    where i.couple_id = target.id and i.accepted_at is null and i.revoked_at is null;

  loop
    bytes := extensions.gen_random_bytes(8);
    new_code := '';
    for pos in 0..7 loop
      -- 256 is not a multiple of 31: the tiny bias is irrelevant for a single-use code.
      new_code := new_code || substr(alphabet, (get_byte(bytes, pos) % 31) + 1, 1);
    end loop;
    exit when not exists (
      select 1 from public.couple_invites i
      where i.code_hash = extensions.digest(new_code, 'sha256')
    );
  end loop;

  insert into public.couple_invites (couple_id, code_hash, email, created_by, expires_at)
    values (
      target.id,
      extensions.digest(new_code, 'sha256'),
      nullif(btrim(create_invite.email), ''),
      uid,
      new_expiry
    )
    returning id into new_id;

  return query select new_code, new_id, new_expiry;
end;
$$;

create or replace function public.cancel_invite(couple_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_couple_member(cancel_invite.couple_id) then
    raise exception 'not_member' using errcode = 'P0001';
  end if;
  update public.couple_invites i
    set revoked_at = now(), email = null
    where i.couple_id = cancel_invite.couple_id and i.accepted_at is null and i.revoked_at is null;
end;
$$;

-- Accepts an invite code. Returns the couple id, or null when the code is not a usable
-- invite (that failure is recorded for the attempt limit, so it must not raise: raising
-- would roll the record back).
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

  if target.id is null
     or target.partner_joined_at is not null
     or (select count(*) from public.couple_members m where m.couple_id = target.id) >= 2 then
    delete from public.invite_attempts a where a.attempted_at < now() - interval '1 day';
    insert into public.invite_attempts (user_id) values (uid);
    return null;
  end if;

  begin
    insert into public.couple_members (couple_id, user_id) values (target.id, uid);
  exception
    when unique_violation then
      raise exception 'already_in_couple' using errcode = 'P0001';
  end;

  update public.couples c set partner_joined_at = now() where c.id = target.id;
  update public.couple_invites i
    set accepted_at = now(), accepted_by = uid, email = null
    where i.id = invite.id;

  return target.id;
end;
$$;

-- Leaves the couple. Returns 'deleted' when the caller was the last member (the couple and
-- its invites are deleted with it), else 'left'.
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
    delete from public.couples c where c.id = leave_couple.couple_id;
    return 'deleted';
  end if;
  return 'left';
end;
$$;

-- Function privileges: the write functions and helpers are for signed-in callers only.
revoke execute on function public.is_couple_member(uuid) from public, anon;
revoke execute on function public.shares_couple_with(uuid) from public, anon;
revoke execute on function public.validate_couple_details(text, date) from public, anon, authenticated;
revoke execute on function public.normalize_invite_code(text) from public, anon, authenticated;
revoke execute on function public.create_couple(text, date) from public, anon;
revoke execute on function public.update_couple(uuid, text, date) from public, anon;
revoke execute on function public.create_invite(uuid, text) from public, anon;
revoke execute on function public.cancel_invite(uuid) from public, anon;
revoke execute on function public.accept_invite(text) from public, anon;
revoke execute on function public.leave_couple(uuid) from public, anon;

grant execute on function public.is_couple_member(uuid) to authenticated;
grant execute on function public.shares_couple_with(uuid) to authenticated;
grant execute on function public.create_couple(text, date) to authenticated;
grant execute on function public.update_couple(uuid, text, date) to authenticated;
grant execute on function public.create_invite(uuid, text) to authenticated;
grant execute on function public.cancel_invite(uuid) to authenticated;
grant execute on function public.accept_invite(text) to authenticated;
grant execute on function public.leave_couple(uuid) to authenticated;
