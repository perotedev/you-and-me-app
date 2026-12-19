# Tasks

## 1. Scaffold `apps/web`

- [x] 1.1 Ask the user to approve the new dependencies listed in the proposal (web app and Edge Function push library); do not install anything before the answer.
- [ ] 1.2 Create `apps/web` with Vite, React, TypeScript strict, React Router and Tailwind v4, depending on `shared`; add `dev`, `build`, `preview`, `typecheck`, `lint` and `test` scripts and the repo ESLint rules (including i18next literal strings). Verify `pnpm typecheck`, `pnpm lint` and `pnpm --filter web build` pass.
- [x] 1.3 Add `apps/web/.env.example` (the three `VITE_` variables, values empty) and make sure `.env*` stays ignored; verify `node scripts/check-secrets.mjs --all` passes.

## 2. Shared logic and translations

- [x] 2.1 Add `togetherFor(start, today)` in `packages/shared` with tests: exact months, end-of-month starts, leap day, same day, and a start in the future. Verify with `pnpm test`.
- [x] 2.2 Add the `web.*` keys (sign-in, not-in-couple, hero, story read-only note, photo check, install help, push test, notification text) in en, pt-BR and es; verify `pnpm lint` and the shared catalog tests pass.

## 3. Look and PWA shell

- [ ] 3.1 Theme: palettes from `shared` as CSS variables by the member's gender, soft gradient background, tinted cards, pill chips, Playfair Display and Plus Jakarta Sans through Fontsource; verify on web in the rose, blue and neutral palettes.
- [x] 3.2 Copy React Bits components (CountUp, BlurText, SoftAurora) with their source and license, plus our own fade-in and floating hearts, turned off under `prefers-reduced-motion`; verify with reduced motion on and off in the browser.
- [ ] 3.3 PWA: `vite-plugin-pwa` with `injectManifest` and `src/sw.ts`, manifest, icons (192, 512, maskable, apple-touch) from `branding/`, iOS meta tags, `robots.txt` and `noindex`, `_redirects` and `_headers`. Verify with the Lighthouse PWA/installability check on `vite preview`.
- [ ] 3.4 Install help page: Android button (`beforeinstallprompt`), iPhone steps, and "already installed" in standalone mode; verify in desktop Chrome (install prompt) and with iPhone user agent emulation.

## 4. Sign-in and screens

- [ ] 4.1 Sign-in with an e-mail code and with Google (PKCE callback route), sign-out, signed-out redirect, and the not-in-couple message; add `http://localhost:5173/**` to the local Auth redirect URLs. Verify locally with the test accounts and Mailpit, including a wrong code.
- [ ] 4.2 Home hero: both profile photos with skeletons, the together counter and live clock, and the next special date; the no-chapters state. Verify locally with Bruna (chapters) and Cid, and that the clock pauses in a hidden tab.
- [ ] 4.3 Read-only Story with thumbnails and the "changes are made in the app" note. Verify locally that order and entries match the Expo web Story for the same account, and that Cid never sees Bruna's couple.
- [x] 4.4 Photo check with `exifr`: date or "missing", location present or missing, no coordinates shown. Verify in the browser's network panel that picking photos sends no request.

## 5. Web push

- [x] 5.1 Migration `push_subscriptions` (idempotent; RLS on; select, insert and delete policies for own rows in own couple; grants). Verify with `pnpm supabase migration up` run twice.
- [x] 5.2 pgTAP test for `push_subscriptions`: own rows visible; partner's and other couple's rows invisible and not deletable; former member's insert refused; RLS enabled. Verify with `pnpm supabase test db`.
- [x] 5.3 Regenerate database types with `pnpm db:types`; verify `pnpm typecheck` passes.
- [ ] 5.4 Edge Function `send-test-push` (session check, Zod body, the caller's rows only, VAPID secrets, deletes 404/410 rows, 30-second limit, logs counts only), `verify_jwt` off in `config.jsonc`, the VAPID names in `supabase/functions/env.example`, and the notification text synced by `functions:shared`. Verify locally: 401 without session, `{ sent, removed }` with a session, and an expired subscription removed.
- [ ] 5.5 Client: turn on and off (permission only after the tap; iPhone not installed → install first), and "Send test notification"; service worker shows the notification and opens the Home on tap. Verify end to end in desktop Chrome against the local backend.

## 6. Deploy and evaluate

- [x] 6.1 Document the web app in the README (commands, env) and the Cloudflare Pages, VAPID and redirect URL steps in `docs/external-services.md`; verify the documented commands run as written.
- [x] 6.2 With the user's approval: push the migration to the cloud and deploy `send-test-push`; verify with read-only queries (table, RLS, policies) and a 401 from the function without a session.
- [ ] 6.3 The user creates the Pages project, sets the build variables and VAPID secrets, and adds the Pages address to the Auth redirect URLs; verify the deployed site loads over HTTPS, signs in, and passes the installability check.
- [x] 6.4 The couple tests on Android and iPhone: install, e-mail code, Google inside the installed app, push arriving with the app closed, photo date and location, the gallery, the photo viewer, Settings, and the look. Record each answer in `openspec/changes/web-pwa-proof-of-concept/evaluation.md`.
- [ ] 6.5 Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm supabase test db` and `node scripts/check-secrets.mjs --all`, and confirm they all pass.

## 7. Gallery, photo viewer and Settings

- [x] 7.1 Add the `web.*` keys for the gallery, the viewer and Settings (reusing the app's `settings.*`, `profile.*`, `appearance.*` and `account.*` keys where they fit) in en, pt-BR and es; verify `pnpm lint` and the shared catalog tests pass.
- [x] 7.2 Photo viewer: full links (Supabase signed, Drive through `media-view-links`), thumbnail plus skeleton while loading, close and Esc, previous and next by arrows, buttons and drag, focus handling, reduced motion, "not available"; open it from the Home recent photos and the Story thumbnails. Verify in the browser with Bruna.
- [x] 7.3 Gallery as the Photos tab: `gallery_page` with 60 per page, more on scroll, skeletons, empty state, viewer. Verify with Bruna that the order matches the Expo gallery.
- [x] 7.4 Settings replacing the App page: name, language, appearance, monthiversary and e-mail reminders, install help, push test, photo check section, signed in as and sign out, and the "change these in the app" list. Verify each change locally (and in the database) with Bruna.
- [x] 7.5 Tabs Home, Story, Photos, Settings; `/app` redirects to `/settings`; the photo check route is removed. Verify `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm --filter web build` pass.
- [x] 7.6 Photo info and Share in the viewer: entry title and dates, description, chapter, "taken on", and Share (share sheet with the file, else download). Verify in the browser from the gallery, the Story and the Home, and that closing the share sheet shows no error.
- [x] 7.7 Home hero: always two round photos (profile photo, else the initial, else an empty placeholder for a partner who has not joined) and the names as "Name ♥ Name" with the heart in the palette color. Verify in the browser in the rose and blue palettes, with and without photos.

## Workflow follow-up

- With the evaluation in hand, the user decides to migrate (plan the migration as new changes, screen by screen) or to drop the preview (a change that removes `apps/web`, the table and the function).
- Archive this change after that decision.
