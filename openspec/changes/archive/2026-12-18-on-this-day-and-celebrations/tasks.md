# Tasks

## 1. Database

- [x] 1.1 Migration (design decisions 2 and 3); idempotent: apply locally and rerun it. It adds:
  - the profile columns `time_zone`, `country`, `celebrate_monthiversary` and `celebration_email`, with checks and column grants;
  - the `celebration_emails` table with RLS and its policy;
  - `celebration_recipients()`, executable by the service role only;
  - `request_celebrations()` and the hourly `send-celebrations` cron job.
- [x] 1.2 Regenerate database types with `pnpm db:types`
- [x] 1.3 pgTAP tests; `pnpm supabase test db` passes. They cover:
  - an owner can update their own new profile columns and nobody else's;
  - `country` and `time_zone` checks;
  - `celebration_emails` rows are visible only to their own member, and not to the partner, another couple, a former partner or anon;
  - clients cannot insert into `celebration_emails`;
  - `celebration_recipients` is not executable by authenticated or anon;
  - `celebration_recipients` leaves out members whose e-mail is off, former partners and deleted couples.

## 2. Shared

- [x] 2.1 `celebrations/celebrations.ts` with `celebrationsOn` and `upcomingCelebrations`, and no imports (design decision 1). Unit tests cover:
  - anniversaries of milestones and chapters, and none in the same year;
  - 29 February;
  - the mesversário on short months, skipped on the yearly date, and off;
  - the round day counts 100, 1,000, 2,000 and not 1,100;
  - on this day for moments and milestones, and left out of upcoming;
  - the couple's day for BR, ES, US, no country with pt-BR, and no country with es;
  - the order.
- [x] 2.2 The `celebrations.*` app keys and `email.celebrations.*` keys in en, pt-BR and es; the catalog parity test passes
- [x] 2.3 Extend `scripts/sync-function-shared.mjs` to copy `celebrations.ts`, the e-mail strings and the chapter and milestone kind names into `supabase/functions/_shared`; `--check` passes

## 3. E-mail job

- [x] 3.1 Edge Function `send-celebrations` (design decision 3):
  - checks the secret in constant time;
  - computes the local hour and date;
  - loads data once per couple;
  - inserts the log before sending and deletes the log row if sending fails;
  - uses Mailpit locally and Resend in the cloud;
  - deletes log rows older than 60 days;
  - logs counts only.
  Add `CELEBRATION_SECRET` to `supabase/functions/env.example` (name only).
- [x] 3.2 Verify locally:
  - with no secret or with a member's JWT, the call is refused;
  - with the secret and a member whose local hour is past 9:00 on a celebration day, Mailpit gets one e-mail in their language;
  - a second call sends nothing;
  - a member with the e-mail off, or with nothing today, gets nothing.

## 4. App

- [x] 4.1 After sign-in, write `time_zone` and `country` to the profile when they changed (design decision 2)
- [x] 4.2 `useCelebrations` and `celebrationText` (design decision 5)
- [x] 4.3 Home `TodayCard`:
  - today's celebrations, the next three dates, and an empty-day message;
  - on this day covers with Skeleton;
  - opening moments and milestones, and the Story tab for chapters;
  - hidden when the space is empty.
- [x] 4.4 `/celebrations` screen: today's on this day entries, then the next twelve months grouped by month
- [x] 4.5 Settings "Celebrations" section: the mesversário and daily e-mail switches saved to the profile, and the notifications switch (not on web)
- [x] 4.6 Ask the user to approve `expo-notifications`; install it with `npx expo install`
- [x] 4.7 Device notifications (design decision 4):
  - the permission flow with the refused dialog;
  - scheduling the next 30 days at 9:00 and cancelling;
  - refresh on app activation and on setting changes;
  - the Android channel;
  - tapping opens `/celebrations`.

## 5. Cloud

- [x] 5.1 With the user's approval, push the migration and deploy `send-celebrations` with `verify_jwt = false`. Then:
  - ask the user to set `CELEBRATION_SECRET` and the Vault secrets `celebration_secret` and `celebrations_url`;
  - check with read-only queries the columns, the RLS policy, the grants and the cron job.

## 6. Verification

- [x] 6.1 On web, check the following:
  - as Bruna: the Today card with an anniversary, the mesversário, a round day count and on this day (using entries dated for today), plus the upcoming dates and the Celebrations screen;
  - the mesversário switch hides it for Bruna and not for her partner;
  - the notifications switch is hidden;
  - as Cid: none of Bruna's couple's dates appear.

  Then run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check` and the secret scan.
- [x] 6.2 Walk through on a phone in Expo Go (added to the list of pending phone checks):
  - the permission prompt and the refused path;
  - a notification arriving (temporarily scheduled a minute ahead) and opening the Celebrations screen;
  - the Today card with covers.
