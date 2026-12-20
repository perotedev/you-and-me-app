-- drive per partner: each member may connect their own Google Drive. A new photo goes to the
-- sender's own Drive, else the partner's, else Supabase Storage. Existing photos keep their
-- connection. Idempotent.

-- A connected row without its member could repeat under the per-member index; none is
-- expected (account deletion disconnects first), so such rows are disconnected.
do $$
declare
  orphaned int;
begin
  update public.drive_connections
    set status = 'disconnected', disconnected_at = coalesce(disconnected_at, now())
    where status = 'connected' and connected_by is null;
  get diagnostics orphaned = row_count;
  if orphaned > 0 then
    raise notice 'drive_per_partner: disconnected % connection(s) without a member', orphaned;
  end if;
end;
$$;

drop index if exists public.drive_connections_one_active;
create unique index if not exists drive_connections_one_active_per_member
  on public.drive_connections (couple_id, connected_by) where status = 'connected';

create or replace function public.reserve_media(
  target_moment uuid,
  target_milestone uuid,
  uploader uuid,
  files jsonb,
  quota bigint
)
returns table (
  media_id uuid,
  storage_key text,
  thumb_key text,
  storage_provider text,
  drive_connection_id uuid,
  folder_id text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_couple uuid;
  requested bigint;
  drive public.drive_connections%rowtype;
begin
  if num_nonnulls(target_moment, target_milestone) <> 1 then
    raise exception 'invalid_target' using errcode = 'P0001';
  end if;

  if target_moment is not null then
    select m.couple_id into target_couple from public.moments m where m.id = target_moment;
  else
    select m.couple_id into target_couple from public.milestones m where m.id = target_milestone;
  end if;
  if target_couple is null
     or not exists (
       select 1 from public.couple_members cm
       where cm.couple_id = target_couple and cm.user_id = uploader
     ) then
    raise exception 'not_member' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(target_couple::text, 0));

  -- The sender's own Drive first, else the partner's.
  select * into drive from public.drive_connections c
    where c.couple_id = target_couple and c.status = 'connected'
    order by (c.connected_by = uploader) desc, c.connected_at
    limit 1;

  if drive.id is null then
    select coalesce(sum((f ->> 'byteSize')::bigint + (f ->> 'thumbByteSize')::bigint), 0)
      into requested from jsonb_array_elements(files) f;
  else
    select coalesce(sum((f ->> 'thumbByteSize')::bigint), 0)
      into requested from jsonb_array_elements(files) f;
  end if;
  if public.media_usage(target_couple) + requested > quota then
    raise exception 'quota_exceeded' using errcode = 'P0001';
  end if;

  return query
  with rows as (
    select gen_random_uuid() as id, f, ord
    from jsonb_array_elements(files) with ordinality as x (f, ord)
  ), inserted as (
    insert into public.media (id, couple_id, moment_id, milestone_id, storage_provider,
      drive_connection_id, storage_key, thumb_key, mime_type, width, height, byte_size,
      thumb_byte_size, taken_at, uploaded_by)
    select r.id, target_couple, target_moment, target_milestone,
      case when drive.id is null then 'supabase' else 'gdrive' end,
      drive.id,
      case when drive.id is null then target_couple || '/' || r.id || '.jpg' else 'pending' end,
      target_couple || '/' || r.id || '_thumb.jpg',
      'image/jpeg', (r.f ->> 'width')::int, (r.f ->> 'height')::int,
      (r.f ->> 'byteSize')::int, (r.f ->> 'thumbByteSize')::int,
      (r.f ->> 'takenAt')::timestamptz, uploader
    from rows r
    returning id, media.storage_key, media.thumb_key, media.storage_provider,
      media.drive_connection_id
  )
  select i.id, i.storage_key, i.thumb_key, i.storage_provider, i.drive_connection_id,
    drive.folder_id
  from inserted i join rows r on r.id = i.id
  order by r.ord;
end;
$$;

revoke execute on function public.reserve_media(uuid, uuid, uuid, jsonb, bigint)
  from public, anon, authenticated;
grant execute on function public.reserve_media(uuid, uuid, uuid, jsonb, bigint) to service_role;
