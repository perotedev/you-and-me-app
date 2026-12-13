-- gender-color-theme: optional profile gender, owner-only changes.
begin;
create extension if not exists pgtap with schema extensions;

select plan(9);

-- Ana and Bia share a couple; Cid is outside it.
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
create function pg_temp.gender_of(uid text) returns text language sql security definer as $$
  select gender from public.profiles where id = uid::uuid
$$;
grant execute on function pg_temp.gender_of(text) to authenticated;

set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
insert into vals values ('couple', public.create_couple('Ana & Bia', '2023-02-14')::text);
insert into vals select 'code', code from public.create_invite(pg_temp.val('couple')::uuid);
select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select public.accept_invite(pg_temp.val('code'));

-- Owner --------------------------------------------------------------------------------------

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select is(pg_temp.gender_of('a0000000-0000-0000-0000-00000000000a'), null, 'a new profile has no gender');

update public.profiles set gender = 'female' where id = 'a0000000-0000-0000-0000-00000000000a';
select is(pg_temp.gender_of('a0000000-0000-0000-0000-00000000000a'), 'female', 'the owner sets the gender');

update public.profiles set gender = 'other' where id = 'a0000000-0000-0000-0000-00000000000a';
select is(pg_temp.gender_of('a0000000-0000-0000-0000-00000000000a'), 'other', 'the owner changes the gender');

update public.profiles set gender = null where id = 'a0000000-0000-0000-0000-00000000000a';
select is(pg_temp.gender_of('a0000000-0000-0000-0000-00000000000a'), null, 'the owner clears the gender');

select throws_ok(
  $$ update public.profiles set gender = 'robot' where id = 'a0000000-0000-0000-0000-00000000000a' $$,
  '23514', null, 'an unsupported gender is refused'
);

update public.profiles set gender = 'female' where id = 'a0000000-0000-0000-0000-00000000000a';

-- Partner ------------------------------------------------------------------------------------

select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
update public.profiles set gender = 'male' where id = 'a0000000-0000-0000-0000-00000000000a';
select is(pg_temp.gender_of('a0000000-0000-0000-0000-00000000000a'), 'female', 'the partner cannot change it');

-- Outsider -----------------------------------------------------------------------------------

select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
select is_empty(
  $$ select gender from public.profiles where id = 'a0000000-0000-0000-0000-00000000000a' $$,
  'someone outside the couple reads nothing'
);
update public.profiles set gender = 'male' where id = 'a0000000-0000-0000-0000-00000000000a';
select is(pg_temp.gender_of('a0000000-0000-0000-0000-00000000000a'), 'female', 'someone outside the couple cannot change it');

-- Signed out ---------------------------------------------------------------------------------

reset role;
set local role anon;
select throws_ok(
  $$ update public.profiles set gender = 'male' where id = 'a0000000-0000-0000-0000-00000000000a' $$,
  '42501', null, 'a signed-out caller cannot change it'
);

select * from finish();
rollback;
