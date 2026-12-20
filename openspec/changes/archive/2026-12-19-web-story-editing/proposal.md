# Proposal

## Why

The couple tested the web preview (`web-pwa-proof-of-concept`) on their phones and approved
moving the app fully to the web. The web app can only show the story today. Without
adding and editing, the couple still needs the Expo app for daily use. This change brings
the first and most used part of the app to the web: writing the story.

Roadmap phase: the first change of the web migration, planned in this order:

1. adding and editing the story (this change);
2. photos: upload, delete, profile photo and suggested moments;
3. search and filters;
4. couple and account: first access, invites, couple settings, Drive and account deletion;
5. celebrations, with device reminders through web push;
6. retiring the Expo app.

The AI changes (8, 11, 13, 14) wait until the migration is done.

## What Changes

- **Story tab add button:** one floating "+" button, as in the app, opens a menu with
  "Chapter" and "Milestone". Each chapter also offers "Add milestone" and "Add moment",
  dated on the chapter's start.
- **Chapters:** create, edit and delete with the app's form: type, optional name and start
  date. The same rules apply: one timeline, no two chapters on the same date, and delete
  only after confirming.
- **Milestones:** create, edit and delete with the app's form: type (each listed type
  once), optional name, date and an optional note. Deleting a milestone also deletes its
  photos, as in the app.
- **Moments:** create, edit and delete with the app's form: title, date or period, place,
  description and language. A new moment starts without photos. Deleting a moment also
  deletes its photos.
- **Entry screens:** a milestone screen and a moment screen open from the Story, the Home
  and the gallery. They show the entry's details and photos, open the photo viewer, and
  offer "Edit" and "Delete".
- **Updates:** the Home, the Story and the gallery show the changes as soon as they are
  saved, and pick up the partner's changes when the app is opened again or comes back to
  the front.
- **Validation and errors:** the same Zod schemas and error keys from `packages/shared`,
  shown in the member's language.

Out of scope, for the next changes:

- adding photos (to a new or existing moment or milestone), deleting single photos, the
  quick add from Home and the gallery, and suggested moments (change 2);
- search and filters (change 3);
- couple, invites, Drive and account settings (change 4);
- the celebrations screen (change 5).

The Expo app is not changed.

## Capabilities

### New Capabilities

- `web-story-editing`: adding, editing and deleting chapters, milestones and moments in
  the web app, and the milestone and moment screens. The rules themselves stay in
  `couple-chapters`, `couple-milestones`, `couple-moments` and `couple-timeline`.

### Modified Capabilities

None. The story rules do not change. The web app follows the existing specs.

## Impact

- **Code:** `apps/web` only:
  - new routes and screens: chapter form, milestone screen and form, moment screen and
    form;
  - the add menu;
  - form components: text, date, kind chips, the period switch, the language choice and a
    confirm dialog;
  - a couple data store that reloads after saving.
- **Backend:** no change. It uses the same tables (`chapters`, `milestones`, `moments`), the
  same RLS and the existing `media-remove` Edge Function to delete photo files with an
  entry. No migration and no new function.
- **Translations:** mostly the app's existing keys (`story.*`, `milestones.*`, `moments.*`).
  A few new web keys go into en, pt-BR and es.
- **Dependencies:** none new.
- **RLS:** unchanged. Every write runs under the member's session with the existing
  policies by `couple_id`.
- **Cost:** no AI calls and no new storage. Deleting entries with photos frees storage, as
  in the app.
- **Privacy:** unchanged. Data goes only to Supabase under the member's session. Nothing is
  logged.
- **Depends on:** `web-pwa-proof-of-concept` (the `apps/web` app), which is archived before
  this change is.

## Follow-ups

- Archive `web-pwa-proof-of-concept`. A few of its verification tasks were covered only by
  the couple's phone tests: the Lighthouse check, the expired-subscription removal and the
  web `test` script.
