-- Chapter stages: three more chapter types (friendship, with children, golden years), and
-- the space's first chapter is the stage the couple chose when creating it.
-- Idempotent: safe to run again.

-- Chapter types ------------------------------------------------------------------------------

alter table public.chapters drop constraint if exists chapters_kind_check;
alter table public.chapters
  add constraint chapters_kind_check check (
    kind in (
      'friendship', 'dating', 'living_together', 'engaged', 'married', 'parents',
      'golden_years', 'custom'
    )
  );

-- create_couple: the first chapter is the chosen stage -----------------------------------
-- One signature only, so PostgREST never has to choose between overloads. Callers that
-- send no stage get dating, as before.

drop function if exists public.create_couple(text, date);

create or replace function public.create_couple(name text, started_on date, stage text default 'dating')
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
  -- Any listed type except custom, which needs a name the form does not ask for.
  if stage is null or stage not in (
    'friendship', 'dating', 'living_together', 'engaged', 'married', 'parents', 'golden_years'
  ) then
    raise exception 'invalid_stage' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.couple_members where user_id = uid) then
    raise exception 'already_in_couple' using errcode = 'P0001';
  end if;
  clean_name := public.validate_couple_details(name, started_on);

  insert into public.couples (name, started_on, created_by)
    values (clean_name, started_on, uid)
    returning id into new_id;
  insert into public.couple_members (couple_id, user_id) values (new_id, uid);
  insert into public.chapters (couple_id, kind, started_on) values (new_id, stage, started_on);
  return new_id;
exception
  when unique_violation then
    -- A concurrent call already made this person a member.
    raise exception 'already_in_couple' using errcode = 'P0001';
end;
$$;

revoke execute on function public.create_couple(text, date, text) from public, anon;
grant execute on function public.create_couple(text, date, text) to authenticated;
