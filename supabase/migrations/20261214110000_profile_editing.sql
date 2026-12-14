-- Profile editing: a profile photo per person, stored in the private bucket `avatars`.
-- Idempotent: safe to run again.

-- Profile column ----------------------------------------------------------------------------

alter table public.profiles add column if not exists avatar_path text;

-- Only a file in the owner's own folder: '<id>/<uuid>.jpg'.
alter table public.profiles drop constraint if exists profiles_avatar_path_own;
alter table public.profiles add constraint profiles_avatar_path_own check (
  avatar_path is null
  or avatar_path ~ ('^' || id::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$')
);

grant update (avatar_path) on public.profiles to authenticated;

-- Bucket ------------------------------------------------------------------------------------
-- Private; 1 MB per file (AVATAR_MAX_BYTES in packages/shared), JPEG only.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

-- The person an avatar path belongs to: its first folder, when it is a uuid.
create or replace function public.avatar_path_owner(path text)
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

-- The owner and their current partner read; only the owner uploads and deletes. No update
-- policy: every upload gets a new name, so a cached link never shows an old photo.
drop policy if exists avatars_objects_select on storage.objects;
create policy avatars_objects_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'avatars'
    and (
      public.avatar_path_owner(name) = (select auth.uid())
      or public.shares_couple_with(public.avatar_path_owner(name))
    )
  );

drop policy if exists avatars_objects_insert_owner on storage.objects;
create policy avatars_objects_insert_owner on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and public.avatar_path_owner(name) = (select auth.uid()));

drop policy if exists avatars_objects_delete_owner on storage.objects;
create policy avatars_objects_delete_owner on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and public.avatar_path_owner(name) = (select auth.uid()));
