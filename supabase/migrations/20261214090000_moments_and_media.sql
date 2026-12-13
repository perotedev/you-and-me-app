-- Moments and their photos (change moments-and-media-upload).
-- Members write moments directly through RLS and column grants. Media rows are written only
-- by the Edge Functions media-upload and media-complete (service role); members read ready
-- rows and delete them. Photo bytes live in the private Storage bucket `media`, one folder
-- per couple, and go in only through signed upload URLs made by media-upload.
-- Idempotent: safe to run more than once.

-- Tables ----------------------------------------------------------------------------------

create table if not exists public.moments (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  happened_on date not null,
  ended_on date check (ended_on is null or ended_on >= happened_on),
  place text check (char_length(place) between 1 and 120),
  description text check (char_length(description) between 1 and 2000),
  -- Used by full-text search later (one text search config per language).
  language text not null check (language in ('en', 'pt-BR', 'es')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists moments_couple_date
  on public.moments (couple_id, happened_on desc, created_at desc);

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  moment_id uuid not null references public.moments (id) on delete cascade,
  kind text not null default 'photo' check (kind in ('photo')),
  storage_provider text not null check (storage_provider in ('supabase', 'gdrive')),
  -- Supabase: '{couple_id}/{id}.jpg' and '{couple_id}/{id}_thumb.jpg' in bucket `media`.
  storage_key text not null,
  thumb_key text not null,
  mime_type text not null check (mime_type = 'image/jpeg'),
  width int not null check (width > 0 and width <= 2048),
  height int not null check (height > 0 and height <= 2048),
  byte_size int not null check (byte_size > 0),
  thumb_byte_size int not null check (thumb_byte_size > 0),
  -- EXIF DateTimeOriginal only; nothing else from EXIF is kept.
  taken_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'ready')),
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists media_moment on public.media (moment_id, created_at);
create index if not exists media_couple_status on public.media (couple_id, status);

comment on table public.moments is 'Moments of a couple (title, date or period, place, text). Members only.';
comment on table public.media is
  'Photos of a moment. Written only by the media-upload and media-complete functions; members read ready rows.';

-- Row rules -------------------------------------------------------------------------------
-- Errors use SQLSTATE P0001 with a fixed message the app maps to a translation key. Dates
-- may be up to one day ahead of the UTC date (the device's "today" can be tomorrow in UTC).

create or replace function public.moments_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.title := btrim(coalesce(new.title, ''));
  new.place := nullif(btrim(coalesce(new.place, '')), '');
  new.description := nullif(btrim(coalesce(new.description, '')), '');
  if char_length(new.title) not between 1 and 120 then
    raise exception 'invalid_title' using errcode = 'P0001';
  end if;
  if char_length(new.place) > 120 then
    raise exception 'invalid_place' using errcode = 'P0001';
  end if;
  if char_length(new.description) > 2000 then
    raise exception 'invalid_description' using errcode = 'P0001';
  end if;
  if new.happened_on > (now() at time zone 'utc')::date + 1
     or new.ended_on > (now() at time zone 'utc')::date + 1 then
    raise exception 'future_date' using errcode = 'P0001';
  end if;
  if new.ended_on < new.happened_on then
    raise exception 'invalid_period' using errcode = 'P0001';
  end if;
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
  end if;
  return new;
end;
$$;

drop trigger if exists moments_before_write on public.moments;
create trigger moments_before_write
  before insert or update on public.moments
  for each row execute function public.moments_before_write();

drop trigger if exists moments_set_updated_at on public.moments;
create trigger moments_set_updated_at
  before update on public.moments
  for each row execute function public.set_updated_at();

revoke execute on function public.moments_before_write() from public, anon, authenticated;

-- RLS and grants --------------------------------------------------------------------------

alter table public.moments enable row level security;
alter table public.media enable row level security;

revoke all on public.moments from anon, authenticated;
revoke all on public.media from anon, authenticated;

-- No update yet: editing a moment comes in a later change.
grant select, delete on public.moments to authenticated;
grant insert (couple_id, title, happened_on, ended_on, place, description, language)
  on public.moments to authenticated;

-- Media rows are inserted and marked ready only by the functions (service role).
grant select, delete on public.media to authenticated;

drop policy if exists moments_select_member on public.moments;
create policy moments_select_member on public.moments
  for select to authenticated
  using (public.is_couple_member(couple_id));

drop policy if exists moments_insert_member on public.moments;
create policy moments_insert_member on public.moments
  for insert to authenticated
  with check (public.is_couple_member(couple_id));

drop policy if exists moments_delete_member on public.moments;
create policy moments_delete_member on public.moments
  for delete to authenticated
  using (public.is_couple_member(couple_id));

-- Pending rows (upload in progress) stay private to the functions.
drop policy if exists media_select_member on public.media;
create policy media_select_member on public.media
  for select to authenticated
  using (status = 'ready' and public.is_couple_member(couple_id));

drop policy if exists media_delete_member on public.media;
create policy media_delete_member on public.media
  for delete to authenticated
  using (public.is_couple_member(couple_id));

-- Quota usage -----------------------------------------------------------------------------
-- Bytes the couple uses in Supabase Storage, photos and thumbnails, pending included so two
-- uploads at once cannot both pass the quota. For members and the functions only.

create or replace function public.media_usage(target uuid)
returns bigint
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_couple_member(target)
     and coalesce((select auth.role()), '') <> 'service_role' then
    raise exception 'not_member' using errcode = 'P0001';
  end if;
  return coalesce((
    select sum(m.byte_size::bigint + m.thumb_byte_size)
    from public.media m
    where m.couple_id = target and m.storage_provider = 'supabase'
  ), 0);
end;
$$;

revoke execute on function public.media_usage(uuid) from public, anon;
grant execute on function public.media_usage(uuid) to authenticated, service_role;

-- Storage ---------------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 5242880, array['image/jpeg'])
on conflict (id) do nothing;

-- The couple a Storage path belongs to: its first folder, when it is a uuid.
create or replace function public.media_path_couple(path text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when (storage.foldername(path))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then ((storage.foldername(path))[1])::uuid
  end;
$$;

-- Members read and delete their couple's files. No insert or update policy: files go in only
-- through signed upload URLs made by media-upload.
drop policy if exists media_objects_select_member on storage.objects;
create policy media_objects_select_member on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and public.is_couple_member(public.media_path_couple(name)));

drop policy if exists media_objects_delete_member on storage.objects;
create policy media_objects_delete_member on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and public.is_couple_member(public.media_path_couple(name)));

-- Reserving space -------------------------------------------------------------------------
-- Called by media-upload (service role only). Checks the quota and creates the pending rows
-- in one transaction, under a per-couple lock, so two uploads at once cannot both pass.
-- `files` is a JSON array of { byteSize, thumbByteSize, width, height, takenAt }.

create or replace function public.reserve_media(
  target_moment uuid,
  uploader uuid,
  files jsonb,
  quota bigint
)
returns table (media_id uuid, storage_key text, thumb_key text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_couple uuid;
  requested bigint;
begin
  select m.couple_id into target_couple from public.moments m where m.id = target_moment;
  if target_couple is null
     or not exists (
       select 1 from public.couple_members cm
       where cm.couple_id = target_couple and cm.user_id = uploader
     ) then
    raise exception 'not_member' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(target_couple::text, 0));

  select coalesce(sum((f ->> 'byteSize')::bigint + (f ->> 'thumbByteSize')::bigint), 0)
    into requested
    from jsonb_array_elements(files) f;
  if public.media_usage(target_couple) + requested > quota then
    raise exception 'quota_exceeded' using errcode = 'P0001';
  end if;

  return query
  with rows as (
    select gen_random_uuid() as id, f, ord
    from jsonb_array_elements(files) with ordinality as x (f, ord)
  ), inserted as (
    insert into public.media (id, couple_id, moment_id, storage_provider, storage_key, thumb_key,
      mime_type, width, height, byte_size, thumb_byte_size, taken_at, uploaded_by)
    select r.id, target_couple, target_moment, 'supabase',
      target_couple || '/' || r.id || '.jpg', target_couple || '/' || r.id || '_thumb.jpg',
      'image/jpeg', (r.f ->> 'width')::int, (r.f ->> 'height')::int,
      (r.f ->> 'byteSize')::int, (r.f ->> 'thumbByteSize')::int,
      (r.f ->> 'takenAt')::timestamptz, uploader
    from rows r
    returning id, media.storage_key, media.thumb_key
  )
  select i.id, i.storage_key, i.thumb_key
  from inserted i join rows r on r.id = i.id
  order by r.ord;
end;
$$;

revoke execute on function public.reserve_media(uuid, uuid, jsonb, bigint) from public, anon, authenticated;
grant execute on function public.reserve_media(uuid, uuid, jsonb, bigint) to service_role;
