# Tasks

## 1. Database

- [x] 1.1 Migration `chapter_stages`: chapter kind check with friendship, parents and golden_years; `create_couple(name, started_on, stage default 'dating')` replacing the two-argument function, refusing custom and unknown stages with `invalid_stage`, same grants (decision 5); verify it applies twice locally without errors
- [x] 1.2 pgTAP tests for the new kinds, the stage, `invalid_stage`, no execute for anon, and a non-member refused when adding a `golden_years` chapter to another couple; verify `pnpm supabase test db` passes
- [x] 1.3 Regenerate database types with `pnpm db:types`; verify typecheck

## 2. Shared

- [x] 2.1 `CHAPTER_KINDS` in story order with the new kinds, `createCoupleSchema` with `stage`, the `invalid_stage` error key (decision 5); verify with schema tests
- [x] 2.2 `buildStory` takes an optional `moments` list and gives every group `entries` (newest first, milestones before moments on the same date, newest created first within a kind), keeping `milestones`, `before` and `current` as they are (decision 1); verify with new cases in `timeline.test.ts`: a moment in its chapter, a period across chapters placed by its start date, before the first chapter, no chapters, same-date order, and a chapter move regrouping moments
- [x] 2.3 Translation keys: the three chapter names, `story.emptyChapter`, the two "add here" labels, `onboarding.create.stageLabel`, in en, pt-BR and es; verify the catalog parity test passes

## 3. App

- [x] 3.1 Stage picker on the create-space form only, `createCouple` sending `stage` (decision 5); verify on web that a new space with "married" starts with a married chapter, and that editing the couple shows no picker
- [x] 3.2 `useStory` loads the moments with chapters and milestones and passes them to `buildStory`, keeping what is on screen after a network error (decision 2); verify typecheck and that Home still shows the current chapter
- [x] 3.3 Story tab as the timeline: chapters newest first with the line and markers, moment and milestone rows, covers through `usePhotoUrls` with the skeleton, the "before" group last, the empty chapter text (decision 3); verify on web with chapters, milestones and moments in several chapters, including a period across chapters and an entry before the first chapter
- [x] 3.4 "Add milestone" and "Add moment" in each chapter, with the forms reading the optional `date` parameter (decision 4); verify on web by adding a friendship chapter before the first one, then a moment with photos and a milestone inside it, and that an invalid or future `date` falls back to today
- [x] 3.5 Opening entries: a moment opens `/moments/[id]` and "Back" returns to the Story tab, a milestone or chapter opens its form; verify on web, and that a moment edited to another date moves to its new chapter when coming back

## 4. Checks, cloud and devices

- [x] 4.1 Verify `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check` and `pnpm supabase test db` pass, and that a person of another couple, a former partner and a signed-out person see none of the couple's entries (checked on web with the local test accounts)
- [x] 4.2 With the user's approval, push the migration to the cloud (`pnpm supabase db push --remote`) and check with read-only queries the new check, the function signature and its grants
- [x] 4.3 Walk through on a phone in Expo Go: creating a space with a stage, the Story tab (scrolling, skeletons on a slow connection), adding entries inside a chapter, opening a moment and a milestone and coming back
