# Proposal: couple-space-and-invite

## Why

Everything in You & Me belongs to a couple, but today each account stands alone. Before
chapters, moments or media exist (changes 4 and later), the two partners need one shared
space, a way to bring the second partner in, and database rules that keep that space
private to its two members.

Roadmap phase: **1. Foundation** (change 3 of 14; depends on `auth-google-and-email`).

## What Changes

- **Couple space.** A signed-in person with a name and no couple sees an onboarding step:
  create the couple's space (couple name and the date the relationship started) or join
  with an invite. A person belongs to at most one couple, and a couple has at most two
  members, with equal rights.
- **Partner invite.** A member of a couple without a partner creates an invite: an
  8-character code and a link, single use, valid for 7 days. It reaches the partner in
  two ways: an e-mail sent by the app through Resend, in the inviter's language, and the
  phone's share sheet (WhatsApp, Messages…). Creating a new invite cancels the previous one;
  the inviter can also cancel it. Anyone signed in who holds a valid code can accept it
  (the partner may use another e-mail or Google account than the one invited).
- **Accepting.** Opening the link or typing the code (before or after signing in) joins
  the couple; the app then opens the couple's home. Repeated wrong codes are slowed down.
- **After setup.** Either member edits the couple name and start date in Settings and sees
  the partner's name and photo. Either member can leave the couple: the space stays with
  the other member, and the person who left loses access at once and goes back to
  onboarding. A space whose partner left does not accept a new partner, so no one new ever
  sees what the couple kept. When the last member leaves, the space is deleted, after a
  confirmation that says it cannot be undone.
- **Home** shows the couple name, the partner and how many days the couple has been
  together.
- **Partner profile.** Members of the same couple can read each other's profile (name,
  photo, language); only the owner still edits it.

## Capabilities

### New Capabilities

- `couple-space`: the couple's shared space: creation at onboarding, one couple per person
  and two members per couple, member-only access, editing name and start date, leaving
  and deleting the space, and the home summary.
- `couple-invite`: inviting the partner: invite code and link, delivery by e-mail and share
  sheet, single use, expiry, cancellation, acceptance before or after sign-in, and limits
  against guessing and e-mail abuse.

### Modified Capabilities

- `user-profile`: "Profile privacy" changes: the partner in the same couple can read the
  profile; everyone else still cannot, and only the owner edits it.

## Out of Scope

- More than two members, belonging to several couples, roles or an owner (both members are
  equal).
- Opening invite links from e-mail on a phone: e-mail apps do not open `exp://` or
  `youandme://` links, so on phones the code is the path; links open the app on web now
  and on phones once there is a development build and a hosted invite page (Follow-up).
- Telling the inviter in real time that the partner joined (they see it the next time the
  app comes to the foreground); push notifications come in change 12.
- A couple photo, anniversaries and celebrations (change 12), chapters and milestones
  (change 4).
- Account deletion (still a Follow-up from `auth-google-and-email`).
- Deleting a space's content beyond the couple itself: nothing else exists yet. Later
  changes that add couple data must make sure it is deleted with the space.
- Follow-up: `authErrorKey` in `packages/shared/src/auth/errors.ts` looks codes up with
  `KEY_BY_CODE[code]`, so a code such as `constructor` returns an inherited property
  instead of the generic key; check own properties as `coupleErrorKey` does.

## Impact

- **Database:** new tables `couples`, `couple_members`, `couple_invites` and
  `invite_attempts`, all with RLS by couple membership, plus security-definer functions
  for every write (create couple, create/cancel/accept invite, update couple, leave). New
  policy on `profiles` for the partner. pgTAP tests for members, non-members, signed-out
  callers, single use, expiry, the two-member limit and leaving.
- **Edge Function:** the project's first, `send-invite`: verifies the user's JWT,
  validates input with Zod, creates the invite as the user and sends the e-mail with
  Resend. Locally it delivers to Mailpit instead.
- **App:** onboarding routes (create, join), an `invite/[code]` route, guards that now
  also depend on having a couple, couple data in the auth state, a Couple section in
  Settings, a new home summary, new translation keys in en, pt-BR and es.
- **New dependency (approval requested with this proposal):**
  `@react-native-community/datetimepicker` for the start date, which runs in Expo Go and
  on web.
- **Secrets:** a Resend API key as a Supabase secret (`RESEND_API_KEY`), set by the user on
  the cloud project; never in the app or the repository.
- **RLS:** every new table is readable only by members of its couple; invite codes are
  stored only as hashes and are never readable. No client writes these tables directly.
- **Cost:** a few rows per couple (well within the 500 MB database). Invite e-mails use
  the Resend free tier (100 a day); invites are capped per couple per day so the app cannot
  be used to send e-mail in bulk. No storage, bandwidth or AI cost.
- **Privacy:** the invited e-mail address is kept only while the invite is pending and is
  erased when it is accepted, cancelled or replaced. A partner sees only the other
  member's profile, nothing from other couples. Leaving removes access immediately.
