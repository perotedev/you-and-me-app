# Tasks

## 1. Data and routing

- [x] 1.1 `AuthProvider`: couple with `startedOn`, `partnerJoinedAt`, `hasFormerPartner` and the pending invite (no code); `couple/actions.ts` copied from the app with the web link base; `couple/pendingCode.ts` in `localStorage`, cleared on sign-out. Unit-test the pending code and the error mapping of `acceptInvite` and `sendInviteEmail` with a mocked client.
- [x] 1.2 Gates in `App.tsx`: first-access → onboarding routes → app; `/invite/:code` in every state; remove `web.notInCouple`. Verify in the browser with a new local account (no name), one with a name and no couple, and Bia.

## 2. Screens

- [x] 2.1 First-access step (name pre-filled, style required, palette applies at once), with hearts, language and sign-out. Verify the empty name, the missing style and a successful save.
- [x] 2.2 Onboarding, Create (name, date, stage) and Join (code) pages; restore card. Verify creating a space with the "engaged" stage, an invalid code, joining with a valid code from a second local account, and restoring a space deleted in the last 24 hours.
- [x] 2.3 Invite link: verify signed out → sign-in → first access → "Join" pre-filled, and that a member opening a link lands on their Home.
- [x] 2.4 Change the space name placeholder (`namePlaceholder`) to "Romeu & Julieta" in pt-BR, "Romeo & Juliet" in en and "Romeo & Julieta" in es. Verify it on "Create" in pt-BR.

## 3. Invite panel

- [x] 3.1 `InvitePanel` on the Home and Settings while alone: create (code, link, expiry once), share or copy, e-mail (local dry run), pending invite after reload, replace, cancel, the former-partner note. Verify each in the browser and that it disappears once the partner joins.

## 4. Access checks

- [x] 4.1 Verify locally that a third person cannot join a full couple, and that a member of another couple gets an error from `create_invite` for this couple.

## 5. Checks and release

- [x] 5.1 Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm --filter web build` and `node scripts/check-secrets.mjs --all`, and confirm they pass.
- [x] 5.2 Ask the user to add the web app's address to the cloud secret `INVITE_LINK_ORIGINS`; with their approval, commit and push (together with `web-brand-refresh`, the archived changes and the `web-photos` plan) and verify the Cloudflare Pages deploy.

## Workflow follow-up

- Then resume `web-photos` (task 1.1 code written; browser check open).
