# Proposal

## Why

A moment cannot be changed after it is saved: a typo in the title, a wrong date or a
missing place can only be fixed by deleting the moment and its photos and creating it
again. The couple hit this in the first walkthrough of `moments-and-media-upload` and asked
for editing now.

Editing a moment's fields was planned inside roadmap change 7
(`timeline-and-moment-editing`). This change takes it out and ships it on its own, right
after change 5 and before `photo-gallery`; change 7 keeps only the timeline.

## What Changes

- Either member can edit a moment's title, date or period (start and end), place,
  description and language from the moment screen ("Edit"), with the same form and the
  same rules as creating one (title 1–120 characters, no future dates, end not before
  start, place up to 120, description up to 2000). Clearing place or description removes
  it. Turning a period back into a single day removes the end date.
- Saving shows the updated moment; cancelling leaves it unchanged. The moments list shows
  the new title and date, and the list order follows the new date.
- The database allows members to update only those six fields of their couple's moments;
  the couple, the author and the creation time cannot be changed. The last saved edit wins
  when both members edit the same moment at the same time.
- The new-moment form and the edit form share one form component.

Out of scope: editing photos (add and delete already exist), tags, people, mood, edit
history, notifying the partner, and the timeline (change 7).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `couple-moments`: "Members manage moments" now includes editing; a new requirement
  describes editing a moment's details.

## Impact

- **Database:** migration granting `update` on the six editable columns of `moments` to
  `authenticated` and adding an update policy for couple members. The existing
  `moments_before_write` trigger already validates and trims on update, and
  `moments_set_updated_at` keeps `updated_at`. pgTAP tests for update.
- **Code:** a shared `MomentForm` extracted from `app/(app)/moments/new.tsx`; a new route
  `app/(app)/moments/[id]/edit.tsx` (the moment screen moves to `[id]/index.tsx`);
  `updateMoment` in `apps/app/src/moments/data.ts`; "Edit" on the moment screen; new
  translation keys in en, pt-BR and es.
- **RLS:** new update policy on `moments` by `couple_id` membership, tested for members,
  outsiders, a former partner and anon, and for attempts to move a moment to another
  couple.
- **Cost:** none (no Storage, bandwidth or AI change).
- **Privacy:** none beyond today: only the couple's members can see or change its moments.
- **Dependencies:** none.
