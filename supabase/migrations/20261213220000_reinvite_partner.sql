-- reinvite-partner: a space whose partner left reopens for that person only.
-- Idempotent: safe to run more than once.

-- No foreign key on purpose: if that account is deleted, the id never matches anyone, so
-- the space never reopens to a different person.
alter table public.couples add column if not exists former_partner_id uuid;

-- One-time backfill for spaces closed before this change: the person who left is whichever
-- of the creator and the person who accepted the invite is no longer a member.
with closed as (
  select c.id, c.created_by,
    (select i.accepted_by from public.couple_invites i
       where i.couple_id = c.id and i.accepted_at is not null
       order by i.accepted_at desc limit 1) as joined_by,
    (select m.user_id from public.couple_members m where m.couple_id = c.id limit 1) as member
  from public.couples c
  where c.partner_joined_at is not null
    and c.former_partner_id is null
    and (select count(*) from public.couple_members m where m.couple_id = c.id) = 1
),
resolved as (
  select id,
    case
      when member = created_by then joined_by
      when member = joined_by then created_by
    end as left_by
  from closed
)
update public.couples c
  set former_partner_id = r.left_by, partner_joined_at = null
  from resolved r
  where c.id = r.id and r.left_by is not null;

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
  -- The member who stays may invite the person who left, and only them, back.
  update public.couples c
    set former_partner_id = uid, partner_joined_at = null
    where c.id = leave_couple.couple_id;
  return 'left';
end;
$$;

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

-- create or replace keeps the existing grants; restated so the file stands alone.
revoke execute on function public.leave_couple(uuid) from public, anon;
revoke execute on function public.accept_invite(text) from public, anon;
grant execute on function public.leave_couple(uuid) to authenticated;
grant execute on function public.accept_invite(text) to authenticated;
