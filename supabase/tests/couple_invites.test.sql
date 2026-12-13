-- couple_invites and partner profiles: codes, single use, replacement, cancellation,
-- expiry, limits, who may accept, and who may read a profile.
begin;
create extension if not exists pgtap with schema extensions;

select plan(38);

-- Ana's space; Bia joins it; Cid has his own space; Dan has none; Eve tries guessing.
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'ana@example.com', '{"full_name": "Ana"}'),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'bia@example.com', '{"full_name": "Bia"}'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'cid@example.com', '{"full_name": "Cid"}'),
  ('00000000-0000-0000-0000-000000000000', 'd0000000-0000-0000-0000-00000000000d', 'authenticated', 'authenticated', 'dan@example.com', '{"full_name": "Dan"}'),
  ('00000000-0000-0000-0000-000000000000', 'e0000000-0000-0000-0000-00000000000e', 'authenticated', 'authenticated', 'eve@example.com', '{"full_name": "Eve"}');

create temporary table vals (k text primary key, v text);
grant select, insert, update on vals to authenticated;

create function pg_temp.sign_in(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(text) to authenticated;
create function pg_temp.val(key text) returns text language sql as $$ select v from vals where k = key $$;
grant execute on function pg_temp.val(text) to authenticated;

set local role authenticated;

-- Cid's own space (for "member of another couple").
select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
insert into vals values ('cid_couple', public.create_couple('Cid & Co', '2021-01-01')::text);

-- Ana creates her space and an invite ------------------------------------------------------

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
insert into vals values ('couple', public.create_couple('Ana & Bia', '2023-02-14')::text);
insert into vals select 'code1', code from public.create_invite(pg_temp.val('couple')::uuid, 'bia@outlook.com');

select matches(
  pg_temp.val('code1'), '^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{8}$',
  'the code has 8 symbols from the unambiguous alphabet'
);
select results_eq(
  $$ select email, expires_at > now() + interval '6 days 23 hours' from public.couple_invites $$,
  $$ values ('bia@outlook.com'::text, true) $$,
  'the member sees the pending invite, its address and a 7-day expiry'
);
select throws_ok(
  $$ select code_hash from public.couple_invites $$,
  '42501', null, 'the code hash cannot be read'
);

-- A new invite replaces the old one.
insert into vals select 'code2', code from public.create_invite(pg_temp.val('couple')::uuid);
select results_eq(
  $$ select count(*)::int, count(*) filter (where revoked_at is null)::int,
            count(*) filter (where email is not null)::int
     from public.couple_invites $$,
  $$ values (2, 1, 0) $$,
  'creating an invite revokes the previous one and erases its address'
);

-- Cancel, then a fresh invite.
select lives_ok(
  $$ select public.cancel_invite(pg_temp.val('couple')::uuid) $$,
  'a member cancels the pending invite'
);
select is(
  (select count(*)::int from public.couple_invites where revoked_at is null), 0,
  'no invite is pending after cancelling'
);
insert into vals select 'code3', code from public.create_invite(pg_temp.val('couple')::uuid, 'bia@outlook.com');

-- The inviter cannot accept (already in a couple).
select throws_ok(
  $$ select public.accept_invite(pg_temp.val('code3')) $$,
  'P0001', 'already_in_couple', 'the inviter cannot accept their own invite'
);

-- Outsiders ----------------------------------------------------------------------------------

select pg_temp.sign_in('d0000000-0000-0000-0000-00000000000d');
select is_empty($$ select 1 from public.couple_invites $$, 'a non-member reads no invites');
select throws_ok(
  $$ select public.create_invite(pg_temp.val('couple')::uuid) $$,
  'P0001', 'not_member', 'a non-member cannot create an invite'
);
select throws_ok(
  $$ select public.cancel_invite(pg_temp.val('couple')::uuid) $$,
  'P0001', 'not_member', 'a non-member cannot cancel an invite'
);
select is(public.accept_invite(pg_temp.val('code1')), null, 'a replaced code is refused');
select is(public.accept_invite(pg_temp.val('code2')), null, 'a cancelled code is refused');
select is(public.accept_invite('not a code'), null, 'a malformed code is refused');

select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
select throws_ok(
  $$ select public.accept_invite(pg_temp.val('code3')) $$,
  'P0001', 'already_in_couple', 'a member of another couple cannot accept'
);

-- Profiles before joining.
select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select is_empty(
  $$ select 1 from public.profiles where id = 'a0000000-0000-0000-0000-00000000000a' $$,
  'before joining, Bia cannot read Ana''s profile'
);

-- Bia joins with a lower-case code with a separator ----------------------------------------

select is(
  public.accept_invite(lower(substr(pg_temp.val('code3'), 1, 4) || '-' || substr(pg_temp.val('code3'), 5)))::text,
  pg_temp.val('couple'),
  'the partner joins with the code in any case and with a dash'
);
select results_eq(
  $$ select accepted_by, email from public.couple_invites where accepted_at is not null $$,
  $$ values ('b0000000-0000-0000-0000-00000000000b'::uuid, null::text) $$,
  'the invite is marked used by Bia and its address erased'
);
select throws_ok(
  $$ select public.accept_invite(pg_temp.val('code3')) $$,
  'P0001', 'already_in_couple', 'a used code cannot be used again by the partner'
);

-- Partner profiles.
select results_eq(
  $$ select display_name from public.profiles where id = 'a0000000-0000-0000-0000-00000000000a' $$,
  $$ values ('Ana'::text) $$,
  'the partner reads the other member''s profile'
);
select is_empty(
  $$ update public.profiles set display_name = 'Hacked'
     where id = 'a0000000-0000-0000-0000-00000000000a' returning id $$,
  'the partner cannot change the other member''s profile'
);
select is_empty(
  $$ select 1 from public.profiles where id = 'c0000000-0000-0000-0000-00000000000c' $$,
  'a member cannot read a profile outside the couple'
);

select pg_temp.sign_in('d0000000-0000-0000-0000-00000000000d');
select is(public.accept_invite(pg_temp.val('code3')), null, 'a used code is refused for anyone else');
select is_empty(
  $$ select 1 from public.profiles where id = 'a0000000-0000-0000-0000-00000000000a' $$,
  'a person outside the couple cannot read a member''s profile'
);

-- A couple with a partner cannot invite.
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select throws_ok(
  $$ select public.create_invite(pg_temp.val('couple')::uuid) $$,
  'P0001', 'partner_already', 'a couple with a partner cannot invite a third person'
);

-- Former partner loses profile access.
select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select is(public.leave_couple(pg_temp.val('couple')::uuid), 'left', 'Bia leaves');
select is_empty(
  $$ select 1 from public.profiles where id = 'a0000000-0000-0000-0000-00000000000a' $$,
  'a former partner cannot read the profile'
);
select is_empty($$ select 1 from public.couple_invites $$, 'a former partner reads no invites');

-- Expiry -----------------------------------------------------------------------------------

select pg_temp.sign_in('d0000000-0000-0000-0000-00000000000d');
insert into vals values ('dan_couple', public.create_couple('Dan & ?', '2020-05-05')::text);
insert into vals select 'dan_code', code from public.create_invite(pg_temp.val('dan_couple')::uuid);

reset role;
update public.couple_invites set expires_at = now() - interval '1 minute'
  where couple_id = (select v from vals where k = 'dan_couple')::uuid;
set local role authenticated;

select pg_temp.sign_in('e0000000-0000-0000-0000-00000000000e');
select is(public.accept_invite(pg_temp.val('dan_code')), null, 'an expired code is refused');
select is(
  (select count(*)::int from public.couple_members where user_id = 'e0000000-0000-0000-0000-00000000000e'), 0,
  'a refused code adds no membership'
);

-- Attempt limit: Eve already failed once; 9 more failures, then even a valid code is refused.
select pg_temp.sign_in('d0000000-0000-0000-0000-00000000000d');
insert into vals select 'dan_code2', code from public.create_invite(pg_temp.val('dan_couple')::uuid);

select pg_temp.sign_in('e0000000-0000-0000-0000-00000000000e');
select is(
  (select count(*)::int from generate_series(1, 9) g where public.accept_invite('WRONG' || g || 'XX') is null),
  9,
  'nine more wrong codes are refused'
);
select throws_ok(
  $$ select public.accept_invite(pg_temp.val('dan_code2')) $$,
  'P0001', 'too_many_attempts', 'after 10 failures in an hour even a valid code is refused'
);
select throws_ok(
  $$ select 1 from public.invite_attempts $$,
  '42501', null, 'clients cannot read the attempt log'
);

-- Daily invite limit: Dan created 2 invites; 8 more are allowed, the 11th is refused.
select pg_temp.sign_in('d0000000-0000-0000-0000-00000000000d');
select lives_ok(
  $$ select count(*) from generate_series(1, 8) g
     cross join lateral public.create_invite((case when g > 0 then pg_temp.val('dan_couple') end)::uuid) $$,
  'up to 10 invites a day are allowed'
);
select throws_ok(
  $$ select public.create_invite(pg_temp.val('dan_couple')::uuid) $$,
  'P0001', 'invite_limit', 'the 11th invite in 24 hours is refused'
);

-- Signed out.
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);
select throws_ok($$ select 1 from public.couple_invites $$, '42501', null, 'a signed-out caller cannot read invites');
select throws_ok(
  $$ select public.accept_invite('ABCD2345') $$,
  '42501', null, 'a signed-out caller cannot accept an invite'
);
select throws_ok(
  $$ select public.create_invite(gen_random_uuid()) $$,
  '42501', null, 'a signed-out caller cannot create an invite'
);
select throws_ok($$ select 1 from public.profiles $$, '42501', null, 'a signed-out caller cannot read profiles');

select * from finish();
rollback;
