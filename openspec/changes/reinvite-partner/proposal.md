# Proposal

## Why

Today, once a partner has joined a space, the space is closed for good: if the partner
leaves (by mistake, or after a fight they made up from), the member who stays cannot invite
them back, and the invite area disappears from Settings and home. The pilot couple hit this
while testing. The original rule ("the space MUST NOT accept a new partner") protected the
couple's history from a different person; the user wants to keep that protection but let
the same partner come back.

Interstitial change, run right after `sign-out-anywhere` and before roadmap change 5
(moments-and-media-upload).

## What Changes

- When a partner leaves and the other member stays, the space remembers who left (the
  former partner) and **reopens for that person only**: the member who stays sees the invite
  area again and can create an invite (by code or e-mail, as today).
- Only the former partner's account can accept an invite of such a space. Anyone else who
  tries gets a message that the invite is meant for someone else; the invite stays usable.
- When the former partner rejoins, the space is closed again as usual. If they leave again,
  it reopens for them again.
- If the member who stays is the creator or the one who joined, it works the same way:
  whoever left is the former partner.
- Spaces where a partner already left before this change get their former partner
  recovered from existing data (the creator and the person who accepted the invite; the
  one who is no longer a member left).
- Texts: the "partner left" line in Settings and home now says the partner can be invited
  back, and the invite area explains it only works for that person.

Out of scope: inviting a different person into a space that had a partner (still refused),
transferring the space, merging two spaces.

## Capabilities

### New Capabilities
(none)

### Modified Capabilities
- `couple-space`: "Leaving the couple" — the space reopens for the former partner instead
  of closing for good.
- `couple-invite`: "Creating an invite" is allowed again after the partner left;
  "Accepting an invite" of such a space is limited to the former partner.

## Impact

- **Database:** `couples.former_partner_id` (no foreign key, so deleting that account does
  not reopen the space to others); `leave_couple`, `create_invite` and `accept_invite`
  updated; one-time backfill; pgTAP tests updated and added; regenerated types.
- **App:** `canInvite` and the invite area reflect the new rule; new error and text keys in
  en, pt-BR and es. The `send-invite` function needs no change (it calls `create_invite`).
- **RLS:** unchanged; the new column is not readable by other couples (same table grants
  as the other couple columns).
- **Cost:** none. **Privacy:** unchanged; only the same person can see the history again.

## Follow-up

- Found while testing on 2026-12-13: when loading the couple fails at sign-in (for example
  the app expects a column the cloud database does not have yet, or the network fails), the
  couple is treated as "none" and the person is sent to onboarding, where creating a space
  fails with "already in a couple". The app should show a retry state instead of onboarding
  when the couple could not be loaded. Out of scope here; to be planned as its own change.
