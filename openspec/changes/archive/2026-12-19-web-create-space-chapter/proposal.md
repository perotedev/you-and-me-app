# Proposal

## Why

When the user created a space on the web, the app made a "dating" chapter dated on the day
of creation without asking. "Together since" defaulted to today, so the date went unnoticed
(pressing Enter in the name field creates the space at once), and the stage defaulted to
"dating", so the server always made a first chapter. The user decided that a chapter is
never created unless the person asks for it, that the Home's "together" counter uses the
space's "Together since" date by default, and that Settings lets the couple count from a
chapter instead.

Roadmap: a fix to the web migration's first access (step 4 brought forward), done before
resuming `web-photos`.

## What Changes

- **"Together since" is required and starts empty** on "Create our space", so the person
  always picks the date. Submitting without it (for example, Enter in the name field) shows
  an error and creates nothing.
- **The stage question is tied to the date:** below "Together since", the person says
  whether that date also starts a stage: "No" (chosen by default) or one of the couple
  stages. A first chapter is created only when they choose a stage, with that kind on that
  date.
- **`create_couple` creates a chapter only when it gets a stage.** Without a stage (or with
  null), it creates the space and no chapter. An unknown stage or "custom" is still refused.
- **The Home counter counts from "Together since" by default** (the space's start date)
  instead of the first chapter, so a space without chapters has a counter too. The "add
  your first chapter" note in the hero goes away. For an existing couple whose start date
  differs from their first chapter, the number on the Home changes.
- **Counter start in Settings** (asked by the user): a "Home counter" section lets a member
  choose what the counter counts from: "Together since" or one of the couple's chapters,
  picked from a list. The choice belongs to the space, so both members see the same
  counter. If the chosen chapter is deleted, the counter goes back to "Together since"; if
  its date changes, the counter follows it.

Out of scope: editing "Together since" after creation (the couple settings of step 4), and
any change to existing chapters or to celebrations.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-first-access`: creating a space asks a required "Together since" and an optional
  stage for that date.
- `couple-chapters`: the first chapter is created only when the person chooses a stage.
- `web-preview`: the Home counter counts from the space's start date or from a chapter
  chosen in Settings, also without chapters; a new Settings section for that choice.

## Impact

- `supabase/migrations`: a migration replacing `create_couple` (stage optional), with the
  pgTAP tests updated in `supabase/tests/chapter_stages.test.sql`; a second migration adds
  `couples.counter_chapter_id` and the `set_counter_start` function, with a new pgTAP
  test. Database types are regenerated.
- `packages/shared/src/couple/schemas.ts`: `createCoupleSchema` with an optional stage and a
  required date; new error key `couple.errors.dateRequired` and new labels in en, pt-BR
  and es.
- `apps/web`: the Create page, `createCouple`, the Home hero, `AuthProvider` (reads the
  counter choice) and a Settings section.
- `apps/app` (Expo, retired): keeps sending a stage, so it still works.
- RLS: no new policy. `couples` stays read-only for members (select by membership); the
  new column is written only through `set_counter_start`, which checks membership and that
  the chapter belongs to the couple. Cost: none. Privacy: no new personal data.
