# Tasks: chapters-and-milestones

Prerequisites: `couple-space-and-invite` archived; Docker running for the local stack. No
new dependency.

## 1. Database

- [x] 1.1 Write `supabase/migrations/<timestamp>_chapters_and_milestones.sql` (design, Data Model): both tables, checks, indexes, `revoke all` plus the column grants and policies in the RLS table, the normalizing triggers and `set_updated_at`, all idempotent; verify that `pnpm supabase db reset` applies it and that running the file again only prints notices
- [x] 1.2 Replace `create_couple` to insert the "dating" chapter, and add the one-time backfill block (design, decision 8) to the same migration; verify with `pnpm supabase db reset` and by running the file twice on a database with a couple that deleted its chapters
- [x] 1.3 Write `supabase/tests/chapters.test.sql` (pgTAP): create_couple adds the dating chapter; member adds, edits, renames and deletes chapters; custom without title, title over 60, future date and a second chapter on the same date refused; title trimmed; `created_by` set by the database and `couple_id` not updatable; partner sees changes; non-member, former partner and `anon` cannot read, insert into the couple, update or delete; chapters deleted with the couple; verify that `pnpm supabase test db` passes
- [x] 1.4 Write `supabase/tests/milestones.test.sql` (pgTAP): member adds, edits and deletes; second milestone of a listed type refused, several custom allowed; custom without title, title over 60, note over 280 and future date refused; empty note stored as null; non-member, former partner and `anon` refused for every operation; milestones deleted with the couple; verify that `pnpm supabase test db` passes
- [x] 1.5 Regenerate the types with `pnpm db:types`; verify that both tables appear in `database.types.ts` and that `pnpm typecheck` passes

## 2. Shared logic

- [x] 2.1 Add `CHAPTER_KINDS`, `MILESTONE_KINDS`, `chapterSchema` and `milestoneSchema` (title required for custom, 1–60 trimmed; note up to 280; dates `YYYY-MM-DD` not after today) with i18n keys as messages, with Vitest tests; verify that `pnpm --filter shared test` passes
- [x] 2.2 Add `buildStory(chapters, milestones, today)` (design, decision 5): order, derived ends, current chapter, milestones grouped by chapter and before the first, same-date order, regrouping after a chapter moves, an empty story; with Vitest tests covering the spec scenarios; verify that the tests pass
- [x] 2.3 Add `storyErrorKey(error)` for `invalid_name`, `future_date` and the two unique constraints, with a generic fallback and tests; verify that the tests pass
- [x] 2.4 Add the `story` catalog group (chapter and milestone kind names, screen texts, confirmations, empty states, errors) and the home current-chapter strings to `en.json`, `pt-BR.json` and `es.json`; verify that the catalog parity test passes

## 3. App

- [x] 3.1 Add `useStory()` (design, decision 6): loads the couple's chapters and milestones, exposes `buildStory`'s result and `reload`, reloads on screen focus; verify that `pnpm --filter app typecheck` passes
- [x] 3.2 Build the story screen `(app)/story/index` (timeline of chapters with dates, current chapter marked, milestones inside, the before-the-first-chapter group, empty state, add buttons); verify on web against the local stack with the backfilled and a new couple
- [x] 3.3 Build the chapter form `(app)/story/chapter` (type options, own name, start date, create and edit with `?id=`, delete with confirmation and cancel, error messages); verify on web that the spec's chapter scenarios behave as written, including two chapters on one date and a chapter added in between
- [x] 3.4 Build the milestone form `(app)/story/milestone` (type options without used listed types, own name, date, note, create, edit, delete with confirmation); verify on web the milestone scenarios: used type not offered, several custom, grouping and regrouping after moving a chapter
- [x] 3.5 Show the current chapter on home with its start date and a way into the story, and nothing when there are no chapters; verify on web in en, pt-BR and es

## 4. Cloud and devices

- [x] 4.1 With the user: `pnpm supabase db push --remote`; verify with a read-only query the tables, policies, grants, the replaced `create_couple` and that the existing couple received its "dating" chapter
- [x] 4.2 Walk through the specs on two devices against the cloud (phone and web): story with the backfilled chapter, add chapters and milestones on one device and see them on the other, rename and move a chapter, delete with confirmation, date picker on the phone; verify that `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm supabase test db` pass

## Workflow follow-up

- Archive the change after review; `couple-chapters` and `couple-milestones` become main
  specs and `couple-space` gets the updated onboarding and home summary.
