-- profiles: creation from account metadata, language sync, and owner-only access.
begin;
create extension if not exists pgtap with schema extensions;

select plan(22);

-- Profiles that already exist (local development accounts), so the counts below only see
-- what this test adds.
create temporary table profiles_before as select count(*)::int as n from public.profiles;

-- Three accounts: an e-mail account in Spanish, a Google account and one with an unsupported
-- language. Ids are fixed so the access checks below can refer to them.
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111',
   'authenticated', 'authenticated', 'ana@example.com', '{"locale": "es"}'),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222',
   'authenticated', 'authenticated', 'bia@example.com',
   '{"full_name": "Bia Google", "avatar_url": "https://example.com/bia.png", "locale": "pt-BR"}'),
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-3333-3333-333333333333',
   'authenticated', 'authenticated', 'cid@example.com', '{"locale": "fr"}');

-- Creation ---------------------------------------------------------------------------------

select is(
  (select count(*)::int from public.profiles) - (select n from profiles_before),
  3,
  'each new account gets exactly one profile'
);

select results_eq(
  $$ select display_name, avatar_url, locale from public.profiles
     where id = '11111111-1111-1111-1111-111111111111' $$,
  $$ values ('', null::text, 'es') $$,
  'an e-mail account starts with no name, no picture and its language'
);

select results_eq(
  $$ select display_name, avatar_url, locale from public.profiles
     where id = '22222222-2222-2222-2222-222222222222' $$,
  $$ values ('Bia Google', 'https://example.com/bia.png', 'pt-BR') $$,
  'a Google account gets its name and picture'
);

select is(
  (select locale from public.profiles where id = '33333333-3333-3333-3333-333333333333'),
  'en',
  'an unsupported language is stored as English'
);

-- Language sync ----------------------------------------------------------------------------

update auth.users
  set raw_user_meta_data = raw_user_meta_data || '{"locale": "pt-BR"}'
  where id = '11111111-1111-1111-1111-111111111111';

select is(
  (select locale from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'pt-BR',
  'changing the account language updates the profile'
);

update auth.users
  set raw_user_meta_data = raw_user_meta_data || '{"locale": "fr"}'
  where id = '22222222-2222-2222-2222-222222222222';

select is(
  (select locale from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  'en',
  'an unsupported account language becomes English in the profile'
);

-- Signed in as Ana -------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';

select results_eq(
  $$ select id from public.profiles $$,
  $$ values ('11111111-1111-1111-1111-111111111111'::uuid) $$,
  'the owner sees only their own profile'
);

select is_empty(
  $$ select 1 from public.profiles where id = '22222222-2222-2222-2222-222222222222' $$,
  'another account''s profile cannot be read'
);

select lives_ok(
  $$ update public.profiles set display_name = 'Ana'
     where id = '11111111-1111-1111-1111-111111111111' $$,
  'the owner can set their name'
);

select is(
  (select display_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Ana',
  'the new name is stored'
);

select throws_ok(
  $$ update public.profiles set display_name = repeat('x', 81)
     where id = '11111111-1111-1111-1111-111111111111' $$,
  '23514',
  null,
  'a name longer than 80 characters is refused'
);

select throws_ok(
  $$ update public.profiles set locale = 'es'
     where id = '11111111-1111-1111-1111-111111111111' $$,
  '42501',
  null,
  'the owner cannot change the language column directly'
);

select throws_ok(
  $$ update public.profiles set id = gen_random_uuid()
     where id = '11111111-1111-1111-1111-111111111111' $$,
  '42501',
  null,
  'the owner cannot change the profile id'
);

select is_empty(
  $$ update public.profiles set display_name = 'Hacked'
     where id = '22222222-2222-2222-2222-222222222222' returning id $$,
  'another account''s profile cannot be updated'
);

select throws_ok(
  $$ insert into public.profiles (id) values (gen_random_uuid()) $$,
  '42501',
  null,
  'clients cannot create profiles'
);

select throws_ok(
  $$ delete from public.profiles where id = '11111111-1111-1111-1111-111111111111' $$,
  '42501',
  null,
  'clients cannot delete profiles'
);

select throws_ok(
  $$ truncate public.profiles $$,
  '42501',
  null,
  'clients cannot truncate profiles (truncate ignores RLS)'
);

select throws_ok(
  $$ select public.handle_new_user() $$,
  '42501',
  null,
  'clients cannot call the trigger functions'
);

-- Signed out ---------------------------------------------------------------------------------

reset role;
set local role anon;
set local request.jwt.claims = '{"role": "anon"}';

select throws_ok(
  $$ select * from public.profiles $$,
  '42501',
  null,
  'a signed-out caller cannot read profiles'
);

select throws_ok(
  $$ update public.profiles set display_name = 'Hacked' $$,
  '42501',
  null,
  'a signed-out caller cannot update profiles'
);

-- Back as the database owner: nothing above changed Bia's profile.

reset role;

select is(
  (select display_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  'Bia Google',
  'the other account''s name is unchanged'
);

select is(
  (select count(*)::int from public.profiles) - (select n from profiles_before),
  3,
  'no profile was created or deleted by clients'
);

select * from finish();
rollback;
