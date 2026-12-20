-- couple deletion grace: the last member's space is marked as deleted, can be restored by that
-- person for 24 hours, and is purged after that by the service role only.
begin;
create extension if not exists pgtap with schema extensions;

select plan(36);

insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'ana@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'bia@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'cid@example.com');

create temporary table vals (k text primary key, v text);
grant select, insert, update on vals to authenticated, anon, service_role;
create temporary table saved_invites as select * from public.couple_invites with no data;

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
grant execute on function pg_temp.couple_row(text) to authenticated;
create function pg_temp.rows_of(couple text) returns int language sql security definer as $$
  select (select count(*) from public.chapters where couple_id = couple::uuid)::int
       + (select count(*) from public.moments where couple_id = couple::uuid)::int
       + (select count(*) from public.media where couple_id = couple::uuid)::int
$$;
grant execute on function pg_temp.rows_of(text) to authenticated;

-- Ana and Bia share "Ana & Bia", with a moment and a photo row --------------------------------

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

reset role;
insert into public.media (couple_id, moment_id, storage_provider, storage_key, thumb_key,
  mime_type, width, height, byte_size, thumb_byte_size, status, uploaded_by)
select v.ab::uuid, v.moment::uuid, 'supabase', v.ab || '/p.jpg', v.ab || '/p_thumb.jpg',
  'image/jpeg', 10, 10, 100, 10, 'ready', 'a0000000-0000-0000-0000-00000000000a'
from (select (select v from vals where k = 'ab') as ab, (select v from vals where k = 'moment') as moment) v;
set local role authenticated;

-- A partner leaving changes nothing about deletion --------------------------------------------

select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select is(public.leave_couple(pg_temp.val('ab')::uuid), 'left', 'Bia leaves, Ana stays');
select is((pg_temp.couple_row(pg_temp.val('ab'))).deleted_at, null, 'the space Ana keeps is not deleted');

-- The last member leaves --------------------------------------------------------------------

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
insert into vals select 'code2', code from public.create_invite(pg_temp.val('ab')::uuid);
reset role;
insert into saved_invites select * from public.couple_invites
  where couple_id = (select v from vals where k = 'ab')::uuid and accepted_at is null;
set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select is(public.leave_couple(pg_temp.val('ab')::uuid), 'deleted', 'Ana, the last member, leaves');
select ok((pg_temp.couple_row(pg_temp.val('ab'))).deleted_at is not null, 'the space is marked as deleted');
select is((pg_temp.couple_row(pg_temp.val('ab'))).deleted_by::text, 'a0000000-0000-0000-0000-00000000000a', 'by Ana');
select is(pg_temp.rows_of(pg_temp.val('ab')), 3, 'its chapter, moment and photo rows are kept');
select is_empty($$ select id from public.couples $$, 'Ana can no longer read it');
select is_empty($$ select id from public.moments $$, 'nor its moments');

-- Its invites cannot be accepted, even one that would still exist.
reset role;
insert into public.couple_invites select * from saved_invites;
set local role authenticated;
select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select is(public.accept_invite(pg_temp.val('code2')), null, 'an invite of a deleted space is refused');
select is((select count(*)::int from public.couple_members where user_id = 'b0000000-0000-0000-0000-00000000000b'), 0,
  'Bia did not join it');

-- Who sees the restore option ---------------------------------------------------------------

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select results_eq(
  $$ select id::text, name, restore_until = deleted_at + interval '24 hours' from public.my_deleted_couple() $$,
  $$ values (pg_temp.val('ab'), 'Ana & Bia'::text, true) $$,
  'Ana sees her deleted space and until when to restore it'
);
select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select is_empty($$ select id from public.my_deleted_couple() $$, 'the former partner does not');
select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
select is_empty($$ select id from public.my_deleted_couple() $$, 'an outsider does not');

-- Restoring ---------------------------------------------------------------------------------

select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select throws_ok($$ select public.restore_couple(pg_temp.val('ab')::uuid) $$, 'P0001', 'not_found',
  'the former partner cannot restore it');
select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
select throws_ok($$ select public.restore_couple(pg_temp.val('ab')::uuid) $$, 'P0001', 'not_found',
  'an outsider cannot restore it');
select throws_ok($$ select public.restore_couple(gen_random_uuid()) $$, 'P0001', 'not_found',
  'an unknown space answers the same');

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select is(public.restore_couple(pg_temp.val('ab')::uuid)::text, pg_temp.val('ab'), 'Ana restores it');
select results_eq(
  $$ select name, (select count(*)::int from public.moments), (select count(*)::int from public.media)
     from public.couples $$,
  $$ values ('Ana & Bia'::text, 1, 1) $$,
  'everything is back as it was'
);
select is((pg_temp.couple_row(pg_temp.val('ab'))).deleted_at, null, 'it is no longer marked as deleted');
select is_empty($$ select id from public.my_deleted_couple() $$, 'and no restore option is left');

-- Not while in another couple ---------------------------------------------------------------

select public.leave_couple(pg_temp.val('ab')::uuid);
insert into vals values ('new', public.create_couple('New space', '2025-01-01', 'dating')::text);
select throws_ok($$ select public.restore_couple(pg_temp.val('ab')::uuid) $$, 'P0001', 'already_in_couple',
  'Ana cannot restore while she belongs to another couple');
select ok((pg_temp.couple_row(pg_temp.val('ab'))).deleted_at is not null, 'the deleted space stays deleted');

-- Too late ----------------------------------------------------------------------------------

select public.leave_couple(pg_temp.val('new')::uuid);
reset role;
update public.couples set deleted_at = now() - interval '25 hours'
  where id = (select v from vals where k = 'ab')::uuid;
set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select throws_ok($$ select public.restore_couple(pg_temp.val('ab')::uuid) $$, 'P0001', 'expired',
  'a space deleted more than 24 hours ago cannot be restored');
select results_eq(
  $$ select id::text from public.my_deleted_couple() $$,
  $$ values (pg_temp.val('new')) $$,
  'only the recent deleted space is offered'
);

-- Clients cannot purge ----------------------------------------------------------------------

select throws_ok($$ select * from public.expired_deleted_couples() $$, '42501', null,
  'members cannot list expired spaces');
select throws_ok($$ select public.purge_couple(pg_temp.val('ab')::uuid) $$, '42501', null,
  'members cannot purge');
select throws_ok($$ select public.request_couple_purge() $$, '42501', null,
  'members cannot trigger the purge job');
reset role;
set local role anon;
select throws_ok($$ select public.purge_couple(pg_temp.val('ab')::uuid) $$, '42501', null,
  'signed-out callers cannot purge');
select throws_ok($$ select public.restore_couple(pg_temp.val('ab')::uuid) $$, '42501', null,
  'signed-out callers cannot restore');
reset role;

-- The purge (service role) ------------------------------------------------------------------

-- Cid's space has a member: even marked as old, it is never purged.
set local role authenticated;
select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
insert into vals values ('cid', public.create_couple('Cid', '2022-01-01', 'dating')::text);
reset role;
update public.couples set deleted_at = now() - interval '3 days', deleted_by = 'c0000000-0000-0000-0000-00000000000c'
  where id = (select v from vals where k = 'cid')::uuid;

set local role service_role;
-- Scoped to this test's spaces: other local data may hold expired spaces too.
select results_eq(
  $$ select c::text from public.expired_deleted_couples() as c
     where c::text in (pg_temp.val('ab'), pg_temp.val('new'), pg_temp.val('cid')) $$,
  $$ values (pg_temp.val('ab')) $$,
  'only memberless spaces deleted more than 24 hours ago are listed'
);
select is(public.purge_couple(pg_temp.val('new')::uuid), false, 'a recently deleted space is not purged');
select is(public.purge_couple(pg_temp.val('cid')::uuid), false, 'a space with a member is not purged');
select is(public.purge_couple(pg_temp.val('ab')::uuid), true, 'the expired space is purged');
reset role;
select is(pg_temp.rows_of(pg_temp.val('ab')), 0, 'its chapters, moments and photo rows are gone');
select is((select count(*)::int from public.couples where id in (
  (select v from vals where k = 'new')::uuid, (select v from vals where k = 'cid')::uuid)), 2,
  'the other spaces are kept');

-- Without Vault entries the scheduled job does nothing.
select lives_ok($$ select public.request_couple_purge() $$, 'the job does nothing without its settings');

select * from finish();
rollback;
