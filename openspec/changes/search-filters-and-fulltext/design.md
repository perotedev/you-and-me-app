# Design

## Context

The Story tab (`apps/app/src/app/(app)/(tabs)/story.tsx`) gets its data from `useStory`. That
hook loads every chapter, milestone and moment of the couple, with their photos, and builds
the timeline with `buildStory` from `packages/shared`.

- `moments` has `title`, `place`, `description` and `language` (en | pt-BR | es). The
  `language` column was created for this change.
- `milestones` has `kind`, an optional `title` (required for `custom`) and `note`. A
  listed kind with no title shows a translated name (`story.milestoneKinds.*`).
- No search columns, `unaccent` or `pg_trgm` exist yet.

The architecture in `openspec/config.yaml` decides the approach:
- full-text with each moment's language config, always with `unaccent`;
- `pg_trgm` for typos;
- queries parsed with each row's config;
- RLS on every read.

Embeddings and RRF come with change 11.

## Goals / Non-Goals

**Goals:**
- One SQL function that filters, matches text and ranks; it runs as the caller.
- A search bar and filters on the Story tab, whose results reuse the timeline rows.

**Non-Goals:**
- Embeddings, RRF fusion with vectors, chat.
- Searching photos.
- Server-side pagination beyond a cap of 100 results.

## Decisions

### 1. Extensions and immutable helpers

- `create extension if not exists unaccent with schema extensions` and the same for
  `pg_trgm`.
- `public.search_unaccent(text) returns text`:
  - `language sql immutable parallel safe`;
  - body: `select extensions.unaccent('extensions.unaccent'::regdictionary, lower($1))`;
  - it is immutable so generated columns and indexes can use it.
- `public.search_config(text) returns regconfig`:
  - immutable;
  - `pt-BR` gives `portuguese`, `es` gives `spanish`, anything else gives `english`.

### 2. Generated search columns and indexes

`moments` gets:
- `search_text`, generated: `search_unaccent(title || ' ' || coalesce(place, '') || ' ' || coalesce(description, ''))`;
- `search_vector`, generated: `to_tsvector(search_config(language), search_text)`.

`milestones` gets:
- `search_text`: `search_unaccent(coalesce(title, '') || ' ' || coalesce(note, ''))`;
- `search_vector`: `to_tsvector('simple', search_text)`.

Milestones have no language column, so `simple` matches whole words without stemming.
Each table gets a GIN index on `search_vector` and a GIN `gin_trgm_ops` index on
`search_text`.

The columns are `generated always ... stored` and added with `add column if not exists`,
so the migration stays idempotent and existing rows are filled at once.

Alternative considered: computing the text in the function on every call, with no stored
columns. That is simpler, but it scans and re-parses every row. Stored columns cost little
at this data size and are what change 11 builds on.

### 3. `search_story` function

```sql
search_story(
  target_couple uuid,
  query text default null,
  milestone_kinds text[] default '{}',   -- listed kinds whose translated name matches
  from_on date default null,             -- period (overlap)
  to_on date default null,
  chapter_from date default null,        -- chapter (entry date in range)
  chapter_to date default null,
  entry_type text default null,          -- 'moment' | 'milestone' | null
  with_photos boolean default false
) returns table (kind text, id uuid, happened_on date, rank real)
```

- `language sql stable security invoker`, `set search_path = public, extensions`.
- Execute is revoked from `public` and `anon` and granted to `authenticated`.
- It returns at most 101 rows, so the app can tell that there were more than 100.

**Text match.** Let `q = search_unaccent(trim(query))`.

A moment matches when either holds:
- `search_vector @@ websearch_to_tsquery(search_config(language), q)`;
- `extensions.word_similarity(q, search_text) >= 0.45`.

A milestone matches when either holds:
- the same two tests, using the `simple` config;
- `kind = any(milestone_kinds)`.

Rank:
- `ts_rank(search_vector, tsquery) + word_similarity(q, search_text)`;
- `1.0` for a kind match.

The threshold is 0.45 (0.4 let "park" match "São Paulo"). pgTAP checks that "casamneto" finds "casamento"
and that an unrelated word does not match; the threshold is tuned against those
assertions.

**Filters.**
- Period, for moments: `coalesce(ended_on, happened_on) >= from_on` and
  `happened_on <= to_on`. For milestones: `happened_on` within the range. Each bound
  applies only when it is not null.
- Chapter: `happened_on` between `chapter_from` and `chapter_to`. The timeline places a
  moment by its start date, so a moment is in the chapter it shows under.
- Type: `entry_type`.
- Photos: `exists (select 1 from media where moment_id = ... (or milestone_id) and status = 'ready')`.

**Order.**
- With text: `rank desc, happened_on desc, id`.
- Without text: `happened_on desc, id`.

RLS on `moments`, `milestones` and `media` limits every row to members. A
`target_couple` the caller does not belong to returns nothing.

### 4. Translated milestone kinds on the device

Kind names live in the app's translation catalogs, not in the database. The app sends the
kinds whose name in the member's current language matches the query.

A new shared helper, `matchingMilestoneKinds(query, nameOf)`, does this. It uses the same
accent- and case-insensitive containment as `matchesName`, and only for queries of at
least 3 characters. It has unit tests.

### 5. App: search state and results

The search state lives in `story.tsx`:
- `query`;
- `filters` (`{ from, to, chapterId, type, withPhotos }`);
- `results`.

The Story tab stays mounted while a moment is open, so coming back shows the same search.

A new `apps/app/src/story/search.ts`:
- `searchStory(coupleId, params)` calls the RPC;
- a `useStorySearch(query, filters)` hook:
  - debounces typing by 300 ms;
  - ignores responses that arrive out of order;
  - turns a chapter into `chapter_from`/`chapter_to` with the `endsOn` that
    `buildStory` already computes.

Results are `{kind, id}` pairs. They are mapped to the moments and milestones `useStory`
already loaded, so the rows (cover, date, photo count) come from the same data. The row
functions in `story.tsx` move into `apps/app/src/story/EntryRow.tsx` so the timeline and
the results share them. A result whose entry is not loaded yet (for example, just created
by the partner) is skipped until the next focus reload.

### 6. Filters UI

- A search field, a "Filters" button showing the number of active filters, and removable
  chips for the active filters.
- The button opens the shared `Dialog` with:
  - two `DateField`s (from, to), validated with `moments.errors.invalidPeriod`;
  - a chapter list (named with `chapterName`);
  - Type as "All / Moments / Milestones";
  - a "With photos" switch;
  - Apply and Clear.

The empty state and the "more than 100" hint use new `story.search.*` keys in en, pt-BR and
es.

## Data model

| Table | Column | Definition |
|---|---|---|
| `moments` | `search_text` | `text generated always as (search_unaccent(title ‖ place ‖ description)) stored` |
| `moments` | `search_vector` | `tsvector generated always as (to_tsvector(search_config(language), search_text)) stored` |
| `milestones` | `search_text` | `text generated always as (search_unaccent(title ‖ note)) stored` |
| `milestones` | `search_vector` | `tsvector generated always as (to_tsvector('simple', search_text)) stored` |

Indexes:
- `moments_search_vector`, GIN on `search_vector`;
- `moments_search_trgm`, GIN `gin_trgm_ops` on `search_text`;
- `milestones_search_vector` and `milestones_search_trgm`, the same on `milestones`.

Functions:
- `search_unaccent` and `search_config`: immutable, executable by `authenticated`;
- `search_story`: security invoker, `authenticated` only.

RLS policies: unchanged. The new columns are generated, so members cannot write them.
Column grants for insert and update stay as they are.

## Risks / Trade-offs

- **Stemming after unaccent.** Snowball stemmers receive unaccented words. Common forms
  still match ("viagens" and "viagem"), and the typo test covers the gaps.
- **Trigram threshold.** Too low gives noise, too high misses typos. It is a single
  constant, checked by pgTAP.
- **Milestone kind names follow the searcher's language.** A pt-BR member searching
  "wedding" will not find an untitled wedding milestone by kind name. This is acceptable:
  the member searches in the language they see.
- **Results reuse loaded data.** An entry created seconds ago by the partner can be
  missing until the tab reloads on focus, which is the same freshness as the timeline.
