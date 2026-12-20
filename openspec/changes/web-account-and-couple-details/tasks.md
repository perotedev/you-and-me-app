# Tasks

## 1. Actions and texts

- [x] 1.1 `updateCouple` in `couple/actions.ts` and `auth/deleteAccount.ts` (`deleteAccount`, `leaveDeletedAccount`), with unit tests on a mocked client: the RPC and function arguments, `deleted: true` as success, an error or other answer as failure, error mapping.
- [x] 1.2 Texts in en, pt-BR and es: `web.settings.space.title`, the renamed `web.settings.inApp` title and items. Catalog tests pass.

## 2. Screens

- [x] 2.1 "Our space" section second in Settings (after the profile): name and "Together since", Save enabled only on change, field errors, refresh after saving. Verify in the browser: an empty name and a future date show errors and save nothing; a new date moves the Home counter when it counts from "Together since"; the partner account sees the new name and date.
- [x] 2.2 `ConfirmDialog` with optional content and `confirmDisabled`; "Delete account" in the Account section with the dialog (partner or alone text, typed word). Verify in the browser with local test accounts: a wrong word keeps confirm disabled; with a partner, the account is deleted, this device shows sign-in with the notice, and the partner keeps the space; alone, the space is deleted too; Esc and Cancel close without deleting.
- [x] 2.3 Sign-in "account deleted" notice from `?deleted=1`, removed from the URL after showing.

## 3. Checks and release

- [x] 3.1 Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm --filter web build` and `node scripts/check-secrets.mjs --all`, and confirm they pass.
- [x] 3.2 Update the `web-photos` change's Settings delta to include this change's text.
- [ ] 3.3 With the user's approval, commit and push, and verify the Cloudflare Pages deploy (no backend change to deploy).
