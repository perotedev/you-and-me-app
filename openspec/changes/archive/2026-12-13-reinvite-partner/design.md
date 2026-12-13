# Design

## Context

- `couples.partner_joined_at` is set by `accept_invite` when the second member joins and is
  never cleared. `create_invite` and `accept_invite` refuse any couple where it is set, so a
  space whose partner left is closed forever. The app mirrors it in `canInvite(couple)`
  (`partnerJoinedAt === null && members.length < 2`), which hides the invite area.
- `leave_couple` removes the caller's membership; with nobody left it deletes the space
  (`couple-space-deletion-grace` will turn that into a soft delete later).
- `couple_invites.accepted_by` and `couples.created_by` record who accepted and who created.
- `accept_invite` returns null for unusable codes and counts the attempt against guessing
  (`invite_attempts`); refused attempts keep a valid invite usable.

## Goals / Non-Goals

**Goals:**
- The member who stays can invite again; only the former partner can accept.
- Existing spaces whose partner left get the same behavior.

**Non-Goals:**
- Letting a different person join a space that had a partner.
- Showing the former partner's name in the invite area (privacy and simplicity; the
  member knows who left).

## Decisions

### 1. Data model

```
couples
  + former_partner_id uuid null   -- no foreign key on purpose
```

No foreign key: if the former partner's account is deleted, the id stays and simply never
matches, so the space never reopens to someone else. Not granted to clients (they do not
need it; the app derives "partner left" as today).

### 2. Rules in SQL

- `leave_couple`, branch "a member stays": `former_partner_id = caller`,
  `partner_joined_at = null`. The space now looks like a space waiting for a partner, plus
  a reservation.
- `create_invite`: unchanged checks (`partner_joined_at is null`, fewer than two members)
  now pass for a reopened space.
- `accept_invite`: after finding a usable invite and its couple, if
  `former_partner_id is not null and former_partner_id <> caller`, raise
  `invite_reserved` (P0001). The invite is left untouched and the attempt is not counted
  as guessing (the caller holds a real code). On success it clears `former_partner_id`
  and sets `partner_joined_at` as today.
- Last member leaving is unchanged here.

### 3. Backfill (one time, idempotent)

For couples with `partner_joined_at is not null`, exactly one member and
`former_partner_id is null`: set `former_partner_id` to whichever of `created_by` and the
`accepted_by` of its accepted invite is not the remaining member, and clear
`partner_joined_at`. If neither can be determined (e.g. account deleted), leave the space
closed as today. Runs inside the migration; rerunning finds nothing to change.

### 4. App

- Members can read `former_partner_id` (column grant on `couples`, same as the other
  columns); `fetchCouple` exposes `hasFormerPartner = former_partner_id !== null`. The id
  is never shown; it belongs to someone the member already knows.
- `canInvite` stays `partnerJoinedAt === null && members.length < 2`, which is now true for
  reopened spaces. The invite area shows one extra line when `hasFormerPartner`: "This
  invite only works for the partner who left."
- Texts: `couple.partnerLeft` becomes "Your partner left. You can invite them back." on
  home and Settings; new error key `couple.errors.inviteReserved` for the accept screen.

### 5. Tests

pgTAP: partner leaves → member can create an invite; a third person gets `invite_reserved`
and the invite stays usable; the former partner accepts and is a member; leaving again
reopens; a space whose former partner's account was deleted cannot be joined; backfill
sets the right person. Existing tests that expected `partner_already` after a partner left
are updated.

## Risks / Trade-offs

- [The former partner signs up again with a new account] → cannot rejoin; by design (it
  is a different account). They can ask the member to start a new space.
- [Backfill guesses wrong when the creator left and rejoined via invite earlier] → not
  possible today (spaces never reopened), so the rule is exact for existing data.
