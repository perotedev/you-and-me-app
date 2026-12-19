# Design

## Context

- The Expo app (`apps/app`) reads all its data from Supabase with the member's session.
  RLS does the access control, so a second client on the same project needs no new
  server rules for reading.
- `packages/shared` already has what the preview needs and no React Native code:
  - `story/timeline.ts`: grouping by chapter and ordering;
  - `celebrations`: next dates;
  - `theme/palettes.ts`: the rose, blue and neutral palettes;
  - the i18n catalogs;
  - Zod schemas;
  - `database.types.ts`.
- Sign-in today is an e-mail code (`signInWithOtp` + `verifyOtp`) and Google through
  `signInWithOAuth` with PKCE. The e-mail code needs no redirect, which makes it the safe
  path inside an installed iPhone app.
- Edge Functions use `_shared/http.ts` (`caller`, `preflight`, `readJson`, `reply`) to
  check the session and validate input. Tables follow the `couple_id` +
  `is_couple_member` RLS pattern.

## Goals / Non-Goals

**Goals:**
- Answer, on real phones, the questions that decide the migration:
  - Does installing work on Android and on iPhone?
  - Does Google sign-in come back into an installed iPhone app?
  - Does web push arrive on iPhone?
  - Does a photo picked in the browser keep its date and its GPS?
  - Does the new look feel right?
- Keep the preview small and throwaway-safe: no writes to the couple's data except the
  member's own simple profile settings (decision 9), and no change to the Expo app.

**Non-Goals:**
- No offline data. The service worker caches the app shell only, which installability
  requires.
- No server-side rendering and no web framework beyond Vite and React Router.
- No reuse of React Native components through react-native-web. The point is to try
  DOM-native styling.

## Decisions

### 1. `apps/web` as a Vite + React SPA in the workspace

- **Stack:** Vite, React 19, TypeScript strict, React Router (data routes), and Tailwind
  v4 through `@tailwindcss/vite`. It reuses the repo's `tsconfig.base.json`, ESLint
  (including the i18next literal-string rule) and Prettier.
- **Workspace scripts:** `pnpm --filter web dev` and `build`. The root `typecheck`,
  `lint` and `test` already go through Turborepo, so `apps/web` joins them by defining
  those scripts.
- **Shared code:** `apps/web` depends on `shared` (`workspace:*`) and imports its
  TypeScript source directly. Vite compiles it.

*Alternatives:* Next.js. It brings a server, and it is not needed for a static PWA on
Pages. Expo web plus "DOM components" would keep one codebase, but it would not test a
true web stack.

### 2. Supabase client and auth

- **Client:** `createClient(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)`. Both values are
  public. The session is kept in `localStorage`, which supabase-js uses by default on the
  web.
- **E-mail code:** the same `signInWithOtp` and `verifyOtp` calls and the same error
  mapping (`auth/errors.ts`) as the app.
- **Google:** `signInWithOAuth({ provider: 'google', options: { redirectTo: <origin>/auth/callback } })`
  with PKCE. The callback route exchanges the code.
- **Redirect URLs:** the Pages address and `http://localhost:5173/**` are added to
  Supabase Auth's redirect URLs. The local one goes in `supabase/config.jsonc`. The user
  adds the cloud one in the dashboard.
- **Not in a couple:** a signed-in person without a couple gets a static message, because
  creating a space stays in the app.

*Risk being tested:* inside an installed iPhone PWA, the Google page may open in Safari,
and the session may land there instead of in the app. If it does, the e-mail code is the
answer for iPhone, and the result is recorded in the evaluation.

### 3. Look and React Bits

- **Theme:** the palette comes from `shared` by the member's `profiles.gender`, as in the
  app. It is exposed as CSS variables (`--accent`, `--tint` and so on), and Tailwind
  reads them. There are soft vertical gradients per palette (rose: `#fff5f8 → #fde7ef`;
  blue and neutral are the equivalents), cards on `color-mix(in oklab, var(--accent) 6%, white)`,
  borders at 12%, shadows tinted with the accent, radius 20 to 24 px, and pill chips.
- **Type:** Playfair Display for titles and big numbers, Plus Jakarta Sans for text,
  loaded locally through Fontsource (no Google Fonts request, for privacy).
- **React Bits:** its license is "MIT + Commons Clause": use inside an app is allowed, and
  selling or redistributing the components on their own is not. The user approved using
  it on these terms. Three TypeScript + Tailwind components are copied into
  `src/components/bits/react-bits/` with the license (`LICENSE.md`) and a header naming
  the source: `CountUp` (roll mode, for the counter), `BlurText` (the couple's name) and
  `SoftAurora` (a WebGL aurora behind the hero, in the member's palette). They need only
  `motion`, already a dependency; components that need `gsap` were left out. The only
  changes are formatting and small strict-TypeScript fixes; the folder is not linted.
  The fade-in for cards and the floating hearts are small `motion` components of our own.
  Everything respects `prefers-reduced-motion`; the aurora is not rendered when it is set.

### 4. PWA

- **Plugin:** `vite-plugin-pwa` with `strategies: 'injectManifest'`, so our own service
  worker (`src/sw.ts`) can precache the shell with Workbox and also handle `push` and
  `notificationclick`.
- **Manifest:** name "You & Me", `display: standalone`, theme and background colors from
  the rose palette, icons 192/512 plus maskable versions made from
  `branding/` assets. iOS also gets `apple-touch-icon` and
  `apple-mobile-web-app-capable` tags.
- **Install help:** Android uses the `beforeinstallprompt` event. iPhone is detected by
  user agent plus `navigator.standalone`, and gets illustrated steps. "Already installed"
  comes from `matchMedia('(display-mode: standalone)')`.
- **No indexing:** `robots.txt` disallows all and `<meta name="robots" content="noindex">`.

### 5. Data on the Home and Story

- **Story:** the preview runs the same queries as the app (chapters, milestones and
  moments with their media rows) and the same `shared` timeline grouping.
- **Thumbnails:** signed links from the `media` bucket (`createSignedUrls`, 1 hour), as in
  `supabaseStorage.viewUrls`. Thumbnails are always in Supabase Storage, even for Drive
  couples, so Drive is not needed.
- **Together counter:** a new pure function in `shared`,
  `togetherFor(start, today) → { years, months, days }`, based on calendar months (the
  31st becomes the last day of a shorter month). It has unit tests. The clock is
  `HH:MM:SS` from local midnight, updated every second with
  `requestAnimationFrame`/`setInterval`, and paused while the page is hidden.
- **Next special date:** the first item of `shared`'s `upcomingCelebrations(today, …)`,
  shown with "in N days".

### 6. Photo check

The photo check is a temporary section of Settings, not a tab: it only exists to answer
the metadata question and is removed if the app migrates. An `<input type="file" accept="image/*" multiple>` hands `File` objects to `exifr`, which
reads `DateTimeOriginal` (or `CreateDate`) and whether `latitude`/`longitude` exist. The
page lists file name, date or "missing", and "location: present/missing". Nothing is
uploaded, nothing is kept after the page closes, and coordinates are never rendered.

### 7. Web push

**Data model** (migration `…_push_subscriptions.sql`, idempotent):

```sql
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  couple_id uuid not null references public.couples (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
-- select / insert / delete: user_id = auth.uid() and is_couple_member(couple_id)
-- no update policy (re-subscribe = delete + insert); grants: select, insert, delete to
-- authenticated; all to service_role.
```

The endpoint is unique, so registering the same browser again replaces its row: the
client deletes it by endpoint first, then inserts. A pgTAP test covers:
- own rows only;
- a partner's rows invisible and not deletable;
- another couple's rows refused;
- a former member's insert refused;
- RLS enabled.

**Client:**
- `pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: VITE_VAPID_PUBLIC_KEY })`
  runs only after the member taps "Turn on notifications". Then the row is inserted
  through supabase-js under RLS.
- "Turn off" unsubscribes and deletes the row.

**Edge Function `send-test-push`** (`verify_jwt` off in config, session checked by
`caller`, as the other functions do):
- It validates an empty body with Zod.
- It loads the caller's rows with the service role, filtered by `user_id = caller`.
- It sends `{ title, body, url: '/' }` in the caller's profile language from the shared
  catalogs, synced into `_shared` by `functions:shared`.
- It uses VAPID keys from the secrets `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and
  `VAPID_SUBJECT`.
- It deletes rows that return 404 or 410.
- It returns `{ sent, removed }` and logs only those counts.
- One test per member every 30 seconds, kept in memory per instance, which is enough for a
  test button.

**Library:** `npm:web-push`. If it fails in Supabase's Deno runtime, the fallback is
`jsr:@negrel/webpush`. Either one is asked for before install.

**Service worker:** `push` shows the notification with the app icon, and
`notificationclick` focuses or opens the app at the given URL.

*Alternatives:* a third-party push service (OneSignal or Firebase). It adds an account,
an SDK and tracking for something VAPID does directly.

### 8. Tabs, gallery and photo viewer

- **Tabs:** Home, Story, Photos (the gallery) and Settings. The first "App" address
  `/app` redirects to `/settings`, and the photo check has no route of its own.
- **Gallery:** the app's `gallery_page(target_couple, page_size, before_*)` function, 60
  photos per page, newest first, with the next page loaded when the end of the grid comes
  into view (`IntersectionObserver`). Thumbnails come from signed links, as in decision 5,
  with skeletons while they load and an empty state when there are no photos.
- **Photo viewer:** one full-screen dialog used by the Home's recent photos, the Story
  thumbnails and the gallery. It gets the list and the index of the tapped photo:
  - Full links only when a photo is shown (and its neighbours): signed Storage links for
    photos kept in Supabase, the `media-view-links` Edge Function for photos in Drive, the
    same split as the app's `supabaseStorage.viewUrls(items, 'full')`.
  - The thumbnail stays visible under a skeleton until the full photo loads.
  - Close button and Esc; previous and next by arrow keys, buttons and a horizontal drag
    (`motion`); focus moves into the dialog and back to the tapped photo on close.
  - A Drive photo whose connection is gone shows "photo not available" instead.
  - **Photo info**, as the app's `PhotoInfo`: the moment's title and dates (or the
    milestone's name and date), the moment's description, the chapter from `shared`'s
    `chapterFor` (or "before the first chapter"), and "taken on" from `photoDay(taken_at)`.
    Each photo carries its entry id and `taken_at`; the details come from the couple data
    the Home and Story already load (the gallery loads it too).
  - **Share**, as the app's `share.web.ts`: fetch the full photo through its short-lived
    link, then `navigator.share({ files })` when the browser can share files, otherwise
    download it as a JPEG. Closing the share sheet is not an error.
  - Animations are off under `prefers-reduced-motion`.

### 9. Settings

- **Kept in the preview:** the member's name (validated by `shared`'s
  `displayNameSchema`), the language, the appearance (palette by `profiles.gender`), the
  monthiversary and e-mail celebration reminders, install help, the push test, the photo
  check, and the account (signed in as, sign out).
- **How they save:** the same `profiles.update(...).eq('id', user.id)` calls as the app,
  under the same RLS, then the profile is loaded again so the palette and the Home change
  at once. The language is the app's choice (`device` or a locale), kept in
  `localStorage` through `shared`'s preference helpers.
- **Left in the app:** profile photo, editing or leaving the couple, invites, Google
  Drive, deleting the account, and celebration reminders on the device. Settings lists
  them under "Change these in the app".

### 10. Hosting on Cloudflare Pages

- **Project:** a Pages project linked to the GitHub repository. Build command
  `pnpm install --frozen-lockfile && pnpm --filter web build`, output `apps/web/dist`, and
  Node 22.
- **Build variables:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and
  `VITE_VAPID_PUBLIC_KEY`. All three are public values.
- **SPA fallback:** `public/_redirects` with `/* /index.html 200`.
- **Headers:** `public/_headers` sets `Cache-Control: no-cache` on `sw.js` and the
  manifest, so updates reach the phones.
- **Who does what:** the user creates the account and links the repository; I write the
  steps in `docs/external-services.md`.

## Risks / Trade-offs

- [Google sign-in in an installed iPhone PWA may land in Safari] → this is one of the
  questions being tested. The e-mail code works inside the PWA.
- [iOS keeps push only for installed PWAs, iOS 16.4+] → the push test says so, and the
  evaluation records it.
- [iOS may strip GPS from photos picked in the browser] → this is what the photo check
  measures. If GPS is stripped, splitting moments by place on iPhone would rely on dates
  only after a migration.
- [React Bits is "MIT + Commons Clause", not plain MIT] → allowed for use inside the app;
  the license and source stay with the copied files, and the components are never
  published as a library of their own.
- [A public site with the couple's data behind sign-in] → the same RLS as the app, no
  indexing, an unguessable `pages.dev` address, and no data written by the preview except
  the member's own push registrations.
- [Two clients to keep in sync if the migration does not happen] → the preview is
  isolated in `apps/web` and one migration. Removing it means deleting the folder,
  dropping the table in a new migration and deleting the function.

## Migration Plan

1. Merge the migration, push it to the cloud (with the user's approval), and regenerate
   the types.
2. Deploy `send-test-push` (approval). The user sets the VAPID secrets.
3. The user creates the Pages project and adds the redirect URL.
4. The couple tests on both phones and records the answers in the evaluation table
   (task 6).

**Rollback:** delete the Pages project, a migration that drops `push_subscriptions`,
delete the function and the `apps/web` folder.

## Open Questions

- The exact React Bits components can change during implementation, as long as they stay
  within the three roles in decision 3 (number, background, entrance) and use only
  `motion`.
