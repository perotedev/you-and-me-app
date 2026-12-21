# Proposal: web-celebrations

## Why

The celebrations exist in full only in the Expo app, which is being retired: its Home
"Today" card, the Celebrations screen and the reminders on the device. The web Home shows
only the next special date, and the web Settings still lists "reminders on the device"
under "Coming soon to the web". There is also a silent gap: the daily celebration e-mail
goes only to people whose time zone is known, and only the Expo app records it. A person
who uses only the web never receives the e-mail, even with it turned on.

Roadmap: step 5 of the web migration (celebrations). After it, only step 6 (retire Expo)
is left.

## What Changes

- **Home "Today" card on the web** (decided by the user): it replaces the "Next date"
  card. It lists today's celebrations, including "on this day", and the next three dates,
  each with how many days are left. Each row shows the photo of its entry, or a photo of the
  day it remembers (nearest within 15 days), or its icon. Rows open like in the app: a
  moment or milestone opens it, a chapter anniversary opens the Story, a date with a photo
  opens the Gallery. "See all" opens the new Celebrations page.
- **Celebrations page** (`/celebrations`): every celebration from today through the next
  twelve months, grouped by month, with today's "on this day" entries at the top.
- **Reminders by web push** (decided by the user: turning notifications on is turning
  reminders on): the Settings "Notifications" card moves into the Celebrations section as
  "Notifications on this device", and the test notification stays there. Each device a
  member turned on gets one notification at about 9:00 in the member's time zone, on days
  with a celebration. It names the day's celebrations in the member's language and opens
  the Celebrations page. The hourly `send-celebrations` job sends it next to the e-mail,
  with the same rules: mesversário setting, country, current members only, never twice in
  one day.
- **Time zone and country from the browser**: the web stores the browser's time zone and
  region in the profile, as the app does. The e-mail and the notifications then go out at
  9:00 local time, with the right couple's day.
- "Coming soon to the web" is removed from Settings: nothing is left in it.

Out of scope:
- Retiring the Expo app (step 6). The Expo reminders keep working as they are.
- A separate on/off switch for reminders per person (not chosen), choosing the reminder
  hour, and reminders a day ahead.
- AI celebration banners (roadmap change 13, after the migration).

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `celebration-reminders`: the notification setting is offered on the web. Notifications
  on the web come from the server at 9:00. Time zone and country come from the browser too.
- `couple-celebrations`: the Today card's upcoming dates show how many days are left.
- `web-preview`: the Home shows the Today card in place of the hero's next special date.
  Settings moves the notifications into Celebrations and has no "Coming soon" list.
- `web-push`: a device with notifications on also receives the celebration reminders.

## Impact

- **Database:** one migration with:
  - a new table `celebration_pushes(user_id, couple_id, local_date)`, the log of reminders
    sent, one per person per local day. RLS is enabled, a member reads only their own rows
    in their own couple, and only the service role writes;
  - a `security definer` function `celebration_push_recipients()`, executable only by the
    service role, listing current members of live couples with a known time zone and at
    least one device registered for that couple.

  pgTAP covers the table's RLS and who the function lists. The migration needs a cloud push.
  This is a data model addition that the user approves with this proposal.
- **RLS:** a new table with a policy by `couple_id` and owner. `push_subscriptions` and
  `profiles` policies are unchanged; the existing column grant already lets the member
  update `time_zone` and `country`.
- **Edge Functions:** `send-celebrations` also sends the web push reminders. It uses the
  `web-push` library already used by `send-test-push` and the VAPID secrets already set,
  and the push sending moves to `_shared`. It needs a deploy. No new secret, no new
  dependency.
- **Web:** Home Today card, the `/celebrations` page, the Settings Celebrations section,
  region sync, and the service worker's notification target. New texts in en, pt-BR and es.
- **Cost:** none to small. Web push is free. Thumbnails reuse the signed links the Home
  already asks for. The hourly job does one more query.
- **Privacy:** a reminder shows the names of the day's celebrations (such as a moment's
  title) on the device's lock screen, as the app's notifications already do. It is sent
  only to the member's own registered devices and never carries photos or links to photos.
  The job logs only counts. Time zone and country are stored only to time the reminders
  and to pick the couple's day.

## Follow-ups

- Screens opened over the tabs (moment, milestone, forms) keep the scroll position of the
  page they came from; only the Celebrations page scrolls to the top when it opens. Check
  the others and scroll them to the top too.
