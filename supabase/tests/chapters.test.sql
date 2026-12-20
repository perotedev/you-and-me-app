-- chapters: the first chapter, member writes and rules, and access for everyone else.
begin;
create extension if not exists pgtap with schema extensions;

select plan(32);

-- Ana creates the space, Bia joins and later leaves, Cid has his own couple.
insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'ana@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'bia@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'cid@example.com');

create temporary table vals (k text primary key, v text);
grant select, insert, update on vals to authenticated;
grant select on vals to service_role;

create function pg_temp.sign_in(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(text) to authenticated;
create function pg_temp.val(key text) returns text language sql as $$ select v from vals where k = key $$;
grant execute on function pg_temp.val(text) to authenticated, service_role;

-- First chapter -----------------------------------------------------------------------------

set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
insert into vals values ('couple', public.create_couple('Ana & Bia', '2023-02-14', 'dating')::text);

select results_eq(
  $$ select kind, title, started_on, created_by from public.chapters $$,
  $$ values ('dating'::text, null::text, '2023-02-14'::date, 'a0000000-0000-0000-0000-00000000000a'::uuid) $$,
  'creating a space with the dating stage starts that chapter on its start date'
);

-- Member writes and rules -------------------------------------------------------------------

select lives_ok(
  $$ insert into public.chapters (couple_id, kind, title, started_on)
     values (pg_temp.val('couple')::uuid, 'engaged', '   ', '2024-12-24') $$,
  'a member adds a chapter'
);
select results_eq(
  $$ select title, created_by from public.chapters where kind = 'engaged' $$,
  $$ values (null::text, 'a0000000-0000-0000-0000-00000000000a'::uuid) $$,
  'a blank title is stored as none and created_by is the caller'
);
select lives_ok(
  $$ insert into public.chapters (couple_id, kind, title, started_on)
     values (pg_temp.val('couple')::uuid, 'custom', '  Living abroad  ', '2024-06-01') $$,
  'a member adds a custom chapter'
);
select is(
  (select title from public.chapters where kind = 'custom'), 'Living abroad',
  'the custom name is trimmed'
);
select throws_ok(
  $$ insert into public.chapters (couple_id, kind, started_on)
     values (pg_temp.val('couple')::uuid, 'custom', '2022-01-01') $$,
  'P0001', 'invalid_name', 'a custom chapter needs a name'
);
select throws_ok(
  $$ insert into public.chapters (couple_id, kind, title, started_on)
     values (pg_temp.val('couple')::uuid, 'dating', repeat('a', 61), '2022-01-01') $$,
  'P0001', 'invalid_name', 'a name longer than 60 characters is refused'
);
select throws_ok(
  $$ insert into public.chapters (couple_id, kind, started_on)
     values (pg_temp.val('couple')::uuid, 'married', current_date + 5) $$,
  'P0001', 'future_date', 'a future start date is refused'
);
select throws_ok(
  $$ insert into public.chapters (couple_id, kind, started_on)
     values (pg_temp.val('couple')::uuid, 'married', '2024-12-24') $$,
  '23505', null, 'two chapters cannot start on the same date'
);
select throws_ok(
  $$ insert into public.chapters (couple_id, kind, started_on, created_by)
     values (pg_temp.val('couple')::uuid, 'married', '2025-01-01', 'c0000000-0000-0000-0000-00000000000c') $$,
  '42501', null, 'created_by cannot be written'
);
select lives_ok(
  $$ update public.chapters set title = 'Our beginning' where kind = 'dating' $$,
  'a member renames a chapter'
);
select throws_ok(
  $$ update public.chapters set started_on = '2024-12-24' where kind = 'dating' $$,
  '23505', null, 'moving a chapter onto another chapter''s date is refused'
);
select throws_ok(
  $$ update public.chapters set couple_id = gen_random_uuid() $$,
  '42501', null, 'a chapter cannot move to another couple'
);

-- The partner -------------------------------------------------------------------------------

insert into vals select 'code', code from public.create_invite(pg_temp.val('couple')::uuid);
select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select public.accept_invite(pg_temp.val('code'));

select results_eq(
  $$ select coalesce(title, kind) from public.chapters order by started_on $$,
  $$ values ('Our beginning'::text), ('Living abroad'), ('engaged') $$,
  'the partner reads every chapter, with the other member''s changes'
);
select lives_ok(
  $$ delete from public.chapters where kind = 'custom' $$,
  'the partner deletes a chapter'
);
select is((select count(*)::int from public.chapters), 2, 'the deleted chapter is gone');

-- An outsider with his own couple -----------------------------------------------------------

select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
insert into vals values ('other', public.create_couple('Cid & Dora', '2022-01-01', 'dating')::text);

select results_eq(
  $$ select started_on from public.chapters $$,
  $$ values ('2022-01-01'::date) $$,
  'a member of another couple reads only his own chapters'
);
select throws_ok(
  $$ insert into public.chapters (couple_id, kind, started_on)
     values (pg_temp.val('couple')::uuid, 'married', '2025-01-01') $$,
  '42501', null, 'a non-member cannot add a chapter to the couple'
);
select lives_ok(
  $$ update public.chapters set title = 'Hacked' where couple_id = pg_temp.val('couple')::uuid $$,
  'a non-member update runs but reaches no row'
);
select lives_ok(
  $$ delete from public.chapters where couple_id = pg_temp.val('couple')::uuid $$,
  'a non-member delete runs but reaches no row'
);

-- The partner leaves: a former partner ------------------------------------------------------

select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select public.leave_couple(pg_temp.val('couple')::uuid);

select is_empty($$ select 1 from public.chapters $$, 'a former partner reads no chapter');
select throws_ok(
  $$ insert into public.chapters (couple_id, kind, started_on)
     values (pg_temp.val('couple')::uuid, 'married', '2025-01-01') $$,
  '42501', null, 'a former partner cannot add a chapter'
);
select lives_ok(
  $$ delete from public.chapters where couple_id = pg_temp.val('couple')::uuid $$,
  'a former partner delete runs but reaches no row'
);

-- Signed out --------------------------------------------------------------------------------

reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);

select throws_ok($$ select 1 from public.chapters $$, '42501', null, 'a signed-out caller cannot read chapters');
select throws_ok(
  $$ insert into public.chapters (couple_id, kind, started_on)
     values (pg_temp.val('couple')::uuid, 'married', '2025-01-01') $$,
  '42501', null, 'a signed-out caller cannot add a chapter'
);
select throws_ok($$ delete from public.chapters $$, '42501', null, 'a signed-out caller cannot delete chapters');

-- Nothing changed for Ana -------------------------------------------------------------------

reset role;
set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');

select results_eq(
  $$ select coalesce(title, kind) from public.chapters order by started_on $$,
  $$ values ('Our beginning'::text), ('engaged') $$,
  'outsiders, the former partner and signed-out callers changed nothing'
);
select throws_ok(
  $$ truncate public.chapters $$,
  '42501', null, 'members cannot truncate chapters'
);

-- Deleted with the space --------------------------------------------------------------------

select public.leave_couple(pg_temp.val('couple')::uuid);
select is_empty(
  $$ select id from public.chapters where couple_id = pg_temp.val('couple')::uuid $$,
  'the chapters of a deleted space are hidden'
);
reset role;
select isnt_empty(
  $$ select id from public.chapters where couple_id = pg_temp.val('couple')::uuid $$,
  'they are kept while the space can be restored'
);

-- After 24 hours the purge removes them (set back in time here).
update public.couples set deleted_at = now() - interval '25 hours'
  where id = pg_temp.val('couple')::uuid;
set local role service_role;
select public.purge_couple(pg_temp.val('couple')::uuid);
reset role;

select is(
  (select count(*)::int from public.chapters where couple_id = pg_temp.val('couple')::uuid), 0,
  'the chapters are deleted with the space'
);
select is(
  (select count(*)::int from public.chapters where couple_id = pg_temp.val('other')::uuid), 1,
  'other couples keep their chapters'
);

select * from finish();
rollback;
