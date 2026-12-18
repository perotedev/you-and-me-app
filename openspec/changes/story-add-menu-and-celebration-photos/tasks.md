# Tasks

## 1. Floating add menu on the Story tab

- [x] 1.1 Add the `expanded` prop to `components/Fab.tsx` (sets `accessibilityState.expanded`); verify Home and Gallery still render their button unchanged on web.
- [x] 1.2 Create `components/FabMenu.tsx`: options above the button, backdrop that closes it, `close` icon while open, Back closes it through `BackHandler`, and choosing an option closes the menu before running it. Verify with `pnpm typecheck` and `pnpm lint`.
- [x] 1.3 Add `story.add`, `story.addMenu.chapter` and `story.addMenu.milestone` in en, pt-BR and es; verify `pnpm lint` (typed keys) passes.
- [x] 1.4 In `story.tsx`, remove the top `actions` row, add `FabMenu` with "Chapter" (`CHAPTER_FORM`) and "Milestone" (`MILESTONE_FORM`), and add `FAB_CLEARANCE` bottom padding. Verify on web: each option opens its form; tapping the button again or outside closes the menu without opening a form; the per-chapter actions still work; the last entry is visible above the button.

## 2. Random photo pick (shared)

- [x] 2.1 Add `celebratedDate` and `nearestPhoto` in `packages/shared/src/celebrations/photos.ts`, exported from the package, with tests: the remembered day per celebration type; the same-day photo wins; otherwise the nearest; a trip covering the day counts as that day; 15 days accepted and 16 refused; the couple's day in any year, across the new year; equally close photos picked the same way all day, in any order. Verify with `pnpm test`.
- [x] 2.2 Run `pnpm functions:shared --check` and confirm the Edge Function copy is unaffected (the new file is not synced, since only the app uses it).

## 3. Photos on celebration rows

- [x] 3.1 In `useCelebrations`, build `dayPhotos` (celebration key → photo) for today's and upcoming celebrations, with every photo dated by its moment or milestone; verify with `pnpm typecheck`.
- [x] 3.2 Change `coverOf` / `coversOf` to fall back to `dayPhotos`, so the Home card and the Celebrations screen request those thumbnails in their existing single request; verify on web that a chapter anniversary with a photo 2 days from its start shows it, that dates with no photo within 15 days keep their icon, and that a moment keeps its own cover.
- [x] 3.3 Make `CelebrationRow` pressable when it shows a photo for a date without its own entry, opening `GALLERY`; a chapter anniversary keeps opening `STORY`. Verify on web: tapping the mesversário opens the Gallery, and a chapter anniversary opens the Story tab.
- [x] 3.4 Verify on web: the same photo shows after a reload on the same day; a couple without photos (the other local test account) keeps the icons and the rows do not open anything; each account sees only its own couple's photos.

## 4. Checks

- [x] 4.1 Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check` and `node scripts/check-secrets.mjs --all`, and confirm they all pass.
- [x] 4.2 On the phone (Expo Go, batched with the other phone tests): the menu opens and closes, Android Back closes it, each option opens its form, and celebration rows show a photo from the remembered day (or icons when none is within 15 days) and open the Gallery.

## Workflow follow-up

- Archive `on-this-day-and-celebrations` before archiving this change.
- Archive this change once the phone check passes.
