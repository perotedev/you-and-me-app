# You & Me: project rules

## Language

- Everything written for development is in English: OpenSpec artifacts, commit messages,
  README, this file and code comments. The app UI is multilingual (en, pt-BR, es).

## Workflow

- All new work starts with /openspec-propose. Do not write feature code without an
  approved change in openspec/changes.
- Implement only the tasks of the active change. If you find something out of scope,
  note it as a "Follow-up" in the proposal instead of implementing it.
- Mark a task done only after running typecheck, lint and tests.
- Stop and ask before: changing the data model outside the approved design,
  adding a new dependency, changing an OAuth scope, or touching RLS without a test.

## Code

- Strict TypeScript. No `any` without a comment justifying it.
- Zod schemas in packages/shared are the source of input and output types.
- Database types are generated with `supabase gen types`, never written by hand.
- Every migration is idempotent and comes with an RLS test (pgTAP or integration test).
- Edge Functions validate input with Zod and verify the user's JWT.
- All visible text goes through t(); new keys are added to en, pt-BR and es.

## Security and privacy

- Never log tokens, signed URLs or photo content.
- Secrets only in Supabase environment variables; no secrets in the app.
- Never commit keys, tokens, passwords or .env files. The pre-commit hook and CI run
  `scripts/check-secrets.mjs`; never bypass it (no `--no-verify`). If it flags a real
  secret that was already exposed, tell the user so the key can be rotated.
- Every new table is created with RLS enabled and a policy by couple_id.

## Commands

See the Commands table in README.md. The ones used most:

- `pnpm dev`: web dev server (http://localhost:5173)
- `pnpm typecheck`, `pnpm lint`, `pnpm test`: run all three before marking a task done
- `pnpm supabase start`: local backend (needs Docker running)
- `pnpm supabase test db`: pgTAP database tests
- `pnpm db:types`: regenerate database types after a migration
