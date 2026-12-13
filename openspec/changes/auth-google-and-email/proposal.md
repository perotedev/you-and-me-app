# Proposal: auth-google-and-email

## Why

Everything in the app belongs to a couple, and a couple is made of two signed-in people, so
no feature after this one can exist without accounts. The two pilot users need different
paths: one has a Google account, the other uses an Outlook address, so e-mail sign-in is a
first-class path, not a fallback.

**Roadmap phase:** 1. Foundation, change 2. Depends on `setup-monorepo` and
`app-localization` (both archived). Unblocks `couple-space-and-invite`.

## What Changes

- **Sign in with an e-mail link, no password.** The person enters an e-mail address and gets
  an e-mail with a sign-in link and a 6-digit code (for when the e-mail is read on another
  device than the app). A new address creates the account on first use; a known one signs in.
  The answer is the same for both.
- **Name on first sign-in:** when the account has no name yet (every new e-mail account),
  the app asks for it before showing the home screen.
- **Sign in with Google** through the browser OAuth flow (PKCE), so it works in Expo Go on
  Android and iPhone and on web, with no native Google SDK and no development build. Scopes:
  profile and e-mail only.
- **Session:** stays valid across app restarts, refreshes itself while the app is in the
  foreground, and ends on sign-out.
- **Protected app:** signed-out people only see the sign-in screens (plus language
  Settings). Signed-in people never see them.
- **Profile:** each account gets a `profiles` row (display name, avatar URL, language),
  created automatically on sign-up, readable and editable only by its owner for now.
- **Language on the account:** the app language is stored on the account, so the
  sign-in e-mails, sent by Supabase Auth through Resend, arrive in
  that person's language (en, pt-BR or es; English for anything else). This fulfils the
  `app-localization` hand-off ("auth must store the language in profiles").
- **Development setup:** local Supabase for e-mail flows (e-mails land in the local mail
  viewer) and the cloud project for Google sign-in on a phone, documented in the README.

## Capabilities

### New Capabilities

- `user-auth`: account creation and sign-in with an e-mail link (or its code) or Google,
  the name step on first sign-in, session lifetime, sign-out, and which screens a signed-out
  or signed-in person can reach.
- `user-profile`: the per-account profile (display name, avatar, language), who can read and
  change it, and how the account language reaches auth e-mails.

### Modified Capabilities

None. `app-localization` keeps its requirements: the device-stored choice still drives the
interface; this change adds a copy of the active language on the account.

## Out of Scope

- The couple, invitations and reading the partner's profile: `couple-space-and-invite`
  (change 3) adds the couple-scoped profile policy.
- Passwords (sign-in with password, password reset), Sign in with Apple, native Google
  sign-in, MFA.
- Changing the e-mail address from inside the app, and profile editing beyond the name step.
- A web confirmation page that only consumes the link after a tap, protecting against mail
  scanners that open links (Follow-up, once the web app is hosted).
- Account deletion. Required before store release (Follow-up).
- Google sign-in on a phone: Expo Go cannot receive the OAuth redirect back into the app
  (it hangs after the account is chosen), so it is tested in a development build with the
  `youandme://` scheme (Follow-up, found during the phone test). Google is verified on web,
  local and cloud.
- The Google account chooser shows the project domain (`<ref>.supabase.co`) instead of the app
  name. A Supabase custom domain (paid add-on) fixes it before store release (Follow-up, found
  during implementation).
- Google Drive scopes: requested later, incrementally, in `google-drive-storage`.
- Translated app e-mails other than Supabase Auth's (invites in change 3, reminders in 12).

## Impact

- **Code:** `apps/app` (auth screens, session handling, route protection, OAuth and deep
  link callback), `packages/shared` (Zod schemas for the auth forms, client options),
  `supabase/` (first migration: `profiles` table and triggers; auth config; localized e-mail
  templates), README.
- **Dependencies:** none expected. The app already has `@supabase/supabase-js` (through
  `shared`), `expo-web-browser`, `expo-linking` and AsyncStorage. If one turns out to be
  needed, it is flagged first.
- **External configuration:** Supabase cloud e-mail templates and confirmation settings,
  checked in the dashboard (Google, Resend SMTP and redirect URLs are already set up).
- **RLS:** new table `profiles` with RLS on; select and update only where `id = auth.uid()`;
  no insert or delete from clients (a trigger creates the row). pgTAP tests prove that another
  user and an anonymous caller can neither read nor change someone else's profile.
- **Cost:** zero in money. Every e-mail sign-in sends one e-mail (rare, since sessions
  last). Auth e-mails count against the Supabase SMTP rate limit (30 per
  hour after custom SMTP) and the Resend free plan (100 per day, 3,000 per month). One small
  row per user in the database.
- **Privacy:** stores name, e-mail (in Supabase Auth), avatar URL from Google and language.
  No passwords are stored.
  Only profile and e-mail scopes are requested from Google. Tokens and the session stay in
  device storage and are never logged. Error messages never reveal whether an e-mail has an
  account.
