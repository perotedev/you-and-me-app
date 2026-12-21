-- Push subscriptions: members see, add and remove only their own rows in their own couple.
begin;
create extension if not exists pgtap with schema extensions;

select plan(11);

-- Ana and Bia share a couple; Cid has his own; Dan joined Cid's couple and left it.
insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'a2000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'ana.p@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'b2000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'bia.p@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'c2000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'cid.p@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'd2000000-0000-0000-0000-00000000000d', 'authenticated', 'authenticated', 'dan.p@example.com');

create temporary table vals (k text primary key, v text);
grant select, insert, update on vals to authenticated, anon, service_role;

create function pg_temp.sign_in(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(text) to authenticated;
create function pg_temp.val(key text) returns text language sql as $$ select v from vals where k = key $$;
grant execute on function pg_temp.val(text) to authenticated, anon, service_role;

set local role authenticated;
select pg_temp.sign_in('a2000000-0000-0000-0000-00000000000a');
insert into vals values ('ab', public.create_couple('Ana & Bia', '2020-02-14')::text);
insert into vals select 'code', code from public.create_invite(pg_temp.val('ab')::uuid);
select pg_temp.sign_in('b2000000-0000-0000-0000-00000000000b');
select public.accept_invite(pg_temp.val('code'));

select pg_temp.sign_in('c2000000-0000-0000-0000-00000000000c');
insert into vals values ('cd', public.create_couple('Cid & Dan', '2021-01-01')::text);
insert into vals select 'code2', code from public.create_invite(pg_temp.val('cd')::uuid);
select pg_temp.sign_in('d2000000-0000-0000-0000-00000000000d');
select public.accept_invite(pg_temp.val('code2'));
select public.leave_couple(pg_temp.val('cd')::uuid);

-- Own rows ----------------------------------------------------------------------------------
select pg_temp.sign_in('a2000000-0000-0000-0000-00000000000a');
select lives_ok(
  $$ insert into public.push_subscriptions (user_id, couple_id, endpoint, p256dh, auth)
     values ('a2000000-0000-0000-0000-00000000000a', pg_temp.val('ab')::uuid,
             'https://push.example/ana', 'key', 'secret') $$,
  'a member adds a subscription for themselves in their couple'
);
select pg_temp.sign_in('b2000000-0000-0000-0000-00000000000b');
insert into public.push_subscriptions (user_id, couple_id, endpoint, p256dh, auth)
values ('b2000000-0000-0000-0000-00000000000b', pg_temp.val('ab')::uuid,
        'https://push.example/bia', 'key', 'secret');

select pg_temp.sign_in('a2000000-0000-0000-0000-00000000000a');
select results_eq(
  $$ select endpoint from public.push_subscriptions $$,
  $$ values ('https://push.example/ana'::text) $$,
  'a member sees only their own subscriptions, not the partner''s'
);
select throws_ok(
  $$ insert into public.push_subscriptions (user_id, couple_id, endpoint, p256dh, auth)
     values ('b2000000-0000-0000-0000-00000000000b', pg_temp.val('ab')::uuid,
             'https://push.example/fake', 'key', 'secret') $$,
  '42501', null, 'nobody adds a subscription for their partner'
);
select throws_ok(
  $$ insert into public.push_subscriptions (user_id, couple_id, endpoint, p256dh, auth)
     values ('a2000000-0000-0000-0000-00000000000a', pg_temp.val('cd')::uuid,
             'https://push.example/other', 'key', 'secret') $$,
  '42501', null, 'nobody adds a subscription in another couple'
);
delete from public.push_subscriptions where endpoint = 'https://push.example/bia';
select throws_ok(
  $$ update public.push_subscriptions set endpoint = 'https://push.example/moved' $$,
  '42501', null, 'subscriptions are never updated'
);

select pg_temp.sign_in('c2000000-0000-0000-0000-00000000000c');
select is_empty(
  $$ select 1 from public.push_subscriptions $$,
  'another couple sees no subscriptions'
);

select pg_temp.sign_in('d2000000-0000-0000-0000-00000000000d');
select throws_ok(
  $$ insert into public.push_subscriptions (user_id, couple_id, endpoint, p256dh, auth)
     values ('d2000000-0000-0000-0000-00000000000d', pg_temp.val('cd')::uuid,
             'https://push.example/dan', 'key', 'secret') $$,
  '42501', null, 'a former member cannot add a subscription'
);

select pg_temp.sign_in('a2000000-0000-0000-0000-00000000000a');
select lives_ok(
  $$ delete from public.push_subscriptions where endpoint = 'https://push.example/ana' $$,
  'a member removes their own subscription'
);

reset role;
select results_eq(
  $$ select endpoint from public.push_subscriptions where endpoint like 'https://push.example/%' order by endpoint $$,
  $$ values ('https://push.example/bia'::text) $$,
  'the partner''s row survived the delete; the own row is gone'
);

set local role anon;
select throws_ok(
  $$ select 1 from public.push_subscriptions $$,
  '42501', null, 'signed-out visitors cannot read subscriptions'
);

reset role;
select is(
  (select relrowsecurity from pg_class where oid = 'public.push_subscriptions'::regclass),
  true,
  'row level security is on'
);

select * from finish();
rollback;
