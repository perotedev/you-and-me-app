# Proposal

## Why

The couple's important dates are already in the app: the start of each chapter, the
milestones, and the moments with their photos. Today nothing brings them back on the day
they matter. Roadmap change 12 turns those dates into celebrations and reminds both
partners: anniversaries, the monthly "mesversário", round day counts, "on this day" from
earlier years, and the general couple's day of the person's country. There is no AI.

## What Changes

- **Celebration dates, computed from data the couple already has:**
  - **Anniversaries:** every year on the date of a milestone (first kiss, proposal, wedding,
    custom ones) and of the start of each chapter, with the number of years.
  - **Mesversário:** every month on the day the dating chapter started, with the number of
    months. On by default; each person can turn it off for themselves in Settings.
  - **Round day counts:** days together since the earliest chapter started: 100, 200, …
    1,000, then every 1,000 days.
  - **On this day:** moments that happened on today's day and month in earlier years (a
    milestone of that day already shows as its anniversary).
  - **General couple's day by country:** for example 12 June in Brazil and 14 February in
    the United States and Spain. The country comes from the device's region, with a
    fallback by app language.
- **Home "Today" card:** today's celebrations (with the photos of "on this day" entries) and
  the next upcoming dates. Opening an entry goes to its moment or milestone.
- **Celebrations screen:** opened from the Home card. It lists every date of the next twelve
  months, grouped by month, plus today's "on this day" entries.
- **Reminders, both optional, per person, in Settings:**
  - **Notifications on this device:** local notifications scheduled on the phone at
    9:00 in the morning, local time. No push server. They work in Expo Go. They are not
    available on web.
  - **Daily e-mail:** on a day with something to celebrate, one e-mail at about 9:00 in the
    person's time zone, in their language. Sent by an hourly job in Supabase through Resend.
    It lists names and dates only, never photos or links to photos.
- **Settings "Celebrations" section:** mesversário, notifications on this device, and the
  daily e-mail.
- **Phase:** roadmap change 12, after 10 search-filters-and-fulltext. The AI changes (8, 11,
  13, 14) come after it. Change 13 celebration-banners adds AI-made banners on top of these
  dates.
- **Out of scope:**
  - Remote push from a server (APNs/FCM). It does not work in Expo Go on Android and needs a
    development build, EAS and Firebase. It is a follow-up for when a development build
    exists.
  - Banners or texts written by AI (change 13).
  - Celebrating birthdays (the app does not store them) and dates in the future
    (the app only keeps past and present dates).
  - Choosing the country by hand, and other general dates (Valentine's Day is the only one
    for now).
  - Couple-level settings: each choice belongs to one person.

## Capabilities

### New Capabilities

- `couple-celebrations`: which dates are celebrated and how they are computed; the Home
  "Today" card, the Celebrations screen and the mesversário setting.
- `celebration-reminders`: local notifications on the device and the daily e-mail, their
  settings, timing, language and privacy.

### Modified Capabilities

(none)

## Impact

- **Database:**
  - `profiles` gets `time_zone`, `country`, `celebrate_monthiversary` and
    `celebration_email`. The owner can update them. The notifications choice is kept on
    each device, because it belongs to that device's permission.
  - New table `celebration_emails` records each sent e-mail (one per person per local
    day), so the hourly job never sends twice. RLS enabled; the owner reads their own rows;
    only the service role writes.
  - A pg_cron job calls a new Edge Function every hour.
- **Edge Function** `send-celebrations`: called only by pg_cron with its own secret (the
  same documented exception as `purge-deleted-couples`). It reads the data with the service
  role and sends through Resend.
- **Shared code:** a pure `celebrationsOn` / `upcomingCelebrations` in `packages/shared`,
  used by the app and copied to the functions.
- **App:**
  - Home card, a new `celebrations` route, and the Settings section.
  - Translation keys in en, pt-BR and es, and an e-mail template in the three languages.
- **New dependency (needs approval):** `expo-notifications`, for the local notifications.
- **RLS:**
  - The new table is covered by pgTAP tests.
  - The function reads across couples only with the service role and sends each person
    only their own couple's dates.
- **Cost:**
  - The e-mail uses the Resend free plan; at most one e-mail per person per day, only on
    days with a celebration.
  - The hourly job is one small query. No storage, no bandwidth for photos, no AI calls.
- **Privacy:**
  - E-mails carry entry names and dates only, no photos or signed links.
  - Nothing is logged except counts.
  - The time zone and country are stored only to send the e-mail at the right hour with
    the right general date.
- **External setup:** a `CELEBRATION_SECRET` for the function and in Vault, set by the user.
  No Firebase, APNs or EAS.
