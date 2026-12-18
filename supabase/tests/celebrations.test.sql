-- Celebrations: profile settings, the sent e-mail log (own rows only), and the recipients
-- function (service role only; current members of live couples who want the e-mail).
begin;
create extension if not exists pgtap with schema extensions;

select plan(17);

-- Ana and Bia share a couple; Cid has his own, which Dan joined and left; Eva deleted hers.
insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'ana.c@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'bia.c@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'c1000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'cid.c@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'd1000000-0000-0000-0000-00000000000d', 'authenticated', 'authenticated', 'dan.c@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'e1000000-0000-0000-0000-00000000000e', 'authenticated', 'authenticated', 'eva.c@example.com');

create temporary table vals (k text primary key, v text);
grant select, insert, update on vals to authenticated, anon, service_role;

create function pg_temp.sign_in(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(text) to authenticated;
create function pg_temp.val(key text) returns text language sql as $$ select v from vals where k = key $$;
grant execute on function pg_temp.val(text) to authenticated, anon, service_role;

set local role authenticated;
select pg_temp.sign_in('a1000000-0000-0000-0000-00000000000a');
insert into vals values ('ab', public.create_couple('Ana & Bia', '2020-02-14')::text);
insert into vals select 'code', code from public.create_invite(pg_temp.val('ab')::uuid);
select pg_temp.sign_in('b1000000-0000-0000-0000-00000000000b');
select public.accept_invite(pg_temp.val('code'));

select pg_temp.sign_in('c1000000-0000-0000-0000-00000000000c');
insert into vals values ('cd', public.create_couple('Cid & Dan', '2021-01-01')::text);
insert into vals select 'code2', code from public.create_invite(pg_temp.val('cd')::uuid);
select pg_temp.sign_in('d1000000-0000-0000-0000-00000000000d');
select public.accept_invite(pg_temp.val('code2'));

select pg_temp.sign_in('e1000000-0000-0000-0000-00000000000e');
insert into vals values ('ev', public.create_couple('Eva', '2022-01-01')::text);

-- Settings ----------------------------------------------------------------------------------
select pg_temp.sign_in('a1000000-0000-0000-0000-00000000000a');
select lives_ok(
  $$ update public.profiles set time_zone = 'America/Sao_Paulo', country = 'BR',
       celebrate_monthiversary = false, celebration_email = true
     where id = 'a1000000-0000-0000-0000-00000000000a' $$,
  'an owner updates their celebration settings'
);
select results_eq(
  $$ select time_zone, country, celebrate_monthiversary from public.profiles
     where id = 'a1000000-0000-0000-0000-00000000000a' $$,
  $$ values ('America/Sao_Paulo'::text, 'BR'::text, false) $$,
  'the settings are saved'
);
update public.profiles set celebration_email = false
  where id = 'b1000000-0000-0000-0000-00000000000b';
select is(
  (select celebration_email from public.profiles where id = 'b1000000-0000-0000-0000-00000000000b'),
  true,
  'nobody changes a partner''s settings'
);
select throws_ok(
  $$ update public.profiles set country = 'br' where id = 'a1000000-0000-0000-0000-00000000000a' $$,
  '23514', null, 'country must be an upper-case ISO code'
);
select throws_ok(
  $$ update public.profiles set time_zone = repeat('x', 65)
     where id = 'a1000000-0000-0000-0000-00000000000a' $$,
  '23514', null, 'time zone is at most 64 characters'
);

-- Everyone else gets a time zone; Bia turns the e-mail off for herself.
reset role;
update public.profiles set time_zone = 'Europe/Madrid'
  where id in ('b1000000-0000-0000-0000-00000000000b', 'c1000000-0000-0000-0000-00000000000c',
               'd1000000-0000-0000-0000-00000000000d', 'e1000000-0000-0000-0000-00000000000e');
set local role authenticated;
select pg_temp.sign_in('b1000000-0000-0000-0000-00000000000b');
update public.profiles set celebration_email = false
  where id = 'b1000000-0000-0000-0000-00000000000b';

-- Dan leaves Cid's couple; Eva deletes hers.
select pg_temp.sign_in('d1000000-0000-0000-0000-00000000000d');
select public.leave_couple(pg_temp.val('cd')::uuid);
select pg_temp.sign_in('e1000000-0000-0000-0000-00000000000e');
select public.leave_couple(pg_temp.val('ev')::uuid);

-- Recipients ---------------------------------------------------------------------------------
reset role;
set local role service_role;
select is(
  (select array_agg(email order by email) from public.celebration_recipients()
   where email like '%.c@example.com'),
  array['ana.c@example.com', 'cid.c@example.com'],
  'recipients leave out the e-mail off, former partners and deleted couples'
);
select results_eq(
  $$ select locale, time_zone, country, celebrate_monthiversary, couple_id::text
     from public.celebration_recipients() where email = 'ana.c@example.com' $$,
  $$ select 'en'::text, 'America/Sao_Paulo'::text, 'BR'::text, false, v from vals where k = 'ab' $$,
  'a recipient carries their settings and couple'
);

-- The service role writes the log.
insert into public.celebration_emails (user_id, couple_id, local_date)
select 'a1000000-0000-0000-0000-00000000000a', pg_temp.val('ab')::uuid, '2026-02-14';
insert into public.celebration_emails (user_id, couple_id, local_date)
select 'c1000000-0000-0000-0000-00000000000c', pg_temp.val('cd')::uuid, '2026-02-14';
select throws_ok(
  $$ insert into public.celebration_emails (user_id, couple_id, local_date)
     select 'a1000000-0000-0000-0000-00000000000a', v::uuid, '2026-02-14' from vals where k = 'ab' $$,
  '23505', null, 'one e-mail per person per local day'
);

-- Access -------------------------------------------------------------------------------------
reset role;
set local role authenticated;
select pg_temp.sign_in('a1000000-0000-0000-0000-00000000000a');
select is(
  (select count(*)::int from public.celebration_emails), 1, 'a member reads their own log'
);
select pg_temp.sign_in('b1000000-0000-0000-0000-00000000000b');
select is(
  (select count(*)::int from public.celebration_emails), 0, 'the partner reads none of it'
);
select pg_temp.sign_in('d1000000-0000-0000-0000-00000000000d');
select is(
  (select count(*)::int from public.celebration_emails), 0, 'a former partner reads nothing'
);
select pg_temp.sign_in('c1000000-0000-0000-0000-00000000000c');
select is(
  (select count(*)::int from public.celebration_emails
   where user_id = 'a1000000-0000-0000-0000-00000000000a'),
  0,
  'another couple reads nothing of it'
);
select throws_ok(
  $$ insert into public.celebration_emails (user_id, couple_id, local_date)
     select 'c1000000-0000-0000-0000-00000000000c', v::uuid, '2026-03-01' from vals where k = 'cd' $$,
  '42501', null, 'a member cannot write the log'
);
select throws_ok(
  'select * from public.celebration_recipients()',
  '42501', null, 'a member cannot list recipients'
);

reset role;
set local role anon;
select throws_ok(
  'select count(*) from public.celebration_emails',
  '42501', null, 'anon cannot read the log'
);
select throws_ok(
  'select * from public.celebration_recipients()',
  '42501', null, 'anon cannot list recipients'
);
reset role;
select ok(
  not has_function_privilege('authenticated', 'public.request_celebrations()', 'execute'),
  'members cannot trigger the job'
);

select * from finish();
rollback;
