-- drive per partner: each member may have one connected Drive, and reserve_media sends a
-- photo to the sender's own Drive, else the partner's, else Supabase Storage.
begin;
create extension if not exists pgtap with schema extensions;

select plan(17);

insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'a3000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'ana3@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'b3000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'bia3@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'c3000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'cid3@example.com');

create temporary table vals (k text primary key, v text);
grant select, insert, update on vals to authenticated, anon, service_role;

create function pg_temp.sign_in(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(text) to authenticated;
create function pg_temp.val(key text) returns text language sql as $$ select v from vals where k = key $$;
grant execute on function pg_temp.val(text) to authenticated, anon, service_role;

-- Where one photo sent by a member goes, with a quota large enough for Supabase.
create function pg_temp.destination(sender text) returns text language sql as $$
  select coalesce(r.drive_connection_id::text, r.storage_provider)
  from public.reserve_media(pg_temp.val('moment')::uuid, null, sender::uuid,
    '[{"width":10,"height":10,"byteSize":100,"thumbByteSize":10}]'::jsonb, 100000) r;
$$;
grant execute on function pg_temp.destination(text) to service_role;

-- Ana and Bia share a space with a moment; Cid has his own ----------------------------------

set local role authenticated;
select pg_temp.sign_in('a3000000-0000-0000-0000-00000000000a');
insert into vals values ('ab', public.create_couple('Ana & Bia', '2023-02-14')::text);
insert into vals select 'code', code from public.create_invite(pg_temp.val('ab')::uuid);
with m as (
  insert into public.moments (couple_id, title, happened_on, language)
  values (pg_temp.val('ab')::uuid, 'Trip', '2024-06-12', 'en') returning id
) insert into vals select 'moment', id::text from m;
select pg_temp.sign_in('b3000000-0000-0000-0000-00000000000b');
select public.accept_invite(pg_temp.val('code'));
select pg_temp.sign_in('c3000000-0000-0000-0000-00000000000c');
insert into vals values ('cid', public.create_couple('Cid', '2022-01-01')::text);
reset role;

select set_config('request.jwt.claims', '{"role":"service_role"}', true);
set local role service_role;

-- No Drive: Supabase Storage, under the quota.
select is(pg_temp.destination('a3000000-0000-0000-0000-00000000000a'), 'supabase',
  'with no Drive, photos go to Supabase Storage');
select throws_ok($$ select * from public.reserve_media(pg_temp.val('moment')::uuid, null,
    'a3000000-0000-0000-0000-00000000000a', '[{"width":10,"height":10,"byteSize":100,"thumbByteSize":10}]'::jsonb, 1) $$,
  'P0001', 'quota_exceeded', 'and the quota applies');

-- Only Ana's Drive: both members' photos go there.
with c as (
  insert into public.drive_connections (couple_id, connected_by, google_account, folder_id, status, connected_at)
  values (pg_temp.val('ab')::uuid, 'a3000000-0000-0000-0000-00000000000a', 'perm-ana', 'folder-ana', 'connected',
    now() - interval '1 day')
  returning id
) insert into vals select 'ana', id::text from c;
select is(pg_temp.destination('a3000000-0000-0000-0000-00000000000a'), pg_temp.val('ana'),
  'with only Ana''s Drive, Ana''s photo goes to it');
select is(pg_temp.destination('b3000000-0000-0000-0000-00000000000b'), pg_temp.val('ana'),
  'and Bia''s photo too');

-- Both Drives: each member's photo goes to their own.
select lives_ok($$
  with c as (
    insert into public.drive_connections (couple_id, connected_by, google_account, folder_id, status)
    values (pg_temp.val('ab')::uuid, 'b3000000-0000-0000-0000-00000000000b', 'perm-bia', 'folder-bia', 'connected')
    returning id
  ) insert into vals select 'bia', id::text from c $$,
  'a couple may have two connected Drives, one per member');
select throws_ok($$
  insert into public.drive_connections (couple_id, connected_by, google_account, folder_id, status)
  values (pg_temp.val('ab')::uuid, 'b3000000-0000-0000-0000-00000000000b', 'perm-bia-2', 'folder-x', 'connected') $$,
  '23505', null, 'a member cannot have a second connected Drive');
select lives_ok($$
  insert into public.drive_connections (couple_id, connected_by, google_account, folder_id, status)
  values (pg_temp.val('ab')::uuid, 'b3000000-0000-0000-0000-00000000000b', 'perm-bia-old', 'folder-y', 'disconnected') $$,
  'disconnected rows do not count');
select is(pg_temp.destination('a3000000-0000-0000-0000-00000000000a'), pg_temp.val('ana'),
  'with both Drives, Ana''s photo goes to Ana''s Drive');
select is(pg_temp.destination('b3000000-0000-0000-0000-00000000000b'), pg_temp.val('bia'),
  'and Bia''s photo to Bia''s Drive');
select is((select folder_id from public.reserve_media(pg_temp.val('moment')::uuid, null,
    'b3000000-0000-0000-0000-00000000000b', '[{"width":10,"height":10,"byteSize":100,"thumbByteSize":10}]'::jsonb, 100000)),
  'folder-bia', 'with the folder of the sender''s Drive');
select lives_ok($$ select * from public.reserve_media(pg_temp.val('moment')::uuid, null,
    'b3000000-0000-0000-0000-00000000000b', '[{"width":10,"height":10,"byteSize":1000000,"thumbByteSize":10}]'::jsonb,
    public.media_usage(pg_temp.val('ab')::uuid) + 10) $$,
  'a Drive photo counts only its thumbnail toward the quota');
select throws_ok($$ select * from public.reserve_media(pg_temp.val('moment')::uuid, null,
    'c3000000-0000-0000-0000-00000000000c', '[]'::jsonb, 100000) $$,
  'P0001', 'not_member', 'a non-member cannot reserve');
reset role;

-- Who reads the rows.
set local role authenticated;
select pg_temp.sign_in('a3000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.drive_connections where status = 'connected'), 2,
  'Ana reads both connected Drives');
select pg_temp.sign_in('b3000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.drive_connections where status = 'connected'), 2,
  'Bia reads both connected Drives');
select pg_temp.sign_in('c3000000-0000-0000-0000-00000000000c');
select is_empty($$ select id from public.drive_connections $$, 'Cid reads none');
reset role;

-- After Ana's Drive is disconnected, her photos go to Bia's.
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
set local role service_role;
select public.drive_disconnect(pg_temp.val('ana')::uuid);
select is(pg_temp.destination('a3000000-0000-0000-0000-00000000000a'), pg_temp.val('bia'),
  'after Ana disconnects, her photo goes to Bia''s Drive');
select is((select drive_connection_id::text from public.media where storage_key = 'pending'
    and uploaded_by = 'a3000000-0000-0000-0000-00000000000a' order by created_at limit 1), pg_temp.val('ana'),
  'and her earlier photos keep their connection');
reset role;

select * from finish();
rollback;
