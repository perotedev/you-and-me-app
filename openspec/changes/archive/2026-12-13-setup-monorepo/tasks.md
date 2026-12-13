# Tasks: setup-monorepo

## 1. Repository and monorepo root

- [x] 1.1 Run `git init` and create `.gitignore` (node_modules, .expo, dist, .turbo, .env* except `.env.example`, and `supabase/.temp`) and `.gitattributes` (`* text=auto eol=lf`); verify that `git status` lists neither `node_modules` nor `.env`
- [x] 1.2 Create the root `package.json` (private, `packageManager` pnpm 10, `engines.node >= 22`), `pnpm-workspace.yaml` (`apps/*`, `packages/*`), `.nvmrc` (22) and `.editorconfig`; verify that `pnpm install` completes without errors
- [x] 1.3 Add Turborepo with `turbo.json` (tasks `typecheck`, `lint`, `test` and a persistent uncached `dev`) and root scripts that delegate to turbo; verify that `pnpm turbo run typecheck --dry` lists the tasks
- [x] 1.4 Create a strict `tsconfig.base.json` (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`); verify that it is extended without errors in task 2.1

## 2. packages/shared

- [x] 2.1 Create `packages/shared` (`package.json` with `main: src/index.ts`, a tsconfig extending the base, dependencies `zod` and `@supabase/supabase-js`); verify that `pnpm --filter shared typecheck` passes
- [x] 2.2 Implement the `env` Zod schema (required URL and anon key, with English error messages) with Vitest tests for a valid, a missing and an invalid-URL variable; verify that `pnpm --filter shared test` passes
- [x] 2.3 Implement `createSupabaseClient(url, anonKey, options?)` typed with `Database`, plus a Vitest test that checks client creation without network access; verify that `pnpm --filter shared test` passes

## 3. supabase/

- [x] 3.1 Add `supabase` as a root devDependency and run `pnpm supabase init`; verify that `supabase/config.jsonc` exists (CLI 3.x replaced config.toml) and that `pnpm supabase --version` responds
- [x] 3.2 Start the local backend with `pnpm supabase start` and check that `pnpm supabase status` shows the API and database running
- [x] 3.3 Create the `db:types` script and generate `packages/shared/src/database.types.ts`; verify that the file exists, is exported by `shared`, and that typecheck still passes
- [x] 3.4 Create the pgTAP test `supabase/tests/rls_enabled.test.sql`, which fails if any table in `public` lacks RLS; verify that `pnpm supabase test db` passes and then fails after temporarily creating a table without RLS (revert afterwards)

## 4. apps/app

- [x] 4.1 Create `apps/app` with `create-expo-app` (Expo Router template) and remove example screens, components and assets; verify that `pnpm --filter app typecheck` passes
- [x] 4.2 Configure `app.json` (name "You & Me", slug `you-and-me`, scheme `youandme`, `ios.bundleIdentifier` and `android.package` `com.rodrigo.youandme`); verify with `pnpm --filter app exec expo config --type public`
- [x] 4.3 Create the placeholder screen `app/index.tsx` ("You & Me") that validates the variables with the `env` schema from `shared`, plus `.env.example`; verify that the app imports `shared` without resolution errors
- [x] 4.4 Run the app on web (`pnpm dev` and open it in the browser) and on Android or iOS through Expo Go; verify that the placeholder screen shows on both. If Metro fails to resolve packages, apply `node-linker=hoisted` (design, Risks) and record it in the proposal

## 5. Lint and formatting

- [x] 5.1 Configure ESLint flat config (Expo for the app, `typescript-eslint` strict for `shared`) and Prettier with `eslint-config-prettier`; verify that `pnpm lint` and `pnpm format:check` pass
- [x] 5.2 Check that lint catches errors: introduce an unjustified `any`, verify that `pnpm lint` fails, and revert

## 6. CI

- [x] 6.1 Create `.github/workflows/ci.yml` with the `check` job (install with `--frozen-lockfile`, typecheck, lint, test); verify by running the same commands locally in sequence
- [x] 6.2 Add the `database` job (`supabase start` without unneeded services, `supabase test db`, `db:types` and `git diff --exit-code` on the types); verify that the sequence passes locally and that the diff is empty right after regenerating the types

## 7. Documentation and final check

- [x] 7.1 Update the "Commands" section of `CLAUDE.md` with the real scripts and create a short English `README.md` (prerequisites: Node 22, pnpm, Docker; how to run); verify that every documented command runs as described
- [x] 7.2 Integrated check from a clean copy (`git clean -xdf` on a copy, then `pnpm install`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm supabase test db`); verify that everything passes

## 8. Secret protection (added at the user's request)

- [x] 8.1 Create `scripts/check-secrets.mjs` (forbidden files such as `.env` and keys, plus patterns for JWTs, Supabase, Google, Resend, AI and AWS keys and database URLs with passwords) and extend `.gitignore` with key and credential files; verify that `pnpm check:secrets` passes on the repository and fails on a probe file with a fake JWT and a fake Supabase key (removed afterwards)
- [x] 8.2 Add the `.githooks/pre-commit` hook, enabled by the root `prepare` script (`core.hooksPath`); verify that it blocks a staged probe file and a force-added `.env`
- [x] 8.3 Run `pnpm check:secrets` in the CI `check` job and document the rule in README.md and CLAUDE.md; verify that the CI sequence still passes locally

## Workflow follow-up

- Create the GitHub repository and push to see CI run (your decision; not part of the tasks).
- Archive the change with `/openspec-archive-change` after review and testing.
