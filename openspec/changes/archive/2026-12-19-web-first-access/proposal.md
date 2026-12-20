# Proposal

## Why

The couple no longer uses the Expo app; the web app is the only app. A person who signs in
without a couple sees "Finish setting up in the app" and can only sign out: the web app
cannot set a name and style, create or join a couple's space, or invite the partner. The
user hit this when signing in with a new account. These screens were planned for step 4
(couple and account); the user asked to bring them forward, before finishing step 2
(photos).

Roadmap phase: web migration, the first part of step 4, done before step 2 (`web-photos`)
continues. Out of scope, still in step 4: editing the couple's name and date, leaving the
couple, the storage section and Google Drive, and deleting the account. The Expo app is not
changed.

## What Changes

- **First-access step:** a person without a name or a style (male, female or other) is asked
  for both before anything else, as in the app: the name is pre-filled from Google, and the
  style is required.
- **Onboarding:** without a couple, the person chooses "Create our space" (name, start date
  and current stage, which becomes the first chapter) or "Join with a code". A space they
  deleted less than 24 hours ago shows a "Restore" card.
- **Invite link:** `/invite/:code` keeps the code through sign-in and the first-access step,
  then opens "Join" with the code filled in.
- **Inviting the partner:** while the space has no partner, the Home and Settings show the
  app's invite panel: create a code with its link, share or copy it, send it by e-mail, see
  the pending invite, cancel it, and the "reserved for the former partner" note.
- **Background:** the first-access and onboarding screens use the full-screen hearts
  background (from `web-brand-refresh`), with Settings basics available there: language and
  sign-out.
- **Space name example** (asked by the user): the name field on "Create" suggests
  "Romeu & Julieta" (en "Romeo & Juliet", es "Romeo & Julieta") instead of "Ana & Bia".
- **Removed:** the "Finish setting up in the app" message.

## Capabilities

### New Capabilities

- `web-first-access`: the first-access step, onboarding (create, join, restore), the invite
  link and the invite panel in the web app. The rules stay in `user-auth`, `couple-space`
  and `couple-invite`.

### Modified Capabilities

- `web-branding`: the hearts background also covers the first-access and onboarding screens.

## Impact

- **Code:** `apps/web` only: first-access and onboarding pages, routing by sign-in state
  (name and style → couple → app), the invite page and panel, couple actions copied from
  the Expo app, the pending code in `localStorage`.
- **Backend:** no change: the existing `create_couple`, `accept_invite`, `create_invite`,
  `cancel_invite`, `my_deleted_couple` and `restore_couple` RPCs and the `send-invite`
  function. RLS unchanged; every call runs under the person's session.
- **Configuration (the user):** the cloud secret `INVITE_LINK_ORIGINS` must include the
  web app's address (`https://yam-preview-33e90ca2.pages.dev`), or e-mailed invites are
  refused with `invalid_link`; code invites work without it.
- **Translations:** the app's `auth.completeProfile.*`, `onboarding.*`, `couple.*`,
  `invite.*` and `appearance.*` keys; `web.notInCouple.*` removed; few new `web.*` keys.
- **Dependencies:** none.
- **Cost:** one e-mail per e-mailed invite (Resend, as in the app); nothing else.
- **Privacy:** the invite code is shown once, as in the app; the pending code from a link
  stays only in this browser and is cleared after use or on sign-out.

## Follow-ups

- Rest of step 4: couple settings (name, date, leave), storage and Drive, account deletion.
- The sign-in subtitle that mentioned "the app" is reworded in `web-brand-refresh`.
- The e-mail invite needs the web origin in `INVITE_LINK_ORIGINS` (local `.env` and cloud secret); until then it fails with `invalid_link`.
