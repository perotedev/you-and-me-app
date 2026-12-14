-- Photos on milestones and the gallery: one owner per photo, reserving for a milestone,
-- the cascade when a milestone is deleted, and gallery_page showing only the caller's
-- couple's ready photos, newest first by their moment's or milestone's date, page by page.
begin;
create extension if not exists pgtap with schema extensions;

select plan(16);

-- Ana and Bia share a couple, Cid has his own, Eva is in none.
insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'a2000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'gal-ana@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'b2000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'gal-bia@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'c2000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'gal-cid@example.com');

create temporary table vals (k text primary key, v text);
grant select, insert, update on vals to authenticated;

create function pg_temp.sign_in(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(text) to authenticated;
create function pg_temp.val(key text) returns text language sql as $$ select v from vals where k = key $$;
grant execute on function pg_temp.val(text) to authenticated;

set local role authenticated;
select pg_temp.sign_in('a2000000-0000-0000-0000-00000000000a');
insert into vals values ('ana', public.create_couple('Ana & Bia', '2018-02-14')::text);
select pg_temp.sign_in('c2000000-0000-0000-0000-00000000000c');
insert into vals values ('cid', public.create_couple('Cid & Dora', '2020-01-01')::text);
reset role;

insert into public.couple_members (couple_id, user_id)
  values (pg_temp.val('ana')::uuid, 'b2000000-0000-0000-0000-00000000000b');

insert into public.moments (id, couple_id, title, happened_on, ended_on, language)
values
  ('a2000000-0000-0000-0000-0000000000f1', pg_temp.val('ana')::uuid, 'Picnic', '2024-03-10', null, 'en'),
  ('a2000000-0000-0000-0000-0000000000f2', pg_temp.val('ana')::uuid, 'Beach', '2024-08-03', null, 'en'),
  ('c2000000-0000-0000-0000-0000000000f1', pg_temp.val('cid')::uuid, 'Hike', '2024-03-10', null, 'en');
insert into public.milestones (id, couple_id, kind, title, happened_on)
values
  ('a2000000-0000-0000-0000-0000000000e1', pg_temp.val('ana')::uuid, 'wedding', null, '2019-09-07'),
  ('c2000000-0000-0000-0000-0000000000e1', pg_temp.val('cid')::uuid, 'proposal', null, '2021-06-01');

-- A ready photo: moment or milestone, taken at the given time (null = unknown).
create function pg_temp.photo(
  photo uuid, couple uuid, moment uuid, milestone uuid, taken timestamptz,
  added timestamptz, state text default 'ready'
) returns void language sql as $$
  insert into public.media (id, couple_id, moment_id, milestone_id, storage_provider,
    storage_key, thumb_key, mime_type, width, height, byte_size, thumb_byte_size, taken_at,
    status, created_at)
  values (photo, couple, moment, milestone, 'supabase', couple || '/' || photo || '.jpg',
    couple || '/' || photo || '_thumb.jpg', 'image/jpeg', 100, 100, 1000, 100, taken, state,
    added);
$$;

-- One owner per photo ----------------------------------------------------------------------

select throws_ok(
  $$ select pg_temp.photo('a2000000-0000-0000-0000-000000000099', pg_temp.val('ana')::uuid,
       'a2000000-0000-0000-0000-0000000000f1', 'a2000000-0000-0000-0000-0000000000e1', null, now()) $$,
  '23514', null, 'a photo cannot belong to a moment and a milestone'
);
select throws_ok(
  $$ select pg_temp.photo('a2000000-0000-0000-0000-000000000099', pg_temp.val('ana')::uuid,
       null, null, null, now()) $$,
  '23514', null, 'a photo must belong to a moment or a milestone'
);

-- Reserving for a milestone ----------------------------------------------------------------

select set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);

select is(
  (select count(*)::int from public.reserve_media(null, 'a2000000-0000-0000-0000-0000000000e1',
     'b2000000-0000-0000-0000-00000000000b',
     '[{"byteSize": 1000, "thumbByteSize": 100, "width": 10, "height": 10}]', 1000000)),
  1, 'a member reserves a photo for a milestone of the couple'
);
select is(
  (select count(*)::int from public.media
    where milestone_id = 'a2000000-0000-0000-0000-0000000000e1' and moment_id is null
      and status = 'pending'),
  1, 'the reserved row belongs to the milestone'
);
select throws_ok(
  $$ select * from public.reserve_media(null, 'c2000000-0000-0000-0000-0000000000e1',
       'a2000000-0000-0000-0000-00000000000a', '[]', 1000000) $$,
  'P0001', 'not_member', 'another couple''s milestone is refused'
);
select throws_ok(
  $$ select * from public.reserve_media('a2000000-0000-0000-0000-0000000000f1',
       'a2000000-0000-0000-0000-0000000000e1', 'a2000000-0000-0000-0000-00000000000a', '[]', 1000000) $$,
  'P0001', 'invalid_target', 'two targets are refused'
);
select throws_ok(
  $$ select * from public.reserve_media(null, null, 'a2000000-0000-0000-0000-00000000000a', '[]', 1000000) $$,
  'P0001', 'invalid_target', 'no target is refused'
);

-- Gallery ----------------------------------------------------------------------------------

select pg_temp.photo('a2000000-0000-0000-0000-000000000001', pg_temp.val('ana')::uuid,
  'a2000000-0000-0000-0000-0000000000f1', null, '2024-03-10 10:00+00', '2024-03-11 00:00+00');
select pg_temp.photo('a2000000-0000-0000-0000-000000000002', pg_temp.val('ana')::uuid,
  null, 'a2000000-0000-0000-0000-0000000000e1', '2019-09-07 15:00+00', '2024-03-11 00:00+00');
-- Added in 2025 to the older Picnic, with no date taken: placed by Picnic's date, and
-- first among Picnic's photos by when it was added.
select pg_temp.photo('a2000000-0000-0000-0000-000000000003', pg_temp.val('ana')::uuid,
  'a2000000-0000-0000-0000-0000000000f1', null, null, '2025-01-01 00:00+00');
-- Beach is newer than Picnic, though its photo was added before the one above.
select pg_temp.photo('a2000000-0000-0000-0000-000000000005', pg_temp.val('ana')::uuid,
  'a2000000-0000-0000-0000-0000000000f2', null, null, '2024-08-04 00:00+00');
-- Still uploading: not shown.
select pg_temp.photo('a2000000-0000-0000-0000-000000000004', pg_temp.val('ana')::uuid,
  'a2000000-0000-0000-0000-0000000000f1', null, '2026-01-01 00:00+00', now(), 'pending');
select pg_temp.photo('c2000000-0000-0000-0000-000000000001', pg_temp.val('cid')::uuid,
  'c2000000-0000-0000-0000-0000000000f1', null, '2024-03-10 10:00+00', now());

set local role authenticated;
select pg_temp.sign_in('b2000000-0000-0000-0000-00000000000b');

select results_eq(
  $$ select id::text, entry_title, milestone_kind from public.gallery_page(pg_temp.val('ana')::uuid) $$,
  $$ values ('a2000000-0000-0000-0000-000000000005', 'Beach', null::text),
            ('a2000000-0000-0000-0000-000000000003', 'Picnic', null::text),
            ('a2000000-0000-0000-0000-000000000001', 'Picnic', null::text),
            ('a2000000-0000-0000-0000-000000000002', null::text, 'wedding') $$,
  'a member sees the couple''s ready photos newest first by entry date, then by date taken or added'
);

select results_eq(
  $$ select id::text from public.gallery_page(pg_temp.val('ana')::uuid, null, null, null, 2) $$,
  $$ values ('a2000000-0000-0000-0000-000000000005'), ('a2000000-0000-0000-0000-000000000003') $$,
  'the first page holds the newest photos'
);
select results_eq(
  $$ select id::text from public.gallery_page(pg_temp.val('ana')::uuid,
       '2024-03-10', '2025-01-01 00:00+00', 'a2000000-0000-0000-0000-000000000003', 2) $$,
  $$ values ('a2000000-0000-0000-0000-000000000001'), ('a2000000-0000-0000-0000-000000000002') $$,
  'the next page continues after the last photo'
);
select is(
  (select entry_happened_on from public.gallery_page(pg_temp.val('ana')::uuid)
    where id = 'a2000000-0000-0000-0000-000000000002'),
  '2019-09-07'::date, 'a milestone photo carries the milestone date'
);

select pg_temp.sign_in('c2000000-0000-0000-0000-00000000000c');
select is(
  (select count(*)::int from public.gallery_page(pg_temp.val('ana')::uuid)),
  0, 'a person of another couple sees none of the couple''s photos'
);

reset role;
delete from public.couple_members
  where user_id = 'b2000000-0000-0000-0000-00000000000b';
set local role authenticated;
select pg_temp.sign_in('b2000000-0000-0000-0000-00000000000b');
select is(
  (select count(*)::int from public.gallery_page(pg_temp.val('ana')::uuid)),
  0, 'a former partner sees none of the couple''s photos'
);
reset role;

select ok(
  not has_function_privilege('anon', 'public.gallery_page(uuid, date, timestamptz, uuid, int)', 'execute'),
  'anon cannot list a gallery'
);
select ok(
  not has_function_privilege('anon', 'public.reserve_media(uuid, uuid, uuid, jsonb, bigint)', 'execute')
  and not has_function_privilege('authenticated', 'public.reserve_media(uuid, uuid, uuid, jsonb, bigint)', 'execute'),
  'only the service role reserves space'
);

-- Deleting a milestone deletes its photos -----------------------------------------------------

set local role authenticated;
select pg_temp.sign_in('a2000000-0000-0000-0000-00000000000a');
delete from public.milestones where id = 'a2000000-0000-0000-0000-0000000000e1';
reset role;
select is(
  (select count(*)::int from public.media where milestone_id = 'a2000000-0000-0000-0000-0000000000e1'),
  0, 'the milestone''s photos are gone with it'
);

select * from finish();
rollback;
