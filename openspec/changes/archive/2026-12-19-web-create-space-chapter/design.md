# Design

## Context

- `create_couple(name text, started_on date, stage text default 'dating')`, from migration
  `20261214150000_chapter_stages.sql`, always inserts a chapter of `stage` on
  `started_on`, and refuses a null stage (`invalid_stage`).
- The web Create page (`apps/web/src/onboarding/OnboardingPages.tsx`) starts `startedOn`
  at today and `stage` at `DEFAULT_COUPLE_STAGE` ("dating"). Its name field has
  `autoFocus`, so Enter submits the form straight away with both defaults.
- `createCoupleSchema` in `packages/shared` defaults the stage to "dating". The Expo app's
  form uses the same schema and always sends a stage.
- The Home hero counts from the earliest chapter (`HomePage.tsx`, `Hero`) and shows
  `web.hero.noChapters` with no counter when there are none. `useAuth().couple.startedOn`
  already holds the space's start date.

## Goals / Non-Goals

**Goals:**

- No chapter is ever created unless the person picks a stage.
- The person always chooses "Together since" on purpose.
- The Home counter works with or without chapters, and the couple can count from a chapter.

**Non-Goals:**

- Editing "Together since" later (couple settings, step 4).
- Changing existing chapters, the celebrations or the Expo app's form.

## Decisions

### Database

**Migration 1, `create_couple`.** No table change. It replaces the function:

```sql
drop function if exists public.create_couple(text, date, text);
create function public.create_couple(name text, started_on date, stage text default null)
-- same body, except:
--   stage is null            -> no chapter
--   stage not in the list    -> invalid_stage ("custom" included)
```

`drop ... if exists` plus `create` keeps the migration idempotent and is needed because
PostgreSQL's `create or replace` cannot change a parameter's default in every case; the
`revoke` from `public, anon` and `grant` to `authenticated` are applied again. The
argument types do not change, so `supabase gen types` output stays the same (stage is
already optional there).

Alternative considered: keep the default "dating" in the database and send null from the
web. Rejected: the rule "no chapter unless asked" belongs to the server, so any client
gets it.

**Migration 2, counter start.** Data model change (asked by the user):

| Table | Column | Type | Notes |
| --- | --- | --- | --- |
| `couples` | `counter_chapter_id` | `uuid null` | `references chapters(id) on delete set null`; null means "Together since" |

- Added with `add column if not exists`; the foreign key is added only when missing.
- Index: none. It is read with the couple row, by primary key.
- RLS: unchanged. Members already read `couples` through `couples_select_member`, and
  `authenticated` has no `update` grant on `couples`, so the column cannot be written
  directly.
- New function `set_counter_start(couple_id uuid, chapter_id uuid default null)`,
  `security definer`, `search_path = ''`: raises `not_member` unless the caller is a member;
  raises `invalid_chapter` unless `chapter_id` is null or a chapter of that couple; then
  sets the column. `revoke` from `public, anon`, `grant` to `authenticated`.
- `on delete set null` makes a deleted chapter fall back to "Together since" with no extra
  code. The counter reads the chapter's current `started_on`, so editing the chapter's date
  moves the counter.
- pgTAP (new `supabase/tests/counter_start.test.sql`): a member sets and clears it; a
  non-member gets `not_member`; another couple's chapter gets `invalid_chapter`; deleting
  the chapter nulls it; anon cannot execute; a direct `update` by a member is denied.

Alternative considered: a per-member preference on `profiles`. Rejected: the user wants
one counter for the couple, and the two Homes should match.

### Shared schema

`createCoupleSchema.stage` becomes `z.enum(COUPLE_STAGES).optional()` (no default).
`DEFAULT_COUPLE_STAGE` stays exported because the Expo form still starts at "dating"; the
web no longer uses it. `startedOn` gets a required check first: an empty
string fails with the new key `couple.errors.dateRequired` ("Choose the date you got
together." / "Escolha a data em que vocês ficaram juntos." / "Elige la fecha en que
empezaron a estar juntos."), before the existing valid-date and not-in-the-future checks.

### Create page

- `startedOn` starts as `''`. The `DateField` keeps `max` at today.
- The stage question becomes "Does this date also start a stage?" ("Essa data também é o
  começo de uma fase?" / "¿Esta fecha también es el comienzo de una etapa?") with the
  `KindChips`: "No" first and chosen, then the seven stages. "No" maps to no stage.
- `createCouple(details, stage?)` sends `stage` only when chosen; the RPC gets
  `stage: undefined`, so the default null applies.
- Enter in the name field still submits, but with no date the schema fails and the date
  field shows its error, so nothing is created. No key handling is needed.

### Home counter

`AuthProvider` also selects `counter_chapter_id` into `couple.counterChapterId`. `Hero`
counts from the start of that chapter (found in the loaded chapters) and falls back to
`couple.startedOn` when it is null or not found. The `noChapters` line and its locale key
are removed. The counter for an existing couple changes only if their start date differs
from their first chapter's.

### Settings section

A "Home counter" card in Settings, after the profile and the invite panel (the profile
stays the first section, as the user asked), with the same radio rows as
the language section: "Together since" with its date, then each chapter newest first, with
its name (custom name, else the kind's label) and start date. Choosing a row calls
`set_counter_start` and refreshes the couple; while saving, the rows are disabled; an error
shows the generic message and keeps the previous choice. With no chapters, only "Together
since" shows. Texts go through `t()` in en, pt-BR and es.

## Risks / Trade-offs

- **The couple's number may change:** if their space's start date is not the date they
  count from, the Home shows a different count, and the web cannot edit that date until
  step 4. Mitigation: check the couple's two dates in the cloud before release and tell
  the user; the Expo app is no longer used, so a fix would be a one-off update the user
  approves.
- **Either member decides:** either member can change the counter for both.
  That matches how the rest of the space works (both members edit everything).
- **Clients sending no stage now get no chapter:** the Expo app always sends one, so no
  current client changes behavior by accident.
