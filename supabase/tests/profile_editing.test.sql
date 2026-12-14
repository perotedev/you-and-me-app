-- profile editing: avatar_path in the owner's folder, avatars readable by the owner and partner.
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
grant select, insert, update on vals to authenticated, anon;

create function pg_temp.sign_in(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(text) to authenticated;
create function pg_temp.val(key text) returns text language sql as $$ select v from vals where k = key $$;
grant execute on function pg_temp.val(text) to authenticated, anon;
-- Bypass RLS to check what is really stored.
create function pg_temp.stored_path(uid text) returns text language sql security definer as $$
  select avatar_path from public.profiles where id = uid::uuid
$$;
grant execute on function pg_temp.stored_path(text) to authenticated;
create function pg_temp.object_exists(path text) returns boolean language sql security definer as $$
  select exists (select 1 from storage.objects where bucket_id = 'avatars' and name = path)
$$;
grant execute on function pg_temp.object_exists(text) to authenticated;

insert into vals values
  ('ana_file', 'a0000000-0000-0000-0000-00000000000a/11111111-1111-4111-8111-111111111111.jpg'),
  ('ana_new', 'a0000000-0000-0000-0000-00000000000a/22222222-2222-4222-8222-222222222222.jpg'),
  ('dan_file', 'd0000000-0000-0000-0000-00000000000d/33333333-3333-4333-8333-333333333333.jpg');

-- Ana and Bia are a couple; Dan was Ana's partner in an earlier couple; Cid is an outsider.
set local role authenticated;
select pg_temp.sign_in('d0000000-0000-0000-0000-00000000000d');
insert into vals values ('ad', public.create_couple('Ana & Dan', '2020-01-01')::text);
insert into vals select 'code_ad', code from public.create_invite(pg_temp.val('ad')::uuid);
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select public.accept_invite(pg_temp.val('code_ad'));
select public.leave_couple(pg_temp.val('ad')::uuid);
insert into vals values ('ab', public.create_couple('Ana & Bia', '2023-02-14')::text);
insert into vals select 'code_ab', code from public.create_invite(pg_temp.val('ab')::uuid);
select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select public.accept_invite(pg_temp.val('code_ab'));

-- The Storage API sets this before deleting; direct deletes are blocked otherwise.
set local storage.allow_delete_query = 'true';

-- avatar_path ---------------------------------------------------------------------------------

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
update public.profiles set avatar_path = pg_temp.val('ana_file') where id = 'a0000000-0000-0000-0000-00000000000a';
select is(pg_temp.stored_path('a0000000-0000-0000-0000-00000000000a'), pg_temp.val('ana_file'), 'Ana sets her photo path');
select throws_ok(
  $$ update public.profiles set avatar_path = pg_temp.val('dan_file') where id = 'a0000000-0000-0000-0000-00000000000a' $$,
  '23514', null, 'a path in someone else''s folder is refused'
);
select throws_ok(
  $$ update public.profiles set avatar_path = 'a0000000-0000-0000-0000-00000000000a/photo.png' where id = 'a0000000-0000-0000-0000-00000000000a' $$,
  '23514', null, 'a path that is not <uuid>.jpg is refused'
);
select throws_ok(
  $$ update public.profiles set avatar_path = 'a0000000-0000-0000-0000-00000000000a/x/11111111-1111-4111-8111-111111111111.jpg' where id = 'a0000000-0000-0000-0000-00000000000a' $$,
  '23514', null, 'a path in a subfolder is refused'
);

select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select is(
  (select avatar_path from public.profiles where id = 'a0000000-0000-0000-0000-00000000000a'),
  pg_temp.val('ana_file'), 'Bia reads Ana''s photo path'
);
update public.profiles set avatar_path = null where id = 'a0000000-0000-0000-0000-00000000000a';
select is(pg_temp.stored_path('a0000000-0000-0000-0000-00000000000a'), pg_temp.val('ana_file'), 'Bia cannot change Ana''s photo path');

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
update public.profiles set avatar_path = null, avatar_url = null where id = 'a0000000-0000-0000-0000-00000000000a';
select is(pg_temp.stored_path('a0000000-0000-0000-0000-00000000000a'), null, 'Ana clears her photo path');

-- Storage: uploading --------------------------------------------------------------------------

select lives_ok(
  $$ insert into storage.objects (bucket_id, name) values ('avatars', pg_temp.val('ana_file')) $$,
  'Ana uploads to her folder'
);
select lives_ok(
  $$ insert into storage.objects (bucket_id, name) values ('avatars', pg_temp.val('ana_new')) $$,
  'Ana uploads a second photo to her folder'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('avatars', pg_temp.val('dan_file')) $$,
  '42501', null, 'Ana cannot upload to someone else''s folder'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('avatars', 'photo.jpg') $$,
  '42501', null, 'a file outside any folder is refused'
);

select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('avatars', 'a0000000-0000-0000-0000-00000000000a/44444444-4444-4444-8444-444444444444.jpg') $$,
  '42501', null, 'the partner cannot upload to Ana''s folder'
);

select pg_temp.sign_in('d0000000-0000-0000-0000-00000000000d');
select lives_ok(
  $$ insert into storage.objects (bucket_id, name) values ('avatars', pg_temp.val('dan_file')) $$,
  'Dan uploads to his folder'
);

-- Storage: reading ----------------------------------------------------------------------------

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from storage.objects where bucket_id = 'avatars'), 2, 'Ana sees only her own files');

select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from storage.objects where bucket_id = 'avatars'), 2, 'the partner sees Ana''s files');

select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
select is_empty($$ select name from storage.objects where bucket_id = 'avatars' $$, 'an outsider sees no photos');

select pg_temp.sign_in('d0000000-0000-0000-0000-00000000000d');
select results_eq(
  $$ select name from storage.objects where bucket_id = 'avatars' $$,
  $$ values (pg_temp.val('dan_file')) $$,
  'a former partner sees only his own photo'
);

-- Storage: changing and deleting --------------------------------------------------------------

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
update storage.objects set name = pg_temp.val('ana_file') || '.x' where name = pg_temp.val('ana_file');
select ok(pg_temp.object_exists(pg_temp.val('ana_file')), 'files cannot be changed, not even by the owner');

select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
delete from storage.objects where name = pg_temp.val('ana_file');
select ok(pg_temp.object_exists(pg_temp.val('ana_file')), 'the partner cannot delete Ana''s photo');

select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
delete from storage.objects where name = pg_temp.val('ana_file');
select ok(pg_temp.object_exists(pg_temp.val('ana_file')), 'an outsider cannot delete Ana''s photo');

select pg_temp.sign_in('d0000000-0000-0000-0000-00000000000d');
delete from storage.objects where name = pg_temp.val('ana_file');
select ok(pg_temp.object_exists(pg_temp.val('ana_file')), 'a former partner cannot delete Ana''s photo');

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
delete from storage.objects where name = pg_temp.val('ana_file');
select ok(not pg_temp.object_exists(pg_temp.val('ana_file')), 'Ana deletes her photo');

-- Signed out ----------------------------------------------------------------------------------

reset role;
set local role anon;
select is_empty($$ select name from storage.objects where bucket_id = 'avatars' $$, 'a signed-out caller sees no photos');
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('avatars', 'a0000000-0000-0000-0000-00000000000a/55555555-5555-4555-8555-555555555555.jpg') $$,
  '42501', null, 'a signed-out caller cannot upload'
);
delete from storage.objects where bucket_id = 'avatars';
reset role;
select ok(pg_temp.object_exists(pg_temp.val('ana_new')), 'a signed-out caller cannot delete photos');

select * from finish();
rollback;
