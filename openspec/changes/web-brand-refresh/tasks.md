# Tasks

## 1. Font

- [x] 1.1 Add `@fontsource-variable/outfit` and remove `@fontsource/playfair-display` in `apps/web` (approved by the user); set `--font-display` to Outfit Variable in `index.css`. Verify in the browser that the Home, Story, Gallery, Settings and the sign-in titles render in Outfit (computed font) and that nothing still asks for Playfair.

## 2. Sign-in logo

- [x] 2.1 Copy the 384 px transparent full logo to `public/brand/logo.png`; show it at the top of the sign-in card with the two-layer drop shadow and the `branding.logo` alt text, replacing the boxed icon. Verify in the browser, in the rose, blue and neutral palettes, that "You & Me" reads clearly, and that at 360 × 640 the e-mail field and "Send link" are visible without scrolling.

## 3. Hearts background

- [x] 3.1 `FloatingHearts` `screen` variant (fixed, full height, more hearts), used by the sign-in screen and the full-screen message in `App.tsx`; the Home card keeps the `card` variant. Verify at phone and desktop widths that hearts rise over the whole screen behind the card, that clicks and focus are not affected, and that with reduced motion the hearts rest still.

## 4. App icons

- [x] 4.1 Replace the icons from `09_Web_PWA` as in the design table: manifest `any` and `maskable`, the iPhone icon (cropped opaque symbol at 180 px), the favicon, and the notification badge in `sw.ts`. Verify the built manifest's icons, the favicon in the tab, and that the 180 px icon is fully opaque.

## 5. Badge tint

- [x] 5.1 Deepen the blue and neutral `tint` in `packages/shared/src/theme/palettes.ts` and add a palette test that keeps every tint apart from the card and the screen. Verify in the browser, in the blue palette, the Home's next-date card, the Story icons and the selected tab.

- [x] 5.2 Show the four-color Google "G" before the label of the "Continue with Google" button (inline SVG, `aria-hidden`). Verify in the browser that it shows, aligned with the label, and that the button still starts the Google sign-in.
- [x] 5.3 Replace the sign-in subtitle `web.signIn.subtitle` in en, pt-BR and es with a line that does not mention the app. Verify it in the browser in pt-BR.

## 6. Checks and release

- [x] 6.1 Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm --filter web build` and `node scripts/check-secrets.mjs --all`, and confirm they pass.
- [ ] 6.2 With the user's approval, commit and push; verify the Cloudflare Pages deploy serves the new build, then the couple looks at the sign-in, the titles and the installed icon on their phones.

## Workflow follow-up

- Resume `web-photos` (task 1.1 code is written; its browser check is still open).
- Step 4 must give the first-access step the full-screen hearts background.
