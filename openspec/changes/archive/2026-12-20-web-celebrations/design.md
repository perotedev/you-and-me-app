# Design: web-celebrations

## Context

- `packages/shared/src/celebrations` already computes the celebrations: `celebrationsOn`,
  `upcomingCelebrations`, `twelveMonthsFrom`, `celebratedDate` and `nearestPhoto`. The Expo
  app (`useCelebrations`, `TodayCard`, `CelebrationRow`, `app/(app)/celebrations.tsx`) and the
  `send-celebrations` Edge Function both use this module.
- The web already has `data/celebrations.ts` (`celebrationText`, `nextCelebration`, with the
  browser region as a fallback country). Its Home shows a separate "Next date" card
  (`NextDate`). Thumbnails come from `useSignedUrls(MEDIA_BUCKET, keys)` and the `Photo`
  component, which shows a skeleton while loading.
- Web push exists: the `push_subscriptions` table (one row per browser, by `user_id` and
  `couple_id`, RLS own rows), `push/push.ts` (`turnOn`, `turnOff`, `sendTest`), the
  `PushCard` in Settings, the `send-test-push` function (`web-push`, VAPID secrets already
  set in the cloud), and a service worker that shows `{title, body, url}` and opens `url`
  on tap.
- `send-celebrations` runs hourly from pg_cron with `CELEBRATION_SECRET`. It lists
  recipients with `celebration_recipients()` (e-mail on and time zone known) and claims
  each e-mail in `celebration_emails(user_id, local_date)` before sending it.
- Only the Expo app writes `profiles.time_zone` and `profiles.country`
  (`useProfileRegionSync`). Web-only members have no time zone, so they never get the
  e-mail.
- The function strings come from the locale files through `pnpm functions:shared`
  (`_shared/celebrations-email.json`), and CI checks that they are up to date.

## Goals / Non-Goals

**Goals:**
- Same celebrations on the web as in the app: the Today card, the Celebrations page, and
  photos from the remembered day.
- Reminders on the web by web push, with the same rules as the e-mail.
- E-mail and reminders work for web-only members.

**Non-Goals:**
- Changing which dates are celebrated or how they are computed.
- Reminders for the partner's devices, a reminder hour setting, or a per-person reminder
  switch.
- Removing the Expo code (step 6).

## Decisions

### 1. One web view model for celebrations
`data/celebrations.ts` gains `celebrationsView(data, profile, locale, today)`. It returns:
- `todays`: today's celebrations, including "on this day";
- `upcoming`: from tomorrow through the next twelve months;
- `dayPhotos`: for each date without its own entry, the photo of the day it remembers.
  This ports the Expo `dayPhotosFor` to the web's `CoupleData` photos, using `thumbKey`;
- `hasEntries`.

`nextCelebration` and `NextDate` are removed. The Home and `/celebrations` both use this
function, so they never disagree. It is pure, so it gets unit tests: on this day at the
top, the next three, day photos, the mesversário off, and an empty space.

### 2. Components
- `celebrations/CelebrationRow.tsx` shows the cover or icon, the text, and for upcoming
  dates the date and "in N days". It is a `Link` when it opens something, following the
  existing rule:
  - a moment or milestone opens `/moments/:id` or `/milestones/:id`;
  - a chapter anniversary opens `/story`;
  - another date with a photo opens `/photos`;
  - a row with only the icon is not a link.
- `celebrations/TodayCard.tsx` replaces `NextDate` on the Home. It lists today's
  celebrations, or "nothing today", then the next three dates and a "See all" link to
  `/celebrations`. It is hidden when the space has no entries.
- `pages/CelebrationsPage.tsx` is a new route inside the signed-in couple routes, outside
  the tabs, like the entry pages. It shows today's "on this day" entries first, then the
  months as headings (`Intl` month and year in the member's language), with rows. Its back
  button goes to the previous page, or to `/` when there is no history (opened from a
  notification).
- One `useSignedUrls` call per screen, for all of its covers.

The texts reuse the existing `celebrations.*` keys (today, nothingToday, upcoming, seeAll,
onThisDay, lines). New keys are added only for what is missing, such as "in N days" (the
existing `web.hero.inDays` is reused) and the page title.

### 3. Region sync on the web
`profile/useRegionSync.ts` runs once the profile loads. It reads:
- the time zone, from `Intl.DateTimeFormat().resolvedOptions().timeZone`;
- the country, from the region of `navigator.languages`. This is the existing
  `browserCountry`, moved to `lib/region.ts`.

When either value differs from the profile, it updates `profiles` with the member's
session. The `time_zone` and `country` column grants already exist. The update is awaited
and failures are ignored: the next visit retries. The country is left unchanged when the
browser gives no region.

### 4. Reminders in `send-celebrations`
The same hourly job sends a second kind of reminder. One job, one secret and one schedule
keep the e-mail and the push on the same rules and the same clock.

- **Recipients:** the new `celebration_push_recipients()` returns `user_id`, `locale`,
  `time_zone`, `country`, `celebrate_monthiversary` and `couple_id`. It lists current
  members (`couple_members`) of live couples (`deleted_at is null`) whose time zone is
  known and who have at least one `push_subscriptions` row with that same `user_id` and
  `couple_id`. A device registered for a couple the person has left matches no
  membership, so it gets nothing.
- **Once a day:** each reminder is claimed in `celebration_pushes` with
  `upsert … ignoreDuplicates`, as the e-mail is. The job then loads the member's
  subscriptions for that couple and sends to each in parallel.
- **Failures:** subscriptions that answer 404 or 410 are deleted. When no device accepted
  the reminder and some failed for another reason, the claim is deleted so the next hour
  retries. When every device was gone, the claim stays.
- **Payload:** `{ title, body, url: '/celebrations' }`. The title is "Today in your story"
  in the member's language. The body is the day's lines joined with " · ", cut to about
  180 characters. TTL is 12 hours, so a phone that is off until the afternoon still gets
  it that day.
- **Shared code:** the sending moves from `send-test-push` to `_shared/push.ts`
  (`sendToSubscriptions(rows, payload, ttl)` returns sent and gone), and `send-test-push`
  uses it too.
- **Strings:** a new `email.celebrations.push.title` key (en, pt-BR, es) goes into
  `_shared/celebrations-email.json` through `pnpm functions:shared`.
- **Logging:** counts only: `{checked, sent, failed, pushChecked, pushSent, pushFailed}`.

### 5. Data model (migration `celebration_pushes`, idempotent)

```sql
create table if not exists public.celebration_pushes (
  user_id uuid not null references auth.users (id) on delete cascade,
  couple_id uuid not null references public.couples (id) on delete cascade,
  local_date date not null,        -- the member's local day
  sent_at timestamptz not null default now(),
  primary key (user_id, local_date)
);
alter table public.celebration_pushes enable row level security;
-- select own rows in own couple only
create policy celebration_pushes_select_own on public.celebration_pushes
  for select to authenticated
  using (user_id = (select auth.uid()) and public.is_couple_member(couple_id));
revoke all on public.celebration_pushes from anon, authenticated;
grant select on public.celebration_pushes to authenticated;
grant all on public.celebration_pushes to service_role;

create or replace function public.celebration_push_recipients() returns table (...)
  language sql stable security definer set search_path = '' as $$ ... $$;
revoke execute ... from public, anon, authenticated; grant execute ... to service_role;
```

The migration has no index beyond the primary key, and no change to `push_subscriptions`
or `profiles`. Old rows are pruned by the job after 60 days, as `celebration_emails` are.

### 6. Settings
- The `PushCard` content moves into the Celebrations section as "Notifications on this
  device", after the e-mail switch. The section keeps:
  - on/off;
  - "install first" on iPhone;
  - the permission-refused help;
  - "Send test notification" when on.
- The hint says reminders arrive at about 9:00 on celebration days.
- The "Coming soon to the web" section and its `web.settings.inApp.*` keys are removed.
- Sign-out still turns this device's notifications off.

## Risks / Trade-offs

- **The browser region can differ from where the person lives**, for example an English
  browser in Brazil. That gives the wrong couple's day, as the Expo device region could.
  This is the same rule the spec already states.
- **Several browsers in different time zones:** one time zone per profile, set by the last
  browser opened. Reminders follow it.
- **Push delivery is best effort.** A device that is off past the TTL misses that day's
  reminder. The e-mail stays the reliable channel.
- **iPhone web push needs the installed app** (iOS 16.4+). The setting says so.
- **Celebration names on the lock screen:** this is accepted, as with the app's
  notifications, and noted in the proposal.
- **The job runs longer** with push sends. Sends to one member's devices run in parallel,
  and couples are cached per run, as for the e-mail.
