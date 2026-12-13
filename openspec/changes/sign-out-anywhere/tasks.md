# Tasks

## 1. Sign out from any screen

- [x] 1.1 Move sign-out into `apps/app/src/auth/signOut.ts` (`scope: 'local'`, then replace to `/sign-in`) and use it in Settings; verify that `pnpm --filter app typecheck` passes
- [x] 1.2 Add the translation keys for the confirmation (title, body, confirm, cancel) to en, pt-BR and es; verify that the catalog parity test passes
- [x] 1.3 Add `AccountBar` (design, decisions 1–2) rendered by the root layout while signed in and hidden on Settings, with the confirmation; verify on web that it shows on the name step, onboarding, an invite link, home, the story and its forms, and not when signed out
- [x] 1.4 Give Settings' sign-out the same confirmation (decision 4); verify on web: confirm signs out to the sign-in screen, cancel keeps the screen and what was typed, a half-filled chapter form is not saved after signing out

## 2. Settings order

- [x] 2.1 Move the invite panel out of `CoupleSettings` and render Settings as couple, invite, language, account (decision 5); verify on web with a member with a partner, a member waiting for the partner, a person in onboarding and a signed-out person, in en, pt-BR and es

## 3. Dialogs (user's review)

- [x] 3.1 Add a shared `Dialog` on React Native's `Modal` and show the sign-out confirmation in it, from the bar and from Settings (design, decision 2); verify on web: opens over the screen, cancel and backdrop keep what was typed, confirm signs out
- [x] 3.2 Open "Edit" of the couple in the `Dialog` with `CoupleDetailsForm` (decision 6); verify on web: save updates the details and closes, cancel discards, validation errors show inside the dialog

## 4. Devices

- [x] 4.1 With the user, on the phone and on web against the cloud: sign out from several screens, cancel once, check the bar respects the top safe area; verify that `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm format:check` pass
