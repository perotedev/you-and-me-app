-- milestones: member writes and rules, each listed kind once, and access for everyone else.
begin;
create extension if not exists pgtap with schema extensions;

select plan(29);

-- Ana creates the space, Bia joins and later leaves, Cid has his own couple.
insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-00000000000a', 'authenticated', 'authenticated', 'ana@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-00000000000b', 'authenticated', 'authenticated', 'bia@example.com'),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-00000000000c', 'authenticated', 'authenticated', 'cid@example.com');

create temporary table vals (k text primary key, v text);
grant select, insert, update on vals to authenticated;
grant select on vals to service_role;

create function pg_temp.sign_in(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.sign_in(text) to authenticated;
create function pg_temp.val(key text) returns text language sql as $$ select v from vals where k = key $$;
grant execute on function pg_temp.val(text) to authenticated, service_role;

set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');
insert into vals values ('couple', public.create_couple('Ana & Bia', '2023-02-14')::text);

-- Member writes and rules -------------------------------------------------------------------

select lives_ok(
  $$ insert into public.milestones (couple_id, kind, happened_on, note)
     values (pg_temp.val('couple')::uuid, 'first_kiss', '2021-03-12', '  At the bus stop  ') $$,
  'a member adds a listed milestone with a note'
);
select results_eq(
  $$ select kind, title, happened_on, note, created_by from public.milestones $$,
  $$ values ('first_kiss'::text, null::text, '2021-03-12'::date, 'At the bus stop'::text,
             'a0000000-0000-0000-0000-00000000000a'::uuid) $$,
  'the note is trimmed and created_by is the caller'
);
select throws_ok(
  $$ insert into public.milestones (couple_id, kind, happened_on)
     values (pg_temp.val('couple')::uuid, 'first_kiss', '2021-04-01') $$,
  '23505', null, 'a second milestone of a listed kind is refused'
);
select lives_ok(
  $$ insert into public.milestones (couple_id, kind, title, happened_on, note)
     values (pg_temp.val('couple')::uuid, 'custom', 'Adopted Luna', '2023-08-20', '   '),
            (pg_temp.val('couple')::uuid, 'custom', 'Adopted Sol', '2024-01-05', null) $$,
  'several custom milestones are allowed'
);
select is(
  (select count(*)::int from public.milestones where note is null), 2,
  'a blank note is stored as none'
);
select throws_ok(
  $$ insert into public.milestones (couple_id, kind, happened_on)
     values (pg_temp.val('couple')::uuid, 'custom', '2022-01-01') $$,
  'P0001', 'invalid_name', 'a custom milestone needs a name'
);
select throws_ok(
  $$ insert into public.milestones (couple_id, kind, title, happened_on)
     values (pg_temp.val('couple')::uuid, 'custom', repeat('a', 61), '2022-01-01') $$,
  'P0001', 'invalid_name', 'a name longer than 60 characters is refused'
);
select throws_ok(
  $$ insert into public.milestones (couple_id, kind, happened_on, note)
     values (pg_temp.val('couple')::uuid, 'first_trip', '2022-01-01', repeat('a', 281)) $$,
  'P0001', 'invalid_note', 'a note longer than 280 characters is refused'
);
select throws_ok(
  $$ insert into public.milestones (couple_id, kind, happened_on)
     values (pg_temp.val('couple')::uuid, 'first_trip', current_date + 5) $$,
  'P0001', 'future_date', 'a future date is refused'
);
select throws_ok(
  $$ update public.milestones set couple_id = gen_random_uuid() $$,
  '42501', null, 'a milestone cannot move to another couple'
);
select throws_ok(
  $$ update public.milestones set created_by = 'c0000000-0000-0000-0000-00000000000c' $$,
  '42501', null, 'created_by cannot be written'
);

-- The partner -------------------------------------------------------------------------------

insert into vals select 'code', code from public.create_invite(pg_temp.val('couple')::uuid);
select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select public.accept_invite(pg_temp.val('code'));

select lives_ok(
  $$ update public.milestones set happened_on = '2021-03-13' where kind = 'first_kiss' $$,
  'the partner edits a milestone'
);
select lives_ok(
  $$ delete from public.milestones where title = 'Adopted Sol' $$,
  'the partner deletes a milestone'
);
select results_eq(
  $$ select coalesce(title, kind), happened_on from public.milestones order by happened_on $$,
  $$ values ('first_kiss'::text, '2021-03-13'::date), ('Adopted Luna', '2023-08-20') $$,
  'the partner reads the milestones with the changes'
);

-- An outsider with his own couple -----------------------------------------------------------

select pg_temp.sign_in('c0000000-0000-0000-0000-00000000000c');
select public.create_couple('Cid & Dora', '2022-01-01');

select is_empty($$ select 1 from public.milestones $$, 'a member of another couple reads none of them');
select throws_ok(
  $$ insert into public.milestones (couple_id, kind, happened_on)
     values (pg_temp.val('couple')::uuid, 'wedding', '2025-01-01') $$,
  '42501', null, 'a non-member cannot add a milestone to the couple'
);
select lives_ok(
  $$ update public.milestones set note = 'Hacked' where couple_id = pg_temp.val('couple')::uuid $$,
  'a non-member update runs but reaches no row'
);
select lives_ok(
  $$ delete from public.milestones where couple_id = pg_temp.val('couple')::uuid $$,
  'a non-member delete runs but reaches no row'
);

-- The partner leaves: a former partner ------------------------------------------------------

select pg_temp.sign_in('b0000000-0000-0000-0000-00000000000b');
select public.leave_couple(pg_temp.val('couple')::uuid);

select is_empty($$ select 1 from public.milestones $$, 'a former partner reads no milestone');
select throws_ok(
  $$ insert into public.milestones (couple_id, kind, happened_on)
     values (pg_temp.val('couple')::uuid, 'wedding', '2025-01-01') $$,
  '42501', null, 'a former partner cannot add a milestone'
);
select lives_ok(
  $$ update public.milestones set note = 'Hacked' where couple_id = pg_temp.val('couple')::uuid $$,
  'a former partner update runs but reaches no row'
);

-- Signed out --------------------------------------------------------------------------------

reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);

select throws_ok($$ select 1 from public.milestones $$, '42501', null, 'a signed-out caller cannot read milestones');
select throws_ok(
  $$ insert into public.milestones (couple_id, kind, happened_on)
     values (pg_temp.val('couple')::uuid, 'wedding', '2025-01-01') $$,
  '42501', null, 'a signed-out caller cannot add a milestone'
);
select throws_ok($$ delete from public.milestones $$, '42501', null, 'a signed-out caller cannot delete milestones');

-- Nothing changed for Ana -------------------------------------------------------------------

reset role;
set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-00000000000a');

select results_eq(
  $$ select coalesce(title, kind), note from public.milestones order by happened_on $$,
  $$ values ('first_kiss'::text, 'At the bus stop'::text), ('Adopted Luna', null) $$,
  'outsiders, the former partner and signed-out callers changed nothing'
);

-- Deleted with the space --------------------------------------------------------------------

select public.leave_couple(pg_temp.val('couple')::uuid);
select is_empty(
  $$ select id from public.milestones where couple_id = pg_temp.val('couple')::uuid $$,
  'the milestones of a deleted space are hidden'
);
reset role;
select isnt_empty(
  $$ select id from public.milestones where couple_id = pg_temp.val('couple')::uuid $$,
  'they are kept while the space can be restored'
);

-- After 24 hours the purge removes them (set back in time here).
update public.couples set deleted_at = now() - interval '25 hours'
  where id = pg_temp.val('couple')::uuid;
set local role service_role;
select public.purge_couple(pg_temp.val('couple')::uuid);
reset role;

select is(
  (select count(*)::int from public.milestones where couple_id = pg_temp.val('couple')::uuid), 0,
  'the milestones are deleted with the space'
);
select is(
  (select count(*)::int from public.couples where id = pg_temp.val('couple')::uuid), 0,
  'the space itself is gone'
);

select * from finish();
rollback;
