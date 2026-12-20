-- account deletion: the service role takes a person out of their couple with the leaving
-- rules, lists the spaces to purge now and purges them without the 24-hour wait.
begin;
create extension if not exists pgtap with schema extensions;

select plan(25);

insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'ana@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'bia@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'cid@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'd0000000-0000-0000-0000-00000000000d', 'authenticated', 'authenticated', 'dan@example.com');

create temporary table vals (k text primary key, v text);
grant select, insert, update on vals to authenticated, anon, service_role;

create function pg_temp.sign_in(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(text) to authenticated;
create function pg_temp.val(key text) returns text language sql as $$ select v from vals where k = key $$;
grant execute on function pg_temp.val(text) to authenticated, anon, service_role;
-- Bypass RLS to check what is really stored.
create function pg_temp.couple_row(target text) returns public.couples language sql security definer as $$
  select * from public.couples c where c.id = target::uuid
$$;
grant execute on function pg_temp.couple_row(text) to authenticated, service_role;
create function pg_temp.rows_of(couple text) returns int language sql security definer as $$
  select (select count(*) from public.couples where id = couple::uuid)::int
       + (select count(*) from public.chapters where couple_id = couple::uuid)::int
       + (select count(*) from public.moments where couple_id = couple::uuid)::int
$$;
grant execute on function pg_temp.rows_of(text) to authenticated, service_role;

-- Ana and Bia share "Ana & Bia"; Ana wrote a moment ------------------------------------------

set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
insert into vals values ('ab', public.create_couple('Ana & Bia', '2023-02-14', 'dating')::text);
insert into vals select 'code', code from public.create_invite(pg_temp.val('ab')::uuid);
with m as (
  insert into public.moments (couple_id, title, happened_on, language)
  values (pg_temp.val('ab')::uuid, 'Dinner', '2024-06-12', 'en') returning id
) insert into vals select 'moment', id::text from m;
select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select public.accept_invite(pg_temp.val('code'));

-- Cid left "Old" (still restorable) and now has "Current" alone.
select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
insert into vals values ('old', public.create_couple('Old', '2020-01-01', 'dating')::text);
select public.leave_couple(pg_temp.val('old')::uuid);
insert into vals values ('cur', public.create_couple('Current', '2021-01-01', 'dating')::text);

-- Dan is alone in "Dan".
select pg_temp.sign_in('d0000000-0000-0000-0000-00000000000d');
insert into vals values ('dan', public.create_couple('Dan', '2022-01-01', 'dating')::text);

-- Clients cannot call the new functions -------------------------------------------------------

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select throws_ok($$ select * from public.prepare_account_deletion('a0000000-0000-0000-0000-00000000000a') $$,
  '42501', null, 'members cannot prepare an account deletion');
select throws_ok($$ select public.purge_couple(pg_temp.val('old')::uuid, true) $$,
  '42501', null, 'members cannot purge at once');
select throws_ok($$ select public.leave_couple_as(pg_temp.val('ab')::uuid, 'b0000000-0000-0000-0000-00000000000b') $$,
  '42501', null, 'members cannot make someone else leave');
reset role;
set local role anon;
select throws_ok($$ select * from public.prepare_account_deletion('a0000000-0000-0000-0000-00000000000a') $$,
  '42501', null, 'anon cannot prepare an account deletion');
select throws_ok($$ select public.purge_couple(pg_temp.val('old')::uuid, true) $$,
  '42501', null, 'anon cannot purge');
reset role;

-- Ana deletes her account while Bia stays ------------------------------------------------------

set local role service_role;
select is_empty($$ select * from public.prepare_account_deletion('a0000000-0000-0000-0000-00000000000a') $$,
  'nothing to purge when the partner stays');
reset role;
select is((select count(*)::int from public.couple_members where user_id = 'a0000000-0000-0000-0000-00000000000a'), 0,
  'Ana is no longer a member');
select is((pg_temp.couple_row(pg_temp.val('ab'))).former_partner_id::text, 'a0000000-0000-0000-0000-00000000000a',
  'Ana is recorded as the former partner');
select is((pg_temp.couple_row(pg_temp.val('ab'))).deleted_at, null, 'the space Bia keeps is not deleted');
select is(pg_temp.rows_of(pg_temp.val('ab')), 3, 'the space, its chapter and Ana''s moment are kept');

delete from auth.users where id = 'a0000000-0000-0000-0000-00000000000a';
select is((select created_by from public.moments where id = (select v from vals where k = 'moment')::uuid), null,
  'after the account is deleted, Ana''s moment stays without an author');
select is((select count(*)::int from public.profiles where id = 'a0000000-0000-0000-0000-00000000000a'), 0,
  'Ana''s profile is gone');
set local role authenticated;
select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select results_eq($$ select title from public.moments $$, $$ values ('Dinner') $$, 'Bia still sees the moment');
reset role;

-- Cid deletes his account as the last member --------------------------------------------------

set local role service_role;
select results_eq(
  $$ select c::text from public.prepare_account_deletion('c0000000-0000-0000-0000-00000000000c') as c $$,
  $$ values (pg_temp.val('old')), (pg_temp.val('cur')) $$,
  'the restorable older space and the current one are listed, oldest first'
);
reset role;
select ok((pg_temp.couple_row(pg_temp.val('cur'))).deleted_at is not null, 'the current space is marked as deleted');
select is((pg_temp.couple_row(pg_temp.val('cur'))).deleted_by::text, 'c0000000-0000-0000-0000-00000000000c', 'by Cid');
set local role service_role;
select results_eq(
  $$ select c::text from public.prepare_account_deletion('c0000000-0000-0000-0000-00000000000c') as c $$,
  $$ values (pg_temp.val('old')), (pg_temp.val('cur')) $$,
  'a second call lists the same spaces'
);
select is(public.purge_couple(pg_temp.val('cur')::uuid), false, 'without immediate, a recent space waits 24 hours');
select is(public.purge_couple(pg_temp.val('old')::uuid, true), true, 'the older space is purged at once');
select is(public.purge_couple(pg_temp.val('cur')::uuid, true), true, 'the current space is purged at once');
select is(pg_temp.rows_of(pg_temp.val('old')) + pg_temp.rows_of(pg_temp.val('cur')), 0, 'their rows are gone');
select is_empty($$ select * from public.prepare_account_deletion('c0000000-0000-0000-0000-00000000000c') $$,
  'nothing is left to purge for Cid');

-- Immediate purge still needs a deleted, memberless space -------------------------------------

select is(public.purge_couple(pg_temp.val('dan')::uuid, true), false, 'a space with a member is not purged');
select is(public.purge_couple(pg_temp.val('ab')::uuid, true), false, 'a space that is not deleted is not purged');
reset role;
select is(pg_temp.rows_of(pg_temp.val('dan')) + pg_temp.rows_of(pg_temp.val('ab')), 5, 'both spaces are untouched');

select * from finish();
rollback;
