# Proposal

## Why

Today, when the last member leaves a couple, `leave_couple` deletes the space and
everything in it at once. A wrong tap (or a change of heart the same evening) loses the
couple's whole story with no way back. The user decided that a deleted space gets a 24-hour
window to be restored, and after that it must be deleted completely: every row in the
database and every file in Storage. Change 5 also leaves a known gap (a deleted couple's
photos stay in the bucket), which this change closes.

This is an interstitial change, run right after roadmap change 5
(moments-and-media-upload), because the final deletion must cover the photos that change
creates.

## What Changes

- When the last member leaves, the space is **marked as deleted** instead of being removed:
  nobody can see or use it, and the person who left returns to onboarding.
- For **24 hours** that person can restore it from onboarding (the step shows the space's
  name and until when it can be restored). Restoring brings everything back as it was and
  makes them a member again. Only the person who deleted it can restore it, and only while
  they do not belong to another couple.
- After 24 hours the space is **purged**: its rows (couple, members, invites, chapters,
  milestones, moments, media and anything later linked to the couple) and all its files in
  the `media` bucket are deleted permanently. A scheduled job runs hourly, so data is gone
  within 25 hours at most.
- This only applies when the space has nobody in it. A partner leaving while the other
  stays changes nothing: the space stays with the remaining member, as today.
- Invites of a deleted space cannot be accepted.
- The leave confirmation for the last member says the space can be restored for 24 hours
  and is then deleted forever.

Out of scope: restoring after 24 hours, letting the former partner restore, account
deletion, deleting files in Google Drive (change 6 decides what happens to Drive files).

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `couple-space`: "Leaving the couple" now marks the last member's space as deleted with a
  24-hour restore window; new requirements for restoring and for permanent deletion.

## Impact

- **Database:** `couples.deleted_at` and `couples.deleted_by`; `leave_couple` marks instead
  of deleting; `restore_couple(couple_id)`; membership checks ignore deleted spaces;
  `accept_invite` refuses them; a service-only `purge_couple(couple_id)` and
  `expired_deleted_couples()`; pgTAP updates (the existing "deleted with the space" tests
  move to the purge) and new tests.
- **Scheduling:** `pg_cron` and `pg_net` extensions; an hourly job calls a new Edge Function
  `purge-deleted-couples` with a secret kept in Supabase Vault.
- **Edge Function:** `purge-deleted-couples` removes `media/{couple_id}/` files with the
  service role, then purges the rows. Never logs names, ids of files or URLs.
- **App:** onboarding shows the restore card; new confirmation text; translations in en,
  pt-BR and es.
- **RLS:** deleted spaces are invisible to everyone through RLS; purge and listing are not
  callable by `anon` or `authenticated`.
- **Cost:** none beyond keeping a deleted space for at most 25 hours; one function call per
  hour (free tier allows 500k invocations per month).
- **Privacy:** improves: a deleted space's data and files are guaranteed to be gone within
  25 hours.
