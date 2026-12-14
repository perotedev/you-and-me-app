-- moment editing: members change the six editable fields; nothing else changes and nobody
-- else can change anything.
begin;
create extension if not exists pgtap with schema extensions;

select plan(24);

-- Ana and Bia share a couple; Cid has his own, which Dan joined and left.
insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'ana@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'bia@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'cid@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'd0000000-0000-0000-0000-00000000000d', 'authenticated', 'authenticated', 'dan@example.com');

create temporary table vals (k text primary key, v text);
grant select, insert, update on vals to authenticated, anon;

create function pg_temp.sign_in(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(text) to authenticated;
create function pg_temp.val(key text) returns text language sql as $$ select v from vals where k = key $$;
grant execute on function pg_temp.val(text) to authenticated, anon;
-- Reads a moment as stored, bypassing RLS.
create function pg_temp.moment(target text) returns public.moments language sql security definer as $$
  select * from public.moments where id = target::uuid
$$;
grant execute on function pg_temp.moment(text) to authenticated, anon;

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

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
with m as (
  insert into public.moments (couple_id, title, happened_on, ended_on, place, description, language)
  values (pg_temp.val('ab')::uuid, 'Dinr at Lume', '2024-06-21', '2024-06-23', 'Porto', 'Fish', 'en')
  returning id
) insert into vals select 'dinner', id::text from m;

-- An old updated_at, so the edit can be seen to move it (now() is fixed inside a transaction).
reset role;
update public.moments set updated_at = '2000-01-01' where id = pg_temp.val('dinner')::uuid;
set local role authenticated;

-- The partner edits ------------------------------------------------------------------------

select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select results_eq(
  $$ with u as (
       update public.moments
          set title = '  Dinner at Lume ', happened_on = '2024-06-12', ended_on = null,
              place = '   ', description = '', language = 'pt-BR'
        where id = pg_temp.val('dinner')::uuid
       returning 1
     ) select count(*)::int from u $$,
  array[1],
  'Bia edits Ana''s moment'
);
select is((pg_temp.moment(pg_temp.val('dinner'))).title, 'Dinner at Lume', 'the title is trimmed');
select is((pg_temp.moment(pg_temp.val('dinner'))).happened_on, '2024-06-12'::date, 'the date changes');
select is((pg_temp.moment(pg_temp.val('dinner'))).ended_on, null, 'a period becomes a single day');
select is((pg_temp.moment(pg_temp.val('dinner'))).place, null, 'an emptied place is removed');
select is((pg_temp.moment(pg_temp.val('dinner'))).description, null, 'an emptied description is removed');
select is((pg_temp.moment(pg_temp.val('dinner'))).language, 'pt-BR', 'the language changes');
select ok((pg_temp.moment(pg_temp.val('dinner'))).updated_at > '2000-01-01', 'updated_at moves');
select is(
  (pg_temp.moment(pg_temp.val('dinner'))).created_by,
  'a0000000-0000-0000-0000-00000000000a'::uuid,
  'the author stays Ana'
);

-- The same rules as creating ---------------------------------------------------------------

select throws_ok(
  $$ update public.moments set title = '  ' where id = pg_temp.val('dinner')::uuid $$,
  'P0001', 'invalid_title', 'a blank title is refused'
);
select throws_ok(
  $$ update public.moments set place = repeat('p', 121) where id = pg_temp.val('dinner')::uuid $$,
  'P0001', 'invalid_place', 'a long place is refused'
);
select throws_ok(
  $$ update public.moments set description = repeat('d', 2001) where id = pg_temp.val('dinner')::uuid $$,
  'P0001', 'invalid_description', 'a long description is refused'
);
select throws_ok(
  $$ update public.moments set happened_on = current_date + 5 where id = pg_temp.val('dinner')::uuid $$,
  'P0001', 'future_date', 'a future date is refused'
);
select throws_ok(
  $$ update public.moments set ended_on = '2024-06-01' where id = pg_temp.val('dinner')::uuid $$,
  'P0001', 'invalid_period', 'an end before the start is refused'
);
select throws_ok(
  $$ update public.moments set language = 'fr' where id = pg_temp.val('dinner')::uuid $$,
  '23514', null, 'an unsupported language is refused'
);
select is((pg_temp.moment(pg_temp.val('dinner'))).title, 'Dinner at Lume', 'a refused edit changes nothing');

-- What an edit cannot change ---------------------------------------------------------------

select throws_ok(
  $$ update public.moments set couple_id = pg_temp.val('cd')::uuid where id = pg_temp.val('dinner')::uuid $$,
  '42501', null, 'the couple cannot change'
);
select throws_ok(
  $$ update public.moments set created_by = 'b0000000-0000-0000-0000-00000000000b' where id = pg_temp.val('dinner')::uuid $$,
  '42501', null, 'the author cannot change'
);
select throws_ok(
  $$ update public.moments set created_at = now() where id = pg_temp.val('dinner')::uuid $$,
  '42501', null, 'the creation time cannot change'
);

-- Last save wins ---------------------------------------------------------------------------

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
update public.moments set title = 'Lume' where id = pg_temp.val('dinner')::uuid;
select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
update public.moments set title = 'Dinner at Lume' where id = pg_temp.val('dinner')::uuid;
select is((pg_temp.moment(pg_temp.val('dinner'))).title, 'Dinner at Lume', 'the last save wins');

-- Nobody else ------------------------------------------------------------------------------

select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
select results_eq(
  $$ with u as (
       update public.moments set title = 'Hacked' where id = pg_temp.val('dinner')::uuid returning 1
     ) select count(*)::int from u $$,
  array[0],
  'a person from another couple changes nothing'
);
select pg_temp.sign_in('d0000000-0000-0000-0000-00000000000d');
select results_eq(
  $$ with u as (
       update public.moments set title = 'Mine' where id = pg_temp.val('cid_moment')::uuid returning 1
     ) select count(*)::int from u $$,
  array[0],
  'a former partner changes nothing'
);
select is((pg_temp.moment(pg_temp.val('cid_moment'))).title, 'Cid''s moment', 'the former couple''s moment is unchanged');

set local role anon;
select throws_ok(
  $$ update public.moments set title = 'Anon' where id = pg_temp.val('dinner')::uuid $$,
  '42501', null, 'a signed-out caller cannot edit'
);

select * from finish();
rollback;
