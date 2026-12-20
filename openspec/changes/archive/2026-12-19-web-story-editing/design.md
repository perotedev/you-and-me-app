# Design

## Context

- `apps/web` came from `web-pwa-proof-of-concept`. It uses React Router, Tailwind and
  `motion`. It loads the couple's chapters, milestones and moments in one hook
  (`useCoupleData`), separately on each page, and renders them with `shared`'s
  `buildStory`.
- The Expo app keeps the writes in `apps/app/src/story/data.ts` and
  `apps/app/src/moments/data.ts`:
  - inserts and updates on `chapters`, `milestones` and `moments`;
  - error keys from `storyErrorKey` and `momentErrorKey`;
  - entry deletion that calls the `media-remove` Edge Function for the photos first, then
    deletes the row (media rows cascade).
- `packages/shared` already has the rules:
  - `chapterSchema`, `milestoneSchema` and `momentSchema`;
  - the kind lists and their keys;
  - `availableMilestoneKinds`;
  - the length limits;
  - `storyFormErrorKey` and `momentFormErrorKey`;
  - the translations (`story.*`, `milestones.*`, `moments.*`).
- The database enforces the rest:
  - the unique chapter start date per couple;
  - one milestone per listed kind;
  - RLS by `is_couple_member`.

## Goals / Non-Goals

**Goals:**
- The same rules, writes and errors as the Expo app, so both clients can be used side by
  side until the Expo app is retired.
- One couple data store for the whole web app, so a save shows everywhere at once.

**Non-Goals:**
- No optimistic updates. Saves are quick, and a reload after the save keeps one source of
  truth.
- No realtime subscription. The partner's changes come on focus (decision 3).
- No offline editing.

## Decisions

### 1. Routes and screens

| Address | Screen |
| --- | --- |
| `/story/chapters/new?date=` | new chapter |
| `/story/chapters/:id` | edit chapter |
| `/milestones/new?date=` | new milestone |
| `/milestones/:id` | milestone screen |
| `/milestones/:id/edit` | edit milestone |
| `/moments/new?date=` | new moment |
| `/moments/:id` | moment screen |
| `/moments/:id/edit` | edit moment |

- Forms and entry screens render outside the tab layout: no tab bar, with a "Back" icon
  button at the top. This follows `app-navigation`: screens opened from a tab show over it.
- "Back" uses `navigate(-1)` when there is history, else `/story`, the same rule as the
  app's `backToStory`.
- After saving a new moment, the app replaces the form with the moment screen. After
  saving a chapter or a milestone, it goes back. After a delete, it goes to `/story`.
- Story rows, the Home's recent moments and the gallery photos open the entry screen. The
  photo viewer stays one tap away on the entry screen.
- In the gallery, a tap on a photo keeps opening the viewer, and its info line (moment or
  milestone name) links to the entry screen, like the app's `photo-info-entry`.

*Alternative:* dialogs over the current page. They look lighter, but an address per screen
keeps Back working on phones (Android back gesture, the installed PWA) and allows direct
links.

### 2. One couple data store

- `CoupleDataProvider` sits inside the signed-in routes. It holds the loaded `CoupleData`
  (the current query, with `description` and `language` added to moments) and exposes
  `reload()`.
- `useCoupleData()` reads it instead of fetching on each page.
- Every successful save or delete awaits `reload()` before navigating, so the next screen
  already shows the change.
- The gallery keeps its own paged loader, and its first page reloads when the store's
  version changes.

*Alternative:* a query library (TanStack Query). It is a new dependency for one data set.
A small context is enough now, and the choice can be made again when search arrives
(change 3).

### 3. Partner's changes on focus

The store reloads when the page becomes visible again (`visibilitychange`) or regains
focus, at most once every 30 seconds. This matches the app's "next time the tab is shown".

### 4. Writes copied from the Expo app

- `apps/web/src/data/write.ts` holds the same calls as the Expo data modules:
  - `saveChapter`, `deleteChapter`;
  - `saveMilestone`, `createMilestone`, `deleteMilestone`;
  - `createMoment`, `updateMoment`, `deleteMoment`.
- They map errors with the same `shared` functions.
- Deleting an entry with photos calls `media-remove` with the photo ids first, then deletes
  the row. A failed file removal stops the delete and shows the generic error, as in the
  app.

*Alternative:* moving these functions into `packages/shared` with the Supabase client as a
parameter. It removes the copy, but it touches the Expo app, which is being retired (change
6). The copy is cheaper, and the Expo side is deleted then.

### 5. Form components

- `apps/web/src/components/form/` holds the form building blocks:
  - `TextField` (label, counter for limited fields, error);
  - `TextArea`;
  - `DateField` (`<input type="date">`, local dates as `YYYY-MM-DD`);
  - `KindChips` (radio group of pills);
  - `Switch` (moment period);
  - `LanguageSelect` (en, pt-BR, es, names in their own language);
  - `ConfirmDialog` (focus trapped, Esc cancels, the destructive button in the accent
    color).
- Validation runs the `shared` schema on submit. The errors map to keys with
  `storyFormErrorKey` and `momentFormErrorKey` and show under each field.
- The save button is disabled while saving. Server errors show above the buttons.
- The milestone form offers only `availableMilestoneKinds(used, editingKind)`.

### 6. Add menu

- `AddMenu` is a floating round "+" in the accent color, above the tab bar on the Story
  tab.
- Tapping it opens two pills above it ("Chapter" and "Milestone"), animated with `motion`
  and still under `prefers-reduced-motion`.
- It closes on a second tap, a click outside or Esc.
- The button has `aria-expanded` and the label "Add to the story". The options are buttons
  with their names.
- The Story list gets bottom padding so the last entry clears the button.
- Each chapter card gets two small icon buttons, "Add milestone" and "Add moment", that
  link to the forms with `?date=<startedOn>`.

## Risks / Trade-offs

- [Two clients write the same tables until the Expo app is retired] → they share the
  schemas and the database rules, and both run under RLS. The last save wins, as the specs
  already state.
- [The copied write functions drift from the Expo ones] → the Expo app gets no new writes
  during the migration, and its code is removed in change 6.
- [A whole reload after each save] → the couple's data is small (tens to hundreds of
  rows). If it grows, the store can patch the changed entry instead.
- [Native date inputs look different per browser] → they keep the system picker on phones,
  which is the familiar choice. The value is always `YYYY-MM-DD`.

## Migration Plan

Frontend only. A push to `main` publishes through Cloudflare Pages. Rollback is a revert
commit. No database or function changes.

## Open Questions

- The exact look of the add menu (pills or a small card) can be tuned during
  implementation without changing the behavior.
