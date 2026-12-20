# Tasks

## 1. Reads and actions

- [x] 1.1 `web/src/media/drive.ts`: `fetchDrive`, `fetchUsage`, `startDriveConnection` (blank tab opened during the tap, then sent to Google; closed on failure; same-tab fallback when no tab opens) and `disconnectDrive`; `hasRoomFor` in `upload.ts` uses `fetchDrive` and `fetchUsage`. Unit tests on a mocked client: connected, none and error reads; usage as a number; `already_connected`, `not_connector` and other errors as `StorageError` codes; the blank tab closed when the start fails. Existing `upload.test.ts` still passes.
- [x] 1.2 `useStorage(coupleId)`: reads the Drive status and the usage on open, after an action and when the tab comes back to the front; keeps the last value after a failed read.

## 2. Screen and texts

- [x] 2.1 New keys in en, pt-BR and es: `web.storage.usageLabel`, and `web.settings.inApp.items` without Google Drive. Catalog tests pass.
- [x] 2.2 "Storage" section third in Settings (after "Our space"): destination text, usage sentence and bar with skeletons while loading, "Connect Google Drive" with the notice dialog and the waiting text, "Disconnect Google Drive" for the connector only with its confirmation, errors inside the dialogs. The profile stays first.
- [x] 2.3 Verify locally in the browser as Bia and Ana: app storage with the usage and the bar; "Continue on Google" opens a tab at Google's consent page (not completed locally) and shows the waiting text; with a test connection row for Ana, Ana sees "your Google Drive" and Disconnect, Bia sees "Google Drive of Ana" and neither button; Ana's disconnect (confirmed) brings back the app storage, Esc and Cancel change nothing; a connect while a connection exists shows "already connected"; "Coming soon to the web" no longer lists Google Drive.
- [x] 2.4 Verify locally that Cid (another couple) gets no usage and no Drive status for Ana and Bia's couple, and that his connect or disconnect leaves their storage unchanged.

## 3. Checks and release

- [x] 3.1 Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm --filter web build` and `node scripts/check-secrets.mjs --all`, and confirm they pass.
- [x] 3.2 With the user's approval, commit and push, and verify the Cloudflare Pages deploy (no backend change). Then the user connects their real Google Drive from the web in the cloud, uploads a photo that lands in the "You & Me" folder, opens it, and disconnects; the couple checks the section on their phones.
