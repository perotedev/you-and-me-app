-- Photos on milestones and the couple's gallery.
-- A photo belongs to exactly one moment or one milestone. reserve_media accepts either
-- target, and gallery_page lists the couple's photos newest first, read as the caller so
-- RLS applies. Idempotent: safe to run twice.

-- Owners ----------------------------------------------------------------------------------

alter table public.media alter column moment_id drop not null;
alter table public.media add column if not exists milestone_id uuid
  references public.milestones (id) on delete cascade;

alter table public.media drop constraint if exists media_one_owner;
alter table public.media add constraint media_one_owner
  check (num_nonnulls(moment_id, milestone_id) = 1);

create index if not exists media_milestone on public.media (milestone_id, created_at);
create index if not exists media_couple_gallery
  on public.media (couple_id, (coalesce(taken_at, created_at)) desc, id desc);

comment on table public.media is
  'Photos of a moment or a milestone. Written only by the media-upload and media-complete functions; members read ready rows.';

-- Reserving space -------------------------------------------------------------------------
-- Same rules as before (membership, per-couple lock, quota, Drive), for a moment or a
-- milestone. Exactly one target must be given.

drop function if exists public.reserve_media(uuid, uuid, jsonb, bigint);
drop function if exists public.reserve_media(uuid, uuid, uuid, jsonb, bigint);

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

  select * into drive from public.drive_connections c
    where c.couple_id = target_couple and c.status = 'connected';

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

-- Gallery ---------------------------------------------------------------------------------
-- One page of the couple's ready photos, newest first by the date taken (or the upload
-- time when unknown), with the moment or milestone each belongs to. Keyset paging:
-- pass the last row's sort_at and id to get the next page. Runs as the caller, so the
-- table policies decide what is visible: another couple's photos are never returned.

create or replace function public.gallery_page(
  target_couple uuid,
  before_at timestamptz default null,
  before_id uuid default null,
  page_size int default 60
)
returns table (
  id uuid,
  moment_id uuid,
  milestone_id uuid,
  storage_key text,
  thumb_key text,
  storage_provider text,
  available boolean,
  width int,
  height int,
  taken_at timestamptz,
  uploaded_by uuid,
  created_at timestamptz,
  sort_at timestamptz,
  entry_title text,
  milestone_kind text,
  entry_happened_on date,
  entry_ended_on date
)
language sql
stable
security invoker
set search_path = ''
as $$
  select m.id, m.moment_id, m.milestone_id, m.storage_key, m.thumb_key, m.storage_provider,
    m.storage_provider <> 'gdrive' or coalesce(d.status = 'connected', false),
    m.width, m.height, m.taken_at, m.uploaded_by, m.created_at,
    coalesce(m.taken_at, m.created_at),
    coalesce(mo.title, mi.title), mi.kind,
    coalesce(mo.happened_on, mi.happened_on), mo.ended_on
  from public.media m
  left join public.moments mo on mo.id = m.moment_id
  left join public.milestones mi on mi.id = m.milestone_id
  left join public.drive_connections d on d.id = m.drive_connection_id
  where m.couple_id = target_couple
    and m.status = 'ready'
    and (before_at is null
         or (coalesce(m.taken_at, m.created_at), m.id) < (before_at, before_id))
  order by coalesce(m.taken_at, m.created_at) desc, m.id desc
  limit least(greatest(coalesce(page_size, 60), 1), 100);
$$;

revoke execute on function public.gallery_page(uuid, timestamptz, uuid, int) from public, anon;
grant execute on function public.gallery_page(uuid, timestamptz, uuid, int) to authenticated;
