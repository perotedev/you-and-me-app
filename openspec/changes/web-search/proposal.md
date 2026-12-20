# Proposal: web-search

## Why

The web app now covers the Story, photos and storage, but it still has no way to find an
entry: the search and filters exist only in the Expo app, which is being retired. A couple
with a long story has to scroll the whole timeline to find "that beach trip". The server
side is already done (`search_story`, change 10), so the web only needs the screen.

Roadmap: step 3 of the web migration (web-story-editing, web-photos, **search**,
couple/account, celebrations, retire Expo). No AI: semantic search stays in change 11.

## What Changes

- The web Story tab gets a search field and a "Filters" button above the timeline, as in
  the app. While the field has text or a filter is set, the timeline is replaced by the
  results, and the active filters show as chips that can be removed one by one.
- A filters panel with the app's filters: period (from, to, or both), chapter, type
  (moments or milestones) and "with photos". An end date before the start date is
  refused, and the previous results stay.
- The search runs shortly after the member stops typing. It uses the existing
  `search_story` function with the same text matching (case, accents, word forms, small
  typos, translated milestone kind names) and the same 100-result limit.
- Each result looks like a timeline row and opens the entry; going back (browser back
  included) returns to the same search, kept in the browser's history entry for the
  Story tab (not in the address).
- "Nothing found" offers to clear the search; an error says so and keeps the field.

Out of scope:
- Any change to `search_story`, its ranking or the database (no migration).
- Semantic search and chat (change 11), searching photos by content (change 8).
- Search on the Home or the Photos tab.
- Updating the stale "Read-only Story" requirement of `web-preview` (the Story is no
  longer read-only); recorded as a follow-up.

## Capabilities

### New Capabilities
- `web-search`: searching and filtering the couple's story on the web Story tab, with the
  results, the filters panel, and keeping the search when coming back from an entry.

### Modified Capabilities
None. `story-search` already states the text matching, filter rules, limit and access
rules; the web follows it and does not change it.

## Impact

- **Code:** `apps/web` only: a search module (the `search_story` call, debounce, filter
  state), search bar and filters panel components, and the Story page. The row already
  used by the timeline is reused for results. The existing `story.search.*` texts in
  en, pt-BR and es are reused; only web-specific texts are added.
- **Database and RLS:** none. `search_story` runs as the member (security invoker), so
  RLS already limits results to the member's couple; its pgTAP tests stay as they are.
- **Cost:** one small database call per search after typing stops; no storage, bandwidth
  or AI cost beyond the cover thumbnails already loaded for the timeline.
- **Privacy:** the search text and filters stay in the browser's history state, not in
  the address, so they never reach server or hosting logs; they are sent only to
  `search_story`. No new logging.
- **Dependencies:** none.

## Follow-ups

- `web-preview` "Read-only Story" requirement is out of date since web-story-editing;
  replace or remove it in a later change.
