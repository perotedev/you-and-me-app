# Design

## Context

- **Fonts:** `apps/web/src/index.css` imports Playfair Display 600 and 700
  (`--font-display`) and Plus Jakarta Sans Variable (`--font-sans`). The `font-display`
  utility appears in many places, so changing the variable changes every title at once.
- **Sign-in screen:** `SignInPage` shows `/icons/icon-192.png` (the boxed icon) inside a
  white card, and a `FloatingHearts` block absolutely positioned in its centred column.
- **Hearts:** `FloatingHearts` has 14 hearts that rise 260 px from the bottom of their
  parent. In the Home card this fills the card; on the sign-in, they rise only a short way
  at the bottom.
- **Logo file:** `branding/you-and-me-icons/09_Web_PWA/logo_completa/transparente/` has
  the full transparent logo up to 512 px. Its lettering is white with a thin grey outline.

## Goals / Non-Goals

**Goals:**
- One sans family feel across the app.
- The full logo readable on the light background.
- A filled background on the screens shown before the couple's space.

**Non-Goals:**
- New colours.
- Changes to the Expo app.

## Decisions

### 1. Outfit Variable as the display font

`@fontsource-variable/outfit`: Latin, self-hosted and cached by the service worker. The
change is to set `--font-display: 'Outfit Variable', ui-sans-serif, system-ui,
sans-serif`, then remove the Playfair imports and the Playfair package.

- **Weights:** titles keep their utilities (`font-bold`, `font-semibold`). A variable
  font covers every weight with one file.
- **Size and spacing:** Outfit is a bit narrower than Playfair at the same size, so sizes
  stay as they are. Large titles get `tracking-tight` only where they look loose.

### 2. Full logo with a shadow

- **The file:** the 384 px transparent logo is copied to `public/brand/logo.png` and
  shown at about 128 px wide at the top of the sign-in card, where the boxed icon was.
  The user asked to keep it inside the card after seeing it above the card.
- **Readability:** the image gets a CSS `filter: drop-shadow(...)` in two layers, a tight
  dark plum one and a soft wide one. These outline the white letters, so they read on the
  white card.
- **Text alternative:** the app's `branding.logo` key.

Alternative: a tinted plate behind the logo. It brings back a "box" look, which the user
asked to avoid.

### 3. Hearts across the screen

`FloatingHearts` gets a `variant: 'card' | 'screen'`:

- **`card` (the default):** today's behaviour, used by the Home.
- **`screen`:**
  - `fixed inset-0`;
  - about 28 hearts with slightly larger sizes;
  - each heart travels the full viewport height (`-100vh` plus its own size);
  - longer durations (12–20 s) and spread delays, so the screen is never empty or
    crowded;
  - the hearts sit behind the content, which keeps `relative` stacking.

The full-screen `Message` in `App.tsx` and `SignInPage` use `screen`. With reduced motion
(found on the user's Windows machine), `screen` renders the same hearts at random
positions with no animation, and `card` renders nothing, as before.

### 4. Icons from `09_Web_PWA`

Today every icon is the full logo with the text on a rounded square. The new icons:

| Use | Source in `09_Web_PWA` | Served as |
|---|---|---|
| Manifest `any` 192 / 512 | `simbolo/quadrado_arredondado` | `icons/icon-192.png`, `icons/icon-512.png` |
| Manifest `maskable` 192 / 512 | `maskable_opaco_opcional/simbolo` | `icons/maskable-192.png`, `icons/maskable-512.png` |
| `apple-touch-icon` 180 | `maskable_opaco_opcional/simbolo` 512 | `apple-touch-icon.png` |
| Favicon | `simbolo/transparente` 96 | `favicon.png` |
| Notification icon | `simbolo/quadrado_arredondado` 192 | `icons/icon-192.png` (as today) |
| Notification badge | `simbolo/transparente` 96 | `icons/badge-96.png` |
| Sign-in logo | `logo_completa/transparente` 384 | `brand/logo.png` |

- **Why the symbol:** the text is unreadable at launcher and tab sizes, and the phone
  already shows the name under the icon.
- **The iPhone icon:** it is cropped from the 512 px opaque maskable symbol to its
  central 72% and resized to 180 px. iOS fills transparency with black, and the maskable
  safe-zone padding would make the symbol look small.
- **File names:** they stay the same, so the manifest and `index.html` keep their paths.
  The service worker precaches the new files on the next build.

### Google logo

The Expo app drew Ionicons' one-color `logo-google`. The web uses the standard four-color
"G" from Google's sign-in branding, inline as an 18 px SVG before the label, so it needs
no new file or dependency. It is decorative (`aria-hidden`): the label already says
"Google".

### Badge tint

The blue tint `#eef4fc` measured 1.11:1 against the white card and 1.03:1 against the
screen; the rose tint `#fde8f0` measures 1.17:1 and 1.08:1 and reads well. Blue `#e0eafa`
(1.21:1 and 1.13:1) and graphite `#e9e9ed` (1.21:1 and 1.10:1) sit slightly above the rose,
because a pale blue looks fainter than a pale pink of the same luminance. The accent and
the body text on the new tints still pass 4.5:1. The rose palette does not change. The
tint lives in `packages/shared/src/theme/palettes.ts`, and a palette test keeps every tint
at least 1.15:1 from the card and 1.07:1 from the screen.

## Risks / Trade-offs

- **Old phones:** 28 animated SVGs could cost frames. Motion animates only `transform`
  and `opacity`, which run on the compositor.
- **Installed apps keep the old icon:** phones update an installed PWA's icon only when
  they refresh the manifest, which can take a day or a reinstall.
- **Logo file size:** the 384 px PNG is about 100 KB. It loads only on sign-in, and the
  service worker caches it.

## Migration Plan

Web only. A push to `main` publishes the change; rollback is a revert.

## Open Questions

None.
