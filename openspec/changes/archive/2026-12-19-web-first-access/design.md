# Design

## Context

The web app routes by sign-in state in `App.tsx`: no session → sign-in; couple undefined →
error; couple null → "Finish setting up in the app"; otherwise the app. `AuthProvider` loads
the profile and the couple (id, name, members) and exposes `refresh()`. The Expo app has the
full flow: `complete-profile.tsx`, `onboarding/{index,create,join}.tsx`, `invite/[code].tsx`,
`couple/actions.ts`, `couple/InvitePanel.tsx`, `couple/pendingInvite.ts`, and the couple
fetch with `former_partner_id`, `partner_joined_at` and the pending invite. All Zod schemas
and error keys are in `shared` (`displayNameSchema`, `createCoupleSchema`,
`inviteCodeSchema`, `inviteEmailSchema`, `coupleErrorKey`, `coupleFormErrorKey`,
`formatInviteCode`, `DEFAULT_COUPLE_STAGE`, the stages list). `send-invite` checks the link
base against `INVITE_LINK_ORIGINS`.

## Goals / Non-Goals

**Goals:** a new person can go from sign-in to a shared space on the web alone; same rules,
errors and RPCs as the app.

**Non-Goals:** couple editing, leaving, storage/Drive, account deletion (rest of step 4);
backend changes.

## Decisions

### 1. Routing gates

`App.tsx` after the session check: profile without `display_name` or `gender` →
`FirstAccessPage`; couple `undefined` → error; couple `null` → onboarding routes (`/`,
`/create`, `/join`, anything else → `/`); otherwise today's routes. `/invite/:code` exists in
every state: it stores the code and redirects to `/` (signed out: the sign-in page keeps the
path, so after sign-in the stored code is found). The stored code lives in `localStorage`
(`invite.pendingCode`, max 20 chars) and is cleared on a join attempt and on sign-out.
Onboarding's index sends to `/join` when a code is stored, as the app does.

### 2. Couple data

`AuthProvider`'s couple gets `startedOn`, `partnerJoinedAt`, `hasFormerPartner` and
`pendingInvite` (id, email, expiry; never the code), read as the app's `fetchCouple` does.
`canInvite(couple)` = one member. Actions in `web/src/couple/actions.ts`, copied from the
app (`createCouple`, `acceptInvite`, `createInvite`, `sendInviteEmail`, `cancelInvite`,
`fetchDeletedCouple`, `restoreCouple`), with `inviteLinkBase() = origin + '/invite/'`.
After each success `auth.refresh()` moves the gates on.

### 3. Screens

All with the full-screen hearts and a centred card, built from the web form components:
- `FirstAccessPage`: name `TextField` (counter, `displayNameSchema`), style as the
  Settings `Choice` radios, Save; language select and sign-out link below.
- `OnboardingPage`: restore card (from `my_deleted_couple`), "Create our space", "Join with
  a code", language and sign-out.
- `CreateCouplePage`: name, start date (`DateField`, max today), stage chips; Back.
- `JoinCouplePage`: code field (uppercase, 20 chars), Join; Back.

### 4. Invite panel

`InvitePanel` in `web/src/couple/`, shown on the Home under the hero and at the top of
Settings when `canInvite`. Share uses `navigator.share` when present, else copies the link
with `navigator.clipboard` and says "Copied". The created code is kept in component state
only (shown once).

### 5. Configuration

`send-invite` refuses link bases outside `INVITE_LINK_ORIGINS`. The user adds the Pages
origin to the cloud secret (and `http://localhost:5173` locally if missing). Until then,
e-mail invites show the app's error and code invites still work.

## Risks / Trade-offs

- [Profiles created by the Expo app have a name and style already] → they skip the step, as
  intended.
- [A code stored from a link and never used] → it only pre-fills "Join"; cleared on sign-out.
- [`navigator.clipboard` needs HTTPS] → Pages and localhost are secure contexts.

## Migration Plan

Web only; no migration. The user updates `INVITE_LINK_ORIGINS` in the cloud before the
couple tries e-mail invites. Push to `main` publishes; revert to roll back.

## Open Questions

None.
