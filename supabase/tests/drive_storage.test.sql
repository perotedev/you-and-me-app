-- google drive storage: members read their couple's Drive connection, only the service role
-- writes it and its token, and reserve_media sends photos to the connected Drive with a
-- thumbnail-only quota.
begin;
create extension if not exists pgtap with schema extensions;

select plan(27);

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

-- Ana and Bia share a space with a moment; Cid has his own -----------------------------------

set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
insert into vals values ('ab', public.create_couple('Ana & Bia', '2023-02-14')::text);
insert into vals select 'code', code from public.create_invite(pg_temp.val('ab')::uuid);
with m as (
  insert into public.moments (couple_id, title, happened_on, language)
  values (pg_temp.val('ab')::uuid, 'Trip', '2024-06-12', 'en') returning id
) insert into vals select 'moment', id::text from m;
select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select public.accept_invite(pg_temp.val('code'));
select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
insert into vals values ('cid', public.create_couple('Cid', '2022-01-01')::text);
with m as (
  insert into public.moments (couple_id, title, happened_on, language)
  values (pg_temp.val('cid')::uuid, 'Alone', '2024-01-01', 'en') returning id
) insert into vals select 'cidmoment', id::text from m;
reset role;

-- The service role connects Ana's Drive.
set local role service_role;
with c as (
  insert into public.drive_connections (couple_id, connected_by, google_account, folder_id, status)
  values (pg_temp.val('ab')::uuid, 'a0000000-0000-0000-0000-00000000000a', 'perm-ana', 'folder-1', 'connected')
  returning id
) insert into vals select 'conn', id::text from c;
select lives_ok($$ select public.drive_store_token(pg_temp.val('conn')::uuid, 'token-1') $$, 'the service role stores a token');
select is(public.drive_token(pg_temp.val('conn')::uuid), 'token-1', 'and reads it back');
select public.drive_store_token(pg_temp.val('conn')::uuid, 'token-2');
select is(public.drive_token(pg_temp.val('conn')::uuid), 'token-2', 'storing again replaces the token');
select throws_ok($$
  insert into public.drive_connections (couple_id, connected_by, google_account, folder_id, status)
  values (pg_temp.val('ab')::uuid, 'a0000000-0000-0000-0000-00000000000a', 'perm-ana-2', 'folder-2', 'connected') $$,
  '23505', null, 'a member has at most one connected Drive');
reset role;

-- Who can read and write ----------------------------------------------------------------------

set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select results_eq($$ select status from public.drive_connections $$, $$ values ('connected') $$, 'Ana sees the connection');
select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select results_eq($$ select connected_by::text from public.drive_connections $$,
  $$ values ('a0000000-0000-0000-0000-00000000000a') $$, 'Bia sees who connected it');
select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
select is_empty($$ select id from public.drive_connections $$, 'Cid, an outsider, sees nothing');

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select throws_ok($$
  insert into public.drive_connections (couple_id, connected_by, google_account, folder_id, status)
  values (pg_temp.val('ab')::uuid, 'a0000000-0000-0000-0000-00000000000a', 'x', 'y', 'disconnected') $$,
  '42501', null, 'members cannot create a connection');
select throws_ok($$ update public.drive_connections set status = 'disconnected' $$,
  '42501', null, 'members cannot change a connection');
select throws_ok($$ delete from public.drive_connections $$, '42501', null, 'members cannot delete a connection');
select throws_ok($$ select public.drive_token(pg_temp.val('conn')::uuid) $$, '42501', null, 'members cannot read the token');
select throws_ok($$ select public.drive_store_token(pg_temp.val('conn')::uuid, 'x') $$, '42501', null, 'members cannot store a token');
select throws_ok($$ select public.drive_disconnect(pg_temp.val('conn')::uuid) $$, '42501', null, 'members cannot disconnect directly');
select throws_ok($$ select * from public.reserve_media(pg_temp.val('moment')::uuid, null, 'a0000000-0000-0000-0000-00000000000a', '[]'::jsonb, 1) $$,
  '42501', null, 'members cannot reserve directly');
reset role;
set local role anon;
select throws_ok($$ select id from public.drive_connections $$, '42501', null, 'anon cannot read connections');
reset role;

-- Reserving photos ----------------------------------------------------------------------------

-- As the functions call it: the service role's claims, not a member's.
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
set local role service_role;
create temporary table reserved as
  select * from public.reserve_media(pg_temp.val('moment')::uuid, null, 'b0000000-0000-0000-0000-00000000000b',
    '[{"width":100,"height":100,"byteSize":1000000,"thumbByteSize":100}]'::jsonb, 500);
grant select on reserved to service_role;
select is((select storage_provider from reserved), 'gdrive', 'with a connected Drive, photos go to the Drive');
select is((select storage_key from reserved), 'pending', 'the Drive file id is set at completion');
select is((select folder_id from reserved), 'folder-1', 'the folder is returned for the upload session');
select ok((select thumb_key from reserved) like pg_temp.val('ab') || '/%_thumb.jpg', 'the thumbnail stays in Supabase Storage');
select is(public.media_usage(pg_temp.val('ab')::uuid), 100::bigint, 'a Drive photo counts only its thumbnail');
select throws_ok($$ select * from public.reserve_media(pg_temp.val('cidmoment')::uuid, null, 'c0000000-0000-0000-0000-00000000000c',
    '[{"width":100,"height":100,"byteSize":1000000,"thumbByteSize":100}]'::jsonb, 500) $$,
  'P0001', 'quota_exceeded', 'without a Drive, the full photo counts toward the quota');
reset role;

-- The media check ---------------------------------------------------------------------------

select throws_ok($$
  insert into public.media (couple_id, moment_id, storage_provider, storage_key, thumb_key, mime_type,
    width, height, byte_size, thumb_byte_size)
  values (pg_temp.val('ab')::uuid, pg_temp.val('moment')::uuid, 'gdrive', 'f', 't', 'image/jpeg', 1, 1, 1, 1) $$,
  '23514', null, 'a Drive photo must name its connection');
select throws_ok($$
  insert into public.media (couple_id, moment_id, storage_provider, drive_connection_id, storage_key, thumb_key,
    mime_type, width, height, byte_size, thumb_byte_size)
  values (pg_temp.val('ab')::uuid, pg_temp.val('moment')::uuid, 'supabase', pg_temp.val('conn')::uuid, 'f', 't',
    'image/jpeg', 1, 1, 1, 1) $$,
  '23514', null, 'a Supabase photo names no connection');

-- Disconnecting -------------------------------------------------------------------------------

set local role service_role;
select public.drive_disconnect(pg_temp.val('conn')::uuid);
select is((select status from public.drive_connections where id = pg_temp.val('conn')::uuid), 'disconnected',
  'the connection is marked disconnected');
select is(public.drive_token(pg_temp.val('conn')::uuid), null, 'and its token is gone');
select is((select storage_provider from public.reserve_media(pg_temp.val('moment')::uuid, null, 'a0000000-0000-0000-0000-00000000000a',
    '[{"width":100,"height":100,"byteSize":100,"thumbByteSize":10}]'::jsonb, 100000)), 'supabase',
  'after disconnecting, new photos go to Supabase Storage');
reset role;

-- A former partner no longer sees the connection.
set local role authenticated;
select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select public.leave_couple(pg_temp.val('ab')::uuid);
select is_empty($$ select id from public.drive_connections $$, 'Bia, after leaving, sees nothing');
reset role;

select * from finish();
rollback;
