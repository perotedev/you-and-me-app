# Proposal

## Why

The couple uses the web app every day now, and three things look off:

- **Title font:** the serif Playfair Display used in most titles does not match Plus
  Jakarta Sans in the rest of the app.
- **Sign-in logo:** the sign-in screen shows the boxed app icon, which suits a phone's
  home screen, not a page. The brand's full logo (symbol and "You & Me") fits better.
  Its "You & Me" lettering is white, though, so it must stay readable on the light page.
- **Empty background:** the space around the sign-in card looks empty. The floating
  hearts already drift behind the Home's together card, but on the sign-in they rise only
  a short way at the bottom.

Roadmap phase: a visual change between steps 2 and 3 of the web migration. It does not
change features. The first-access step, where a member chooses their style (male or
female palette), is not in the web app yet. It arrives with step 4 (couple and account),
which must use the same hearts background.

Out of scope:

- the Expo app, which is retired in step 6;
- any other screen's layout.

## What Changes

- **Title font:** Playfair Display is replaced by Outfit in every place that uses the
  display font: titles, the together counter and the names.
- **Sign-in logo:** the sign-in screen shows the full transparent logo instead of the
  boxed icon. A soft purple shadow behind the logo keeps the white "You & Me" readable on
  the light background.
- **Hearts background:** the floating hearts fill the whole screen behind the sign-in
  card, rising from the bottom to the top. The full-screen messages (not in a couple,
  error) use the same background.
- **Reduced motion:** with reduced motion, the sign-in hearts rest still, scattered over the
  screen, so the background is not empty. The Home card shows none, as today.
- **App icons from the brand's Web/PWA set** (asked by the user), one per use:
  - the installed app icon is the symbol on its rounded square, without the text: the
    phone already writes the name under the icon;
  - the Android maskable icon is the opaque maskable symbol;
  - the iPhone home screen icon is the opaque symbol, because iOS needs an opaque icon;
  - the browser tab and the notifications use the transparent symbol;
  - the sign-in uses the full transparent logo.
- **Google logo** (asked by the user): the "Continue with Google" button shows the
  four-color Google "G" before its label again, as the Expo app did; the web version
  had lost it.
- **Sign-in subtitle** (asked by the user): "Sign in with the same account you use in the
  app" no longer makes sense, since the web is the only app. It becomes "Sign in to
  relive your story together."
- **Badge tint** (asked by the user after the first release): the soft accent behind
  badges and icon tiles (the "in 57 days" pill, the calendar and chapter icons, the
  avatar placeholder) is deeper in the blue and neutral palettes. It was almost the color
  of the cards and the screen background, so the badges were hard to see.

## Capabilities

### New Capabilities

- `web-branding`: the web app's title font, the sign-in logo, the full-screen hearts
  background and the app icons.

### Modified Capabilities

None.

## Impact

- **Code:** `apps/web` only:
  - `index.css`: the font imports and `--font-display`;
  - `SignInPage`;
  - `FloatingHearts`, which gets a full-screen variant;
  - the full-screen message in `App.tsx`;
  - the logo and icon images in `public/`, copied from
    `branding/you-and-me-icons/09_Web_PWA`;
  - the manifest icons in `vite.config.ts`, the notification icon in `sw.ts`.
- **Dependencies:**
  - adds `@fontsource-variable/outfit` (approved by the user);
  - removes `@fontsource/playfair-display`.
- **Backend, RLS and data:** no change.
- **Cost:** none. The font is self-hosted, about 25 KB for Latin, which replaces the two
  Playfair files.
- **Privacy:** none. The font is bundled, so nothing is loaded from Google Fonts.

## Follow-ups

- Step 4 (couple and account) brings the first-access step to the web, including the
  style choice. It must use the full-screen hearts background.
