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

## Secrets

Keys and passwords live only in `.env` files (ignored by git) or in Supabase secrets.
`pnpm install` enables a pre-commit hook (`.githooks/pre-commit`) that blocks a commit
containing a key, a token or a secret file; CI runs the same scan on every push. If a line
must contain a match on purpose (test fixtures), end it with `secret-scan:allow`.

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs the secret scan, typecheck, lint, format check and tests,
plus a database job that runs the pgTAP tests and checks the generated types.
