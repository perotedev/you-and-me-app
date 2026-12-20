# Tasks

## 1. Shared

- [x] 1.1 `formatBytes` with GB and TB (binary, one decimal under 10), with unit tests in en and pt-BR.
- [x] 1.2 `driveQuotaResponseSchema` and `quota` in `driveConnectRequestSchema`, in `packages/shared/src/drive/schemas.ts` (`connected: false`, or `connected: true` with `limit` bytes or null and `usage` bytes), copied with `pnpm functions:shared`; tests for both shapes and for negative or non-integer numbers.

## 2. Server

- [x] 2.1 `driveQuota(token)` in `_shared/drive.ts` (`about?fields=storageQuota(limit,usage)`, strings parsed, missing limit as null) and the `quota` action in `drive-connect` (`{ connected: false }` without a Drive and no Google call; `drive_unavailable` when access is gone; `generic` on other failures).
- [x] 2.2 Verify locally with `functions serve`: no Drive answers `{ connected: false }`; Cid gets only his own couple's answer; a signed-out call is refused; a test connection with no token answers `drive_unavailable` and ends up disconnected.

## 3. Web

- [x] 3.1 `fetchDriveQuota()` in `media/drive.ts` with unit tests (answer parsed, `drive_unavailable` as a `StorageError`); `useStorage` reads it only with a Drive connected and reads the status again after `drive_unavailable`.
- [x] 3.2 The Drive sentence, bar and shared-account note in the storage section, with a skeleton; new keys in en, pt-BR and es. Verify in the browser with the quota answer stubbed in the page: with a limit (bar and sentence for Ana, partner's name for Bia), without a limit (no bar), and a failed read (no Drive bar, rest unchanged).

## 4. Checks and release

- [x] 4.1 Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm --filter web build` and `node scripts/check-secrets.mjs --all`, and confirm they pass.
- [ ] 4.2 With the user's approval: deploy `drive-connect` to the cloud, then commit and push and verify the Cloudflare Pages deploy. The user checks the real figure with their connected Drive.
