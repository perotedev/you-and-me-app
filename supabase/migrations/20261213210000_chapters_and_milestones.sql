-- Chapters and milestones: the couple's story as one timeline of chapters (each lasts
-- until the next starts; no end date is stored) and dated milestones.
-- Members write directly through RLS and column grants; every rule fits in one row or one
-- unique index, and the triggers below normalize and validate each row.
-- Idempotent: safe to run more than once.

-- Tables ----------------------------------------------------------------------------------

-- Created in a block so the one-time backfill below runs only when the table is new:
-- running this file again must not give a chapter back to a couple that deleted them all.
do $$
begin
  if to_regclass('public.chapters') is null then
    create table public.chapters (
      id uuid primary key default gen_random_uuid(),
      couple_id uuid not null references public.couples (id) on delete cascade,
      kind text not null
        check (kind in ('dating', 'living_together', 'engaged', 'married', 'custom')),
      -- The couple's own name; required for custom, optional for the listed kinds.
      title text check (char_length(title) between 1 and 60),
      started_on date not null,
      created_by uuid references auth.users (id) on delete set null,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      constraint chapters_custom_has_title check (kind <> 'custom' or title is not null),
      -- One timeline: no two chapters start on the same date.
      constraint chapters_one_per_start unique (couple_id, started_on)
    );

    -- Spaces created before chapters existed start with a dating chapter, once.
    insert into public.chapters (couple_id, kind, started_on, created_by)
      select c.id, 'dating', c.started_on, c.created_by from public.couples c;
  end if;
end;
$$;

create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  kind text not null
    check (kind in ('first_date', 'first_kiss', 'first_trip', 'moved_in', 'proposal', 'wedding', 'custom')),
  title text check (char_length(title) between 1 and 60),
  happened_on date not null,
  note text check (char_length(note) between 1 and 280),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint milestones_custom_has_title check (kind <> 'custom' or title is not null)
);

create index if not exists milestones_couple_date on public.milestones (couple_id, happened_on);

-- Each listed kind once per couple; custom milestones as often as wanted.
create unique index if not exists milestones_one_per_kind
  on public.milestones (couple_id, kind)
  where kind <> 'custom';

comment on table public.chapters is
  'Phases of a couple''s relationship. A chapter lasts until the next one starts. Members only.';
comment on table public.milestones is 'Dated milestones of a couple. Members only.';

-- Row rules -------------------------------------------------------------------------------
-- Errors use SQLSTATE P0001 with a fixed message the app maps to a translation key. Dates
-- may be up to one day ahead of the UTC date, as for couples: "today" on the device can
-- already be tomorrow in UTC, and the app blocks future dates in the device's time zone.

create or replace function public.chapters_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.title := nullif(btrim(coalesce(new.title, '')), '');
  if (new.kind = 'custom' and new.title is null) or char_length(new.title) > 60 then
    raise exception 'invalid_name' using errcode = 'P0001';
  end if;
  if new.started_on > (now() at time zone 'utc')::date + 1 then
    raise exception 'future_date' using errcode = 'P0001';
  end if;
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
  end if;
  return new;
end;
$$;

create or replace function public.milestones_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.title := nullif(btrim(coalesce(new.title, '')), '');
  new.note := nullif(btrim(coalesce(new.note, '')), '');
  if (new.kind = 'custom' and new.title is null) or char_length(new.title) > 60 then
    raise exception 'invalid_name' using errcode = 'P0001';
  end if;
  if char_length(new.note) > 280 then
    raise exception 'invalid_note' using errcode = 'P0001';
  end if;
  if new.happened_on > (now() at time zone 'utc')::date + 1 then
    raise exception 'future_date' using errcode = 'P0001';
  end if;
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
  end if;
  return new;
end;
$$;

drop trigger if exists chapters_before_write on public.chapters;
create trigger chapters_before_write
  before insert or update on public.chapters
  for each row execute function public.chapters_before_write();

drop trigger if exists milestones_before_write on public.milestones;
create trigger milestones_before_write
  before insert or update on public.milestones
  for each row execute function public.milestones_before_write();

drop trigger if exists chapters_set_updated_at on public.chapters;
create trigger chapters_set_updated_at
  before update on public.chapters
  for each row execute function public.set_updated_at();

drop trigger if exists milestones_set_updated_at on public.milestones;
create trigger milestones_set_updated_at
  before update on public.milestones
  for each row execute function public.set_updated_at();

-- Trigger functions are not meant to be called through the API.
revoke execute on function public.chapters_before_write() from public, anon, authenticated;
revoke execute on function public.milestones_before_write() from public, anon, authenticated;

-- RLS and grants --------------------------------------------------------------------------

alter table public.chapters enable row level security;
alter table public.milestones enable row level security;

-- Start from nothing (Supabase grants everything, TRUNCATE included, by default). Clients
-- never write couple_id after insert, created_by or the timestamps.
revoke all on public.chapters from anon, authenticated;
revoke all on public.milestones from anon, authenticated;

grant select, delete on public.chapters to authenticated;
grant insert (couple_id, kind, title, started_on) on public.chapters to authenticated;
grant update (kind, title, started_on) on public.chapters to authenticated;

grant select, delete on public.milestones to authenticated;
grant insert (couple_id, kind, title, happened_on, note) on public.milestones to authenticated;
grant update (kind, title, happened_on, note) on public.milestones to authenticated;

drop policy if exists chapters_select_member on public.chapters;
create policy chapters_select_member on public.chapters
  for select to authenticated
  using (public.is_couple_member(couple_id));

drop policy if exists chapters_insert_member on public.chapters;
create policy chapters_insert_member on public.chapters
  for insert to authenticated
  with check (public.is_couple_member(couple_id));

drop policy if exists chapters_update_member on public.chapters;
create policy chapters_update_member on public.chapters
  for update to authenticated
  using (public.is_couple_member(couple_id))
  with check (public.is_couple_member(couple_id));

drop policy if exists chapters_delete_member on public.chapters;
create policy chapters_delete_member on public.chapters
  for delete to authenticated
  using (public.is_couple_member(couple_id));

drop policy if exists milestones_select_member on public.milestones;
create policy milestones_select_member on public.milestones
  for select to authenticated
  using (public.is_couple_member(couple_id));

drop policy if exists milestones_insert_member on public.milestones;
create policy milestones_insert_member on public.milestones
  for insert to authenticated
  with check (public.is_couple_member(couple_id));

drop policy if exists milestones_update_member on public.milestones;
create policy milestones_update_member on public.milestones
  for update to authenticated
  using (public.is_couple_member(couple_id))
  with check (public.is_couple_member(couple_id));

drop policy if exists milestones_delete_member on public.milestones;
create policy milestones_delete_member on public.milestones
  for delete to authenticated
  using (public.is_couple_member(couple_id));

-- create_couple: now also starts the dating chapter -----------------------------------------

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
  insert into public.chapters (couple_id, kind, started_on) values (new_id, 'dating', started_on);
  return new_id;
exception
  when unique_violation then
    -- A concurrent call already made this person a member.
    raise exception 'already_in_couple' using errcode = 'P0001';
end;
$$;
