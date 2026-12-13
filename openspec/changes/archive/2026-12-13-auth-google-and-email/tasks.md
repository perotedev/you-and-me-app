# Tasks: auth-google-and-email

Prerequisites: `setup-monorepo` and `app-localization` archived; Docker running for the local
stack; cloud Google provider, Resend SMTP and Redirect URLs already configured.

## 1. Database

- [x] 1.1 Write the migration `supabase/migrations/<timestamp>_profiles.sql`: `profiles` table, RLS on, the two policies, column grants, `normalize_locale`, `handle_new_user`, `handle_user_metadata_change` and `set_updated_at` with their triggers, all idempotent (design, Data Model); verify that `pnpm supabase db reset` applies it twice in a row without errors
- [x] 1.2 Write `supabase/tests/profiles.test.sql` (pgTAP): a new user gets one profile with name, avatar and normalized locale from metadata (including Google's `full_name`); a metadata `locale` change updates the profile and `fr` becomes `en`; the owner can read and update `display_name`; the owner cannot update `locale` or `id` directly; another user and `anon` can neither read nor update the profile; insert and delete are refused; verify that `pnpm supabase test db` passes and the existing `rls_enabled` test still passes
- [x] 1.3 Regenerate the types with `pnpm db:types`; verify that `profiles` appears in `packages/shared/src/database.types.ts` and that `pnpm typecheck` passes

## 2. Shared logic

- [x] 2.1 Add the Zod schemas `emailSchema`, `otpCodeSchema` (exactly 6 digits) and `displayNameSchema` (1–80 characters, trimmed) to `shared`, with i18n keys as error messages, and Vitest tests for valid input, invalid e-mail, 5- and 7-digit or non-numeric codes, and empty, whitespace-only and 81-character names; verify that `pnpm --filter shared test` passes
- [x] 2.2 Add `authErrorKey(code)` mapping Supabase error codes to i18n keys, with a generic fallback, and tests for `otp_expired`, `over_email_send_rate_limit`, `email_address_invalid`, `validation_failed` and an unknown code; verify that the tests pass
- [x] 2.3 Add the `auth` and `account` catalog groups (sign-in texts, code entry, resend countdown, name step, validation and error messages, "check your inbox", "link no longer valid here") to `en.json`, `pt-BR.json` and `es.json`; verify that the catalog parity test passes

## 3. Supabase configuration

- [x] 3.1 Update `supabase/config.jsonc` (design, decision 9): `site_url`, redirect URLs, confirmations on, OTP length 6, expiry 3600 and resend interval 60s, Google provider with `env()` secrets and `skip_nonce_check`; add the two variable names, without values, to a committed `supabase/.env.example`; verify that `pnpm supabase stop && pnpm supabase start` works without `supabase/.env` and that `pnpm check:secrets` passes
- [x] 3.2 Write `supabase/templates/confirmation.html` and `magic_link.html`, each with the link and the 6-digit code and en, pt-BR and es branches on `.Data.locale`, and point `config.jsonc` at them; verify in Mailpit that a first sign-in with `locale` `pt-BR`, `es` and `fr` gets Portuguese, Spanish and English bodies, that a second sign-in gets the magic link template, and record whether a templated subject works (design, Open Questions)

## 4. App: session and routes

- [x] 4.1 Create `src/lib/supabase.ts` (design, decision 1) with the AppState auto-refresh and the server-render guard; verify that `pnpm --filter app typecheck` passes and that `expo export --platform web` still succeeds
- [x] 4.2 Create the `AuthProvider` (session and profile) and restructure routes into `(auth)`, `complete-profile` and `(app)` with `Stack.Protected`, moving the home screen into `(app)` and keeping the splash up until locale and session are known; verify on web that a signed-out visit to `/` lands on sign-in
- [x] 4.3 Create the `auth/callback` route that exchanges the `code`, with the "link no longer valid here" state (expired link, or opened on another device); verify on web with links from Mailpit, including an expired one and one opened in a different browser

## 5. App: screens

- [x] 5.1 Build the sign-in screen: e-mail field and "Send link" with client validation, then the "check your inbox" state with the 6-digit code field, resend with a 60-second countdown, and links to Settings; `locale` goes in the metadata; verify on web against the local stack that the e-mail arrives in Mailpit and that both the link and the code sign in
- [x] 5.2 Build the `complete-profile` name step; verify on web that a new e-mail account is asked for its name, that empty and 81-character names are refused, and that the home screen opens after saving and the profile row has the name
- [x] 5.3 Add "Continue with Google" (design, decision 4) to the sign-in screen; verify on web against the local stack (with `supabase/.env` filled by the user) that a Google sign-in creates the account, skips the name step, and that cancelling leaves the app signed out
- [x] 5.4 Add the Account section to Settings (signed-in e-mail and "Sign out") and the account language sync on sign-in and on language change (design, decision 6); verify on web that switching to Español while signed in changes `profiles.locale` to `es`, and that signing out returns to sign-in and stays there after a reload

## 6. Cloud and devices

- [x] 6.1 Cloud dashboard: paste the two templates ("Confirm signup" and "Magic link"), set OTP length 6, expiry 3600 and the 60-second interval, and confirm that "Confirm email" is on (done in the browser with the user signed in); verify by reading the settings back
- [x] 6.2 With the user: link the project and run `pnpm supabase db push`; verify that the `profiles` table and triggers exist in the cloud project
- [x] 6.3 Document in the README the local vs cloud setup (`.env`, `.env.local`, `supabase/.env`, Mailpit, phone tests against the cloud) and how to apply migrations to the cloud; verify by following the steps from a clean `.env.local`
- [x] 6.4 Walk through the specs on a phone in Expo Go against the cloud: e-mail link sign-in with an Outlook address, the code typed from a computer, the name step, closing and reopening the app, Portuguese and Spanish e-mails, sign-out (Google on a phone moves to a development build: Expo Go cannot receive the OAuth redirect; see the proposal's Follow-ups); verify that all behave as described and that `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm supabase test db` pass

## Workflow follow-up

- Archive the change after review; `user-auth` and `user-profile` become main specs.
- Follow-ups recorded in the proposal and design: account deletion, an encrypted session
  store and a tap-to-confirm web page for e-mail links, before store release.
