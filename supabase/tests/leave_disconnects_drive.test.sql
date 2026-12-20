-- leave disconnects drive: a member who leaves the couple stops serving it with their own
-- Google Drive (disconnected, token forgotten); the partner's Drive is left alone.
begin;
create extension if not exists pgtap with schema extensions;

select plan(16);

insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'a4000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'ana4@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'b4000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'bia4@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'c4000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'cid4@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'd4000000-0000-0000-0000-00000000000d', 'authenticated', 'authenticated', 'dan4@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'e4000000-0000-0000-0000-00000000000e', 'authenticated', 'authenticated', 'eva4@example.com');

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
create function pg_temp.status(key text) returns text language sql as $$
  select status from public.drive_connections where id = pg_temp.val(key)::uuid;
$$;
grant execute on function pg_temp.status(text) to service_role;

-- Ana and Bia share a space with a moment; Dan and Eva share another ------------------------

set local role authenticated;
select pg_temp.sign_in('a4000000-0000-0000-0000-00000000000a');
insert into vals values ('ab', public.create_couple('Ana & Bia', '2023-02-14')::text);
insert into vals select 'code', code from public.create_invite(pg_temp.val('ab')::uuid);
with m as (
  insert into public.moments (couple_id, title, happened_on, language)
  values (pg_temp.val('ab')::uuid, 'Trip', '2024-06-12', 'en') returning id
) insert into vals select 'moment', id::text from m;
select pg_temp.sign_in('b4000000-0000-0000-0000-00000000000b');
select public.accept_invite(pg_temp.val('code'));
select pg_temp.sign_in('e4000000-0000-0000-0000-00000000000e');
insert into vals values ('de', public.create_couple('Dan & Eva', '2022-01-01')::text);
insert into vals select 'code2', code from public.create_invite(pg_temp.val('de')::uuid);
select pg_temp.sign_in('d4000000-0000-0000-0000-00000000000d');
select public.accept_invite(pg_temp.val('code2'));
select pg_temp.sign_in('c4000000-0000-0000-0000-00000000000c');
insert into vals values ('cid', public.create_couple('Cid', '2022-01-01')::text);
reset role;

-- Drives with tokens: Ana's and Bia's in their space, Eva's in hers.
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
set local role service_role;
with c as (
  insert into public.drive_connections (couple_id, connected_by, google_account, folder_id, status)
  values
    (pg_temp.val('ab')::uuid, 'a4000000-0000-0000-0000-00000000000a', 'perm-ana', 'folder-ana', 'connected'),
    (pg_temp.val('ab')::uuid, 'b4000000-0000-0000-0000-00000000000b', 'perm-bia', 'folder-bia', 'connected'),
    (pg_temp.val('de')::uuid, 'e4000000-0000-0000-0000-00000000000e', 'perm-eva', 'folder-eva', 'connected')
  returning id, google_account
) insert into vals select replace(google_account, 'perm-', ''), id::text from c;
select public.drive_store_token(pg_temp.val('ana')::uuid, 'token-ana');
select public.drive_store_token(pg_temp.val('bia')::uuid, 'token-bia');
select public.drive_store_token(pg_temp.val('eva')::uuid, 'token-eva');
select is(pg_temp.destination('b4000000-0000-0000-0000-00000000000b'), pg_temp.val('bia'),
  'before leaving, Bia''s photo goes to her own Drive');
reset role;

-- Cid, not a member, cannot make anyone leave ------------------------------------------------

set local role authenticated;
select pg_temp.sign_in('c4000000-0000-0000-0000-00000000000c');
select throws_ok($$ select public.leave_couple(pg_temp.val('ab')::uuid) $$,
  'P0001', 'not_member', 'a non-member cannot leave someone else''s couple');
reset role;
set local role service_role;
select is((select count(*)::int from public.couple_members where couple_id = pg_temp.val('ab')::uuid), 2,
  'and both members stay');
select is(pg_temp.status('bia'), 'connected', 'and Bia''s Drive stays connected');
reset role;

-- Bia, with her own Drive, leaves ------------------------------------------------------------

set local role authenticated;
select pg_temp.sign_in('b4000000-0000-0000-0000-00000000000b');
select is(public.leave_couple(pg_temp.val('ab')::uuid), 'left', 'Bia leaves the couple');
reset role;
set local role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
select is(pg_temp.status('bia'), 'disconnected', 'her Drive is disconnected');
select is(public.drive_token(pg_temp.val('bia')::uuid), null, 'and its token is gone');
select is(pg_temp.status('ana'), 'connected', 'Ana''s Drive stays connected');
select is(public.drive_token(pg_temp.val('ana')::uuid), 'token-ana', 'with its token');
select is(pg_temp.destination('a4000000-0000-0000-0000-00000000000a'), pg_temp.val('ana'),
  'Ana''s new photo goes to her own Drive');
select public.drive_disconnect(pg_temp.val('ana')::uuid);
select is(pg_temp.destination('a4000000-0000-0000-0000-00000000000a'), 'supabase',
  'without her own Drive, Ana''s photo goes to Supabase Storage, never to Bia''s');
reset role;

-- Dan, without a Drive, leaves: Eva's Drive is untouched ------------------------------------

set local role authenticated;
select pg_temp.sign_in('d4000000-0000-0000-0000-00000000000d');
select is(public.leave_couple(pg_temp.val('de')::uuid), 'left', 'Dan leaves');
reset role;
set local role service_role;
select is(pg_temp.status('eva'), 'connected', 'Eva''s Drive stays connected');
reset role;

-- Eva, the last member, leaves with her Drive -----------------------------------------------

set local role authenticated;
select pg_temp.sign_in('e4000000-0000-0000-0000-00000000000e');
select is(public.leave_couple(pg_temp.val('de')::uuid), 'deleted', 'Eva, the last member, leaves');
reset role;
set local role service_role;
select isnt((select deleted_at from public.couples where id = pg_temp.val('de')::uuid), null,
  'the space is marked deleted');
select ok(pg_temp.status('eva') = 'disconnected' and public.drive_token(pg_temp.val('eva')::uuid) is null,
  'and her Drive is disconnected with no token');
reset role;

select * from finish();
rollback;
