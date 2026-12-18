# You & Me

A smart drive where a couple keeps the moments of their relationship. Universal Expo app
(iOS, Android and web) on top of Supabase.

Planning lives in [`openspec/`](openspec): every change starts as a proposal there.
Project rules for coding agents are in [`CLAUDE.md`](CLAUDE.md). Setup of external services
(GitHub, Supabase cloud, Expo, Google Cloud, Resend…) is in
[`docs/external-services.md`](docs/external-services.md).

## Prerequisites

- Node.js 22 (see `.nvmrc`)
- pnpm 10 (`corepack enable` picks the version from `package.json`)
- Docker Desktop, running, for the local Supabase backend
- Expo Go on a phone, to run the app on Android or iOS

## Getting started

```sh
pnpm install
pnpm supabase start              # local backend (first run downloads Docker images)
cp apps/app/.env.example apps/app/.env
pnpm supabase status -o env      # copy API_URL and PUBLISHABLE_KEY into apps/app/.env
pnpm dev                         # Expo dev server: press w for web, or scan the QR code with Expo Go
```

## Environments: local and cloud

The app talks to one Supabase project at a time. These files decide which one, and give the
local stack its Google credentials:

| File                  | Points to            | Use it for                               |
| --------------------- | -------------------- | ---------------------------------------- |
| `apps/app/.env`       | Local stack (Docker) | Web development and database tests       |
| `apps/app/.env.local` | Cloud project        | Phone (Expo Go) and Google sign-in tests |
| `supabase/.env`       | Google OAuth client  | Google sign-in on the local stack        |

All three are ignored by git. Expo loads `.env.local` with priority over `.env`, so while
`.env.local` exists the app uses the cloud project; delete or rename it to go back to local,
then restart `pnpm dev`.

**Local stack.** Sign-in e-mails are not sent: they land in Mailpit at
<http://127.0.0.1:54324>, where you can open the link or copy the 6-digit code. Open the
app on web at <http://localhost:8081>. For Google sign-in, copy `supabase/.env.example` to
`supabase/.env`, fill in the Web OAuth client ID and secret (see
[`docs/external-services.md`](docs/external-services.md)), then run
`pnpm supabase stop && pnpm supabase start`.

**Phone tests use the cloud project.** A phone cannot reach `127.0.0.1` on your computer,
and Google does not accept a LAN address as a redirect URL. Create `apps/app/.env.local`
with the cloud values from the dashboard (Project Settings → API Keys; both are public and
bundled into the app):

```sh
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<publishable key>
```

**Applying migrations to the cloud.** Link the project once (it asks for the database
password), then push the migrations that are not there yet:

```sh
pnpm supabase link --project-ref <project-ref>
pnpm supabase db push --remote   # without --remote, CLI 3.x pushes to the local stack
```

`link` also pins the cloud's service versions in `supabase/.temp/*-version`. If
`pnpm supabase start` then fails to pull an image, delete those four files (they are a
git-ignored cache) and start again; the link itself is kept in `supabase/.temp/project-ref`.

Auth settings and e-mail templates are not migrations. `supabase/config.jsonc` and
`supabase/templates/` configure the local stack; the cloud project gets the same values in
the dashboard (Authentication → Emails, and Sign In / Providers → Email).

## Edge Functions

Functions live in `supabase/functions/<name>/`. They run on Deno and are bundled from
`supabase/functions` only, so code they share with the app is copied into
`supabase/functions/_shared/` by `pnpm functions:shared` (run it after changing
`packages/shared` schemas or the `email.invite` and `drive.callback` strings; `pnpm test` fails
while the copies are stale).

`send-invite` e-mails a couple invite. It reads these variables:

| Variable              | Local                                     | Cloud             |
| --------------------- | ----------------------------------------- | ----------------- |
| `INVITE_LINK_ORIGINS` | Web dev origin and app schemes            | Same, as a secret |
| `INVITE_FROM`         | Any sender                                | Verified sender   |
| `MAILPIT_URL`         | Mailpit inside Docker (no real e-mail)    | Not set           |
| `INVITE_DRY_RUN`      | `1` returns the e-mail instead of sending | Not set           |
| `RESEND_API_KEY`      | Not set                                   | Resend API key    |

**Local.** Copy the example (it holds variable names and local values only) and serve the
functions while the local stack runs:

```sh
cp supabase/functions/env.example supabase/functions/.env
pnpm supabase functions serve --env-file supabase/functions/.env
```

Invite e-mails then land in Mailpit at <http://127.0.0.1:54324>, like sign-in e-mails. The
example's `MAILPIT_URL` uses the Mailpit container name of this project
(`supabase_inbucket_you-and-me-app`); `docker ps` shows it if it differs. If you run the web
app on a port other than 8081, add that origin to `INVITE_LINK_ORIGINS`.

**Cloud.** Put the secrets in a git-ignored file, set them, delete the file and deploy:

```sh
# supabase/functions/.env.cloud (ignored by git, blocked by the secret scan)
RESEND_API_KEY=<Resend API key with sending access>
INVITE_FROM=You & Me <no-reply@mail.your-domain>
INVITE_LINK_ORIGINS=http://localhost:8081,youandme://,exp://
```

```sh
pnpm supabase secrets set --env-file supabase/functions/.env.cloud
rm supabase/functions/.env.cloud
pnpm supabase functions deploy send-invite
```

`INVITE_FROM` must use the domain verified in Resend (the same sender as the SMTP settings).
`pnpm supabase secrets list` shows which names are set, never their values.

## Structure

| Path              | What it is                                                    |
| ----------------- | ------------------------------------------------------------- |
| `apps/app`        | Expo app (Expo Router, routes in `src/app`)                   |
| `apps/web`        | PWA preview (Vite, React, Tailwind); see below                |
| `packages/shared` | Zod schemas, generated database types, Supabase client, i18n  |
| `supabase`        | Local Supabase project: migrations, functions, seed, DB tests |
| `openspec`        | Specs and planned changes                                     |

## Web preview (PWA)

`apps/web` is a proof of concept of the app as an installable web app, on the same
backend (change `web-pwa-proof-of-concept`). It has sign-in, the Home hero, a read-only
Story, a photo metadata check and a push test.

1. Copy `apps/web/.env.example` to `apps/web/.env` and fill in the local URL and anon key
   (`pnpm supabase status`) and the VAPID public key.
2. For the push test, put the VAPID pair and subject in `supabase/functions/.env` (see
   `supabase/functions/env.example`) and run `pnpm supabase functions serve --env-file supabase/functions/.env`.
3. `pnpm --filter web dev` serves it on http://localhost:5173 (`build` and `preview` for
   the production bundle and the service worker).

Hosting on Cloudflare Pages and the VAPID keys are described in
[docs/external-services.md](docs/external-services.md#11-cloudflare-pages-web-preview).

## Commands

| Command                 | What it does                                                    |
| ----------------------- | --------------------------------------------------------------- |
| `pnpm dev`              | Starts the Expo dev server                                      |
| `pnpm typecheck`        | Type-checks every package                                       |
| `pnpm lint`             | Lints every package                                             |
| `pnpm test`             | Runs the Vitest suites                                          |
| `pnpm format`           | Formats the repository with Prettier (`format:check` to verify) |
| `pnpm supabase start`   | Starts the local Supabase backend                               |
| `pnpm supabase stop`    | Stops it                                                        |
| `pnpm supabase test db` | Runs the pgTAP database tests in `supabase/tests`               |
| `pnpm check:secrets`    | Scans the repository for keys, tokens and secret files          |
| `pnpm db:types`         | Regenerates `packages/shared/src/database.types.ts`             |
| `pnpm functions:shared` | Copies shared code into `supabase/functions/_shared`            |

Database types are always generated, never edited by hand. Regenerate them after every
migration; CI fails if the committed file is stale.

## Translations

The app ships in English (`en`), Brazilian Portuguese (`pt-BR`) and Spanish (`es`).
English is the source language and the fallback.

- Catalogs: `packages/shared/src/i18n/locales/{en,pt-BR,es}.json`, grouped by area
  (`common`, `home`, `settings`, ...). Each new feature adds its own group.
- Keys are typed from `en.json`: `t('home.tagline')` type-checks, a misspelled key does not.
- Screens read text with `const { t } = useTranslation()`; dates and numbers go through
  `formatDate` and `formatNumber` from `shared` with `useLocale().formattingLocale`.
- Lint rejects literal text in JSX (`i18next/no-literal-string`).

To add a string:

1. Add the key to `en.json`.
2. Add the same key, translated, to `pt-BR.json` and `es.json`.
3. Use it with `t('group.key')`.
4. Run `pnpm test`: the catalog test fails if a key is missing or empty in any language.

### Purging deleted spaces

When the last member leaves, the space is marked as deleted and can be restored for 24 hours.
Every hour `pg_cron` runs `public.request_couple_purge()`, which calls the
`purge-deleted-couples` function; the function deletes the photo files of spaces deleted
more than 24 hours ago and then their rows. It has no user, so it is deployed without JWT
verification and accepts only the bearer token `PURGE_SECRET` (at least 32 characters).

**Cloud setup** (once; the secret is never committed):

1. Generate a secret, for example `openssl rand -hex 32`.
2. Set it for the function and deploy:

   ```sh
   pnpm supabase secrets set PURGE_SECRET=<the secret>
   pnpm supabase functions deploy purge-deleted-couples --no-verify-jwt
   ```

3. In the Supabase SQL editor, store the function URL and the same secret in Vault, which is
   where the hourly job reads them (without both, the job does nothing):

   ```sql
   select vault.create_secret('https://<project-ref>.supabase.co/functions/v1/purge-deleted-couples', 'purge_function_url');
   select vault.create_secret('<the secret>', 'purge_secret');
   ```

   To change the secret later, use `vault.update_secret` with the id from
   `select id, name from vault.secrets`, and set the function secret again.

**Checking runs:**

```sql
select status, return_message, start_time from cron.job_run_details
where jobid = (select jobid from cron.job where jobname = 'purge-deleted-couples')
order by start_time desc limit 5;
select status_code, content from net._http_response order by created desc limit 5;
```

The function answers with counts only (`purged`, `failed`, `files`, `driveFailed`); a space
that fails is retried on the next run. Photos kept in a connected Google Drive are deleted
from it first, best effort (`driveFailed` counts the ones left in their owner's Drive).

**Local.** Add `PURGE_SECRET` to `supabase/functions/.env` and call the function with
`curl -X POST -H "Authorization: Bearer <the secret>" http://127.0.0.1:54321/functions/v1/purge-deleted-couples`.
The local stack has no Vault entries, so the hourly job does nothing there.

### Celebration e-mails

Every hour `pg_cron` runs `public.request_celebrations()`, which calls the
`send-celebrations` function. For each member with the daily e-mail on, once their local
time is 9:00 or later, it sends one e-mail listing the day's celebrations (computed by
`packages/shared/src/celebrations`, the same code the app uses), at most once per person
per local day (`celebration_emails`). Like the purge, it has no user: it is deployed without
JWT verification and accepts only the bearer token `CELEBRATION_SECRET` (at least 32
characters). It sends from `INVITE_FROM`, through Resend in the cloud.

**Cloud setup** (once; the secret is never committed):

1. Generate a secret, for example `openssl rand -hex 32`.
2. Set it for the function and deploy:

   ```sh
   pnpm supabase secrets set CELEBRATION_SECRET=<the secret>
   pnpm supabase functions deploy send-celebrations --no-verify-jwt
   ```

3. In the Supabase SQL editor, store the function URL and the same secret in Vault:

   ```sql
   select vault.create_secret('https://<project-ref>.supabase.co/functions/v1/send-celebrations', 'celebrations_url');
   select vault.create_secret('<the secret>', 'celebration_secret');
   ```

The function answers with counts only (`checked`, `sent`, `failed`); a failed send is
retried the next hour. **Local:** add `CELEBRATION_SECRET` to `supabase/functions/.env` and
call it with `curl -X POST -H "Authorization: Bearer <the secret>" http://127.0.0.1:54321/functions/v1/send-celebrations`;
the e-mails land in Mailpit.

### Google Drive storage

A couple can keep new full-size photos in one member's Google Drive (thumbnails stay in
Supabase Storage). The server is the OAuth client: Google's refresh token is stored in Vault
and never reaches a device; devices upload to one-use Drive upload sessions and view photos
through short-lived signed links served by `media-file`. The app asks only for the
`drive.file` scope, so it sees only the files it created, in a "You & Me" folder.

**Google Cloud setup** (once, in the project that has the Web OAuth client):

1. Enable the **Google Drive API**.
2. In the Web client, add the authorized redirect URIs
   `https://<project-ref>.supabase.co/functions/v1/drive-oauth-callback` and, for local
   tests, `http://127.0.0.1:54321/functions/v1/drive-oauth-callback`.
3. On the consent screen, add the scope `https://www.googleapis.com/auth/drive.file`.
4. Publish the app (**In production**). `drive.file` is not a sensitive scope, so no
   verification is needed; while the app is in **Testing**, refresh tokens expire after 7 days
   and only test users can connect.

**Secrets** (never committed): `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (the Web client)
and `MEDIA_LINK_SECRET` (at least 32 random characters; it signs the OAuth state and the
photo links, so changing it only makes open links expire). Locally they go in
`supabase/functions/.env` together with `FUNCTIONS_PUBLIC_URL` (see `env.example`); in the
cloud:

```sh
pnpm supabase secrets set --env-file supabase/functions/.env.cloud   # then delete the file
pnpm supabase functions deploy drive-connect media-upload media-complete media-view-links media-remove delete-account
pnpm supabase functions deploy drive-oauth-callback media-file purge-deleted-couples --no-verify-jwt
```

`drive-oauth-callback` (Google's redirect, trusted only through its signed 15-minute state)
and `media-file` (opened by images, trusted only through its signed 1-hour link) run without
JWT verification; `supabase/config.jsonc` sets this for the local stack.

## Secrets

Keys and passwords live only in `.env` files (ignored by git) or in Supabase secrets.
`pnpm install` enables a pre-commit hook (`.githooks/pre-commit`) that blocks a commit
containing a key, a token or a secret file; CI runs the same scan on every push. If a line
must contain a match on purpose (test fixtures), end it with `secret-scan:allow`.

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs the secret scan, typecheck, lint, format check and tests,
plus a database job that runs the pgTAP tests and checks the generated types.
