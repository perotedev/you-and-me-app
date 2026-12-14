# Proposal: app icon and visual refresh

## Why

The app still ships Expo's placeholder icon and splash, and every action is a plain text
link or button, so it looks unfinished next to the couple apps our pilot users know. The
owner now has the final You & Me icon pack, and wants the app to feel like those apps:
soft backgrounds, rounded cards, a highlighted day counter, a bottom tab bar, a floating
"+" button and icons on actions.

Roadmap: a cross-cutting polish change between the storage work (google-drive-storage) and
the next feature changes. It changes presentation and navigation only.

## What Changes

- **Brand assets:**
  - Keep the whole icon pack in the repository (`branding/you-and-me-icons/`), as the
    source for every platform.
  - Use the **symbol** version (no text) for the app icon on iOS and Android (adaptive
    icon layers), the web favicon and PWA icons, and the splash screen.
  - Show the full logo (with the "You & Me" text) on the sign-in screen.
- **Navigation (members of a couple):**
  - A bottom tab bar with icons and labels: Home, Moments, Story and Settings.
  - A floating "+" button on Home and Moments that starts a new moment.
  - Screens opened from a tab (a moment, a chapter, the new-moment form, the gallery)
    keep their "Back" or "Close", as icons with accessible labels.
  - People without a couple (first-access step, onboarding) keep today's screens and their
    "Settings" link, now with an icon.
- **Icons on actions:**
  - Actions that have a universally known symbol become icon-only buttons with an
    accessible label from the translations: back, close, settings, edit, delete, share,
    add photo, previous and next photo.
  - Buttons that keep their text get a leading icon (for example "Connect Google Drive",
    "Sign out", "Create invite").
- **Visual style:**
  - Content grouped in rounded cards on a soft background tinted by the person's palette.
  - The day counter on Home becomes a highlighted card, as in the references.
  - The per-gender palettes stay; their accents are reused for the tab bar, the "+" button
    and the icons.
- **New dependency:** `@expo/vector-icons` (approved by the owner), the icon set that
  ships with Expo and works in Expo Go and on web.

## Capabilities

### New Capabilities
- `app-navigation`: how a member moves around the app: the tab bar, the floating "+"
  button, and icon buttons with accessible labels.
- `app-branding`: the app icon, favicon, splash and sign-in logo, and where the icon pack
  lives.

### Modified Capabilities
- `app-settings`: "Reaching Settings" changes for members of a couple, who now reach
  Settings from its tab instead of a link on Home.
- `app-theme`: adds the visual style shared by every palette (soft tinted background,
  rounded cards, highlighted counter) and requires icons to follow the accent color.

## Impact

- **Code:** `apps/app` layouts and screens (tab layout under `app/(app)`, Home, Moments,
  Story, Settings, the gallery, forms), shared components (`Button`, a new `IconButton`,
  `Card`, `Fab`), the theme palettes in `packages/shared`, `app.json` icon and splash
  settings, and new translation keys for accessible labels and tab names in en, pt-BR and
  es.
- **Assets:** the icon pack (about 52 MB, 435 PNG files) is committed once under
  `branding/`; only the few files Expo needs are copied into `apps/app/assets/images`,
  so the app bundle does not grow by the pack's size.
- **Dependencies:** `@expo/vector-icons` (Expo's own package, already used by Expo
  templates); no native module, works in Expo Go.
- **RLS, database, Edge Functions:** none.
- **Cost:** none (no storage, bandwidth or AI change; the pack lives in git, not in
  Supabase).
- **Privacy:** none.
- **Out of scope:** dark mode, new features from the reference apps (distance between
  partners, a calendar of activities, statistics), animations beyond the existing ones,
  store listing graphics and screenshots, and Android 13 themed (monochrome) icons, which
  the pack does not include.
