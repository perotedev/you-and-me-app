-- chapter stages: the new chapter types, the first chapter from the chosen stage, and
-- access for everyone else.
begin;
create extension if not exists pgtap with schema extensions;

select plan(14);

-- Ana creates a married space, Dan one without a stage, Cid is in no couple yet.
insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'stages-ana@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'd1000000-0000-0000-0000-00000000000d', 'authenticated', 'authenticated', 'stages-dan@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'c1000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'stages-cid@example.com');

create temporary table vals (k text primary key, v text);
grant select, insert, update on vals to authenticated;

create function pg_temp.sign_in(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(text) to authenticated;
create function pg_temp.val(key text) returns text language sql as $$ select v from vals where k = key $$;
grant execute on function pg_temp.val(text) to authenticated;

-- First chapter from the stage ----------------------------------------------------------------

set local role authenticated;
select pg_temp.sign_in('a1000000-0000-0000-0000-00000000000a');
insert into vals values ('ana', public.create_couple('Ana & Bia', '2018-02-14', 'married')::text);

select results_eq(
  $$ select kind, started_on from public.chapters where couple_id = pg_temp.val('ana')::uuid $$,
  $$ values ('married'::text, '2018-02-14'::date) $$,
  'the first chapter is the chosen stage on the start date'
);

select pg_temp.sign_in('d1000000-0000-0000-0000-00000000000d');
insert into vals values ('dan', public.create_couple('Dan & Eva', '2022-05-01')::text);
select results_eq(
  $$ select kind from public.chapters where couple_id = pg_temp.val('dan')::uuid $$,
  $$ values ('dating'::text) $$,
  'without a stage the first chapter is dating'
);

select pg_temp.sign_in('c1000000-0000-0000-0000-00000000000c');
select throws_ok(
  $$ select public.create_couple('Cid', '2020-01-01', 'custom') $$,
  'P0001', 'invalid_stage', 'custom is not a stage'
);
select throws_ok(
  $$ select public.create_couple('Cid', '2020-01-01', 'retired') $$,
  'P0001', 'invalid_stage', 'an unknown stage is refused'
);
select throws_ok(
  $$ select public.create_couple('Cid', '2020-01-01', null) $$,
  'P0001', 'invalid_stage', 'a null stage is refused'
);
select is(
  (select count(*)::int from public.couple_members
    where user_id = 'c1000000-0000-0000-0000-00000000000c'),
  0, 'a refused stage creates no space'
);

-- New chapter types -----------------------------------------------------------------------

select pg_temp.sign_in('a1000000-0000-0000-0000-00000000000a');
select lives_ok(
  $$ insert into public.chapters (couple_id, kind, started_on)
     values (pg_temp.val('ana')::uuid, 'friendship', '2015-08-01') $$,
  'a member adds an earlier friendship chapter'
);
select lives_ok(
  $$ insert into public.chapters (couple_id, kind, started_on)
     values (pg_temp.val('ana')::uuid, 'parents', '2021-06-10') $$,
  'a member adds a with-children chapter'
);
select lives_ok(
  $$ insert into public.chapters (couple_id, kind, started_on)
     values (pg_temp.val('ana')::uuid, 'golden_years', '2024-01-01') $$,
  'a member adds a golden-years chapter'
);
select throws_ok(
  $$ insert into public.chapters (couple_id, kind, started_on)
     values (pg_temp.val('ana')::uuid, 'retired', '2024-02-01') $$,
  '23514', null, 'an unknown chapter type is refused'
);

-- Everyone else ------------------------------------------------------------------------------

-- Dan, a member of another couple, cannot add to Ana's.
select pg_temp.sign_in('d1000000-0000-0000-0000-00000000000d');
select throws_ok(
  $$ insert into public.chapters (couple_id, kind, started_on)
     values (pg_temp.val('ana')::uuid, 'golden_years', '2025-01-01') $$,
  '42501', null, 'a non-member cannot add a golden-years chapter to another couple'
);
select is_empty(
  $$ select 1 from public.chapters where couple_id = pg_temp.val('ana')::uuid $$,
  'a non-member sees none of the couple''s chapters'
);

reset role;
select ok(
  not has_function_privilege('anon', 'public.create_couple(text, date, text)', 'execute'),
  'anon cannot create a space'
);
select is(
  (select count(*)::int from public.chapters where couple_id = (select v from vals where k = 'ana')::uuid),
  4, 'Ana''s couple has its four chapters'
);

select * from finish();
rollback;
