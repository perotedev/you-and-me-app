# Tasks

## 1. Database

- [x] 1.1 Migration `<timestamp>_moment_editing.sql`: update grant on the six editable columns and the `moments_update_member` policy (design decision 1); verify it applies twice (`pnpm supabase db reset` and a rerun)
- [x] 1.2 pgTAP `moment_editing.test.sql` (decision 3): members edit, trim and empty-to-null, every error code, `updated_at` advances, `couple_id`/`created_by` cannot change, outsider, former partner and anon change nothing; verify `pnpm supabase test db` passes
- [x] 1.3 Regenerate database types with `pnpm db:types`; verify `pnpm typecheck` passes

## 2. App

- [x] 2.1 `updateMoment(id, values)` in `apps/app/src/moments/data.ts` (decision 4); verify typecheck
- [x] 2.2 Extract `MomentForm` from the new-moment screen (decision 5) without changing its behaviour; verify typecheck and lint, and on web that the new-moment form still validates (blank title, end before start), saves with photos and shows retry
- [x] 2.3 Move the moment screen to `[id]/index.tsx`, add `EDIT_MOMENT` and the edit screen `[id]/edit.tsx` with "Edit" on the moment screen (decision 6), and the translation keys in en, pt-BR and es (decision 7); verify typecheck, lint and the catalog parity test
- [x] 2.4 Verify on web against the local backend the spec scenarios: fix title and date (list order follows), period to single day, clear the place, invalid edit keeps the old values, cancel, partner sees the edit; in en, pt-BR and es

## 3. Cloud and devices

- [x] 3.1 With the user: `pnpm supabase db push --remote`; verify with read-only queries the update grant columns and the `moments_update_member` policy
- [x] 3.2 With the user on the phone against the cloud: edit a moment's title, date and place, see it on the other device; verify that `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check` and `pnpm supabase test db` pass
