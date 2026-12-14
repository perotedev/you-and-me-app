-- account deletion: the service role takes a person out of their couple with the same rules
-- as leaving, lists the spaces to purge now and purges them without the 24-hour wait. The
-- delete-account Edge Function removes the files and then the auth user.

-- Leaving, for any user --------------------------------------------------------------------
-- The body of leave_couple, with the user as an argument. Internal: no client grant.

create or replace function public.leave_couple_as(couple_id uuid, user_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.couple_members m
    where m.couple_id = leave_couple_as.couple_id and m.user_id = leave_couple_as.user_id
  ) then
    raise exception 'not_member' using errcode = 'P0001';
  end if;

  perform 1 from public.couples c where c.id = leave_couple_as.couple_id for update;

  delete from public.couple_members m
    where m.couple_id = leave_couple_as.couple_id and m.user_id = leave_couple_as.user_id;

  if not exists (select 1 from public.couple_members m where m.couple_id = leave_couple_as.couple_id) then
    -- Kept for 24 hours so the person who left can restore it; purged after that.
    update public.couples c
      set deleted_at = now(), deleted_by = leave_couple_as.user_id
      where c.id = leave_couple_as.couple_id;
    delete from public.couple_invites i
      where i.couple_id = leave_couple_as.couple_id and i.accepted_at is null;
    return 'deleted';
  end if;
  -- The member who stays may invite the person who left, and only them, back.
  update public.couples c
    set former_partner_id = leave_couple_as.user_id, partner_joined_at = null
    where c.id = leave_couple_as.couple_id;
  return 'left';
end;
$$;

create or replace function public.leave_couple(couple_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null or not public.is_couple_member(leave_couple.couple_id) then
    raise exception 'not_member' using errcode = 'P0001';
  end if;
  return public.leave_couple_as(leave_couple.couple_id, uid);
end;
$$;

-- Preparing an account deletion ------------------------------------------------------------
-- Takes the person out of their couple and returns the memberless spaces they deleted that
-- still exist: the one just left as last member and any older one still restorable. Safe to
-- call again after a failure.

create or replace function public.prepare_account_deletion(user_id uuid)
returns setof uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_couple uuid;
begin
  if prepare_account_deletion.user_id is null then
    raise exception 'invalid_input' using errcode = 'P0001';
  end if;

  select m.couple_id into current_couple
    from public.couple_members m
    where m.user_id = prepare_account_deletion.user_id
    limit 1;
  if current_couple is not null then
    perform public.leave_couple_as(current_couple, prepare_account_deletion.user_id);
  end if;

  return query
    select c.id
    from public.couples c
    where c.deleted_by = prepare_account_deletion.user_id
      and c.deleted_at is not null
      and not exists (select 1 from public.couple_members m where m.couple_id = c.id)
    order by c.deleted_at;
end;
$$;

-- Purging, now or after 24 hours -----------------------------------------------------------
-- Replaces purge_couple(uuid). `immediate` skips the 24-hour wait, still only for a deleted,
-- memberless space. Callers passing only couple_id keep the previous behavior.

drop function if exists public.purge_couple(uuid);

create or replace function public.purge_couple(couple_id uuid, immediate boolean default false)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.couples c
    where c.id = purge_couple.couple_id
      and c.deleted_at is not null
      and (purge_couple.immediate or c.deleted_at <= now() - interval '24 hours')
      and not exists (select 1 from public.couple_members m where m.couple_id = c.id);
  return found;
end;
$$;

-- Grants ------------------------------------------------------------------------------------

revoke execute on function public.leave_couple_as(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.prepare_account_deletion(uuid) from public, anon, authenticated;
revoke execute on function public.purge_couple(uuid, boolean) from public, anon, authenticated;
revoke execute on function public.leave_couple(uuid) from public, anon;
grant execute on function public.leave_couple(uuid) to authenticated;
grant execute on function public.prepare_account_deletion(uuid) to service_role;
grant execute on function public.purge_couple(uuid, boolean) to service_role;
