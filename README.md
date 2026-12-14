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
`packages/shared/src/couple/schemas.ts` or the `email.invite` strings; `pnpm test` fails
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
| `packages/shared` | Zod schemas, generated database types, Supabase client, i18n  |
| `supabase`        | Local Supabase project: migrations, functions, seed, DB tests |
| `openspec`        | Specs and planned changes                                     |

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

The function answers with counts only (`purged`, `failed`, `files`); a space that fails
is retried on the next run.

**Local.** Add `PURGE_SECRET` to `supabase/functions/.env` and call the function with
`curl -X POST -H "Authorization: Bearer <the secret>" http://127.0.0.1:54321/functions/v1/purge-deleted-couples`.
The local stack has no Vault entries, so the hourly job does nothing there.

## Secrets

Keys and passwords live only in `.env` files (ignored by git) or in Supabase secrets.
`pnpm install` enables a pre-commit hook (`.githooks/pre-commit`) that blocks a commit
containing a key, a token or a secret file; CI runs the same scan on every push. If a line
must contain a match on purpose (test fixtures), end it with `secret-scan:allow`.

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs the secret scan, typecheck, lint, format check and tests,
plus a database job that runs the pgTAP tests and checks the generated types.
