# Tasks

## 1. Brand assets

- [x] 1.1 Unzip the icon pack into `branding/you-and-me-icons/` (design decision 1); verify the file count matches the pack's 435 files and the secret scan passes
- [x] 1.2 Copy the symbol icon, the adaptive layers, the favicon, the splash image and a resized sign-in logo into `apps/app/assets/images`, update `app.json` (icon, adaptive icon, background color, favicon, splash; drop `ios.icon` and `monochromeImage`) (decision 1); verify `npx expo config` resolves every image and the favicon shows on web
- [x] 1.3 Show the full logo with its translated description on the sign-in screen; verify on web at 360 by 640 that the logo, the e-mail field and "Send link" fit without scrolling

## 2. Icons and shared components

- [x] 2.1 Add `@expo/vector-icons` to `apps/app`, the icon map, `IconButton` (label, tooltip, 44 point hit area) and the optional `icon` of `Button` (decision 4); verify typecheck and lint
- [x] 2.2 Translation keys for tab names, icon-button labels and the logo description in en, pt-BR and es; verify the catalog parity test passes
- [x] 2.3 `background` and `surface` in every palette, the navigation background from the palette, `Card`, and contrast tests for the new pairs (decision 5); verify `pnpm test` passes

## 3. Navigation

- [x] 3.1 `(tabs)` group with `expo-router/ui` tabs (Home, Moments, Story, Settings), our tab bar with accessible tab roles, detail routes left in the stack above it (decision 2); verify on web that the tabs switch, details open without the tab bar and "Back" returns to the tab, and that people without a couple see no tab bar
- [x] 3.2 Settings as a tab without "Back" for members, the root `settings` route unchanged for the others, a member's direct `/settings` going to the tab (decision 2); verify the four "Leaving Settings" scenarios on web
- [x] 3.3 Floating "+" button on Home and the moments list, with list padding (decision 3); verify on web that it opens the new-moment form and the last moment stays visible

## 4. Visual pass

- [x] 4.1 Home: header, highlighted day counter card, chapter and latest-moments cards; verify on web with the pink, blue and neutral palettes
- [x] 4.2 Moments list, moment detail and the gallery: cards, icon buttons (back, edit, delete, add photo, share, close, previous, next) (decision 4); verify on web that each icon has its label and still asks before deleting
- [x] 4.3 Story, chapter and milestone screens: cards and icon buttons; verify on web
- [x] 4.4 Settings, onboarding, first-access and sign-in: cards, icons on text buttons, the "Settings" icon button where there is no tab bar; verify on web in en, pt-BR and es

## 5. Checks and devices

- [x] 5.1 Update local check scripts and test ids that referred to the removed links; verify `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm format:check` pass
- [ ] 5.2 Walk through on a phone in Expo Go (tabs, "+", icons, safe areas), and check the home-screen icon and splash in a development or preview build when one is made
