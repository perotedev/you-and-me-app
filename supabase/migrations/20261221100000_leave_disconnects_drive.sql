-- leave disconnects drive: a member who leaves the couple (from the app, the web or through
-- account deletion) no longer serves it with their own Google Drive. Their connections in
-- that couple are marked disconnected and their tokens forgotten, so the partner who stays
-- never sends new photos to the former partner's Drive. Revoking at Google is done by the
-- caller beforehand when it can (the web disconnects the Drive first; delete-account
-- revokes after); the database cannot reach Google.

create or replace function public.leave_couple_as(couple_id uuid, user_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  connection record;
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

  -- The leaver's own Drive stops serving the space: no new photos, no stored token.
  for connection in
    select d.id from public.drive_connections d
    where d.couple_id = leave_couple_as.couple_id
      and d.connected_by = leave_couple_as.user_id
      and d.status = 'connected'
  loop
    perform public.drive_disconnect(connection.id);
  end loop;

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

-- Internal: reached through leave_couple and prepare_account_deletion only.
revoke execute on function public.leave_couple_as(uuid, uuid) from public, anon, authenticated;
