# Design: chapters-and-milestones

## Context

- `couple-space-and-invite` created `couples` (with `started_on`), `couple_members` and
  the helpers `is_couple_member(couple_id)` and `set_updated_at()`. Every couple write goes
  through a security-definer function, because those invariants span several rows and
  tables. Errors are SQLSTATE `P0001` with a fixed code the app maps to a translation key.
- Supabase grants every privilege to `anon` and `authenticated` on new tables, so each
  migration does `revoke all` and grants back what is needed.
- The app keeps session, profile and couple in `AuthProvider` because the route guards
  depend on them. It has `DateField` (native picker and web `<input type=date>`),
  `Field`, `Button`, and `formatDate` with the formatting locale.
- `couple-space-and-invite` treats a date as "not in the future" up to the database's UTC
  date + 1, because the device's today can already be tomorrow in UTC; the app also
  blocks future dates in the device's own time zone.

## Goals / Non-Goals

**Goals:**
- Two member-only tables with rules the database enforces on its own: no two chapters
  starting on one date, each listed milestone type once, names and dates valid.
- One place (shared, tested) that turns rows into the timeline: derived ends, current
  chapter, milestones grouped by date.
- Screens that work the same on phone and web.

**Non-Goals:**
- Realtime sync between the partners (the story reloads when its screen gets focus).
- Ordering by anything other than dates; drag-and-drop.

## Data Model

```sql
create table public.chapters (
  id          uuid primary key default gen_random_uuid(),
  couple_id   uuid not null references public.couples (id) on delete cascade,
  kind        text not null check (kind in ('dating', 'living_together', 'engaged', 'married', 'custom')),
  title       text check (char_length(title) between 1 and 60),  -- own name; required for custom
  started_on  date not null,
  created_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint chapters_custom_has_title check (kind <> 'custom' or title is not null),
  constraint chapters_one_per_start unique (couple_id, started_on)
);

create table public.milestones (
  id           uuid primary key default gen_random_uuid(),
  couple_id    uuid not null references public.couples (id) on delete cascade,
  kind         text not null check (kind in ('first_date', 'first_kiss', 'first_trip',
                                             'moved_in', 'proposal', 'wedding', 'custom')),
  title        text check (char_length(title) between 1 and 60),
  happened_on  date not null,
  note         text check (char_length(note) between 1 and 280),
  created_by   uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint milestones_custom_has_title check (kind <> 'custom' or title is not null)
);

create index milestones_couple_date on public.milestones (couple_id, happened_on);
-- Each listed type once per couple; custom as often as wanted.
create unique index milestones_one_per_kind on public.milestones (couple_id, kind)
  where kind <> 'custom';
```

No end date is stored: a chapter ends the day before the next one starts (decision 2).

**RLS and grants** (both tables; `anon` gets nothing):

| Operation | Grant to `authenticated`                                   | Policy                                  |
| --------- | ---------------------------------------------------------- | --------------------------------------- |
| select    | all columns                                                | `is_couple_member(couple_id)`           |
| insert    | `couple_id, kind, title, started_on` / `… happened_on, note` | with check `is_couple_member(couple_id)` |
| update    | `kind, title, started_on` / `… happened_on, note`          | using and with check `is_couple_member(couple_id)` |
| delete    | yes                                                        | using `is_couple_member(couple_id)`     |

`couple_id`, `created_by` and the timestamps cannot be written by clients: column grants
leave them out of update, and a trigger sets `created_by`.

**Triggers** (before insert or update, both tables): trim `title` and `note` (empty
becomes null), set `created_by = auth.uid()` on insert, raise `invalid_name` when a custom
row has no title or a title over 60 characters, `invalid_note` for a note over 280, and
`future_date` when the date is after the UTC date + 1. Plus
`set_updated_at`.

**`create_couple`** (replaced): after creating the couple and its first member, inserts
`chapters (couple_id, kind, started_on) values (new_id, 'dating', started_on)`.

## Decisions

1. **Direct writes under RLS instead of functions.** Every rule here lives in one row
   (checks, triggers) or one index (unique start, unique kind), so the database enforces
   it under concurrent writes without a function. Members insert, update and delete with
   supabase-js; the pgTAP tests prove outsiders cannot. *Alternative:* security-definer
   functions as in change 3. Rejected: more SQL and wrappers for no invariant they would
   add.

2. **Ends are derived, not stored.** With only start dates, chapters cannot overlap or
   leave gaps, and moving one chapter needs no change to others. The end of a chapter is
   the day before the next start; the current chapter is the latest one whose start is
   not after the device's today. *Alternative:* `ended_on` columns kept in sync by a
   trigger. Rejected: two sources of truth and a trigger that rewrites neighbours.

3. **Kinds are text with a check constraint**, not Postgres enums: adding a kind later is
   a one-line migration, and the app's lists come from `shared`. Names of listed kinds are
   translation keys (`story.chapterKinds.*`, `story.milestoneKinds.*`); `title` overrides
   them, so a couple can rename "Dating" to "Our beginning".

4. **Errors.** Triggers raise `invalid_name`, `invalid_note` and `future_date` (`P0001`). Unique
   violations come back as `23505` with the constraint name: `chapters_one_per_start`
   maps to `date_taken`, `milestones_one_per_kind` to `kind_taken`. A `storyErrorKey`
   in `shared` maps both kinds of error to `story.errors.*` with a generic fallback.
   Row-level-security refusals cannot reach a member's own screens, so they fall back to
   the generic message.

5. **Timeline logic in `shared`.** `buildStory(chapters, milestones, today)` returns the
   chapters in order with their derived end, which one is current, the milestones of
   each, and the milestones before the first chapter. Home and the story screen use it;
   Vitest covers ordering, ends, ties and regrouping. Milestones on the same date keep
   their creation order.

6. **Loading.** A `useStory()` hook loads both tables for the user's couple and reloads
   when its screen gains focus. Unlike the couple, the story stays out of `AuthProvider`:
   no guard depends on it. Home shows the current chapter from the same hook.

7. **Routes** inside `(app)`: `story/index` (timeline), `story/chapter` and
   `story/milestone`, each a form that edits when given `?id=` and creates otherwise,
   with delete and its confirmation inside the edit form (as Settings does for leaving).
   The type is chosen from a list of options; the milestone form offers only the listed
   types the couple has not used yet (plus the milestone's own type when editing).

8. **Backfill once.** The migration creates `chapters` inside a block that runs only when
   the table does not exist yet, and backfills a "dating" chapter for every couple in
   that same block. Running the file again cannot add a chapter for a couple that has
   deleted all of theirs.

9. **The couple's start date and the first chapter stay independent.** Editing one does
   not change the other (proposal, Out of Scope). Keeping them in sync would rewrite a
   chapter the couple may have edited on purpose.

## Risks / Trade-offs

- **Two members edit the same row at once** → last write wins; acceptable for two people
  and visible on the next reload.
- **"Today" differs between device and server by a day** → the same UTC + 1 tolerance as
  couples, with the app blocking future dates in the device's time zone.
- **A milestone type used by mistake blocks the right one** → the member edits or deletes
  the wrong one; the form says the type is taken.
- **Backfill on the cloud** → the user's real couple gains a "dating" chapter on its start
  date, as the spec says; it can be renamed or deleted.

## Migration Plan

1. New migration `<timestamp>_chapters_and_milestones.sql`: tables, indexes, grants,
   policies, triggers, the replaced `create_couple`, the one-time backfill; idempotent.
2. pgTAP tests; `pnpm db:types`.
3. Cloud: the user runs `pnpm supabase db push --remote`; verified with a read-only query.
4. Rollback: drop both tables and restore `create_couple` from
   `20261213190000_couples.sql`. Only chapters and milestones would be lost.
