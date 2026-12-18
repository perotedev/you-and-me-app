# Proposal

## Why

The first phone tests of the timeline and celebrations showed two rough spots. The Story
tab opens with two full-width buttons ("Add chapter", "Add milestone") that push the
timeline down, while Home and Gallery already use one floating "+" button. And on the Home
"Today" card, dates that are not tied to a moment or milestone (the mesversário, "N days
together", the couple's day) show only an icon, so the card feels empty on exactly the
days it should feel special.

Roadmap phase: a UX follow-up to the timeline and to `on-this-day-and-celebrations`
(change 12), done before the AI changes. It needs change 12 archived first, because it
adds to the `couple-celebrations` capability that change 12 creates.

## What Changes

- The Story tab replaces its two add buttons with one floating "+" button, like Home and
  Gallery. Tapping it opens a small menu above the button with "Chapter" and "Milestone";
  choosing one opens that form. Tapping the button again, tapping outside, or pressing
  Back closes the menu.
- The per-chapter "Add milestone" and "Add moment" actions stay as they are.
- In the Home "Today" card and on the Celebrations screen, a date without its own moment
  or milestone shows a photo from the day it remembers: the chapter's start for a chapter
  anniversary or the mesversário, the first chapter's start for a day count, and the same
  day in any year for the couple's day. Without a photo on that day, the nearest photo up
  to 15 days away is used; with none that close, the icon stays. Equally close photos are
  picked at random, the same all day.
- Tapping such a row opens the Gallery when it shows a photo. A chapter anniversary keeps
  opening the Story tab.

Out of scope: choosing the photo by hand, a collage of several photos, photos in the
reminder notifications or e-mails, and a menu entry to add a moment (that stays on the
Home "+" button and inside each chapter).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `couple-timeline`: the Story tab's way to add a chapter or milestone becomes one
  floating button with a menu.
- `couple-celebrations` (created by change 12, archived before this one): dates without
  their own moment or milestone show a photo from the day they remember (or up to 15 days
  from it) and open the Gallery.

## Impact

- App only: `apps/app/src/app/(app)/(tabs)/story.tsx`, a new floating menu component next
  to `components/Fab.tsx`, `celebrations/CelebrationRow.tsx`, `celebrations/covers.ts`,
  `TodayCard.tsx` and the Celebrations screen; new translation keys in en, pt-BR and es.
- No migration, no new table, no RLS change, no new dependency, no Edge Function change.
- Cost: the photos come from the moments and milestones the celebrations already load,
  and their thumbnails use the same signed-link request as the other covers. That means
  up to a few more thumbnail downloads (about 20 to 40 KB each) per Home visit. No AI
  calls.
- Privacy: only the couple's own photos are shown, through the existing short-lived
  links. Nothing new is stored or logged, and the random pick is computed on the device.
