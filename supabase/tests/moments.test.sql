-- moments: rules, members only, deleted with the couple (editing: moment_editing.test.sql).
begin;
create extension if not exists pgtap with schema extensions;

select plan(22);

-- Ana and Bia share a couple; Cid has his own, which Dan joined and left.
insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'ana@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'bia@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'cid@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'd0000000-0000-0000-0000-00000000000d', 'authenticated', 'authenticated', 'dan@example.com');

create temporary table vals (k text primary key, v text);
grant select, insert, update on vals to authenticated;

create function pg_temp.sign_in(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(text) to authenticated;
create function pg_temp.val(key text) returns text language sql as $$ select v from vals where k = key $$;
grant execute on function pg_temp.val(text) to authenticated;
-- Counts the couple's moments, bypassing RLS.
create function pg_temp.moment_count(couple text) returns int language sql security definer as $$
  select count(*)::int from public.moments where couple_id = couple::uuid
$$;
grant execute on function pg_temp.moment_count(text) to authenticated;

set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
insert into vals values ('ab', public.create_couple('Ana & Bia', '2023-02-14')::text);
insert into vals select 'code', code from public.create_invite(pg_temp.val('ab')::uuid);
select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select public.accept_invite(pg_temp.val('code'));

select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
insert into vals values ('cd', public.create_couple('Cid & Dan', '2022-01-01')::text);
insert into vals select 'code2', code from public.create_invite(pg_temp.val('cd')::uuid);
select pg_temp.sign_in('d0000000-0000-0000-0000-00000000000d');
select public.accept_invite(pg_temp.val('code2'));
select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
with m as (
  insert into public.moments (couple_id, title, happened_on, language)
  values (pg_temp.val('cd')::uuid, 'Cid''s moment', '2023-05-01', 'en') returning id
) insert into vals select 'cid_moment', id::text from m;
select pg_temp.sign_in('d0000000-0000-0000-0000-00000000000d');
select public.leave_couple(pg_temp.val('cd')::uuid);

-- Members create and read ---------------------------------------------------------------------

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select lives_ok(
  $$ with m as (
       insert into public.moments (couple_id, title, happened_on, place, language)
       values (pg_temp.val('ab')::uuid, '  Dinner at Lume ', '2024-06-12', ' Porto ', 'pt-BR') returning id
     ) insert into vals select 'dinner', id::text from m $$,
  'Ana creates a one-day moment'
);
select results_eq(
  $$ select title, place, ended_on is null, created_by::text from public.moments where id = pg_temp.val('dinner')::uuid $$,
  $$ values ('Dinner at Lume', 'Porto', true, 'a0000000-0000-0000-0000-00000000000a') $$,
  'text is trimmed and Ana is recorded as the author'
);

select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select lives_ok(
  $$ insert into public.moments (couple_id, title, happened_on, ended_on, description, language)
     values (pg_temp.val('ab')::uuid, 'Trip to Chile', '2024-01-03', '2024-01-15', '  ', 'en') $$,
  'Bia creates a period'
);
select results_eq(
  $$ select title from public.moments order by happened_on desc $$,
  $$ values ('Dinner at Lume'), ('Trip to Chile') $$,
  'Bia reads both moments of the couple, newest first'
);
select is(
  (select description from public.moments where title = 'Trip to Chile'), null,
  'a blank description is stored as empty'
);

-- Rules ---------------------------------------------------------------------------------------

select throws_ok(
  $$ insert into public.moments (couple_id, title, happened_on, language) values (pg_temp.val('ab')::uuid, '   ', '2024-01-01', 'en') $$,
  'P0001', 'invalid_title', 'a blank title is refused'
);
select throws_ok(
  $$ insert into public.moments (couple_id, title, happened_on, language) values (pg_temp.val('ab')::uuid, repeat('a', 121), '2024-01-01', 'en') $$,
  'P0001', 'invalid_title', 'a title over 120 characters is refused'
);
select throws_ok(
  $$ insert into public.moments (couple_id, title, happened_on, language) values (pg_temp.val('ab')::uuid, 'Later', current_date + 5, 'en') $$,
  'P0001', 'future_date', 'a future date is refused'
);
select throws_ok(
  $$ insert into public.moments (couple_id, title, happened_on, ended_on, language) values (pg_temp.val('ab')::uuid, 'Back', '2024-01-10', '2024-01-01', 'en') $$,
  'P0001', 'invalid_period', 'an end before the start is refused'
);
select throws_ok(
  $$ insert into public.moments (couple_id, title, happened_on, place, language) values (pg_temp.val('ab')::uuid, 'Far', '2024-01-01', repeat('p', 121), 'en') $$,
  'P0001', 'invalid_place', 'a place over 120 characters is refused'
);
select throws_ok(
  $$ insert into public.moments (couple_id, title, happened_on, description, language) values (pg_temp.val('ab')::uuid, 'Long', '2024-01-01', repeat('d', 2001), 'en') $$,
  'P0001', 'invalid_description', 'a description over 2000 characters is refused'
);
select throws_ok(
  $$ insert into public.moments (couple_id, title, happened_on, language) values (pg_temp.val('ab')::uuid, 'Fr', '2024-01-01', 'fr') $$,
  '23514', null, 'an unsupported language is refused'
);
select throws_ok(
  $$ update public.moments set couple_id = pg_temp.val('cd')::uuid where id = pg_temp.val('dinner')::uuid $$,
  '42501', null, 'a moment cannot be moved to another couple'
);

-- Outsiders -----------------------------------------------------------------------------------

select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
select is_empty(
  $$ select id from public.moments where couple_id = pg_temp.val('ab')::uuid $$,
  'someone from another couple reads nothing'
);
select throws_ok(
  $$ insert into public.moments (couple_id, title, happened_on, language) values (pg_temp.val('ab')::uuid, 'Intruder', '2024-01-01', 'en') $$,
  '42501', null, 'someone from another couple cannot create one'
);
delete from public.moments where id = pg_temp.val('dinner')::uuid;
select is(pg_temp.moment_count(pg_temp.val('ab')), 2, 'someone from another couple cannot delete one');

select pg_temp.sign_in('d0000000-0000-0000-0000-00000000000d');
select is_empty(
  $$ select id from public.moments where id = pg_temp.val('cid_moment')::uuid $$,
  'a former partner reads nothing'
);
select throws_ok(
  $$ insert into public.moments (couple_id, title, happened_on, language) values (pg_temp.val('cd')::uuid, 'After leaving', '2024-01-01', 'en') $$,
  '42501', null, 'a former partner cannot create one'
);

reset role;
set local role anon;
select throws_ok($$ select id from public.moments $$, '42501', null, 'a signed-out caller cannot read');
select throws_ok(
  $$ insert into public.moments (couple_id, title, happened_on, language) values ('00000000-0000-0000-0000-000000000001', 'Anon', '2024-01-01', 'en') $$,
  '42501', null, 'a signed-out caller cannot create one'
);
reset role;
set local role authenticated;

-- Deleting ------------------------------------------------------------------------------------

select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
delete from public.moments where id = pg_temp.val('dinner')::uuid;
select is(pg_temp.moment_count(pg_temp.val('ab')), 1, 'Bia deletes Ana''s moment');

reset role;
delete from public.couples where id = (select v::uuid from vals where k = 'ab');
select is(
  (select count(*)::int from public.moments where couple_id = (select v::uuid from vals where k = 'ab')),
  0, 'moments are deleted with the couple'
);

select * from finish();
rollback;
