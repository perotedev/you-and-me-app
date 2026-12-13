-- Guards the project rule: every table in the public schema has row level security enabled.
begin;
create extension if not exists pgtap with schema extensions;

select plan(1);

select is_empty(
  $$
    select format('%I.%I', schemaname, tablename)
    from pg_catalog.pg_tables
    where schemaname = 'public'
      and not rowsecurity
  $$,
  'every table in the public schema has RLS enabled'
);

select * from finish();
rollback;
