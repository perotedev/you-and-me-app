-- Search over a couple's moments and milestones (change search-filters-and-fulltext).
-- Full-text search uses each moment's language (english | portuguese | spanish), always on
-- unaccented lower-case text; pg_trgm tolerates typos. Milestones have no language, so they
-- use the `simple` config. `search_story` runs as the caller, so RLS decides what is seen.
-- Idempotent: safe to run more than once.

create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- Helpers -----------------------------------------------------------------------------------

-- Immutable so it can feed generated columns: the dictionary is named explicitly.
create or replace function public.search_unaccent(value text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select extensions.unaccent('extensions.unaccent'::regdictionary, lower(coalesce(value, '')))
$$;

-- The text search config for a moment's language.
create or replace function public.search_config(language text)
returns regconfig
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case language
    when 'pt-BR' then 'pg_catalog.portuguese'::regconfig
    when 'es' then 'pg_catalog.spanish'::regconfig
    else 'pg_catalog.english'::regconfig
  end
$$;

revoke execute on function public.search_unaccent(text) from public, anon;
revoke execute on function public.search_config(text) from public, anon;
grant execute on function public.search_unaccent(text) to authenticated, service_role;
grant execute on function public.search_config(text) to authenticated, service_role;

-- Generated search columns ------------------------------------------------------------------
-- Generated, so members can never write them; the column grants for insert and update are
-- unchanged. A generated column cannot read another, so the vector repeats the text.

alter table public.moments
  add column if not exists search_text text generated always as (
    public.search_unaccent(title || ' ' || coalesce(place, '') || ' ' || coalesce(description, ''))
  ) stored;
alter table public.moments
  add column if not exists search_vector tsvector generated always as (
    to_tsvector(
      public.search_config(language),
      public.search_unaccent(title || ' ' || coalesce(place, '') || ' ' || coalesce(description, ''))
    )
  ) stored;

alter table public.milestones
  add column if not exists search_text text generated always as (
    public.search_unaccent(coalesce(title, '') || ' ' || coalesce(note, ''))
  ) stored;
alter table public.milestones
  add column if not exists search_vector tsvector generated always as (
    to_tsvector(
      'pg_catalog.simple'::regconfig,
      public.search_unaccent(coalesce(title, '') || ' ' || coalesce(note, ''))
    )
  ) stored;

create index if not exists moments_search_vector on public.moments using gin (search_vector);
create index if not exists moments_search_trgm
  on public.moments using gin (search_text extensions.gin_trgm_ops);
create index if not exists milestones_search_vector on public.milestones using gin (search_vector);
create index if not exists milestones_search_trgm
  on public.milestones using gin (search_text extensions.gin_trgm_ops);

-- Search ------------------------------------------------------------------------------------
-- Text matches through full-text (word forms in the row's config) or trigram word
-- similarity (typos); a milestone also matches when its listed kind is in
-- `milestone_kinds` (the kinds whose translated name the app found in the query).
-- Period: a moment overlaps it, a milestone's date is inside it. Chapter: the entry's date
-- (a moment's start date) is inside it. With text, best matches first; else newest first.
-- At most 101 rows, so the app can tell there were more than 100.

create or replace function public.search_story(
  target_couple uuid,
  query text default null,
  milestone_kinds text[] default '{}',
  from_on date default null,
  to_on date default null,
  chapter_from date default null,
  chapter_to date default null,
  entry_type text default null,
  with_photos boolean default false
)
returns table (kind text, id uuid, happened_on date, rank real)
language sql
stable
security invoker
set search_path = ''
as $$
  with params as (
    select nullif(public.search_unaccent(trim(coalesce(query, ''))), '') as q
  ),
  found as (
    select 'moment'::text as kind, mo.id, mo.happened_on, mo.created_at,
      case
        when p.q is null then 0::real
        else (
          ts_rank(mo.search_vector, websearch_to_tsquery(public.search_config(mo.language), p.q))
          + extensions.word_similarity(p.q, mo.search_text)
        )::real
      end as rank
    from public.moments mo, params p
    where mo.couple_id = target_couple
      and coalesce(entry_type, 'moment') = 'moment'
      and (
        p.q is null
        or mo.search_vector @@ websearch_to_tsquery(public.search_config(mo.language), p.q)
        or extensions.word_similarity(p.q, mo.search_text) >= 0.45
      )
      and (from_on is null or coalesce(mo.ended_on, mo.happened_on) >= from_on)
      and (to_on is null or mo.happened_on <= to_on)
      and (chapter_from is null or mo.happened_on >= chapter_from)
      and (chapter_to is null or mo.happened_on <= chapter_to)
      and (
        not coalesce(with_photos, false)
        or exists (
          select 1 from public.media m where m.moment_id = mo.id and m.status = 'ready'
        )
      )

    union all

    select 'milestone'::text, mi.id, mi.happened_on, mi.created_at,
      case
        when p.q is null then 0::real
        when mi.kind = any (coalesce(milestone_kinds, '{}')) then 1::real
        else (
          ts_rank(mi.search_vector, websearch_to_tsquery('pg_catalog.simple'::regconfig, p.q))
          + extensions.word_similarity(p.q, mi.search_text)
        )::real
      end
    from public.milestones mi, params p
    where mi.couple_id = target_couple
      and coalesce(entry_type, 'milestone') = 'milestone'
      and (
        p.q is null
        or mi.kind = any (coalesce(milestone_kinds, '{}'))
        or mi.search_vector @@ websearch_to_tsquery('pg_catalog.simple'::regconfig, p.q)
        or extensions.word_similarity(p.q, mi.search_text) >= 0.45
      )
      and (from_on is null or mi.happened_on >= from_on)
      and (to_on is null or mi.happened_on <= to_on)
      and (chapter_from is null or mi.happened_on >= chapter_from)
      and (chapter_to is null or mi.happened_on <= chapter_to)
      and (
        not coalesce(with_photos, false)
        or exists (
          select 1 from public.media m where m.milestone_id = mi.id and m.status = 'ready'
        )
      )
  )
  select f.kind, f.id, f.happened_on, f.rank
  from found f
  order by f.rank desc, f.happened_on desc, f.created_at desc, f.id
  limit 101;
$$;

revoke execute on function public.search_story(uuid, text, text[], date, date, date, date, text, boolean)
  from public, anon;
grant execute on function public.search_story(uuid, text, text[], date, date, date, date, text, boolean)
  to authenticated;
