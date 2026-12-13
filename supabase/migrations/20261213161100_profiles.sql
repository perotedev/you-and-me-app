-- Profiles: one row per account, created by a trigger on auth.users.
-- Idempotent: safe to run more than once.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  avatar_url text,
  locale text not null default 'en' check (locale in ('en', 'pt-BR', 'es')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Per-account profile. Readable and editable only by its owner until couples exist.';

alter table public.profiles enable row level security;

-- Policies: the owner reads and updates their own row. No insert or delete from clients.
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Supabase grants every privilege (including TRUNCATE, which ignores RLS) to anon and
-- authenticated by default. Start from nothing and grant only what clients need.
-- Clients may only change these columns; locale follows the account metadata (trigger below).
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;

-- Supported app languages; anything else becomes English.
create or replace function public.normalize_locale(value text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when value in ('en', 'pt-BR', 'es') then value else 'en' end;
$$;

-- Creates the profile when an account is created (e-mail link or Google).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url, locale)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 80),
    new.raw_user_meta_data ->> 'avatar_url',
    public.normalize_locale(new.raw_user_meta_data ->> 'locale')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Mirrors the account language (user metadata) into the profile.
create or replace function public.handle_user_metadata_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (new.raw_user_meta_data ->> 'locale') is distinct from (old.raw_user_meta_data ->> 'locale') then
    update public.profiles
      set locale = public.normalize_locale(new.raw_user_meta_data ->> 'locale')
      where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_metadata_updated on auth.users;
create trigger on_auth_user_metadata_updated
  after update of raw_user_meta_data on auth.users
  for each row execute function public.handle_user_metadata_change();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Trigger functions are not meant to be called through the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_user_metadata_change() from public, anon, authenticated;
