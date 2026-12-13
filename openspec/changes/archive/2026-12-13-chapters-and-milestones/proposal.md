# Proposal: chapters-and-milestones

## Why

A couple's story has a shape before it has photos: they dated, moved in, got engaged,
married, and along the way had firsts they remember by date. The couple space from
`couple-space-and-invite` holds only a name and a start date, so there is nowhere to keep
that shape. Moments and media (change 5) need it too: each moment will sit inside the
chapter its date falls in, so chapters must exist first.

Roadmap: change 4 of 14, the first after the Foundation phase (changes 1–3); depends on
`couple-space-and-invite`.

## What Changes

- **Chapters**: the phases of the relationship as one timeline. Each chapter has a type
  from a translated list (dating, living together, engaged, married) or a custom name, and
  a start date. Chapters never overlap: a chapter lasts until the next one starts, and the
  latest one is the current chapter. Either member can add, edit and delete chapters.
- **Milestones**: single dated events (first date, first kiss, first trip, moved in,
  proposal, wedding, or a custom name) with an optional short note. A milestone belongs to
  the couple and appears in whichever chapter covers its date, so changing a chapter's
  dates regroups milestones without editing them. Milestones dated before the first
  chapter appear before it. Each suggested type can be used once per couple; custom
  milestones as often as wanted.
- **First chapter**: creating a space starts a "Dating" chapter on the couple's start
  date; spaces created before this change get the same chapter when it is deployed.
- **Our story screen**: a timeline of chapters with their milestones, with screens to add,
  edit and delete both. Home shows the current chapter and opens the story.
- Dates follow the couple rules: none in the future.
- **Not a breaking change**: existing couples keep working; they gain a first chapter.

Out of scope:
- Moments, photos and videos in chapters, and covers for chapters (change 5 and later).
- Reminders, anniversaries and celebrations of milestones (change 12).
- Planned future events (a wedding date ahead): only past and present dates for now.
- Overlapping or parallel chapters, and an explicit end date (the next chapter ends one).
- AI-suggested chapters or milestones (changes 8–9).
- Editing the couple's start date does not move the first chapter; each is edited on its
  own.

## Capabilities

### New Capabilities

- `couple-chapters`: the couple's sequential chapters: types, custom names, start dates,
  the derived end and current chapter, the default first chapter, who can read and change
  them.
- `couple-milestones`: dated milestones of the couple: suggested and custom types, the
  once-per-type rule, notes, grouping into chapters by date, who can read and change them.

### Modified Capabilities

- `couple-space`: "Onboarding into a couple" now starts the first chapter when a space is
  created; "Partner and home summary" adds the current chapter and the way into the story.

## Impact

- **Database:** new tables `chapters` and `milestones`, both with `couple_id`, deleted with
  the couple; `create_couple` also inserts the first chapter; a backfill for existing
  couples; regenerated types.
- **RLS:** both tables readable and writable only by members of their couple; members
  write directly through policies and column grants (no new functions needed), with
  triggers for date and name rules; `anon` has no access. Tested with pgTAP, including
  outsiders, a former partner and a signed-out caller.
- **Shared:** Zod schemas, the type lists, timeline helpers (derived ends, current
  chapter, grouping by date) with Vitest tests, error keys, `story` catalog groups in en,
  pt-BR and es.
- **App:** story screen, chapter and milestone forms, home summary; reuses the date field
  from change 3. No new dependency.
- **Cost:** a few dozen rows per couple; no storage, bandwidth or AI cost.
- **Privacy:** chapters and milestones are visible only to the two members; a partner who
  leaves loses access at once, and they are deleted with the space.
