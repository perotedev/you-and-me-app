# Tasks

## 1. Database

- [x] 1.1 Update `supabase/tests/chapter_stages.test.sql` first: no stage and a null stage create the space with no chapter; a chosen stage still creates one chapter on the start date; "custom" and unknown stages are still refused; anon cannot execute; a signed-out call is refused. Run `pnpm supabase test db` and see the new checks fail.
- [x] 1.2 Migration 1: drop and recreate `create_couple(name, started_on, stage default null)` with its grants, idempotent. Apply it locally and run `pnpm supabase test db` until every test passes.
- [x] 1.3 Write `supabase/tests/counter_start.test.sql` first: a member sets and clears the counter chapter; a non-member gets `not_member`; another couple's chapter gets `invalid_chapter`; deleting the chapter nulls the column; anon cannot execute; a member cannot `update` `couples` directly. See it fail.
- [x] 1.4 Migration 2: `couples.counter_chapter_id` (nullable, foreign key to `chapters` with `on delete set null`) and `set_counter_start`, idempotent, with grants. Apply it locally and run `pnpm supabase test db` until every test passes.
- [x] 1.5 Run `pnpm db:types` and keep the regenerated database types.

## 2. Shared schema and texts

- [x] 2.1 `createCoupleSchema`: optional stage without default; required `startedOn` with `couple.errors.dateRequired`. Unit tests for an empty date, no stage, a stage and "custom". Add `couple.errors.dateRequired`, the stage question and "No" labels, and the "Home counter" section texts in en, pt-BR and es; remove `web.hero.noChapters`.

## 3. Web

- [x] 3.1 Create page: empty required date, "Does this date also start a stage?" with "No" chosen first, `createCouple` sending the stage only when chosen. Verify in the browser: Enter in the name field with no date shows the date error and creates nothing; creating with "No" gives a Story with no chapters; creating with "engaged" gives an "engaged" chapter on the chosen date.
- [x] 3.2 `AuthProvider` reads `counter_chapter_id`; the Home hero counts from that chapter's start, else from `couple.startedOn`. Unit-test the choice of start date (no choice, a chosen chapter, a chosen chapter that is gone). Verify a space with no chapters shows the counter from its start date.
- [x] 3.3 Settings "Home counter" section: "Together since" and the chapters, saving through `set_counter_start`. Verify in the browser with two local accounts of one couple: choosing a chapter changes both Homes; going back to "Together since" works; deleting the chosen chapter falls back to "Together since".

## 4. Checks and release

- [x] 4.1 Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm --filter web build` and `node scripts/check-secrets.mjs --all`, and confirm they pass.
- [x] 4.2 Read (no write) the couple's start date and first chapter date in the cloud and tell the user whether the Home counter will change. With the user's approval, apply both migrations to the cloud, then commit and push and verify the Cloudflare Pages deploy.
