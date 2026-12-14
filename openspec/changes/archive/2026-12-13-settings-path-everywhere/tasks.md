# Tasks

## 1. Layout

- [x] 1.1 Remove `AccountBar` (and its export) and the `bar` variant of `SignOutControl`; the root view in `app/_layout.tsx` applies the top safe-area inset when signed in (design decisions 1 and 4); verify typecheck and lint, and on web that home, story and moments start below the status-bar area with no bar row
- [x] 1.2 Translation keys `settings.open` and `settings.back` in en, pt-BR and es; remove `home.openSettings` (decision 5); verify the catalog parity test passes

## 2. Paths to Settings

- [x] 2.1 `SettingsLink` and the `topAction` slot of `CenteredScreen` (decision 2); the link at the top of the first-access step, onboarding's first screen and home (replacing the bottom link); verify typecheck and lint
- [x] 2.2 Settings without the native header: "Back" at the top (back, or `/` when there is no history) and the title as a heading (decision 3); verify typecheck and lint

## 3. Verification

- [x] 3.1 Verify on web against the local backend, in en, pt-BR and es: from the first-access step, onboarding's first screen (the reported dead end), create and join (via "Back"), home, a moment, a story form and the gallery, reach Settings by following "Back" or "Close" and sign out; "Back" in Settings returns to the screen it came from; reloading Settings and choosing "Back" opens the right home for a member, a person without a couple and a person on the first-access step; cancelling sign-out keeps the person in Settings
- [x] 3.2 With the user on the phone against the cloud: no bar above the screens, content clears the status bar and notch, the onboarding screen has "Settings" and sign-out works from there
- [x] 3.3 Verify that `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check` and `pnpm supabase test db` pass
