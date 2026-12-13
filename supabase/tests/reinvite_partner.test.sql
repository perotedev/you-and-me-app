-- reinvite-partner: a space whose partner left reopens for that person only.
begin;
create extension if not exists pgtap with schema extensions;

select plan(16);

-- Ana creates the space, Bia joins, leaves and comes back; Cid has no couple.
insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'ana@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'bia@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'cid@example.com');

create temporary table vals (k text primary key, v text);
grant select, insert, update on vals to authenticated;

create function pg_temp.sign_in(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(text) to authenticated;
create function pg_temp.val(key text) returns text language sql as $$ select v from vals where k = key $$;
grant execute on function pg_temp.val(text) to authenticated;

-- Ana creates the space and Bia joins ------------------------------------------------------

set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
insert into vals values ('couple', public.create_couple('Ana & Bia', '2023-02-14')::text);
insert into vals select 'code1', code from public.create_invite(pg_temp.val('couple')::uuid);

select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select is(public.accept_invite(pg_temp.val('code1'))::text, pg_temp.val('couple'), 'Bia joins');

-- Bia leaves: the space reopens for her ----------------------------------------------------

select is(public.leave_couple(pg_temp.val('couple')::uuid), 'left', 'Bia leaves');

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select results_eq(
  $$ select former_partner_id, partner_joined_at is null from public.couples $$,
  $$ values ('b0000000-0000-0000-0000-00000000000b'::uuid, true) $$,
  'Ana reads that Bia left and the space is open again'
);
insert into vals select 'code2', code from public.create_invite(pg_temp.val('couple')::uuid);
select isnt(pg_temp.val('code2'), null, 'Ana can invite again');

-- Someone else cannot use it ---------------------------------------------------------------

select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
select throws_ok(
  $$ select public.accept_invite(pg_temp.val('code2')) $$,
  'P0001', 'invite_reserved', 'Cid is told the invite is for someone else'
);

reset role;
select is(
  (select count(*)::int from public.couple_members where user_id = 'c0000000-0000-0000-0000-00000000000c'),
  0, 'Cid did not join'
);
select is(
  (select count(*)::int from public.couple_invites
    where couple_id = pg_temp.val('couple')::uuid and accepted_at is null and revoked_at is null),
  1, 'the invite stays usable'
);
select is(
  (select count(*)::int from public.invite_attempts where user_id = 'c0000000-0000-0000-0000-00000000000c'),
  0, 'holding a real code is not counted as guessing'
);

-- Bia comes back ---------------------------------------------------------------------------

set local role authenticated;
select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select is(public.accept_invite(pg_temp.val('code2'))::text, pg_temp.val('couple'), 'Bia rejoins');
select results_eq(
  $$ select former_partner_id is null, partner_joined_at is not null from public.couples $$,
  $$ values (true, true) $$,
  'the space is closed again with no reservation'
);
select is(
  (select count(*)::int from public.couple_members where couple_id = pg_temp.val('couple')::uuid),
  2, 'the couple has two members again'
);

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select throws_ok(
  $$ select public.create_invite(pg_temp.val('couple')::uuid) $$,
  'P0001', 'partner_already', 'no invite while both are members'
);

-- Leaving again reopens for her again ------------------------------------------------------

select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select is(public.leave_couple(pg_temp.val('couple')::uuid), 'left', 'Bia leaves again');
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
insert into vals select 'code3', code from public.create_invite(pg_temp.val('couple')::uuid);
select is(
  (select former_partner_id from public.couples),
  'b0000000-0000-0000-0000-00000000000b'::uuid,
  'the space is reserved for Bia again'
);

-- A deleted former account never matches ---------------------------------------------------

reset role;
-- The id stays (no foreign key), so deleting Bia's account does not open the space.
delete from public.couple_invites where accepted_by = 'b0000000-0000-0000-0000-00000000000b';
delete from auth.users where id = 'b0000000-0000-0000-0000-00000000000b';
select is(
  (select former_partner_id from public.couples where id = pg_temp.val('couple')::uuid),
  'b0000000-0000-0000-0000-00000000000b'::uuid,
  'the reservation survives the deleted account'
);

set local role authenticated;
select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
select throws_ok(
  $$ select public.accept_invite(pg_temp.val('code3')) $$,
  'P0001', 'invite_reserved', 'nobody else can join after the account is gone'
);

select * from finish();
rollback;
