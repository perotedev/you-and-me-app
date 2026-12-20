-- counter start: which date the Home counter counts from (the space's start date, or a
-- chapter of the couple), and access for everyone else.
begin;
create extension if not exists pgtap with schema extensions;

select plan(11);

-- Ana and Bia share a space; Dan has his own.
insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'a2000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'counter-ana@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'b2000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'counter-bia@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'd2000000-0000-0000-0000-00000000000d', 'authenticated', 'authenticated', 'counter-dan@example.com');

create temporary table vals (k text primary key, v text);
grant select, insert, update on vals to authenticated;

create function pg_temp.sign_in(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(text) to authenticated;
create function pg_temp.val(key text) returns text language sql as $$ select v from vals where k = key $$;
grant execute on function pg_temp.val(text) to authenticated;

set local role authenticated;
select pg_temp.sign_in('a2000000-0000-0000-0000-00000000000a');
insert into vals values ('ab', public.create_couple('Ana & Bia', '2021-03-10')::text);
insert into public.chapters (couple_id, kind, started_on)
  values (pg_temp.val('ab')::uuid, 'engaged', '2024-05-05');
insert into vals values ('engaged',
  (select id::text from public.chapters where couple_id = pg_temp.val('ab')::uuid));

select pg_temp.sign_in('d2000000-0000-0000-0000-00000000000d');
insert into vals values ('dan', public.create_couple('Dan', '2022-01-01', 'dating')::text);
insert into vals values ('dan_chapter',
  (select id::text from public.chapters where couple_id = pg_temp.val('dan')::uuid));

reset role;
insert into public.couple_members (couple_id, user_id)
  values ((select v from vals where k = 'ab')::uuid, 'b2000000-0000-0000-0000-00000000000b');
set local role authenticated;

-- Members ------------------------------------------------------------------------------------

select pg_temp.sign_in('a2000000-0000-0000-0000-00000000000a');
select is(
  (select counter_chapter_id from public.couples where id = pg_temp.val('ab')::uuid),
  null, 'a new space counts from its start date'
);
select lives_ok(
  $$ select public.set_counter_start(pg_temp.val('ab')::uuid, pg_temp.val('engaged')::uuid) $$,
  'a member chooses a chapter of the couple'
);

select pg_temp.sign_in('b2000000-0000-0000-0000-00000000000b');
select is(
  (select counter_chapter_id::text from public.couples where id = pg_temp.val('ab')::uuid),
  pg_temp.val('engaged'), 'the partner sees the same choice'
);
select lives_ok(
  $$ select public.set_counter_start(pg_temp.val('ab')::uuid, null) $$,
  'the partner goes back to the start date'
);
select is(
  (select counter_chapter_id from public.couples where id = pg_temp.val('ab')::uuid),
  null, 'the choice is cleared'
);

select pg_temp.sign_in('a2000000-0000-0000-0000-00000000000a');
select throws_ok(
  $$ select public.set_counter_start(pg_temp.val('ab')::uuid, pg_temp.val('dan_chapter')::uuid) $$,
  'P0001', 'invalid_chapter', 'a chapter of another couple is refused'
);
select throws_ok(
  $$ update public.couples set counter_chapter_id = pg_temp.val('engaged')::uuid
     where id = pg_temp.val('ab')::uuid $$,
  '42501', null, 'a member cannot update the space directly'
);

-- Deleting the chosen chapter goes back to the start date.
select public.set_counter_start(pg_temp.val('ab')::uuid, pg_temp.val('engaged')::uuid);
delete from public.chapters where id = pg_temp.val('engaged')::uuid;
select is(
  (select counter_chapter_id from public.couples where id = pg_temp.val('ab')::uuid),
  null, 'deleting the chosen chapter clears the choice'
);

-- Everyone else ------------------------------------------------------------------------------

select pg_temp.sign_in('d2000000-0000-0000-0000-00000000000d');
select throws_ok(
  $$ select public.set_counter_start(pg_temp.val('ab')::uuid, null) $$,
  'P0001', 'not_member', 'a non-member cannot set another couple''s counter'
);
select throws_ok(
  $$ select public.set_counter_start(pg_temp.val('ab')::uuid, pg_temp.val('dan_chapter')::uuid) $$,
  'P0001', 'not_member', 'a non-member cannot point another couple''s counter at their own chapter'
);

reset role;
select ok(
  not has_function_privilege('anon', 'public.set_counter_start(uuid, uuid)', 'execute'),
  'anon cannot set a counter'
);

select * from finish();
rollback;
