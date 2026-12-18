-- search_story: text (accents, word forms, typos, every text field, milestone kinds),
-- filters, order, the 101-row cap, members only.
begin;
create extension if not exists pgtap with schema extensions;

select plan(18);

-- Ana and Bia share a couple; Cid has his own, which Dan joined and left.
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

-- The names of the results, in order (a listed milestone without a title by its kind).
create function pg_temp.found(
  couple text,
  q text default null,
  kinds text[] default '{}',
  from_on date default null,
  to_on date default null,
  chapter_from date default null,
  chapter_to date default null,
  entry_type text default null,
  with_photos boolean default false
) returns text[] language sql as $$
  select coalesce(array_agg(coalesce(mo.title, mi.title, mi.kind) order by s.ord), '{}')
  from public.search_story(couple::uuid, q, kinds, from_on, to_on, chapter_from, chapter_to,
    entry_type, with_photos) with ordinality as s(kind, id, happened_on, rank, ord)
  left join public.moments mo on mo.id = s.id
  left join public.milestones mi on mi.id = s.id
$$;
grant execute on function pg_temp.found(text, text, text[], date, date, date, date, text, boolean)
  to authenticated;

set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
insert into vals values ('ab', public.create_couple('Ana & Bia', '2020-02-14')::text);
insert into vals select 'code', code from public.create_invite(pg_temp.val('ab')::uuid);
select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select public.accept_invite(pg_temp.val('code'));

select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
insert into vals values ('cd', public.create_couple('Cid & Dan', '2021-01-01')::text);
insert into vals select 'code2', code from public.create_invite(pg_temp.val('cd')::uuid);
select pg_temp.sign_in('d0000000-0000-0000-0000-00000000000d');
select public.accept_invite(pg_temp.val('code2'));

-- Entries, written as the database owner.
reset role;
insert into public.moments (id, couple_id, title, happened_on, ended_on, place, description, language)
values
  ('f1000000-0000-0000-0000-000000000001', pg_temp.val('ab')::uuid, 'Viagem a São Paulo', '2024-06-12', null, null, null, 'pt-BR'),
  ('f1000000-0000-0000-0000-000000000002', pg_temp.val('ab')::uuid, 'Casamento da Ana', '2023-05-01', null, null, null, 'pt-BR'),
  ('f1000000-0000-0000-0000-000000000003', pg_temp.val('ab')::uuid, 'Férias', '2023-12-28', '2024-01-03', null, 'Fizemos várias viagens', 'pt-BR'),
  ('f1000000-0000-0000-0000-000000000004', pg_temp.val('ab')::uuid, 'Dinner', '2022-02-01', null, 'Lisbon', null, 'en'),
  ('f1000000-0000-0000-0000-000000000005', pg_temp.val('cd')::uuid, 'Viagem do Cid', '2024-06-12', null, null, null, 'pt-BR');
insert into public.milestones (id, couple_id, kind, title, happened_on, note)
values
  ('f2000000-0000-0000-0000-000000000001', pg_temp.val('ab')::uuid, 'wedding', null, '2024-09-07', null),
  ('f2000000-0000-0000-0000-000000000002', pg_temp.val('ab')::uuid, 'custom', 'Picnic', '2022-03-01', 'At the park');
insert into public.media (couple_id, moment_id, milestone_id, storage_provider, storage_key,
  thumb_key, mime_type, width, height, byte_size, thumb_byte_size, status)
values
  (pg_temp.val('ab')::uuid, 'f1000000-0000-0000-0000-000000000004', null, 'supabase', 'k1', 't1', 'image/jpeg', 10, 10, 10, 10, 'ready'),
  (pg_temp.val('ab')::uuid, null, 'f2000000-0000-0000-0000-000000000002', 'supabase', 'k2', 't2', 'image/jpeg', 10, 10, 10, 10, 'ready'),
  -- A pending photo does not count.
  (pg_temp.val('ab')::uuid, 'f1000000-0000-0000-0000-000000000001', null, 'supabase', 'k3', 't3', 'image/jpeg', 10, 10, 10, 10, 'pending');

set local role authenticated;
select pg_temp.sign_in('d0000000-0000-0000-0000-00000000000d');
select public.leave_couple(pg_temp.val('cd')::uuid);

-- Text --------------------------------------------------------------------------------------

select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
select is(pg_temp.found(pg_temp.val('ab'), 'sao paulo'), array['Viagem a São Paulo'],
  'accents and case are ignored');
select is(pg_temp.found(pg_temp.val('ab'), 'viagem'), array['Viagem a São Paulo', 'Férias'],
  'another form of the word in the description matches, after the better title match');
select ok('Casamento da Ana' = any (pg_temp.found(pg_temp.val('ab'), 'casamneto')),
  'a small typo still matches');
select is(pg_temp.found(pg_temp.val('ab'), 'xyzzy'), '{}'::text[], 'an unrelated word matches nothing');
select is(pg_temp.found(pg_temp.val('ab'), 'lisbon'), array['Dinner'], 'the place matches');
select is(pg_temp.found(pg_temp.val('ab'), 'park'), array['Picnic'], 'a milestone note matches');
select ok('wedding' = any (pg_temp.found(pg_temp.val('ab'), 'casamento', array['wedding'])),
  'a listed milestone matches by the kinds the app found in its translated name');

-- Filters and order --------------------------------------------------------------------------

select is(pg_temp.found(pg_temp.val('ab')),
  array['wedding', 'Viagem a São Paulo', 'Férias', 'Casamento da Ana', 'Picnic', 'Dinner'],
  'without text, everything newest first');
select is(pg_temp.found(pg_temp.val('ab'), from_on => '2024-01-01', to_on => '2024-12-31'),
  array['wedding', 'Viagem a São Paulo', 'Férias'],
  'the period includes a moment that overlaps it');
select is(pg_temp.found(pg_temp.val('ab'), chapter_from => '2022-01-01', chapter_to => '2023-12-28'),
  array['Férias', 'Casamento da Ana', 'Picnic', 'Dinner'],
  'the chapter takes entries by their (start) date');
select is(pg_temp.found(pg_temp.val('ab'), entry_type => 'moment', with_photos => true),
  array['Dinner'], 'moments with a ready photo');
select is(pg_temp.found(pg_temp.val('ab'), entry_type => 'milestone', with_photos => true),
  array['Picnic'], 'milestones with a ready photo');
select is(pg_temp.found(pg_temp.val('ab'), 'viagem', entry_type => 'milestone'), '{}'::text[],
  'text and type combine');

-- At most 101 rows.
reset role;
insert into public.moments (couple_id, title, happened_on, language)
select pg_temp.val('ab')::uuid, 'Bulk ' || n, '2021-01-01'::date + n, 'en' from generate_series(1, 110) n;
set local role authenticated;
select is(cardinality(pg_temp.found(pg_temp.val('ab'), from_on => '2021-01-01', to_on => '2021-12-31')),
  101, 'at most 101 rows, so the app knows there are more than 100');

-- Members only -------------------------------------------------------------------------------

select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
select is(pg_temp.found(pg_temp.val('ab'), 'viagem'), '{}'::text[],
  'someone from another couple finds nothing of this couple');
select pg_temp.sign_in('d0000000-0000-0000-0000-00000000000d');
select is(pg_temp.found(pg_temp.val('cd')), '{}'::text[], 'a former partner finds nothing');

reset role;
set local role anon;
select throws_ok(
  $$ select * from public.search_story(pg_temp.val('ab')::uuid, 'viagem') $$,
  '42501', null, 'a signed-out caller cannot search'
);
reset role;
select ok(
  not has_function_privilege('anon', 'public.search_story(uuid, text, text[], date, date, date, date, text, boolean)', 'execute'),
  'anon has no execute grant'
);

select * from finish();
rollback;
