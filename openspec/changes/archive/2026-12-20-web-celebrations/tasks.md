## 1. Database

- [x] 1.1 Migration `celebration_pushes` (idempotent): the table, RLS select-own policy and grants, and `celebration_push_recipients()` (security definer, service role only). Apply it locally and re-apply it to confirm it is idempotent.
- [x] 1.2 pgTAP `celebration_pushes.test.sql`, covering:
  - a member reads only their own push records; the partner, another couple and anon read none, and authenticated cannot insert;
  - the recipients function lists a member with a registered device and a time zone;
  - it leaves out a member without a device, a member without a time zone, a former member whose device row still names the couple, and a deleted space;
  - authenticated cannot execute it.
  The existing tests still pass (`pnpm supabase test db`).
- [x] 1.3 `pnpm db:types`; typecheck passes.

## 2. Reminders job

- [x] 2.1 Move the push sending to `supabase/functions/_shared/push.ts` (`sendToSubscriptions`: sent and gone, no logging of endpoints or keys); `send-test-push` uses it with the same behavior.
- [x] 2.2 Add `email.celebrations.push.title` in en, pt-BR and es, and run `pnpm functions:shared`.
- [x] 2.3 `send-celebrations`, using the design's rules (claim in `celebration_pushes`, send to that couple's subscriptions, delete gone devices, release the claim when nothing was accepted, keep it when all were gone, payload `{title, body, url: '/celebrations'}` with TTL 12 h, prune after 60 days, count-only log). The e-mail part is unchanged.
- [ ] 2.4 Check locally with `functions serve`, a test subscription from the local web app and the job called with the local secret:
  - a celebration day sends one notification and a second run sends none;
  - a day without celebrations sends none;
  - a former member's device gets none;
  - a call without the secret is refused.

## 3. Web

- [x] 3.1 `data/celebrations.ts`: `celebrationsView` (todays, upcoming, dayPhotos, hasEntries), with `browserCountry` moved to `lib/region.ts`; remove `nextCelebration`. Unit tests:
  - on this day comes first;
  - the next three dates;
  - day photos (own entry vs nearest within 15 days vs none);
  - the mesversário switched off;
  - an empty space.
- [x] 3.2 `CelebrationRow` (cover with skeleton or icon, text, date and "in N days", the opening rules) and `TodayCard` on the Home in place of `NextDate`; texts in en, pt-BR and es.
- [x] 3.3 `/celebrations` page: on this day first, months grouped and named in the member's language, back to the previous page or to `/`.
- [x] 3.4 `useRegionSync`: store the browser time zone and region when they differ; no error shown; unit test for the "what to write" decision.
- [x] 3.5 Settings:
  - the push card's content moves into Celebrations as "Notifications on this device", with the hint and the test;
  - remove "Coming soon to the web" and its keys;
  - texts in en, pt-BR and es.
- [ ] 3.6 Check in the browser with local accounts:
  - the Today card with nothing today and with today's dates, and "in N days";
  - photos with skeletons, and each row's destination;
  - "See all", back, and `/celebrations` opened directly;
  - the region written to the profile;
  - Settings has the notifications in Celebrations and no "Coming soon";
  - a real web push from the job lands and opens `/celebrations`;
  - an empty space shows no card.

  Clean up the test data afterwards.

## 4. Release

- [x] 4.1 Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm --filter web build`, `pnpm supabase test db`, `pnpm functions:shared` (no diff) and `node scripts/check-secrets.mjs --all`, and confirm they pass.
- [x] 4.2 With the user's approval: push the migration to the cloud, deploy `send-celebrations` and `send-test-push`, commit and push the web, and verify the Cloudflare Pages deploy.
- [x] 4.3 The user checks on their phone: the Today card and the Celebrations page, and turns on notifications in the installed app (test notification); the first real reminder arrives at about 9:00 on the next celebration day.
