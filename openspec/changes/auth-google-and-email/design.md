# Design: auth-google-and-email

## Context

- The app is an Expo Router app (`apps/app/src/app`) with a `LocaleProvider`, a home screen
  and a Settings screen. Web uses `output: "server"`, so screens also render on the server.
- `packages/shared` exposes `createSupabaseClient(url, anonKey, options?)` with no auth
  options; the caller injects them. AsyncStorage, `expo-web-browser` and `expo-linking` are
  already installed.
- `supabase/` has no migrations yet. `config.jsonc` still has the init defaults: confirmations
  off, minimum password length 6, `site_url` `http://127.0.0.1:3000`, no Google provider.
- Cloud project `you-and-me` (São Paulo): Google provider enabled with the Web OAuth client,
  custom SMTP through Resend (`noreply@perotedev.com`), Redirect URLs `youandme://**`,
  `http://localhost:8081/**` and `exp://**`. The Google consent screen is in Testing mode.
- A phone cannot reach the PC's `127.0.0.1:54321`, and Google refuses LAN IPs as redirect
  URIs. Local Supabase therefore serves web and database tests. Phone tests, and Google
  sign-in on a phone, run against the cloud project.

## Goals / Non-Goals

**Goals:**
- One callback route handles every auth link and OAuth return, on native and web.
- Route protection is declarative, so later screens are private by default.
- Auth errors reach the user only as translated, non-revealing messages.
- The account language has one write path from the app.

**Non-Goals:**
- Encrypting the session at rest on the device (Follow-up, see Risks).
- Component test runner for screens: flows are verified by hand, as decided in setup-monorepo.

## Data Model

First migration: `supabase/migrations/<timestamp>_profiles.sql`, idempotent.

**Table `public.profiles`**

| Column         | Type        | Rules                                                          |
| -------------- | ----------- | -------------------------------------------------------------- |
| `id`           | uuid        | PK, references `auth.users(id)` on delete cascade              |
| `display_name` | text        | not null, default `''`, `char_length(display_name) <= 80`      |
| `avatar_url`   | text        | null                                                           |
| `locale`       | text        | not null, default `'en'`, check in `('en','pt-BR','es')`       |
| `created_at`   | timestamptz | not null, default `now()`                                      |
| `updated_at`   | timestamptz | not null, default `now()`, set by trigger on update            |

No extra indexes: every access is by primary key.

**RLS** (enabled):
- `profiles_select_own`: `for select to authenticated using (id = (select auth.uid()))`.
- `profiles_update_own`: `for update to authenticated using (id = (select auth.uid()))
  with check (id = (select auth.uid()))`.
- No insert or delete policy, so clients cannot create or delete rows.
- Column grants: `revoke update on public.profiles from authenticated, anon`, then
  `grant update (display_name, avatar_url) on public.profiles to authenticated`. `locale`
  changes only through the trigger below; `id` and timestamps never change from a client.
- Deviation from the "policy by couple_id" rule: profiles belong to a person, and couples do
  not exist yet. `couple-space-and-invite` adds a policy letting partners read each other's
  profile.

**Functions and triggers** (all `security definer` set `search_path = ''`, created with
`create or replace`; triggers dropped `if exists` and recreated):
- `public.normalize_locale(text) returns text`, immutable: the value if it is `en`, `pt-BR` or
  `es`, otherwise `en`.
- `public.handle_new_user()`, `after insert on auth.users`: inserts the profile from
  `raw_user_meta_data`: `full_name`/`name` (Google; empty for e-mail accounts),
  `avatar_url` (Google), `normalize_locale(locale)`. `on conflict (id) do nothing`.
- `public.handle_user_metadata_change()`, `after update of raw_user_meta_data on auth.users`:
  when `locale` changed, sets `profiles.locale = normalize_locale(new locale)`.
- `public.set_updated_at()`, `before update on public.profiles`.

## Decisions

1. **Supabase client in the app** (`apps/app/src/lib/supabase.ts`), built with
   `createSupabaseClient` and these auth options: `storage` AsyncStorage, `persistSession`
   and `autoRefreshToken` true, `detectSessionInUrl` false (the callback route handles URLs),
   `flowType: 'pkce'`. On native, an `AppState` listener calls `startAutoRefresh` and
   `stopAutoRefresh` on foreground and background. During the web server render there is no
   storage: the client is created with `persistSession: false` there, and the session is only
   read in the browser. *Alternative:* `expo-secure-store`. Rejected for now: it does not run
   on web and has a 2 KB value limit that the session exceeds.

2. **`AuthProvider` + `Stack.Protected` route groups.** The provider exposes `session`,
   `user` and `isLoading` from `getSession()` and `onAuthStateChange`. The splash stays up
   until both the locale and the session are known. Routes:
   - `(auth)/sign-in` (e-mail, then code): guarded by `!session`.
   - `complete-profile` (name step): guarded by `session && !profile.display_name`.
   - `(app)/index` (home moves here): guarded by `session && profile.display_name`.
   - `settings`, `auth/callback`: reachable in every state.

   The provider also loads the user's `profiles` row after sign-in, so the guards know whether
   the name step is needed, and refreshes it after the name is saved.

   Each guard sets `redirectTo` to the screen for the current state ((auth), complete-profile
   or (app)). Without it, Expo Router 58.1 falls back to the navigator's anchor (found during
   implementation: a signed-in user without a name landed on Settings). *Alternative:*
   `<Redirect>` in each layout. Rejected: guards keep every new screen private unless it is
   placed outside `(app)`.

3. **One redirect target, built with `Linking.createURL('auth/callback')`,** for e-mail links
   and the Google return. It becomes `exp://<lan-ip>:8081/--/auth/callback` in Expo Go, `youandme://auth/callback` in a
   build and `http://localhost:8081/auth/callback` on web, all covered by the Redirect URLs
   already configured. The screen reads `code` from the URL and calls
   `exchangeCodeForSession`. `error_code` values such as `otp_expired`, and a failed exchange
   (link opened on another device, so no PKCE verifier), show the "link no longer valid here"
   state pointing to the code and to sending a new e-mail.

4. **Google on native:** `signInWithOAuth({ provider: 'google', options: { redirectTo,
   skipBrowserRedirect: true } })`, then `WebBrowser.openAuthSessionAsync(url, redirectTo)`.
   On `success`, the code from the returned URL goes to `exchangeCodeForSession`.
   `cancel`/`dismiss` returns quietly to sign-in. **On web:** the same call without
   `skipBrowserRedirect`, so the page goes to Google and comes back to `auth/callback`. No
   extra scopes are passed, so Supabase requests only `openid email profile`.

5. **E-mail link flow:** `signInWithOtp({ email, options: { emailRedirectTo,
   shouldCreateUser: true, data: { locale } } })` sends one e-mail with `{{ .ConfirmationURL }}`
   and `{{ .Token }}` (6 digits). The link returns to `auth/callback`; the code goes to
   `verifyOtp({ email, token, type: 'email' })` on the same sign-in screen. With
   `shouldCreateUser: true` the answer is identical for known and unknown addresses. `data` only
   applies when the account is created, so later e-mails use the stored account language.
   Resend is allowed after 60 seconds (button disabled with a countdown).
   *Alternative:* separate sign-up and sign-in screens with `shouldCreateUser: false` on
   sign-in. Rejected: it reveals unknown addresses and doubles the screens.

   **Name step:** `complete-profile` validates with `displayNameSchema` and updates
   `profiles.display_name` directly (the column grant allows it), then refreshes the profile.

6. **Account language: one write path.** The app only ever calls
   `auth.updateUser({ data: { locale } })`. It does so on `SIGNED_IN` when the user's metadata
   `locale` differs from the app language, and whenever the language changes while signed in.
   The trigger mirrors it into `profiles.locale`. Auth e-mails read the same metadata
   (`.Data.locale`), so e-mails and profile can never disagree.

7. **Localized auth e-mails** in `supabase/templates/{confirmation,magic_link}.html`
   (Supabase sends "confirmation" to a new address and "magic link" afterwards), one file per
   type, each with the link and the code, with `{{ if eq .Data.locale "pt-BR" }}…{{ else if eq .Data.locale "es" }}…
   {{ else }}…{{ end }}` branches. Local: `config.jsonc` `auth.email.template.*.content_path`.
   Cloud: the same HTML pasted into Authentication → Emails. Subjects: see Open Questions.

8. **Forms and errors in `shared`:** Zod schemas `emailSchema`, `otpCodeSchema` (exactly 6
   digits) and `displayNameSchema` (1–80 characters, trimmed), whose error messages are i18n
   keys. A pure `authErrorKey(code)` maps Supabase error codes (`otp_expired`,
   `over_email_send_rate_limit`, `email_address_invalid`, `validation_failed`, …) to i18n keys, with a generic fallback. Raw server
   messages are never shown or logged.

9. **Local auth config** (`config.jsonc`): `site_url` `http://localhost:8081`;
   `additional_redirect_urls` `youandme://**`, `exp://**`, `http://localhost:8081/**`;
   `email.enable_confirmations` true; `email.otp_length` 6, `otp_expiry` 3600 and
   `max_frequency` `60s`; Google provider enabled
   with `env(SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID)` and
   `env(SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET)` from the git-ignored `supabase/.env`, and
   `skip_nonce_check` true (required locally). Local e-mails land in the Mailpit viewer
   (`http://127.0.0.1:54324`). **Cloud:** the same OTP length, expiry and resend interval,
   checked in the dashboard.

10. **Sign-out:** `signOut({ scope: 'local' })`, ending only this device's session, from an
    Account section in Settings that shows the signed-in e-mail.

11. **Development environments:** `.env` keeps the local stack (web and database tests).
    `.env.local`, git-ignored and loaded with priority by Expo, holds the cloud URL and
    publishable key for phone and Google tests. The README documents both.

## Risks / Trade-offs

- [PKCE ties the e-mail link to the device that asked for it: opened elsewhere it cannot
  create a session] → the same e-mail carries a 6-digit code to type on the app's device; the
  callback explains this instead of showing a bare error.
- [Some mail scanners (Microsoft 365 Safe Links, corporate gateways) open links before the
  person, using up the one-time link and its code] → "send a new e-mail" is always one tap
  away. Follow-up: a hosted web page at the redirect that only verifies after a tap.
- [The session, including the refresh token, sits unencrypted in AsyncStorage] → acceptable
  for the two-person pilot; before store release, move native storage to an encrypted
  adapter (Follow-up).
- [The Google consent screen is in Testing mode: only listed test users can use Google]
  → the pilot users are listed or use e-mail; publishing the consent screen happens in
  `google-drive-storage`.
- [Auth e-mails limited to 30 per hour in the cloud] → enough for the pilot; local work uses
  Mailpit with no limit.
- [`exp://` URLs change with the PC's LAN IP] → covered by the `exp://**` wildcard.
- [Server render on web has no storage] → no session-dependent output on the server; the
  splash/loading state covers it.
- [Free cloud project pauses after a week without use] → restore from the dashboard; noted
  in the README.

## Migration Plan

1. Apply locally with `pnpm supabase db reset`; run `pnpm supabase test db`; regenerate types
   with `pnpm db:types`.
2. Cloud: the user links the project (`pnpm supabase link --project-ref embasqilbossmmfoojwt`,
   which asks for the database password) and runs `pnpm supabase db push`.
3. Rollback: there is no user data yet; drop the triggers, functions and `profiles` with a
   new migration.

## Open Questions

None left. Resolved in task 3.2: Supabase Auth evaluates `{{ .Data.locale }}` conditionals in
e-mail **subjects** as well as bodies (checked locally in Mailpit), so subjects are localized.
