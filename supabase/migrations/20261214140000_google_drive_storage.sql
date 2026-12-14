-- google drive storage: a couple can keep full-size photos in one member's Google Drive.
-- Thumbnails stay in Supabase Storage. Google refresh tokens live in Vault and are reached
-- only by service-role functions.

-- Drive connections ---------------------------------------------------------------------------

create table if not exists public.drive_connections (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  connected_by uuid references auth.users (id) on delete set null,
  -- Drive "about.user.permissionId": identifies the Google account without its e-mail.
  google_account text not null check (char_length(google_account) between 1 and 200),
  folder_id text not null check (char_length(folder_id) between 1 and 200),
  status text not null check (status in ('connected', 'disconnected')),
  connected_at timestamptz not null default now(),
  disconnected_at timestamptz,
  constraint drive_connections_account_unique unique (couple_id, google_account)
);

create unique index if not exists drive_connections_one_active
  on public.drive_connections (couple_id) where status = 'connected';

alter table public.drive_connections enable row level security;

drop policy if exists drive_connections_select on public.drive_connections;
create policy drive_connections_select on public.drive_connections
  for select to authenticated
  using (public.is_couple_member(couple_id));

revoke all on public.drive_connections from anon, authenticated;
grant select on public.drive_connections to authenticated;

-- Media in Drive ------------------------------------------------------------------------------
-- For gdrive rows storage_key is the Drive file id ('pending' until completed) and thumb_key a
-- Supabase key. A connection row is deleted only with its couple, which takes its media too.

alter table public.media
  add column if not exists drive_connection_id uuid
    references public.drive_connections (id) on delete cascade;

-- A Drive photo always names its connection; a Supabase photo never does.
alter table public.media drop constraint if exists media_drive_connection_check;
alter table public.media add constraint media_drive_connection_check
  check ((storage_provider = 'gdrive') = (drive_connection_id is not null));

create index if not exists media_drive_connection on public.media (drive_connection_id)
  where drive_connection_id is not null;

-- Refresh tokens in Vault ---------------------------------------------------------------------

create or replace function public.drive_store_token(connection_id uuid, token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  secret_name text := 'gdrive_refresh_' || drive_store_token.connection_id;
  existing uuid;
begin
  if token is null or char_length(token) = 0 then
    raise exception 'invalid_input' using errcode = 'P0001';
  end if;
  select s.id into existing from vault.secrets s where s.name = secret_name;
  if existing is null then
    perform vault.create_secret(token, secret_name);
  else
    perform vault.update_secret(existing, token);
  end if;
end;
$$;

create or replace function public.drive_token(connection_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select s.decrypted_secret from vault.decrypted_secrets s
  where s.name = 'gdrive_refresh_' || drive_token.connection_id;
$$;

create or replace function public.drive_forget_token(connection_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from vault.secrets s where s.name = 'gdrive_refresh_' || drive_forget_token.connection_id;
$$;

-- Ends a connection: no token left, new photos go to Supabase Storage again.
create or replace function public.drive_disconnect(connection_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.drive_connections c
    set status = 'disconnected', disconnected_at = now()
    where c.id = drive_disconnect.connection_id and c.status = 'connected';
  perform public.drive_forget_token(drive_disconnect.connection_id);
end;
$$;

-- Usage and reservation -----------------------------------------------------------------------
-- Drive photos count only their thumbnail, which is in Supabase Storage.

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
    select sum(case when m.storage_provider = 'gdrive' then m.thumb_byte_size::bigint
                    else m.byte_size::bigint + m.thumb_byte_size end)
    from public.media m
    where m.couple_id = target
  ), 0);
end;
$$;

drop function if exists public.reserve_media(uuid, uuid, jsonb, bigint);

create or replace function public.reserve_media(
  target_moment uuid,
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
  select m.couple_id into target_couple from public.moments m where m.id = target_moment;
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
    insert into public.media (id, couple_id, moment_id, storage_provider, drive_connection_id,
      storage_key, thumb_key, mime_type, width, height, byte_size, thumb_byte_size, taken_at,
      uploaded_by)
    select r.id, target_couple, target_moment,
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

-- Grants --------------------------------------------------------------------------------------

revoke execute on function public.drive_store_token(uuid, text) from public, anon, authenticated;
revoke execute on function public.drive_token(uuid) from public, anon, authenticated;
revoke execute on function public.drive_forget_token(uuid) from public, anon, authenticated;
revoke execute on function public.drive_disconnect(uuid) from public, anon, authenticated;
revoke execute on function public.reserve_media(uuid, uuid, jsonb, bigint) from public, anon, authenticated;
grant execute on function public.drive_store_token(uuid, text) to service_role;
grant execute on function public.drive_token(uuid) to service_role;
grant execute on function public.drive_forget_token(uuid) to service_role;
grant execute on function public.drive_disconnect(uuid) to service_role;
grant execute on function public.reserve_media(uuid, uuid, jsonb, bigint) to service_role;
grant select, insert, update, delete on public.drive_connections to service_role;
