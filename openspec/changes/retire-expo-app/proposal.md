# Proposal

## Why

The web app (`apps/web`) now does everything the Expo app did. It is installed on the
couple's phones, and steps 1 to 5 of the web migration are done. The Expo app (`apps/app`)
is no longer used. Still, it has to keep compiling, it slows installs and checks, and it
keeps the docs and the project context describing the wrong product. The specs are split
in two: `app-*`/`couple-*` specs written for the phone app, and `web-*` specs written for
the web preview. So what the product does today is spread over both, and parts of it are
no longer true.

This is step 6, the last step of the web migration (roadmap: web migration approved on
2026-12-18). The AI changes (8, 11, 13, 14) come after it.

## What Changes

- **BREAKING** Delete `apps/app`, the Expo app, and its dependencies. Before deleting it, a
  git tag `expo-app-final` marks its last version, so it can be brought back.
- `pnpm dev` starts the web app. The README, CLAUDE.md and the project context in
  `openspec/config.yaml` describe the installable web app (PWA) on Supabase, not a
  universal Expo app.
- Remove what only the Expo app used:
  - the Expo entries in `.gitignore` and `.prettierignore`;
  - the `youandme://` and `localhost:8081` auth redirects in the local Supabase config;
  - the shared-package code no one else uses: the Expo env schema, the async
    language-choice reader and the number formatter.
- Ask the user to change the cloud Auth settings: the Site URL becomes the web app's
  address, and the `youandme://` redirect is removed.
- Consolidate the specs so that each behavior is described once, for the web app:
  - The product capabilities (`app-*`, `couple-*`, `user-*`, `moment-photos`,
    `photo-gallery`, `quick-add-photos`, `story-search`, `celebration-reminders`,
    `web-push`) take over what the `web-*` specs said. They also lose what only the phone
    app did:
    - the splash and adaptive icons;
    - Expo Go;
    - notifications scheduled on the phone;
    - the photo source sheet and the camera permission;
    - the sign-out confirmation;
    - pinch zoom;
    - Settings outside the tab bar;
    - the storage summary on the Gallery tab;
    - the home counter card counted in days.
  - The six `web-*` capabilities (`web-branding`, `web-first-access`, `web-photos`,
    `web-preview`, `web-search`, `web-story-editing`) are retired. Each requirement is
    moved into its product capability or removed as a duplicate.
  - Requirements that described the Expo app's behavior but no longer match the product
    are corrected to what the web app does. Examples: the space no longer always starts
    with a "dating" chapter; opening a milestone opens its screen, not its form.
- No change to the database, RLS, Edge Functions or the web app's behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `app-branding`: the app icons, the sign-in logo, the title font, the hearts background,
  the Google button, the sign-in subtitle and installing the app. Taken from `web-branding`
  and `web-preview`; the splash and native icons are removed.
- `app-navigation`: the web tabs (Home, Story, Photos, Settings), and the "+" opening the
  file chooser.
- `app-settings`: the web Settings order (profile first). Before the couple's space exists,
  only the language and sign-out; no Settings outside the tab bar.
- `app-theme`: the together hero in place of the days card, and the visible badges (taken
  from `web-branding`).
- `celebration-reminders`: reminders on the web only. Notifications scheduled on the phone
  are removed.
- `couple-celebrations`: the Celebrations page, taken from `web-preview`.
- `couple-gallery`: the Photos tab, without the storage summary.
- `couple-invite`: the invite link, and the invite panel (taken from `web-first-access`).
- `couple-moments`: the moment screen, and the latest moments on the Home.
- `couple-space`: onboarding with an optional first chapter, the together hero and the
  counter start. Taken from `web-first-access` and `web-preview`.
- `couple-storage`: the storage section and the Drive space in Settings, taken from
  `web-preview`.
- `couple-timeline`: opening a milestone opens its screen; changes show at once; the add
  menu closes with Esc. Taken from `web-story-editing`.
- `moment-photos`: adding photos through the file chooser, and photos prepared in the
  browser. Taken from `web-photos`; the storage summary moves to Settings.
- `photo-gallery`: the viewer from every list, sharing in the browser, no pinch zoom. Taken
  from `web-preview`.
- `quick-add-photos`: the "+" opens the file chooser directly. Taken from `web-photos`.
- `story-search`: search chips, the filters panel, and coming back with the browser. Taken
  from `web-search`.
- `user-auth`: the e-mail code and Google on the web; signing out without a confirmation.
- `user-profile`: the profile photo crop step, taken from `web-photos`.
- `web-push`: the test notification opens the app's Home (no longer "the preview").
- `web-branding`, `web-first-access`, `web-photos`, `web-preview`, `web-search`,
  `web-story-editing`: retired. Every requirement is removed or moved.

## Impact

- **Code:**
  - `apps/app` is deleted;
  - `packages/shared` loses code only the Expo app used;
  - root `package.json`, `.gitignore`, `.prettierignore` and `supabase/config.jsonc`
    change;
  - `pnpm-lock.yaml` shrinks.
- **Dependencies:** removed only, none added.
- **Docs:** README, CLAUDE.md, `openspec/config.yaml` and the specs.
- **Cloud:** the Auth Site URL and the redirect list are changed by the user in the
  Supabase dashboard. No migration and no function deploy.
- **RLS:** none.
- **Cost:** none. Smaller installs and CI runs.
- **Privacy:** none. The `youandme://` redirect is removed from the allow-list, so fewer
  places can receive a sign-in redirect.
- **Phones:** the Expo Go app on the couple's phones stops being updated. They already use
  the installed web app.

## Follow-ups

- Photo zoom in the web viewer: pinch and double tap. The web viewer relies on the
  browser's zoom for now.
- Remove translation keys used only by the Expo app.
- A native app, if it is ever needed again, starts from the `expo-app-final` tag through
  its own proposal.
