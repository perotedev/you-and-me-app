-- couples and couple_members: creation, one couple per person, member-only access,
-- editing, and leaving (partner leaves, last member leaves). Rejoining after leaving is
-- covered by reinvite_partner.test.sql.
begin;
create extension if not exists pgtap with schema extensions;

select plan(37);

-- Ana creates the space, Bia joins it, Cid is an outsider, Dan has no couple.
insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'ana@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'bia@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'cid@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'd0000000-0000-0000-0000-00000000000d', 'authenticated', 'authenticated', 'dan@example.com');

-- Values shared across role switches (temporary, readable by the test roles).
create temporary table vals (k text primary key, v text);
grant select, insert, update on vals to authenticated;
grant select on vals to service_role;

create function pg_temp.sign_in(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(text) to authenticated;
create function pg_temp.val(key text) returns text language sql as $$ select v from vals where k = key $$;
grant execute on function pg_temp.val(text) to authenticated;

-- Ana creates the space -------------------------------------------------------------------

set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');

select lives_ok(
  $$ insert into vals values ('couple', public.create_couple('  Ana & Bia  ', '2023-02-14')::text) $$,
  'a person without a couple creates a space'
);

select results_eq(
  $$ select name, started_on from public.couples $$,
  $$ values ('Ana & Bia'::text, '2023-02-14'::date) $$,
  'the creator reads the space, with the name trimmed'
);

select results_eq(
  $$ select user_id from public.couple_members $$,
  $$ values ('a0000000-0000-0000-0000-00000000000a'::uuid) $$,
  'the creator is its only member'
);

select throws_ok(
  $$ select public.create_couple('Second', '2020-01-01') $$,
  'P0001', 'already_in_couple',
  'a member cannot create a second space'
);

-- Direct writes are refused, even for members.
select throws_ok(
  $$ insert into public.couples (name, started_on) values ('Direct', '2020-01-01') $$,
  '42501', null, 'members cannot insert couples directly'
);
select throws_ok(
  $$ update public.couples set name = 'Direct' $$,
  '42501', null, 'members cannot update couples directly'
);
select throws_ok(
  $$ delete from public.couples $$,
  '42501', null, 'members cannot delete couples directly'
);
select throws_ok(
  $$ insert into public.couple_members (couple_id, user_id)
     values (pg_temp.val('couple')::uuid, 'd0000000-0000-0000-0000-00000000000d') $$,
  '42501', null, 'members cannot add members directly'
);
select throws_ok(
  $$ delete from public.couple_members $$,
  '42501', null, 'members cannot remove members directly'
);
select throws_ok(
  $$ truncate public.couple_members $$,
  '42501', null, 'members cannot truncate membership'
);

-- Editing.
select lives_ok(
  $$ select public.update_couple(pg_temp.val('couple')::uuid, 'A & B', '2022-12-01') $$,
  'a member edits the name and start date'
);
select results_eq(
  $$ select name, started_on from public.couples $$,
  $$ values ('A & B'::text, '2022-12-01'::date) $$,
  'the edit is stored'
);
select throws_ok(
  $$ select public.update_couple(pg_temp.val('couple')::uuid, '', '2022-12-01') $$,
  'P0001', 'invalid_name', 'an empty name is refused when editing'
);
select throws_ok(
  $$ select public.update_couple(pg_temp.val('couple')::uuid, 'A & B', current_date + 10) $$,
  'P0001', 'future_date', 'a future date is refused when editing'
);

-- Invalid details at creation (Dan has no couple) -----------------------------------------

select pg_temp.sign_in('d0000000-0000-0000-0000-00000000000d');

select throws_ok(
  $$ select public.create_couple('   ', '2020-01-01') $$,
  'P0001', 'invalid_name', 'a blank name is refused'
);
select throws_ok(
  $$ select public.create_couple(repeat('x', 81), '2020-01-01') $$,
  'P0001', 'invalid_name', 'an 81-character name is refused'
);
select throws_ok(
  $$ select public.create_couple('Dan', current_date + 10) $$,
  'P0001', 'future_date', 'a future start date is refused'
);
select is_empty(
  $$ select 1 from public.couple_members where user_id = 'd0000000-0000-0000-0000-00000000000d' $$,
  'refused creations leave no membership'
);

-- An outsider (Cid) ------------------------------------------------------------------------

select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');

select is_empty($$ select 1 from public.couples $$, 'a non-member reads no couple');
select is_empty($$ select 1 from public.couple_members $$, 'a non-member reads no members');
select throws_ok(
  $$ select public.update_couple(pg_temp.val('couple')::uuid, 'Hacked', '2020-01-01') $$,
  'P0001', 'not_member', 'a non-member cannot edit the couple'
);
select throws_ok(
  $$ select public.leave_couple(pg_temp.val('couple')::uuid) $$,
  'P0001', 'not_member', 'a non-member cannot make anyone leave'
);

-- Signed out ---------------------------------------------------------------------------------

reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);

select throws_ok($$ select 1 from public.couples $$, '42501', null, 'a signed-out caller cannot read couples');
select throws_ok(
  $$ select public.create_couple('Anon', '2020-01-01') $$,
  '42501', null, 'a signed-out caller cannot create a couple'
);

-- Bia joins, then leaves --------------------------------------------------------------------

reset role;
set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
insert into vals select 'code', code from public.create_invite(pg_temp.val('couple')::uuid);

select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select is(
  public.accept_invite(pg_temp.val('code'))::text,
  pg_temp.val('couple'),
  'the partner joins with the invite'
);
select is(
  (select count(*)::int from public.couple_members), 2,
  'the partner reads both members'
);
select lives_ok(
  $$ select public.update_couple(pg_temp.val('couple')::uuid, 'Ana & Bia', '2023-02-14') $$,
  'either member edits the couple'
);

select is(public.leave_couple(pg_temp.val('couple')::uuid), 'left', 'the partner leaves');
select is_empty($$ select 1 from public.couples $$, 'after leaving, the partner reads no couple');

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select results_eq(
  $$ select user_id from public.couple_members $$,
  $$ values ('a0000000-0000-0000-0000-00000000000a'::uuid) $$,
  'the remaining member keeps the space'
);
select lives_ok(
  $$ select public.create_invite(pg_temp.val('couple')::uuid) $$,
  'a space whose partner left can invite again (only that partner can accept)'
);

-- The last member leaves: the space is marked as deleted, then purged after 24 hours.
select is(public.leave_couple(pg_temp.val('couple')::uuid), 'deleted', 'the last member leaves');
select is_empty(
  $$ select 1 from public.couples where id = pg_temp.val('couple')::uuid $$,
  'nobody can read the deleted space'
);

reset role;
select is_empty(
  $$ select 1 from public.couple_invites
     where couple_id = (select v from vals where k = 'couple')::uuid and accepted_at is null $$,
  'its open invites are deleted'
);
select isnt_empty(
  $$ select 1 from public.couples
     where id = (select v from vals where k = 'couple')::uuid and deleted_at is not null $$,
  'the space is kept, marked as deleted'
);

-- After 24 hours the purge removes it (set back in time here).
update public.couples set deleted_at = now() - interval '25 hours'
  where id = (select v from vals where k = 'couple')::uuid;
set local role service_role;
select ok(public.purge_couple((select v from vals where k = 'couple')::uuid), 'the expired space is purged');
reset role;
select is_empty(
  $$ select 1 from public.couples where id = (select v from vals where k = 'couple')::uuid
     union all
     select 1 from public.couple_invites where couple_id = (select v from vals where k = 'couple')::uuid $$,
  'the space and its invites are gone after the purge'
);

select * from finish();
rollback;
