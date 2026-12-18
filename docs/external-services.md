# External services setup

Step-by-step configuration of every service outside this repository. Sections are ordered by
when the roadmap needs them; you do not have to set everything up now.

Researched in December 2026 against the official docs linked in each section. Dashboards
change often: if a menu name differs, search the linked page for the field name.

## Summary

| Service                        | Needed for                                            | Cost                       | Do it                                                        |
| ------------------------------ | ----------------------------------------------------- | -------------------------- | ------------------------------------------------------------ |
| GitHub                         | CI, backup of the code                                | Free                       | Now                                                          |
| Supabase (cloud)               | Real backend for the pilot                            | Free plan                  | Before testing on a phone with real data (change 2)          |
| Expo / EAS                     | Store builds, push credentials                        | Free plan                  | Before publishing or change 12 (development runs in Expo Go) |
| Google Cloud: sign-in          | "Sign in with Google"                                 | Free                       | Change 2                                                     |
| Domain name                    | Sender address for e-mails                            | ~US$10–15/year             | Change 2                                                     |
| Resend                         | Auth and app e-mails                                  | Free plan (limited volume) | Change 2                                                     |
| Google Cloud: Drive and Picker | Couple storage in Google Drive                        | Free                       | Change 6                                                     |
| AI provider                    | Media analysis, embeddings, chat                      | Pay per use                | Change 8 (provider still to decide)                          |
| Push notifications (APNs, FCM) | Reminders                                             | Free                       | Change 12                                                    |
| Apple Developer Program        | iOS builds on real devices outside Expo Go, App Store | US$99/year                 | When testing iOS development builds                          |
| Google Play Console            | Play Store                                            | US$25 once                 | Before publishing on Android                                 |
| Cloudflare Pages               | Hosting the PWA preview                               | Free                       | Web preview (`web-pwa-proof-of-concept`)                     |

## Where secrets live

Never in the repository. The pre-commit hook and CI (`pnpm check:secrets`) block it, but the
rule comes first.

| Secret                                         | Where it goes                                                               |
| ---------------------------------------------- | --------------------------------------------------------------------------- |
| Local Supabase URL and publishable key         | `apps/app/.env` (ignored by git)                                            |
| Cloud Supabase URL and publishable key         | `apps/app/.env` locally; EAS environment variables for builds               |
| Supabase secret/service key, database password | Password manager; GitHub Actions secrets only if CI needs them              |
| Supabase personal access token                 | GitHub Actions secret `SUPABASE_ACCESS_TOKEN`                               |
| Google OAuth client secret (web client)        | Supabase dashboard, Google provider settings                                |
| Resend API key                                 | Supabase dashboard SMTP settings; `supabase secrets set` for Edge Functions |
| Google refresh tokens (Drive)                  | Supabase Vault, written by the app's Edge Function, never by hand           |
| AI provider API key                            | `supabase secrets set` (Edge Functions only)                                |

Publishable/anon keys are designed to ship inside the app; RLS is what protects the data.
Service/secret keys bypass RLS and must never reach the app.

---

## 1. GitHub (now)

1. Create a **private** repository named `you-and-me` at https://github.com/new. Do not add a
   README, `.gitignore` or license: the repository already has them.
2. Push the existing commit:
   ```sh
   git remote add origin https://github.com/<your-user>/you-and-me.git
   git push -u origin main
   ```
3. Open the **Actions** tab and check that the `CI` workflow runs both jobs (`check` and
   `database`). The `database` job takes a few minutes the first time.
4. Optional but recommended: **Settings → Branches → Add branch ruleset** for `main` with
   "Require status checks to pass" (select `check` and `database`).
5. Recommended: **Settings → Code security → Secret scanning** and **Push protection** on.
   This is a second barrier, on GitHub's side, behind `check-secrets.mjs`.

## 2. Supabase cloud project (before change 2 is tested on a phone)

Docs: https://supabase.com/docs/guides/platform , pausing:
https://supabase.com/docs/guides/platform/free-project-pausing

1. Sign in at https://supabase.com/dashboard and **New project**.
   - Name: `you-and-me`.
   - Region: **South America (São Paulo)**, closest to the pilot users.
   - Database password: generate a strong one and save it in a password manager. It is not
     shown again.
   - Plan: Free.
2. **Project Settings → API keys**: note the project URL, the **publishable** key and the
   **secret** key. Only the URL and publishable key go into `apps/app/.env`.
3. **Project Settings → General**: note the **project ref** (the `xxxx` in
   `https://xxxx.supabase.co`).
4. Link the local CLI (asks for the database password):
   ```sh
   pnpm supabase login
   pnpm supabase link --project-ref <project-ref>
   ```
5. Do **not** create tables or enable extensions in the dashboard. Everything (pgvector,
   pg_cron, pgmq, Vault, tables, RLS) comes from migrations in `supabase/migrations`, applied
   with `pnpm supabase db push`. Dashboard changes create drift the migrations do not know about.
6. Deploying migrations from CI (later, once there are migrations): add GitHub Actions
   secrets `SUPABASE_ACCESS_TOKEN` (create at **Account → Access Tokens**),
   `SUPABASE_DB_PASSWORD` and `SUPABASE_PROJECT_ID`. See
   https://supabase.com/docs/guides/deployment/managing-environments . This will be planned
   as its own change; do not push migrations from two places at once.

**Free plan limits to keep in mind:**

- 500 MB database, 1 GB storage, 5 GB bandwidth per month (already in `openspec/config.yaml`).
- At most 2 active free projects per account.
- **A free project pauses after about a week with too little database activity.** During the
  pilot, regular use keeps it alive; after a pause, restore it from the dashboard (no data
  loss, but the app is offline until then). If this becomes a problem, the options are a
  scheduled ping or the Pro plan.

## 3. Expo / EAS (before publishing or change 12)

Docs: https://docs.expo.dev/develop/development-builds/introduction/

Development runs in **Expo Go** on Android and iPhone: Google sign-in uses the browser OAuth
flow (decision in `openspec/config.yaml`), so no development build and no Apple Developer
account are needed for it. EAS becomes necessary only for store builds, push notification
credentials (change 12) or a future feature that needs a native module outside Expo Go.

When that time comes:

1. Create an account at https://expo.dev/signup.
2. Log in and link the project:
   ```sh
   pnpm dlx eas-cli@latest login
   cd apps/app && pnpm dlx eas-cli@latest init
   ```
   `eas init` writes the EAS `projectId` into `app.json` (not a secret).
3. Android builds are free and install directly on the phone:
   `pnpm dlx eas-cli@latest build --profile development --platform android`.
4. iOS builds for a real iPhone require the **Apple Developer Program** (US$99/year).
5. Environment variables for builds: **expo.dev → project → Environment variables**, add
   `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` with the cloud values.

## 4. Google Cloud: sign-in (change 2)

Docs: https://supabase.com/docs/guides/auth/social-login/auth-google ,
https://supabase.com/docs/guides/auth/quickstarts/with-expo-react-native-social-sign-in

1. Create a project at https://console.cloud.google.com (name `you-and-me`).
2. **Google Auth Platform → Branding**: app name "You & Me", support e-mail, logo optional.
   Adding a logo triggers brand verification; skip it during the pilot.
3. **Audience**: user type **External**. While the app is in **Testing**, add both pilot
   accounts as **Test users**.
   Important for change 6: in Testing mode Google expires refresh tokens after 7 days, which
   would disconnect Drive every week. Before relying on Drive, switch the app to
   **In production** (see section 7).
4. **Data Access → Add or remove scopes**: `openid`, `.../auth/userinfo.email`,
   `.../auth/userinfo.profile`. Nothing else for sign-in (the project rule is "profile and
   e-mail only").
5. **Clients → Create client**, type **Web application** only (the browser OAuth flow needs no
   iOS or Android client and no SHA-1 fingerprint):
   | Type            | Fields                                                                                                                                                                                                                                                                                               |
   | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | Web application | **Authorized JavaScript origins**: `http://localhost:8081` (dev) and the production web URL later. **Authorized redirect URIs**: `https://<project-ref>.supabase.co/auth/v1/callback` and, for local tests, `http://127.0.0.1:54321/auth/v1/callback`. Save the **Client ID** and **Client secret**. |
6. In **Supabase → Authentication → Sign In / Providers → Google**:
   - Enable it, paste the **web** Client ID and Client secret.
   - Leave **Client IDs** and **Skip nonce check** alone: they are only for native sign-in.
7. **Supabase → Authentication → URL Configuration**:
   - **Site URL**: the production web URL once it exists (keep the default until then).
   - **Redirect URLs**: add `youandme://**` (the app scheme from `app.json`, used by
     builds), `http://localhost:8081/**` (web development) and `exp://**` (Expo Go during
     development). Remove `exp://**` before the pilot uses production data: only the app's
     own scheme and web URL should remain.

How it works (implemented in change 2): the app calls `signInWithOAuth` with PKCE,
`expo-web-browser` opens Google's page in the system's secure sign-in sheet, Google returns
to the Supabase callback, Supabase redirects to the app's deep link, and the app exchanges
the code for a session. The same code runs in Expo Go, store builds and on web.

## 5. Domain name (change 2)

E-mail providers only deliver reliably from a domain you own. Resend's shared test sender
only sends to your own address.

1. Buy a domain (for example at Cloudflare Registrar, Registro.br for `.com.br`, or any
   registrar). The domain also gives a future web URL and app links.
2. Keep DNS somewhere you can add TXT/MX/CNAME records (the registrar or Cloudflare).

## 6. Resend (change 2)

Docs: https://resend.com/docs/send-with-supabase-smtp ,
https://supabase.com/docs/guides/auth/auth-smtp

1. Create an account at https://resend.com.
2. **Domains → Add domain**: use a subdomain such as `mail.<your-domain>`, region closest to
   Brazil offered. Add the DNS records Resend shows (SPF, DKIM, and the recommended DMARC) and
   wait for **Verified**.
3. **API Keys → Create API key**, permission **Sending access**, restricted to that domain.
   Copy it once into the password manager.
4. **Supabase → Authentication → Emails → SMTP Settings**, turn on **Enable custom SMTP**:
   - Sender e-mail: `no-reply@mail.<your-domain>`; sender name: `You & Me`.
   - Host `smtp.resend.com`, port `465`, username `resend`, password: the API key.
   - Resend also offers a Supabase integration that fills these fields automatically.
5. **Authentication → Rate Limits**: with custom SMTP the e-mail limit starts at 30/hour;
   enough for the pilot.
6. Test: sign up with a new e-mail and check that the confirmation arrives. If password
   reset e-mails fail while sign-up works, check **Authentication → Logs**; a known issue
   with port 465 is discussed in https://github.com/orgs/supabase/discussions/41650 (port
   `587` is the alternative).
7. E-mail templates: **Authentication → Emails → Templates**. Supabase has one template per
   e-mail type, not per language. Change 2 will define how en/pt-BR/es are chosen (for
   example by the language saved in the user's metadata); write the templates then, not now.

## 7. Google Cloud: Drive and Picker (change 6)

Docs: https://developers.google.com/workspace/drive/api/guides/api-specific-auth ,
https://developers.google.com/workspace/drive/picker/guides/overview

Same Google Cloud project as section 4.

1. **APIs & Services → Library**: enable **Google Drive API** and **Google Picker API**.
2. **Google Auth Platform → Data Access**: add `.../auth/drive.file`. It is classified as
   **non-sensitive**, so it does not need the heavy security assessment that broader Drive
   scopes require; only basic app verification.
3. **Audience → Publish app** (move from Testing to In production) before the pilot relies on
   Drive, so refresh tokens stop expiring after 7 days. With only non-sensitive scopes and no
   logo, this does not require a lengthy review.
4. **APIs & Services → Credentials → Create credentials → API key** for the Picker. Restrict
   it: **API restrictions** = Google Picker API only; **Application restrictions** =
   websites (your web domain and `http://localhost:8081`). Picker API keys ship in the client
   by design; the restrictions are what protect them.
5. The Drive refresh token is captured by an Edge Function in change 6 and stored in
   Supabase Vault. There is nothing to configure by hand.

## 8. AI provider (change 8)

Open decision: vision model, embeddings model and monthly spending cap. When decided:

1. Create the account and an API key with a **monthly spending limit** set in the provider's
   billing page (the app enforces its own cap too).
2. Store the key only as an Edge Function secret:
   `pnpm supabase secrets set AI_API_KEY=...` (exact name defined in change 8).

## 9. Push notifications (change 12)

Open decision: Expo Notifications or another provider. With Expo Notifications:

- Android: a Firebase project with **Cloud Messaging**, and the FCM V1 service account key
  uploaded with `eas credentials` (the JSON file must never enter the repository; the
  `.gitignore` already blocks `service-account*.json` and `credentials*.json`).
- iOS: an APNs key, created and managed by `eas credentials` (needs the Apple Developer
  Program).

## 10. Store accounts (before publishing)

- **Apple Developer Program**: https://developer.apple.com/programs/ (US$99/year).
- **Google Play Console**: https://play.google.com/console (US$25 once). New personal
  accounts must run a closed test with testers for a period before production access, so
  start early if Android publishing is planned.

## 11. Cloudflare Pages (web preview)

The PWA preview (`apps/web`) is a static site on Cloudflare Pages, built from GitHub.

1. **VAPID keys** (web push): generate one pair, for example with
   `npx web-push generate-vapid-keys`. Keep the private key out of the repository.
   - Supabase secrets (cloud): `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT`
     (`mailto:` address or `https:` URL), set in Dashboard > Edge Functions > Secrets or
     with `pnpm supabase secrets set`.
2. **Pages project:** Workers & Pages > Create > Pages > connect the GitHub repository.
   - Build command: `pnpm install --frozen-lockfile && pnpm --filter web build`
   - Build output directory: `apps/web/dist`
   - Environment variables: `NODE_VERSION=22`, `VITE_SUPABASE_URL`,
     `VITE_SUPABASE_ANON_KEY` and `VITE_VAPID_PUBLIC_KEY` (all three are public values).
3. **Auth redirect URL:** in Supabase > Authentication > URL Configuration, add
   `https://<project>.pages.dev/**` to the redirect URLs, so e-mail links and Google return
   to the site. Locally, `http://localhost:5173/**` is already in `supabase/config.jsonc`.
4. The site is marked `noindex` and `robots.txt` blocks crawlers; the address is only
   shared with the couple.

## Checklist

- [ ] GitHub repository created, first push done, CI green
- [ ] Web preview: VAPID secrets set, Cloudflare Pages project built, Pages URL in Auth redirect URLs
- [ ] Supabase cloud project created (São Paulo), keys saved, CLI linked
- [ ] Google Cloud project, branding, audience with test users, sign-in scopes
- [ ] Google OAuth web client and Supabase Google provider configured
- [ ] Supabase redirect URLs (`youandme://**`, localhost, `exp://**` for development)
- [ ] Domain purchased
- [ ] Resend domain verified, API key created, Supabase custom SMTP on and tested
- [ ] (change 6) Drive API, Picker API, `drive.file` scope, app published, restricted Picker key
- [ ] (change 8) AI provider chosen, key with spending limit stored as Supabase secret
- [ ] (change 12 or publishing) Expo account, `eas init`, push credentials
- [ ] (publishing) Apple Developer and Google Play accounts
