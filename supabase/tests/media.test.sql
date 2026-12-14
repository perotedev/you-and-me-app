-- media: rows written only by the functions, ready rows for members, Storage by couple folder.
begin;
create extension if not exists pgtap with schema extensions;

select plan(24);

insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'ana@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'bia@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'cid@example.com');

create temporary table vals (k text primary key, v text);
grant select, insert, update on vals to authenticated, anon, service_role;

create function pg_temp.sign_in(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(text) to authenticated;
create function pg_temp.val(key text) returns text language sql as $$ select v from vals where k = key $$;
grant execute on function pg_temp.val(text) to authenticated, anon, service_role;
-- Bypass RLS to check what is really stored.
create function pg_temp.media_count(couple text) returns int language sql security definer as $$
  select count(*)::int from public.media where couple_id = couple::uuid
$$;
grant execute on function pg_temp.media_count(text) to authenticated;
create function pg_temp.object_exists(path text) returns boolean language sql security definer as $$
  select exists (select 1 from storage.objects where bucket_id = 'media' and name = path)
$$;
grant execute on function pg_temp.object_exists(text) to authenticated;

set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
insert into vals values ('ab', public.create_couple('Ana & Bia', '2023-02-14')::text);
insert into vals select 'code', code from public.create_invite(pg_temp.val('ab')::uuid);
with m as (
  insert into public.moments (couple_id, title, happened_on, language)
  values (pg_temp.val('ab')::uuid, 'Dinner', '2024-06-12', 'en') returning id
) insert into vals select 'moment', id::text from m;
select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select public.accept_invite(pg_temp.val('code'));
select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
insert into vals values ('cid', public.create_couple('Cid', '2022-01-01')::text);

-- What media-upload and media-complete would write (service role).
reset role;
insert into public.media (id, couple_id, moment_id, storage_provider, storage_key, thumb_key,
  mime_type, width, height, byte_size, thumb_byte_size, status, uploaded_by)
select x.id, v.ab::uuid, v.moment, 'supabase', v.ab || '/' || x.id || '.jpg', v.ab || '/' || x.id || '_thumb.jpg',
  'image/jpeg', 2048, 1536, x.bytes, 40000, x.status, 'a0000000-0000-0000-0000-00000000000a'
from (values
  ('11111111-1111-1111-1111-111111111111'::uuid, 500000, 'ready'),
  ('22222222-2222-2222-2222-222222222222'::uuid, 300000, 'pending')
) as x (id, bytes, status),
lateral (select (select v from vals where k = 'ab') as ab, (select v::uuid from vals where k = 'moment') as moment) v;

insert into storage.objects (bucket_id, name)
values
  ('media', (select v from vals where k = 'ab') || '/11111111-1111-1111-1111-111111111111.jpg'),
  ('media', (select v from vals where k = 'ab') || '/11111111-1111-1111-1111-111111111111_thumb.jpg'),
  ('media', (select v from vals where k = 'cid') || '/33333333-3333-3333-3333-333333333333.jpg');
insert into vals values
  ('ana_file', (select v from vals where k = 'ab') || '/11111111-1111-1111-1111-111111111111.jpg'),
  ('cid_file', (select v from vals where k = 'cid') || '/33333333-3333-3333-3333-333333333333.jpg');

-- The Storage API sets this before deleting; direct deletes are blocked otherwise.
set local storage.allow_delete_query = 'true';
set local role authenticated;

-- Rows ----------------------------------------------------------------------------------------

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select throws_ok(
  $$ insert into public.media (couple_id, moment_id, storage_provider, storage_key, thumb_key, mime_type, width, height, byte_size, thumb_byte_size)
     values (pg_temp.val('ab')::uuid, pg_temp.val('moment')::uuid, 'supabase', 'k', 't', 'image/jpeg', 10, 10, 1, 1) $$,
  '42501', null, 'members cannot insert media rows'
);
select throws_ok(
  $$ update public.media set status = 'ready' $$,
  '42501', null, 'members cannot update media rows'
);
select results_eq(
  $$ select id::text, uploaded_by::text from public.media $$,
  $$ values ('11111111-1111-1111-1111-111111111111', 'a0000000-0000-0000-0000-00000000000a') $$,
  'Ana sees only the ready photo, with who uploaded it'
);
select is(public.media_usage(pg_temp.val('ab')::uuid), 880000::bigint, 'usage counts photos and thumbnails, pending included');

select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.media), 1, 'Bia sees the ready photo too');

select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
select is_empty($$ select id from public.media where couple_id = pg_temp.val('ab')::uuid $$, 'another couple reads no media');
select throws_ok(
  $$ select public.media_usage(pg_temp.val('ab')::uuid) $$,
  'P0001', 'not_member', 'another couple cannot read the usage'
);
delete from public.media where couple_id = pg_temp.val('ab')::uuid;
select is(pg_temp.media_count(pg_temp.val('ab')), 2, 'another couple cannot delete media rows');

-- Storage -------------------------------------------------------------------------------------

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select is(
  (select count(*)::int from storage.objects where bucket_id = 'media'), 2,
  'Ana lists only her couple''s files'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('media', pg_temp.val('ab') || '/new.jpg') $$,
  '42501', null, 'members cannot upload outside a signed URL'
);
-- No update policy: RLS lets the statement run but changes no row.
update storage.objects set name = name || '.x' where bucket_id = 'media';
select ok(pg_temp.object_exists(pg_temp.val('ana_file')), 'members cannot change files');

select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
select is_empty(
  $$ select name from storage.objects where name = pg_temp.val('ana_file') $$,
  'another couple cannot see the file'
);
delete from storage.objects where name = pg_temp.val('ana_file');
select ok(pg_temp.object_exists(pg_temp.val('ana_file')), 'another couple cannot delete the file');

reset role;
set local role anon;
select is_empty($$ select name from storage.objects where bucket_id = 'media' $$, 'a signed-out caller sees no files');
select throws_ok($$ select id from public.media $$, '42501', null, 'a signed-out caller cannot read media rows');
select throws_ok($$ select public.media_usage(pg_temp.val('ab')::uuid) $$, '42501', null, 'a signed-out caller cannot read the usage');
reset role;
set local role authenticated;

-- Reserving space (media-upload, service role) ------------------------------------------------

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select throws_ok(
  $$ select * from public.reserve_media(pg_temp.val('moment')::uuid, null, 'a0000000-0000-0000-0000-00000000000a', '[]', 1) $$,
  '42501', null, 'members cannot reserve space themselves'
);

reset role;
set local role service_role;
select set_config('request.jwt.claims', '{"role": "service_role"}', true);
select results_eq(
  $$ select storage_key = pg_temp.val('ab') || '/' || media_id || '.jpg',
            thumb_key = pg_temp.val('ab') || '/' || media_id || '_thumb.jpg'
     from public.reserve_media(pg_temp.val('moment')::uuid, null, 'b0000000-0000-0000-0000-00000000000b',
       '[{"byteSize": 100000, "thumbByteSize": 10000, "width": 2048, "height": 1365, "takenAt": "2024-06-12T18:30:05Z"},
         {"byteSize": 5000, "thumbByteSize": 1000, "width": 400, "height": 300, "takenAt": null}]', 1000000) $$,
  $$ values (true, true), (true, true) $$,
  'space within the quota is reserved, with one folder per couple'
);
select results_eq(
  $$ select status, uploaded_by::text, taken_at from public.media where byte_size = 100000 $$,
  $$ values ('pending', 'b0000000-0000-0000-0000-00000000000b', '2024-06-12 18:30:05+00'::timestamptz) $$,
  'reserved photos start pending, with the uploader and the date taken'
);
select throws_ok(
  $$ select * from public.reserve_media(pg_temp.val('moment')::uuid, null, 'a0000000-0000-0000-0000-00000000000a',
       '[{"byteSize": 20000, "thumbByteSize": 1000, "width": 10, "height": 10, "takenAt": null}]', 1000000) $$,
  'P0001', 'quota_exceeded', 'space past the quota is refused'
);
select throws_ok(
  $$ select * from public.reserve_media(pg_temp.val('moment')::uuid, null, 'c0000000-0000-0000-0000-00000000000c',
       '[{"byteSize": 1, "thumbByteSize": 1, "width": 10, "height": 10, "takenAt": null}]', 1000000) $$,
  'P0001', 'not_member', 'someone from another couple cannot reserve space'
);
reset role;
set local role authenticated;

-- Deleting ------------------------------------------------------------------------------------

select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
delete from storage.objects where name = pg_temp.val('ana_file');
select ok(not pg_temp.object_exists(pg_temp.val('ana_file')), 'Bia deletes a file of her couple');
delete from public.media where id = '11111111-1111-1111-1111-111111111111';
select is(public.media_usage(pg_temp.val('ab')::uuid), 456000::bigint, 'deleting a photo frees its space');

delete from public.moments where id = pg_temp.val('moment')::uuid;
select is(pg_temp.media_count(pg_temp.val('ab')), 0, 'deleting the moment deletes its media rows');

select * from finish();
rollback;
