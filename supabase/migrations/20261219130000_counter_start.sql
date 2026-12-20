-- Counter start: the Home counter counts from the space's start date ("Together since") or
-- from one of the couple's chapters. The choice belongs to the space, so both members see
-- the same counter. Deleting the chosen chapter goes back to the start date.
-- Idempotent: safe to run again.

alter table public.couples add column if not exists counter_chapter_id uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'couples_counter_chapter_id_fkey'
  ) then
    alter table public.couples
      add constraint couples_counter_chapter_id_fkey
      foreign key (counter_chapter_id) references public.chapters (id) on delete set null;
  end if;
end;
$$;

comment on column public.couples.counter_chapter_id is
  'Chapter the Home counter counts from; null counts from started_on.';

-- Members cannot update couples directly (no update grant): this is the only writer.
create or replace function public.set_counter_start(couple_id uuid, chapter_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_couple_member(set_counter_start.couple_id) then
    raise exception 'not_member' using errcode = 'P0001';
  end if;
  if set_counter_start.chapter_id is not null and not exists (
    select 1 from public.chapters ch
    where ch.id = set_counter_start.chapter_id and ch.couple_id = set_counter_start.couple_id
  ) then
    raise exception 'invalid_chapter' using errcode = 'P0001';
  end if;

  update public.couples c
    set counter_chapter_id = set_counter_start.chapter_id
    where c.id = set_counter_start.couple_id;
end;
$$;

revoke execute on function public.set_counter_start(uuid, uuid) from public, anon;
grant execute on function public.set_counter_start(uuid, uuid) to authenticated;
