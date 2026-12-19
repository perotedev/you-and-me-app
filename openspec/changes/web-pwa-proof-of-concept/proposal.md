# Proposal

## Why

The couple wants a more refined, softer look (gradients, tinted cards, serif display type,
animated details) and an app that is easy to install and update. A web app built with
React and web styling libraries (Tailwind, React Bits) gives far more design freedom than
React Native. As an installable PWA it would also remove the Expo Go limits (Google
sign-in hangs on the phone), app store fees and the need for a development build.

Moving the whole app to the web is a large rewrite, and the riskiest parts depend on the
phones: installing on iPhone, Google sign-in inside an installed app, web push on iOS,
and whether a photo picked in the browser keeps its date and location. This change builds
a small proof of concept so the couple can test exactly those points on their own phones
before deciding to migrate.

Roadmap phase: an exploration before the AI changes (8, 11, 13, 14) and before the visual
changes discussed on 2026-12-18. If the couple approves the proof of concept, the
migration is planned as its own changes, screen by screen. If not, `apps/web` is deleted
and the visual work goes to the Expo app instead.

## What Changes

- A new workspace app, `apps/web`, built with Vite, React and TypeScript, styled with
  Tailwind and a few React Bits components, and installable as a PWA (manifest, icons,
  service worker). It uses the same Supabase project and the `shared` package (types,
  translations, celebration rules, story grouping). The Expo app is not changed.
- Screens in the proof of concept, all in en, pt-BR and es:
  - Sign-in with an e-mail code and with Google, the same accounts as the app.
  - Home with a "together" hero: both profile photos, "together for X years, Y months,
    Z days" since the first chapter, a live clock, and the next special date.
  - The Story timeline, read only, in the new soft style (gradient background, tinted
    cards, serif titles, photo thumbnails with skeletons).
  - A photo viewer: tapping a photo on the Home, the Story or the gallery opens it full
    size, with the other photos of the same list a swipe away. As in the app, it shows
    where the photo belongs (moment or milestone, its date and description, the chapter,
    the day it was taken) and a Share button (the phone's share sheet, or a download).
  - The gallery, read only, as the Photos tab: the couple's photos newest first, a page at
    a time, as in the app's Gallery tab.
  - Settings, replacing the first "App" tab: the member's name, language, appearance
    (palette), celebration reminders (monthiversary and e-mail), install help, the push
    test, the photo check and sign-out. The rest of the app's Settings stays in the app,
    and the page says so.
  - A photo check, as a small temporary section of Settings: the member picks photos, and
    the page shows whether each one still has its date and its location. It runs only in
    the browser and uploads nothing.
  - Install help: an install button where the browser offers one (Android), and the steps
    for iPhone (Share → Add to Home Screen).
  - A push test: turn on notifications on this device, then send a test notification to
    your own devices.
- Backend for the push test: a `push_subscriptions` table with RLS, a `send-test-push`
  Edge Function that checks the member's session, and VAPID keys as Supabase secrets.
- Hosting on Cloudflare Pages (free plan, `*.pages.dev` address), built from GitHub on
  each push. The page asks search engines not to index it.

Out of scope: creating or editing chapters, milestones, moments and photos; uploads,
including the profile photo; editing or leaving the couple; invites; connecting Google
Drive; deleting the account; celebration reminders on the device; and a custom domain. The proof of concept does not replace the Expo app, and nobody is moved off it.

## Capabilities

### New Capabilities

- `web-preview`: the installable web preview of the app: sign-in, the "together" Home,
  the read-only Story and gallery, the photo viewer, Settings (simple profile settings,
  install help, the photo check and sign-out).
- `web-push`: registering a device for web push and sending a test notification to the
  member's own devices.

### Modified Capabilities

None. The Expo app and its specs do not change.

## Impact

- **New code:** `apps/web` (new workspace app), a new migration and pgTAP test for
  `push_subscriptions`, a new Edge Function `send-test-push`, regenerated database types,
  translation keys under `web.*`, and a README section for the web app.
- **New dependencies (each to approve before install):** in `apps/web`: `vite`,
  `@vitejs/plugin-react`, `react`, `react-dom`, `react-router`, `tailwindcss`,
  `@tailwindcss/vite`, `motion` (used by the React Bits components), `vite-plugin-pwa`,
  `exifr`, `react-i18next`, and fonts `@fontsource/playfair-display` and
  `@fontsource-variable/plus-jakarta-sans`. In the Edge Function: a web push library
  (`npm:web-push`, or `jsr:@negrel/webpush` if the first does not run in Supabase's Deno).
  React Bits components are copied into the repo, not installed.
- **External setup by the user:** a Cloudflare account with a Pages project linked to the
  GitHub repository and three public build variables; VAPID keys generated locally and set
  as Supabase secrets; the Pages address added to Supabase Auth's redirect URLs.
- **Data the preview writes:** besides push registrations, only the member's own simple
  profile settings (name, palette, monthiversary and e-mail reminders), with the same
  `profiles` updates and RLS as the app. The gallery and the viewer use what the app
  already has: the `gallery_page` function and the `media-view-links` Edge Function for
  full photos kept in Drive. No new migration or function for these.
- **RLS:** a new table with RLS on: members see, add and delete only their own
  subscriptions in their own couple. The function reads subscriptions with the service
  role, only for the caller.
- **Cost:** Cloudflare Pages free plan; web push is free (the browser vendors' push
  services); no AI calls; storage and bandwidth as in the app (thumbnails through the same
  short-lived links). No change to the Supabase plan.
- **Privacy:** the site is public, but every piece of data still comes through the
  member's own session and RLS, as in the app. Full-size photo links are short-lived, as
  in the app. The photo check reads metadata in the
  browser only and does not send or store photos, dates or locations, and never shows
  coordinates. Push subscription endpoints are treated like tokens: never logged.

## Follow-ups

- `supabase/tests/account_deletion.test.sql` (tests 14 and 17) fails now and then: both
  couples are created in one transaction, so `prepare_account_deletion` orders them by
  equal timestamps. Found while running the database tests for this change; it is older
  than this change and is left for a fix of its own (a tie-breaker in the order, or distinct
  timestamps in the test).
