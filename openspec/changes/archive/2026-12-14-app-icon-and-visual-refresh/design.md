# Design: app icon and visual refresh

## Context

- **Navigation today:** the root `Stack` in `apps/app/src/app/_layout.tsx` guards each
  state with `Stack.Protected`: `(app)` for members, `onboarding`, `complete-profile` and
  `(auth)`. `settings` sits outside the guards, so every state can open it.
  `(app)/_layout.tsx` is a plain `Stack`. Home links to Story, Moments and (through
  `SettingsLink`) Settings.
- **Styling:** each screen builds its styles with `useThemedStyles(makeStyles)` from a
  `Palette` (`packages/shared/src/theme/palettes.ts`): `primary`, `tint` and shared
  colors. The screen background is the navigation default `#f2f2f2`.
- **Actions:** every action is a `Button` (`primary`, `secondary`, `link`) or a `Pressable`
  with text. There is no icon set installed.
- **Router:** expo-router 58 ships headless tabs in `expo-router/ui` (`Tabs`, `TabList`,
  `TabTrigger`, `TabSlot`), which render with our own components on iOS, Android and web
  and need no extra package.
- **Icons in the pack:** 435 PNGs (about 52 MB) by platform, composition (full logo or
  symbol), shape and size, plus Android adaptive foreground and background layers, opaque
  1024 px store icons, and web/PWA sizes. There is no monochrome layer.

## Goals / Non-Goals

**Goals:**
- Real app icon, favicon and splash from the pack; full logo on sign-in.
- A tab bar for members, a floating "+" button, and icon buttons with accessible labels.
- A consistent card-based look that keeps the per-gender accents.

**Non-Goals:**
- Dark mode, new features from the reference apps, store artwork, a custom font.
- Changing what any screen does: the same actions, data and validation stay.

## Decisions

### 1. Brand assets

- The pack is unzipped once into `branding/you-and-me-icons/` at the repository root,
  keeping its folder names and its `LEIA-ME.txt` and `inventario.csv`. It is source
  material, not bundled.
- Copied into `apps/app/assets/images/` (replacing Expo's placeholders):

  | `app.json` setting | File from the pack |
  | --- | --- |
  | `icon` (default and iOS) | `02_iOS_iPhone/publicacao_opaca_opcional/simbolo/app_icon_1024x1024.png` |
  | `android.adaptiveIcon.foregroundImage` | `01_Android/adaptativo/simbolo/xxxhdpi/foreground_432x432.png` |
  | `android.adaptiveIcon.backgroundImage` | `01_Android/adaptativo/simbolo/xxxhdpi/background_432x432.png` |
  | `web.favicon` | the symbol's 48 px web icon |
  | splash `image` | the symbol, transparent, 1024 px, on the purple brand background |
  | sign-in logo | `00_Original/logo_original.png`, resized to 600 px wide |

- `ios.icon` currently points to Expo's `assets/expo.icon` bundle; it is removed so iOS
  uses the PNG. `android.adaptiveIcon.monochromeImage` is removed (no monochrome layer in
  the pack), and `backgroundColor` becomes the pack's purple.
- The original logo is about 1 MB; the sign-in copy is resized so it stays under 150 KB.

### 2. Tab layout

- `(app)/_layout.tsx` stays a `Stack`. Its first screen becomes a `(tabs)` group with an
  `expo-router/ui` `Tabs` layout: `index` (Home), `moments` (list), `story` (index) and
  `settings`. Detail routes (`moments/[id]`, `moments/new`, `story/chapter`,
  `story/milestone`) stay in the `Stack` above the tabs, so they show without the tab bar
  and keep their "Back".
- The member Settings tab renders the same `SettingsScreen` component as the root
  `settings` route, with a prop that hides "Back". The root `settings` route stays for
  signed-out people, the first-access step and onboarding, so the guards and the "Back"
  rules for them do not change. A member who opens `/settings` directly is redirected to
  the tab.
- Paths stay the same for the existing links (`/moments`, `/moments/[id]`, `/story`),
  so invite and e-mail links keep working.
- The tab bar is our own component: icon plus label, accent when selected,
  `accessibilityRole="tab"` and `accessibilityState.selected`, safe-area padding at the
  bottom, minimum 56 points tall.

### 3. Floating "+" button

- A `Fab` component, absolutely positioned above the tab bar on Home and the moments list,
  pushing `/moments/new`. Lists get bottom padding equal to the button's height plus a
  margin, so the last item stays visible.

### 4. Icons

- `@expo/vector-icons` (`Ionicons`), approved by the owner. It works in Expo Go and on web
  without native code; fonts load through `expo-font`, already part of Expo.
- An `IconButton` component: icon, required translated `label` (accessibility label and,
  on web, `title` tooltip), 44 by 44 minimum hit area, `accent` or `muted` tone.
- `Button` gains an optional `icon` shown before its text.
- One icon map (`apps/app/src/components/icons.ts`) names every icon the app uses (back,
  close, settings, edit, delete, share, add photo, previous, next, home, moments, story,
  drive, sign out, invite…), so screens never name icon glyphs directly.
- New translation keys: tab names (`nav.home`, `nav.moments`, `nav.story`,
  `nav.settings`), accessible labels for icon-only actions (`actions.back`,
  `actions.close`, `actions.edit`, `actions.delete`, `actions.share`, `actions.addPhoto`,
  `actions.newMoment`…) and `branding.logo`, in en, pt-BR and es. Existing keys are reused
  where the text is the same.

### 5. Visual style

- `Palette` gains `background` (the accent's very light tint, used for screens) and
  `surface` (white, for cards); `SCREEN_BACKGROUND` is replaced by `background` through
  the navigation theme. Contrast tests in `packages/shared` cover the new pairs: accent on
  `background`, white on accent, and icons at 3:1.
- A `Card` component: white, 16 radius, soft shadow on native and a 1 px border on web.
- Home: the couple header, then the day counter as a large accent card (big number,
  translated label), then cards for the current chapter and the latest moments.
- Moments and Story lists become cards; Settings sections become cards.

### 6. Order of work

Assets and app.json first (independent), then icons and components, then tabs, then the
visual pass screen by screen, so each step can be checked on web before the next.

### 7. Notes from implementation

- **Settings tab path:** the member tab is `/preferences`. The root `/settings` stays for
  people without a couple, because two routes with the same path in different groups are
  ambiguous. `/settings` redirects a member to the tab, so links and reloads still land
  on Settings.
- **Sign-in logo:** the original logo has white text that disappears on the light
  background. Sign-in uses the pack's full logo on its purple rounded plate
  (`09_Web_PWA/logo_completa/quadrado_arredondado`, 420 px, WebP, about 22 KB).
- **Brand background:** the adaptive icon and the splash use `#400D4D`, the middle of the
  icon's purple gradient.
- **Tabs:** `TabSlot` does not shrink by default, which pushed the tab bar off screen, so
  the layout gives it `flex: 1`. Tab buttons use `role="tab"` and `aria-selected`, which
  react-native-web turns into the matching ARIA attributes.
- **Backgrounds:** every nested stack uses one `ThemedStack`, so each screen draws on the
  palette's `background`.
- **Forms:** `CenteredScreen` takes `onClose` and shows the close icon at the top. The
  forms keep their "Cancel" text button below.
- **Lint:** `icon`, `iconSelected`, `tone` and `contentFit` are excluded from the
  literal-string rule; they hold keys, not visible text.

## Risks / Trade-offs

- **Repository size:** the pack adds about 52 MB to git history. Accepted by the owner to
  keep all versions in the project; only about 1 MB goes into the app bundle. Git LFS was
  considered and rejected as a new tool for a one-time import.
- **Tab layout in `expo-router/ui`:** headless tabs keep each tab's screen mounted; the
  Moments tab may keep stale data. Mitigation: the existing focus refresh in
  `useMoments` and `useCoupleDrive` reloads on focus.
- **End-to-end selectors:** test ids of moved links (`open-moments`, `open-story`,
  `open-settings`) change to tab ids (`tab-moments`, …); local checks and scripts are
  updated with them.
- **Icon-only actions are less obvious to some people:** only universally known symbols
  lose their text, every one has an accessible label and a web tooltip.
- **Splash and icon only show in builds:** Expo Go shows its own icon; the splash and the
  home-screen icon are checked in a development or preview build, and the favicon on web.
