# Tasks

## 1. Data

- [x] 1.1 `CoupleDataProvider` with `reload()` and a version counter, used by Home, Story and the gallery; moments also load `description` and `language`; reload on focus or visibility at most every 30 seconds. Verify in the browser that changing an entry in another tab shows after switching back.
- [x] 1.2 `data/write.ts`: save and delete chapters, milestones and moments with the Expo app's calls and `shared` error keys; entry delete calls `media-remove` for its photos first. Ask before adding `vitest` to `apps/web` (already used in the repo) for a `test` script, then unit-test the error mapping and the delete order with a mocked client; verify with `pnpm test`.

## 2. Form building blocks

- [x] 2.1 `components/form`: `TextField`, `TextArea` with counters, `DateField`, `KindChips`, `Switch`, `LanguageSelect` and `ConfirmDialog` (focus trap, Esc cancels). Verify by keyboard and screen-reader labels in the browser.
- [x] 2.2 Add the new `web.*` keys (add menu label if missing, entry screen labels, "no longer exists") in en, pt-BR and es, reusing the app's `story.*`, `milestones.*` and `moments.*` keys; verify `pnpm lint` and the shared catalog tests.

## 3. Screens and navigation

- [x] 3.1 Routes outside the tab layout with a Back icon button: `/story/chapters/new`, `/story/chapters/:id`, `/milestones/new`, `/milestones/:id`, `/milestones/:id/edit`, `/moments/new`, `/moments/:id`, `/moments/:id/edit`; Back goes to history or `/story`. Verify direct loads and Back in the browser.
- [x] 3.2 Chapter form: kind, optional name, start date; create, edit, delete with confirmation; the same-date error. Verify with Bia locally, including the "two chapters on one date" error and a cancelled delete.
- [x] 3.3 Milestone form: available kinds only, optional name, date, note with counter; create, edit, delete (photos removed first). Verify that a used kind is not offered and a 281-character note is refused.
- [x] 3.4 Moment form: title, date or period, place, description, language (default: app language); create opens the moment screen; edit; clearing optional fields. Verify the empty title, the end-before-start error and clearing in the browser.
- [x] 3.5 Moment and milestone screens: details, chapter, thumbnails opening the photo viewer, Edit, Delete with confirmation, "no longer exists" state. Verify a deleted entry's address and another couple's moment address (Cid) show nothing.

## 4. Story tab and links

- [x] 4.1 Add menu on the Story tab (floating "+", Chapter and Milestone, closes on second tap, outside click and Esc, `aria-expanded`), list padding, and each chapter's "Add milestone" and "Add moment" with the chapter's start date. Verify with the keyboard and at phone width.
- [x] 4.2 Story rows, the Home's recent moments and the gallery's photo info open the entry screens; the cover thumbnail still opens the viewer from the entry screen. Verify each path in the browser.

## 5. Checks and release

- [x] 5.1 Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm --filter web build` and `node scripts/check-secrets.mjs --all`, and confirm they pass.
- [x] 5.2 With the user's approval, commit and push; verify the Cloudflare Pages deploy serves the new build, then the couple tries adding, editing and deleting on their phones.

## Workflow follow-up

- Archive `web-pwa-proof-of-concept` before this change.
- Archive this change after the couple's check, then propose change 2 (photos).
