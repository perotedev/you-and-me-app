# Design

## Context

- `app/_layout.tsx` renders `AccountBar` above the root `Stack` for every signed-in person
  (hidden on Settings). The bar is a `View` with `paddingTop: insets.top` and a
  `SignOutControl variant="bar"`. Because it sits above the stack, it is also what keeps
  every signed-in screen clear of the status bar and notch: the screens themselves start
  with `padding: 24` and no safe-area handling.
- Signed-out screens have no bar; their screens are centred cards (`CenteredScreen`), so
  the missing top inset does not show.
- Settings (`app/settings.tsx`) is a root route open to everyone and turns on the native
  stack header (title plus back arrow). The arrow only appears when there is history, so
  Settings opened directly (reload on web, deep link) has no way out.
- Entry points today: a "Settings" link at the bottom of home and of the sign-in screen.
  Onboarding's first screen and the first-access step have none. Create and join have
  "Back" to onboarding's first screen; screens inside the space have "Back" to home or
  to their list.

## Goals / Non-Goals

**Goals:**
- Give the bar's height back to every signed-in screen without content sliding under the
  status bar.
- One small, consistent "Settings" link on the screens that are dead ends today.

**Non-Goals:**
- A navigation shell (tabs, drawer, header with icons).
- Changing the sign-in screen's existing Settings link.

## Decisions

1. **Top inset moves to the root, not to each screen.** The root `View` in `RootStack`
   gets `paddingTop: insets.top` (the same value the bar used), so screens keep their
   current layout minus the bar's row. It applies signed out too: Settings opened from the
   sign-in screen lost the native header that used to clear the status bar, and the
   signed-out screens are centred cards, so the inset does not change them. Alternative:
   `SafeAreaView` in every screen (many files, easy to forget in new screens). The photo
   gallery's full-screen `Modal` already applies its own insets and is outside this view.

2. **`SettingsLink` component** in `components/`: an `expo-router` `Link` to `/settings`
   styled as the app's text link, aligned to the end of the row, with
   `testID="open-settings"`. Used at the top of `complete-profile.tsx`,
   `onboarding/index.tsx` and `(app)/index.tsx` (where it replaces the bottom link).
   `CenteredScreen` gets an optional `topAction` slot so the link sits above the card,
   outside the centred content. Alternative: an icon button (needs an icon set, not
   installed).

3. **Settings drops the native header and gets an in-page "Back".** A `Back` link at the
   top, then the title as the screen's heading, like the story and moments screens.
   `router.canGoBack() ? router.back() : router.replace('/')`: the root index redirects
   through the existing `Stack.Protected` guards to the right home for the person's state
   (sign-in, first-access step, onboarding or the couple's home), so no state logic is
   duplicated. This also removes the double top inset the native header would add under
   the new root padding.

4. **Remove `AccountBar` and the `bar` variant.** `SignOutControl` keeps only the
   section form (the `variant` prop goes away). Its confirmation dialog and behaviour are
   unchanged.

5. **Translations:** `settings.open` ("Settings" / "Configurações" / "Ajustes") for the
   link and `settings.back` ("Back" / "Voltar" / "Volver"). `home.openSettings` is
   removed, since home uses the shared link.

No data model, RLS, Storage or Edge Function changes.

## Risks / Trade-offs

- [Someone in a deep screen, such as a story form, needs a few "Back" steps to reach
  Settings] → accepted: it was the user's request, and every screen leads back to home.
- [A future screen forgets a way back] → the spec requires it; the existing screens all
  have "Back", and task 3.1 walks every signed-in route.
- [`router.replace('/')` while signed out] → the guards send it to sign-in, which is the
  signed-out home.

## Migration Plan

App-only change. Rollback: revert the app code.
