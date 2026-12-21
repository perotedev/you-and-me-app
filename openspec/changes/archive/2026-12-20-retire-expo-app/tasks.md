# Tasks

## 1. Remove the Expo app

- [x] 1.1 Create the local tag `expo-app-final` on the current `HEAD` (the last commit with
  `apps/app`). It is pushed in 5.2.
- [x] 1.2 Stop any Expo or Metro server started from `apps/app`, then delete `apps/app`.
- [x] 1.3 Root `package.json`: `dev` runs `pnpm --filter web dev`. Run `pnpm install` and
  check that `pnpm-lock.yaml` only loses entries (no package added).
- [x] 1.4 Remove the Expo entries from `.gitignore` (`.expo/` and the native build folders)
  and `.prettierignore` (`.expo`, `apps/app/expo-env.d.ts`).

## 2. Remove shared code only the Expo app used

- [x] 2.1 For each of `envSchema`, `parseEnv`, `Env`, `loadLocaleChoice`,
  `formatNumber` and `DEFAULT_COUPLE_STAGE`, confirm that no file in `apps/web/src`, `supabase/functions`, `scripts` or
  the rest of `packages/shared/src` uses it.
- [x] 2.2 Delete `packages/shared/src/schemas/env.ts` (with its test), drop its re-export
  from `index.ts`, keep `theme/` (the web app uses `paletteFor`), and remove `loadLocaleChoice`
  and `formatNumber` (and their tests) from the i18n module.
- [x] 2.3 Run `node scripts/sync-function-shared.mjs --check`, so the functions' shared
  copies are unchanged.

## 3. Config and docs

- [x] 3.1 `supabase/config.jsonc`:
  - `site_url` becomes `http://localhost:5173`;
  - the redirect list keeps only `http://localhost:5173/**`.

  Restart the local stack. Sign in on the local web app with an e-mail code and with the
  e-mail link (Mailpit), and check both work.
- [x] 3.2 `openspec/config.yaml` context:
  - the stack is the installable web app (Vite, React, TypeScript, PWA, Cloudflare Pages);
  - the monorepo lists `apps/web`;
  - Google sign-in is the browser redirect to `/auth/callback`, without `expo-web-browser`
    or deep links.
- [x] 3.3 README:
  - remove Expo Go and the `apps/app` env files;
  - the env table lists the web env files and `VITE_*` keys;
  - the commands table has `pnpm dev` for the web dev server;
  - the structure table has no `apps/app`;
  - say the web app deploys to Cloudflare Pages from `main`.
- [x] 3.4 CLAUDE.md: `pnpm dev` is the web dev server; no other Expo mention.
- [x] 3.5 Search the repository for leftover `expo`, `apps/app`, `EXPO_`, `8081` and
  `youandme://` outside `openspec/changes/archive`, git history and the lockfile, and fix
  or explain each one. Comments in `apps/web` that say "ported from Expo" may stay.

## 4. Specs

- [x] 4.1 Edit the Purpose lines of the main specs that still describe the phone app:
  - `app-branding`: no splash;
  - `celebration-reminders`: reminders by web push and e-mail;
  - `couple-timeline`: replace the TBD;
  - `web-push`: no longer "to check that push works".
- [x] 4.2 Run `npx -y openspec validate retire-expo-app` and `npx -y openspec validate
  --specs`, and confirm they pass.

## 5. Checks and release

- [x] 5.1 Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm
  --filter web build`, `pnpm supabase test db` and `node scripts/check-secrets.mjs --all`,
  and confirm they pass. Then check in the browser that the local web app still signs in
  and opens Home, Story, Photos and Settings.
- [x] 5.2 With the user's approval: commit, push `main` and the `expo-app-final` tag, check
  that CI passes, and check that the Cloudflare Pages deploy still serves the app.
- [x] 5.3 The user, in the Supabase dashboard (Authentication → URL Configuration):
  - set the Site URL to the Pages address;
  - remove `youandme://**` (and any `exp://` or `localhost:8081` entry);
  - keep the Pages callback.

  Then sign in on the installed app with an e-mail link and with Google, and check both
  work.
