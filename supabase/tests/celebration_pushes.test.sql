-- Celebration reminders by web push: the sent log (own rows only) and the recipients
-- function (service role only; current members of live couples with a time zone and a
-- device registered for that couple).
begin;
create extension if not exists pgtap with schema extensions;

select plan(14);

-- Ana and Bia share a couple; Cid has his own, which Dan joined and left; Eva deleted hers.
insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'a5000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'ana.p@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'b5000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'bia.p@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'c5000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'cid.p@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'd5000000-0000-0000-0000-00000000000d', 'authenticated', 'authenticated', 'dan.p@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'e5000000-0000-0000-0000-00000000000e', 'authenticated', 'authenticated', 'eva.p@example.com');

create temporary table vals (k text primary key, v text);
grant select, insert, update on vals to authenticated, anon, service_role;

create function pg_temp.sign_in(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(text) to authenticated;
create function pg_temp.val(key text) returns text language sql as $$ select v from vals where k = key $$;
grant execute on function pg_temp.val(text) to authenticated, anon, service_role;

set local role authenticated;
select pg_temp.sign_in('a5000000-0000-0000-0000-00000000000a');
insert into vals values ('ab', public.create_couple('Ana & Bia', '2020-02-14')::text);
insert into vals select 'code', code from public.create_invite(pg_temp.val('ab')::uuid);
select pg_temp.sign_in('b5000000-0000-0000-0000-00000000000b');
select public.accept_invite(pg_temp.val('code'));

select pg_temp.sign_in('c5000000-0000-0000-0000-00000000000c');
insert into vals values ('cd', public.create_couple('Cid & Dan', '2021-01-01')::text);
insert into vals select 'code2', code from public.create_invite(pg_temp.val('cd')::uuid);
select pg_temp.sign_in('d5000000-0000-0000-0000-00000000000d');
select public.accept_invite(pg_temp.val('code2'));

select pg_temp.sign_in('e5000000-0000-0000-0000-00000000000e');
insert into vals values ('ev', public.create_couple('Eva', '2022-01-01')::text);

-- Devices: Ana, Cid, Dan and Eva register one each; Bia registers none.
reset role;
insert into public.push_subscriptions (user_id, couple_id, endpoint, p256dh, auth)
select u, pg_temp.val(c)::uuid, 'https://push.example.com/' || u, 'key', 'auth'
from (values
  ('a5000000-0000-0000-0000-00000000000a'::uuid, 'ab'),
  ('c5000000-0000-0000-0000-00000000000c'::uuid, 'cd'),
  ('d5000000-0000-0000-0000-00000000000d'::uuid, 'cd'),
  ('e5000000-0000-0000-0000-00000000000e'::uuid, 'ev')
) as d (u, c);

-- Everyone has a time zone except Cid.
update public.profiles set time_zone = 'America/Sao_Paulo', country = 'BR',
  celebrate_monthiversary = false, celebration_email = false
  where id = 'a5000000-0000-0000-0000-00000000000a';
update public.profiles set time_zone = 'Europe/Madrid'
  where id in ('b5000000-0000-0000-0000-00000000000b', 'd5000000-0000-0000-0000-00000000000d',
               'e5000000-0000-0000-0000-00000000000e');

-- Dan leaves Cid's couple (his device row still names it); Eva deletes hers.
set local role authenticated;
select pg_temp.sign_in('d5000000-0000-0000-0000-00000000000d');
select public.leave_couple(pg_temp.val('cd')::uuid);
select pg_temp.sign_in('e5000000-0000-0000-0000-00000000000e');
select public.leave_couple(pg_temp.val('ev')::uuid);
reset role;
select is(
  (select count(*)::int from public.push_subscriptions
   where user_id = 'd5000000-0000-0000-0000-00000000000d'),
  1,
  'the former member''s device row is still there'
);

-- Recipients ---------------------------------------------------------------------------------
set local role service_role;
select is(
  (select array_agg(user_id::text order by user_id) from public.celebration_push_recipients()
   where user_id::text like '_5000000-%'),
  array['a5000000-0000-0000-0000-00000000000a'],
  'only a current member of a live couple with a time zone and a device is listed'
);
select results_eq(
  $$ select locale, time_zone, country, celebrate_monthiversary, couple_id::text
     from public.celebration_push_recipients()
     where user_id = 'a5000000-0000-0000-0000-00000000000a' $$,
  $$ select 'en'::text, 'America/Sao_Paulo'::text, 'BR'::text, false, v from vals where k = 'ab' $$,
  'a recipient carries their settings and couple, with the e-mail off'
);

-- The service role writes the log.
insert into public.celebration_pushes (user_id, couple_id, local_date)
select 'a5000000-0000-0000-0000-00000000000a', pg_temp.val('ab')::uuid, '2026-02-14';
insert into public.celebration_pushes (user_id, couple_id, local_date)
select 'c5000000-0000-0000-0000-00000000000c', pg_temp.val('cd')::uuid, '2026-02-14';
select throws_ok(
  $$ insert into public.celebration_pushes (user_id, couple_id, local_date)
     select 'a5000000-0000-0000-0000-00000000000a', v::uuid, '2026-02-14' from vals where k = 'ab' $$,
  '23505', null, 'one reminder per person per local day'
);

-- Access -------------------------------------------------------------------------------------
reset role;
set local role authenticated;
select pg_temp.sign_in('a5000000-0000-0000-0000-00000000000a');
select is(
  (select count(*)::int from public.celebration_pushes), 1, 'a member reads their own log'
);
select pg_temp.sign_in('b5000000-0000-0000-0000-00000000000b');
select is(
  (select count(*)::int from public.celebration_pushes), 0, 'the partner reads none of it'
);
select pg_temp.sign_in('d5000000-0000-0000-0000-00000000000d');
select is(
  (select count(*)::int from public.celebration_pushes), 0, 'a former partner reads nothing'
);
select pg_temp.sign_in('c5000000-0000-0000-0000-00000000000c');
select is(
  (select count(*)::int from public.celebration_pushes
   where user_id = 'a5000000-0000-0000-0000-00000000000a'),
  0,
  'another couple reads nothing of it'
);
select throws_ok(
  $$ insert into public.celebration_pushes (user_id, couple_id, local_date)
     select 'c5000000-0000-0000-0000-00000000000c', v::uuid, '2026-03-01' from vals where k = 'cd' $$,
  '42501', null, 'a member cannot write the log'
);
select throws_ok(
  $$ delete from public.celebration_pushes $$,
  '42501', null, 'a member cannot delete the log'
);
select throws_ok(
  'select * from public.celebration_push_recipients()',
  '42501', null, 'a member cannot list recipients'
);

reset role;
set local role anon;
select throws_ok(
  'select count(*) from public.celebration_pushes',
  '42501', null, 'anon cannot read the log'
);
select throws_ok(
  'select * from public.celebration_push_recipients()',
  '42501', null, 'anon cannot list recipients'
);
reset role;
select ok(
  (select relrowsecurity from pg_class where oid = 'public.celebration_pushes'::regclass),
  'row level security is on'
);

select * from finish();
rollback;
