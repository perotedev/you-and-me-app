# Proposal

## Why

As the couple's story grows, finding a moment means scrolling the whole timeline. Roadmap
change 10 adds search: typed text and simple filters over the couple's moments and
milestones. It uses the database's own full-text search, with each moment's language and
tolerance for typos and accents. There is no AI.

## What Changes

- A search field at the top of the Story tab. While text or a filter is active, the
  timeline is replaced by a list of results. Clearing everything brings the timeline back.
- Text matches every text field:
  - for a moment: its title, place and description;
  - for a milestone: its name and note, including the translated name of a listed kind
    ("Wedding", "Casamento", "Boda") in the language of the person searching.
- Matching ignores case and accents. It understands word forms in the moment's language
  ("viagens" finds "viagem") and tolerates small typos ("casamneto" finds "casamento").
- Filters, which can be combined with each other and with the text:
  - **Period:** from and/or to a date.
  - **Chapter:** only the entries dated within that chapter.
  - **Type:** moments only or milestones only.
  - **With photos:** only entries that have at least one photo.
- Results look like the timeline's rows: cover, name, date, photo count. Opening one goes
  to the moment or milestone. With text, the best matches come first; with filters only,
  the newest come first. At most 100 results are shown, with a hint to narrow the search.
- Phase: roadmap change 10, before 12 on-this-day-and-celebrations. The AI changes (8, 11,
  13, 14) run after 12.
- Out of scope:
  - semantic search, embeddings and chat (change 11);
  - searching photos by their content;
  - tags, people and mood (there are no such fields yet);
  - saving searches.

## Capabilities

### New Capabilities

- `story-search`: searching the couple's moments and milestones by text and filters from
  the Story tab.

### Modified Capabilities

None. The timeline itself does not change when no search is active.

## Impact

- Database: one migration, idempotent, with a pgTAP test. It:
  - enables the `unaccent` and `pg_trgm` extensions;
  - adds stored generated search columns and indexes to `moments` and `milestones`;
  - adds a `search_story` function that runs as the caller.
- RLS: unchanged. The function is `security invoker`, so the existing policies by
  `couple_id` decide what each person can see. `anon` cannot execute it.
- App:
  - a search bar and a filter panel on the Story tab;
  - a results list that reuses the timeline's rows;
  - translation keys in en, pt-BR and es;
  - regenerated database types.
- Cost:
  - one small query per search, sent after the person stops typing;
  - the generated columns and indexes add a few kilobytes per hundred entries, well
    within the 500 MB database limit;
  - no AI calls.
- Privacy: unchanged. Search runs in the couple's own database and nothing leaves Supabase.
- The migration must reach the cloud with the app (per-action approval).
