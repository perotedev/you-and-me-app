# Design

## Context

- `apps/app/src/app/_layout.tsx` renders one root `Stack` with `headerShown: false` and
  `Stack.Protected` guards per sign-in state: `(auth)`, `complete-profile`, `onboarding`,
  `(app)` (home, story and its forms), plus unguarded `settings`, `auth/callback` and
  `invite/[code]`.
- Sign-out lives in `settings.tsx`: `supabase.auth.signOut({ scope: 'local' })`, then
  `router.replace('/sign-in')`. `AuthProvider` already clears the pending invite code and
  the couple on `SIGNED_OUT`, and the guards send a signed-out person to `(auth)`.
- Settings today: language, then `CoupleSettings` (details, invite panel, leave), then the
  account. `CoupleSettings` renders the invite panel between the details and "Leave".
- Settings is linked from home and from the sign-in screen only.
- `react-native-safe-area-context` is already a dependency (through Expo Router).

## Goals / Non-Goals

**Goals:**
- One sign-out control, written once, present on every signed-in screen, including screens
  added by later changes without extra work.
- One confirmation that warns about unsaved changes; no per-form "dirty" tracking.
- Settings order: couple, invite, language, account.

**Non-Goals:**
- A navigation menu, tab bar or header redesign.
- Signing out on all devices, deleting the account.
- Saving drafts before signing out.

## Decisions

1. **A slim account bar from the root layout.** `_layout.tsx` wraps the `Stack` in a column
   and, while a session exists, renders an `AccountBar` above it: a right-aligned
   "Sign out" link inside the top safe area. It is outside every screen, so screens do not
   change and future screens get it automatically. Alternatives: a header button per
   screen (each screen must remember it; screens use `headerShown: false`), or a floating
   button (covers content and form buttons on small phones).
2. **Confirmation in a dialog** (changed after the user's review: they prefer a popup to
   the inline confirmation first built). Tapping "Sign out" opens a modal `Dialog`
   ("Sign out? Anything not saved on this screen will be lost." with "Sign out" and
   "Cancel"). `Dialog` is a small shared component on React Native's `Modal`
   (transparent, fade, dimmed backdrop, Android back and backdrop tap cancel), so it works
   the same on iOS, Android and web without a new dependency. It does not use
   `Alert`/`window.confirm` (blocks the web page, differs per platform, cannot be styled).
   Cancel only closes the dialog, so the screen underneath keeps its state.
3. **One shared `signOut()`** in `apps/app/src/auth/signOut.ts`: `signOut({ scope: 'local' })`
   then `router.replace('/sign-in')`. Settings and the bar both call it. A save still in
   flight is not awaited or cancelled: its request may finish or fail, and the guards
   unmount the form; RLS rejects anything sent after the session ends.
4. **Settings shows its own sign-out with the same dialog**, so the account section
   behaves like the bar. The bar is hidden on Settings to avoid two identical controls on
   one screen; Settings' account section is the control there.
5. **Settings reorder.** `CoupleSettings` is split so Settings can place the invite between
   the couple and the language: `CoupleSettings` keeps details, partner, edit and leave;
   the invite panel is rendered by `settings.tsx` right after it, with the existing
   `!partner && canInvite(couple)` condition. Order: couple, invite, language, account.
   Signed out: language only (unchanged).
6. **Editing the couple in a dialog** (user's review): "Edit" in the couple section opens
   the existing `CoupleDetailsForm` inside the same `Dialog` instead of replacing the
   details inline; saving closes it, cancel discards. The dialog keeps the keyboard from
   covering the form on phones (`KeyboardAvoidingView`, scrollable content).
7. **Translations:** new keys `account.signOutConfirmTitle`, `account.signOutConfirmBody`,
   `account.signOutConfirm`, `account.cancel` in en, pt-BR and es; the existing
   `account.signOut` stays the bar's label.

No data model, RLS or Edge Function change.

## Risks / Trade-offs

- [The bar takes vertical space on every screen] → kept to one text line; it grows only
  while confirming.
- [A save racing the sign-out may still land] → acceptable: it is the person's own data,
  written while they were still signed in; nothing is written after the session ends.
- [Screens that later show their own header] → the bar sits above the Stack, so a future
  header renders below it without changes.
