# Tasks

## 1. Database

- [x] 1.1 Migration: `couples.former_partner_id` with a select grant for members, updated `leave_couple` and `accept_invite` (`invite_reserved`), and the one-time backfill (design decisions 1–3); verify it applies twice
- [x] 1.2 pgTAP: update tests that expected a closed space after a partner left; add reinvite tests (invite allowed, third person refused and invite still usable, former partner rejoins, leaving again reopens, deleted former account never matches, backfill picks the person who left); verify `pnpm supabase test db` passes
- [x] 1.3 Regenerate database types with `pnpm db:types`; verify `pnpm typecheck` passes

## 2. Shared and app

- [x] 2.1 Map `invite_reserved` to `couple.errors.inviteReserved`, update the "partner left" text and add the invite note in en, pt-BR and es, with tests; verify `pnpm --filter shared test` passes
- [x] 2.2 `fetchCouple` exposes `hasFormerPartner`; the invite area shows again on home and in Settings with the note (decision 4); verify on web: partner leaves, the invite area returns, a third account is refused, the former partner rejoins

## 3. Cloud and devices

- [x] 3.1 With the user: `pnpm supabase db push --remote`; verify with a read-only query that the existing space got its former partner and reopened
- [x] 3.2 Walk through on two devices against the cloud: invite the former partner back from the phone or web and accept on the other; verify that `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check` and `pnpm supabase test db` pass
