# Design

## Context

- Everything celebrated already exists:
  - `chapters` (kind, `started_on`);
  - `milestones` (kind, title, `happened_on`);
  - `moments` (title, `happened_on`, `ended_on`), with covers through `media`.
- Dates are local calendar dates (`date`), with no time zone. "Today" is the device's local
  day (`localToday` in `packages/shared/src/couple/schemas.ts`).
- `profiles` holds `locale`. Clients may update only the columns granted to them.
- Patterns to reuse:
  - **Hourly job with a secret:** pg_cron + pg_net calls `purge-deleted-couples` with a
    secret kept in Vault. The function is deployed with `verify_jwt = false` and checks
    the bearer token in constant time.
  - **E-mail:** `send-invite` sends through Resend (Mailpit when local) with strings
    copied from the catalogs by `scripts/sync-function-shared.mjs`.
  - **Covers:** the moments and milestones screens already load covers with skeletons.
- **Expo Go limits:** Android has no remote push from SDK 53, but local notifications still
  work. `expo-notifications` does not schedule on web.

## Goals / Non-Goals

**Goals:**
- One pure function decides the celebrations of a day, shared by the Home, the
  Celebrations screen, the device notifications and the e-mail job, so all four always agree.
- No new server state besides profile settings and a sent-e-mail log.

**Non-Goals:**
- Remote push, a notifications inbox, or reminders days ahead of the date.
- Caching computed celebrations in the database.

## Decisions

### 1. A pure celebrations module in `packages/shared`

`packages/shared/src/celebrations/celebrations.ts`, with no imports (it is copied into
the functions by `pnpm functions:shared`).

- **Input:**
  - `chapters: {id, kind, title, startedOn}`;
  - `milestones: {id, kind, title, happenedOn}`;
  - `moments: {id, title, happenedOn}`;
  - options `{monthiversary: boolean, country: string | null, locale}`.
- **`celebrationsOn(day, input)`** returns `Celebration[]`. Each item is
  `{key, type, date, count?, entry?}`:
  - `type`: `anniversary`, `monthiversary`, `days`, `onThisDay` or `couplesDay`;
  - `entry`: `{kind: 'chapter' | 'milestone' | 'moment', id}`;
  - `key`: stable, such as `anniversary:milestone:<id>:2026`.
- **`upcomingCelebrations(from, to, input)`** walks the days between the two dates and
  leaves out `onThisDay` (the spec lists those only for today).
- **Rules:**
  - **Anniversary:** same month and day, year > the entry's year. Covers milestones and
    chapter starts. 29 February falls on 28 February in non-leap years.
  - **Mesversário:** only with `monthiversary`, from the earliest chapter of kind `dating`.
    Months = whole months since then. It falls on the start day, or on the month's last
    day when the month is shorter. It is skipped when months is a multiple of 12, because
    the chapter's anniversary already shows that day.
  - **Days:** `days = day − earliest chapter start`. A celebration when
    `days ∈ {100, 200, …, 1000}` or `days > 1000 && days % 1000 === 0`.
  - **On this day:** moments with the same month and day and an earlier year. A moment
    counts on its `happenedOn` only. Milestones are not repeated here: they already
    appear as their anniversary.
  - **Couple's day:**
    - The table is `COUPLES_DAY = {BR: '06-12'}`, and any other country uses '02-14'.
    - With no country, the locale decides: `pt-BR` means BR; `en` and `es` use '02-14'.
- **Order:** couple's day and anniversaries of milestones first, then chapters,
  mesversário, days and on this day.
- **Names:** the module returns data only. The app and the e-mail turn it into text with
  `t()` and the existing chapter and milestone kind names.

*Alternative:* computing in SQL. Rejected because the device needs the same logic offline
for its notifications, and the logic has to be written once.

### 2. Data model

**Changes to `profiles`:**

| Column | Type | Notes |
|---|---|---|
| `time_zone` | `text` null | IANA name from the device, at most 64 characters. Used only by the e-mail job. |
| `country` | `text` null | ISO 3166-1 alpha-2 from the device region, `check (country ~ '^[A-Z]{2}$')`. |
| `celebrate_monthiversary` | `boolean not null default true` | |
| `celebration_email` | `boolean not null default true` | |

- `grant update (time_zone, country, celebrate_monthiversary, celebration_email)` to
  `authenticated`. The existing owner-only update policy covers them.
- After sign-in, the app writes `time_zone` and `country` when they differ from the stored
  values. The region comes from `expo-localization`'s `getLocales()[0].regionCode`, and the
  time zone from `Intl.DateTimeFormat().resolvedOptions().timeZone`.

**New table `celebration_emails`:**

| Column | Type | Notes |
|---|---|---|
| `user_id` | `uuid not null references auth.users on delete cascade` | |
| `couple_id` | `uuid not null references couples on delete cascade` | |
| `local_date` | `date not null` | The recipient's local day. |
| `sent_at` | `timestamptz not null default now()` | |
| primary key | `(user_id, local_date)` | Makes "never twice" a constraint. |

- RLS enabled. One policy, `celebration_emails_select_own`, for select to `authenticated`,
  using `user_id = auth.uid() and public.is_couple_member(couple_id)`.
- `revoke all from anon, authenticated`, then `grant select to authenticated`. Only
  `service_role` writes.
- Rows older than 60 days are deleted by the job.

**`celebration_recipients()`:**
- `security definer`, `set search_path = ''`, executable only by `service_role`.
- Returns one row per member of a couple that is not deleted, with
  `celebration_email = true` and a `time_zone`:
  `user_id, email, locale, time_zone, country, celebrate_monthiversary, couple_id`.
- The e-mail comes from `auth.users`.

### 3. E-mail job: pg_cron → `send-celebrations`

- **Schedule:** `cron.schedule('send-celebrations', '5 * * * *', 'select public.request_celebrations()')`.
  It follows `request_couple_purge`: Vault secrets `celebrations_url` and
  `celebration_secret`, called with `net.http_post`. When either secret is missing, the
  call does nothing.
- **Access:** the function is deployed with `verify_jwt = false` and checks
  `CELEBRATION_SECRET` (at least 32 characters, constant-time comparison). It takes no input.
- **For each recipient:**
  1. Work out the local date and hour in their `time_zone`. Skip them when the hour is
     before 9 or when a log row already exists for that date.
  2. Load the couple's chapters, milestones and moments with the service role (one query
     per couple, cached during the run) and call `celebrationsOn`.
  3. If the list is empty, stop for that person.
  4. Insert the log row (`on conflict do nothing`). If no row was inserted, another run
     already took that person and day, so stop.
  5. Send the e-mail. If sending fails, delete the row so the next hour retries.
- **Hour:** "at about 9:00" means the first hourly run at 9:00 or later. A person whose
  time zone was unknown before 9:00 still gets the e-mail later that day.
- **E-mail strings:** `email.celebrations.*` in the three catalogs, copied to
  `_shared/celebrations-email.json` by the sync script. The script also copies
  `celebrations.ts` and the kind names it needs (`story.chapterKinds`,
  `story.milestoneKinds`).
- **Content:** subject and heading, one line per celebration (name, years, months or days),
  and a footer saying how to turn the e-mail off in Settings. No images and no links to
  media.
- **Logging:** only counts (`checked`, `sent`, `failed`).

*Alternatives:*
- Supabase's own scheduled functions are the same pg_cron, so this is the same approach.
- Sending at midnight UTC was rejected because it would arrive in the middle of the night
  in the Americas.

### 4. Device notifications

- **Dependency:** `expo-notifications` (new, needs approval).
- **Settings:**
  - The choice is kept in AsyncStorage under `celebrations.notifications` (already a
    dependency).
  - Turning it on calls `requestPermissionsAsync`.
  - If the permission is refused, the choice stays off and a dialog explains where to
    allow notifications.
  - Hidden on web (`Platform.OS === 'web'`).
- **Scheduling** (`apps/app/src/celebrations/notifications.ts`):
  - Runs when the app becomes active, after the couple's data loads, and after the member
    changes the mesversário or notifications setting.
  - It cancels every notification it scheduled earlier (identified by
    `data.kind = 'celebration'`).
  - It then schedules one notification per day with celebrations in the next 30 days,
    leaving out today once 9:00 has passed. Each uses a date trigger at 09:00 local time.
  - **Title:** the first celebration's text. **Body:** the rest, or the count.
  - `data.url = '/celebrations'`.
  - 30 days keeps it far below the iOS limit of 64 pending notifications. Members who
    don't open the app for a month stop getting notifications until they do.
- **Opening:** a response listener in the signed-in layout routes `data.url`.
- **Android:** a "Celebrations" channel.
- **Data source:** the same couple data the Story tab loads (chapters, milestones,
  moments). Deleting or editing an entry refreshes the schedule on the next app activation.

### 5. App screens

- **Hook:** `apps/app/src/celebrations/useCelebrations.ts` loads the couple's chapters,
  milestones and moments with the existing story loaders, plus the member's profile
  settings and device country. It returns `today`, `upcoming(3)` and `nextTwelveMonths`.
- **Text:** `celebrationText(c, t, locale)` builds the line shown for one celebration, for
  example "Wedding · 8 years", "14 months together", "100 days together",
  "Beach week · 1 year ago" or "Dia dos Namorados".
- **Home:**
  - The `TodayCard` sits below the couple header.
  - On this day rows show the cover through the existing cover loading, with a Skeleton
    while it loads.
  - An entry row opens the moment or milestone. A chapter anniversary opens the Story tab.
  - The "See all" link goes to `/celebrations`.
- **`/celebrations` route:** a stack screen with a back button. It shows today's on this
  day entries, then a list by month with headers formatted in the member's language.
- **Settings:** a "Celebrations" section after Appearance, with switches for the
  mesversário, notifications on this device (not on web) and the daily e-mail.

### 6. Security

- The app reads only through existing RLS, so a non-member sees nothing.
- The job reads across couples only with the service role. Each recipient's list is built
  only from their own `couple_id`, and `celebration_recipients` returns current members of
  live couples only.
- pgTAP tests:
  - the new profile columns can be updated only by their owner;
  - `celebration_emails` select returns only the person's own rows, and nothing for the
    partner, another couple, a former partner or anon;
  - anon and authenticated cannot insert;
  - `celebration_recipients` is not executable by authenticated or anon, and leaves out
    former partners and deleted couples.

## Risks / Trade-offs

- **[Risk] A notification for an entry deleted while the app stays closed.** → It is
  refreshed on the next app activation. Small window; accepted.
- **[Risk] Members who don't open the app for over 30 days lose notifications.** → The
  e-mail covers them; documented.
- **[Risk] A time zone is missing until the person opens the updated app.** → No e-mail
  until then. The app writes the time zone on its first run after the update.
- **[Risk] The e-mail volume on the Resend free plan.** → At most one e-mail per person per
  day, and only on celebration days, which is a handful a month for a couple.
- **[Trade-off] Couple's day by country is a small table** (Brazil vs. 14 February). → Easy
  to extend. Hand-picked country is out of scope.
- **[Trade-off] Local notifications don't arrive on web.** → The setting is hidden there.

## Migration Plan

1. Run the migration: profile columns and grants, `celebration_emails`, its RLS, the
   recipients function, the request function and the cron job. It is idempotent: the cron
   job is unscheduled before it is scheduled again.
2. Deploy `send-celebrations` with `verify_jwt = false`.
3. The user sets `CELEBRATION_SECRET` in the function secrets, and `celebration_secret`
   and `celebrations_url` in Vault, without committing them.
4. **Rollback:** `cron.unschedule('send-celebrations')`. The app features need no server
   change.
