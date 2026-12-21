# Design

## Context

The monorepo has two apps:

- `apps/app`: the Expo app (Expo Router, React Native), about 1.9 MB of source plus its
  `node_modules`.
- `apps/web`: the Vite PWA hosted on Cloudflare Pages, which the couple uses.

Both import `packages/shared`. Turborepo runs `typecheck`, `lint` and `test` in every
workspace under `apps/*` and `packages/*`. CI runs those same commands, so it needs no
change once `apps/app` is gone.

A scan of `packages/shared` exports found a few that only `apps/app` imports. Nothing in
`apps/web`, `supabase/functions` or `scripts` uses them:

- the Expo env schema: `schemas/env.ts`, with `envSchema`, `parseEnv` and `Env`;
- `loadLocaleChoice` and `formatNumber`.

The web app has its own env reader and reads the language choice from `localStorage`
itself. The `theme` module stays: some of its exports (`PALETTES`, `contrastRatio`) are
only named inside it, but the web app calls `paletteFor`, so the palettes and their
contrast test still describe the colors on screen.

Several places still describe or allow the Expo app:

- README, CLAUDE.md and the `openspec/config.yaml` context;
- `.gitignore` and `.prettierignore`;
- `supabase/config.jsonc`: `site_url` `http://localhost:8081`, and the `youandme://**`,
  `exp://**` and `http://localhost:8081/**` redirects.

The cloud project has its own Site URL and redirect list. Only the user can change them,
in the dashboard.

There are 29 specs. Six of them are `web-*` specs written while the web app was a
preview. They overlap with the product specs or replace them, and some product
requirements describe the Expo app only.

## Goals / Non-Goals

**Goals:**

- The repository builds, lints and tests with only `apps/web`, `packages/shared` and
  `supabase`.
- A newcomer reading README, CLAUDE.md or the project context learns that the product is an
  installable web app.
- Each behavior of the product is described once, in its product capability, and matches
  what the web app does today.
- The Expo code can be brought back from git if a native app is ever wanted.

**Non-Goals:**

- Changing any behavior of the web app, the database, RLS or the Edge Functions.
- Adding the missing web features found along the way, such as photo zoom. They are
  follow-ups.
- Removing translation keys only the Expo app used. That is a follow-up, so this change
  stays reviewable.
- Renaming the `web-push` capability or the `apps/web` folder.

## Decisions

### Delete `apps/app`, with a tag first

`git tag expo-app-final` goes on the last commit that has `apps/app`. The tag is pushed
together with the removal commit. Git history keeps everything either way; the tag only
makes the version easy to find.

- **Alternative: keep `apps/app` frozen outside the workspace.** Rejected by the user. It
  would rot, and readers would think it still works.

### `pnpm dev` runs the web app

The root script becomes `pnpm --filter web dev`. No new script names, so CLAUDE.md and
muscle memory still work. The Vite dev server is `http://localhost:5173`.

### Local Auth config follows the web app

In `supabase/config.jsonc`:

- `site_url` becomes `http://localhost:5173`;
- the redirect list keeps `http://localhost:5173/**`, the web origin already there;
- `youandme://**`, `exp://**` and `http://localhost:8081/**` are dropped.

The local stack is restarted and the web sign-in (e-mail code and link) is checked in the
browser. The cloud settings are changed by the user, because the CLI does not manage the
cloud Auth URL configuration in this project:

- the Site URL becomes the Pages address;
- `youandme://**` is removed from the redirect list;
- the Pages callback stays in the list.

### Remove dead shared code, keep what is shared

The exports listed in Context, and their tests, are deleted from `packages/shared`.
`index.ts` stops re-exporting `schemas/env`. A module is deleted whole only when none of its
exports is used; `theme` is kept because the web app uses `paletteFor`. Before deleting each one, the
check is run again against `apps/web/src`, `supabase/functions` and `scripts`.
Everything the web app or the functions use stays, including `saveLocaleChoice` and the
`together` and `celebrations` helpers.

- **Alternative: delete `theme` because most of its exports look unused.** Rejected: the
  web app's palette comes from `paletteFor`, and the contrast test protects it.

### Specs: product capabilities own the behavior; `web-*` capabilities retire

Each `web-*` requirement either moves into the product capability it belongs to (ADDED
there, REMOVED from `web-*`), or is REMOVED as a duplicate when a product requirement
already says the same. Each removal names the requirement that now covers it. All six
`web-*` capabilities lose every requirement. `.openspec.yaml` sets
`retire_capabilities: true`, so archiving deletes their main specs.

Product requirements that describe the Expo app are fixed in one of two ways:

- **MODIFIED**, keeping every scenario name, when the behavior is the same with web
  wording (tabs, the file chooser, the viewer, sharing).
- **REMOVED with a new ADDED requirement**, when the behavior itself changed. Examples:
  - "Adding photos" becomes "Adding photos to an entry";
  - "Session lifetime and sign-out" becomes "Session and sign-out";
  - "Partner and home summary" becomes "Together hero on the Home";
  - "App icon" becomes "App icons".

Requirements with nothing Expo-specific are left alone: `app-localization`,
`couple-chapters`, `couple-milestones` and `suggested-moments`. Words such as "device" or
"phone" stay where they still hold for the installed app.

The Purpose lines of main specs are not part of a delta. These are edited directly in
`openspec/specs`:

- `app-branding`: no splash;
- `celebration-reminders`: no phone scheduling;
- `couple-timeline`: replaces its leftover TBD;
- `web-push`: no longer "to check that push works".

### Project context and docs

`openspec/config.yaml`:

- the stack line becomes the installable web app (Vite, React, TypeScript, PWA);
- the monorepo line lists `apps/web`;
- the Google sign-in decision describes the browser redirect (`signInWithOAuth` with PKCE,
  back to `/auth/callback`), without `expo-web-browser` or deep links;
- "EXIF, thumbnails and video frames are generated on the device" stays, since the browser
  does it.

README:

- prerequisites: no Expo Go;
- env files: no `apps/app/.env*`, `VITE_*` only;
- commands, structure and deploy describe Cloudflare Pages.

CLAUDE.md: `pnpm dev` is the web dev server.

## Risks / Trade-offs

- **Deleting the app removes the only native fallback.** Mitigation: the `expo-app-final`
  tag and git history.
- **A shared export used by a path the scan missed** (for example a dynamic import).
  Mitigation: typecheck, lint, tests and the web build run after the removal, and the
  web app is checked in the browser.
- **The cloud Site URL is used to build Auth e-mail links.** A wrong value would break the
  sign-in links. Mitigation: the user changes it, and a sign-in link from the cloud is then
  tested on the Pages app before the change is archived.
- **Consolidated specs could drop a rule.** Mitigation: every REMOVED requirement names
  where it went, and `openspec validate` must pass. The archive's sync is checked capability
  by capability.
- **The lockfile change is large.** That is expected when removing Expo. `pnpm install
  --frozen-lockfile` in CI confirms it.
