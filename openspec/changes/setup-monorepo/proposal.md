# Proposal: setup-monorepo

## Why

The repository is empty. All 13 following roadmap changes need a common base: the Expo app,
the shared types and schemas package, the local Supabase project and a CI that blocks code
without typecheck, lint and tests. Building that base in its own change, with no features,
keeps the next proposals focused on the product.

**Roadmap phase:** 1. Foundation (change 1 of the roadmap; depends on nothing).

## What Changes

- Git repository with a pnpm + Turborepo monorepo and a suitable `.gitignore` (Expo, Supabase, `.env`).
- `apps/app`: universal Expo app with Expo Router and strict TypeScript, running on iOS,
  Android and web, with a single placeholder home screen ("You & Me"). Identity:
  name "You & Me", slug `you-and-me`, scheme `youandme`, bundle id and package
  `com.rodrigo.youandme`.
- `packages/shared`: Zod, generated database types and a typed Supabase client factory.
- `supabase/`: local project created by the Supabase CLI (installed as a root devDependency,
  used via `pnpm supabase ...`), with migrations, functions and seed folders, and a pgTAP test
  that fails if any table in the `public` schema lacks RLS.
- Tooling: ESLint, Prettier, Vitest, a strict base tsconfig and root scripts
  (`dev`, `typecheck`, `lint`, `test`, `format`, `db:types`).
- GitHub Actions CI: typecheck, lint and tests; a database job that starts local Supabase,
  runs the pgTAP tests and checks that the generated types are up to date.
- Secret protection: a dependency-free scan (`scripts/check-secrets.mjs`) run by a pre-commit
  hook and in CI, blocking `.env` files, keys and tokens from ever being committed.
- The "Commands" section of `CLAUDE.md` updated with the real scripts, and an English `README.md`.

## Capabilities

### New Capabilities

None. The change is tooling only and creates no observable product behavior, so it declares
`skip_specs: true`. The acceptance criteria (scripts that run, CI that fails when it should)
live in `design.md` and `tasks.md`.

### Modified Capabilities

None.

## Out of Scope

- Any product feature: sign-in, couple, moments and screens beyond the placeholder.
- Creating or linking the cloud Supabase project (`supabase link`) and configuring Resend.
- EAS builds, store publishing and web deployment.
- React Native component tests (they come when there are components; see design).
- Creating the GitHub repository and pushing: the CI is ready but only runs once the
  repository is published.

## Impact

- **Code:** creates the whole initial structure (`apps/`, `packages/`, `supabase/`, root configs).
- **Dependencies:** latest stable Expo SDK, Expo Router, React Native, TypeScript,
  Turborepo, Zod, `@supabase/supabase-js`, Supabase CLI, ESLint, Prettier, Vitest.
- **RLS:** no tables are created. The "every table has RLS" pgTAP test guards every
  future migration.
- **Cost:** zero. Everything runs locally (Supabase via Docker); no storage, bandwidth or AI.
  CI uses free GitHub Actions minutes; the database job is the slowest because it pulls the
  Supabase images.
- **Privacy:** no user data. `.env` stays out of git; only a `.env.example` with the public
  variables (URL and anon/publishable key) is committed. No secrets go into the app.
