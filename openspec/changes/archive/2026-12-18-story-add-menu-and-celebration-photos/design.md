# Design

## Context

- `components/Fab.tsx` is the round "+" button that Home and Gallery already use
  (`position: absolute`, bottom end, `FAB_CLEARANCE` for list padding). The Story tab
  instead has two `Button`s in a row at the top (`add-chapter`, `add-milestone`).
- `useCelebrations` already holds the couple's moments and milestones (with their `photos`)
  in two maps. `covers.ts` turns a celebration into a cover only when it has an `entry` of
  type moment or milestone. `CelebrationRow` shows a `RemotePhoto` for a cover, or an icon,
  and is pressable only when the celebration has an `entry`.
- The app has no unit test runner; `pnpm test` runs the `packages/shared` tests. Pure logic
  that needs tests therefore goes to `packages/shared`.

## Goals / Non-Goals

**Goals:**
- One floating add menu on the Story tab, built from the existing `Fab` so all three tabs
  look the same.
- A photo from the remembered day (or up to 15 days from it) for dates without their own
  entry, with no new data or request.

**Non-Goals:**
- No animation library and no new dependency. The menu uses plain views with a short
  fade, as the existing dialogs do.
- No change to the reminder notifications, the e-mail or the `celebrations` shared rules.

## Decisions

### 1. `FabMenu` wraps `Fab`

A new `components/FabMenu.tsx` takes the `Fab` label and a list of options
(`{ label, icon, onPress, testID }`). When open it renders:
- a full-screen transparent `Pressable` backdrop under the options, which closes the menu;
- the options, stacked above the button, right-aligned, each a pill with its label and a
  small round icon;
- the `Fab`, with its icon switched from `add` to `close`.

`Fab` gains an optional `expanded` prop that sets `accessibilityState.expanded`, so a
screen reader says whether the menu is open. Back (Android) closes the menu through
`BackHandler` while it is open. Choosing an option closes the menu first, then pushes the
route.

The menu is rendered inside the tab screen, not as a modal, so the tab bar stays usable
and the `Fab` stays where it is on all three tabs.

*Alternative:* a `Modal` or a bottom sheet. The user chose the speed-dial, and a `Modal`
would cover the tab bar and move focus away from the button.

### 2. The Story tab gets the same layout as Home

`story.tsx` drops the `actions` row and wraps the `ScrollView` in a `View` with `flex: 1`,
with `FabMenu` after it. The scroll content gets `paddingBottom: FAB_CLEARANCE`, as on
Home. The empty-state scenario ("the tab offers a way to add a chapter") is still met by
the button. The `story.addChapter` and `story.addMilestone` keys were used only by
those buttons and are removed; new keys `story.add` (the button's label, "Add to the story") and
`story.addMenu.chapter` / `story.addMenu.milestone` (the short option names) are added in
en, pt-BR and es.

### 3. Photo pick in `packages/shared`

`packages/shared/src/celebrations/photos.ts` (not synced to the Edge Functions) holds two
pure functions:

- `celebratedDate(celebration, { chapters })` returns the day a row remembers:
  `{ date }` with the chapter's start for a chapter anniversary or the mesversário (both
  carry the chapter as their `entry`), `{ date }` with the earliest chapter's start for a
  round day count, `{ monthDay }` for the couple's day, and `null` for a moment or
  milestone, which keeps its own cover.
- `nearestPhoto(target, photos, key, day)` takes photos dated by their moment or milestone
  (`{ id, from, to }`, a period for a trip) and returns a photo at the smallest distance
  in days from the target, ignoring any farther than `PHOTO_WINDOW_DAYS` (15). A period
  that covers the day counts as distance 0. For `{ monthDay }` the distance is to the
  nearest occurrence of that day in the photo's year or the years around it, so a photo
  from late December can stand for 2 January. Among equally close photos, sorted by id, the
  pick is `hash(day + '|' + key) % count`, using a small FNV-1a hash, so the pick is stable
  for the day without storing anything.

*Alternatives:* a random photo of the couple (the first version). The user found it
confusing, because the photo had nothing to do with the date. The photo's EXIF `takenAt`
was also considered, but the Gallery already dates photos by their moment or milestone,
and many photos have no `takenAt`.

### 4. One map for both surfaces

`useCelebrations` computes `dayPhotos: Map<celebrationKey, MediaItem>` once, for
`[...todays, ...upcoming]`, from every photo of the couple's moments and milestones. The
Home card and the Celebrations screen read the same map. Two rows that remember the same
day, such as the dating anniversary and the mesversário, may show the same photo.

`coverOf` becomes: the entry's own first photo for a moment or milestone, otherwise
`dayPhotos.get(celebration.key)`. `coversOf` and the single `usePhotoUrls(…, 'thumb')`
request per surface stay the same, so there are no extra requests, only more ids in the
same one.

### 5. Tapping

The mesversário carries the dating chapter as its `entry` (for its text), so the row
decides by type, not by the presence of an entry. A row has its "own entry" when the entry
is a moment or milestone, or when it is a chapter and the type is `anniversary`. A row with
its own entry opens it (a chapter anniversary keeps `router.navigate(STORY)`). Any other row
with a cover opens `router.navigate(GALLERY)`, and a row with neither does not open
anything. The `accessibilityRole` stays `link`.

## Risks / Trade-offs

- [Many dates show the icon, for a couple whose photos are far from their chapter starts]
  → intended: the user prefers no photo to an unrelated one.
- [Scanning every photo for each date] → a few hundred photos times about thirty dates in a
  year is cheap, and it runs once per change of the couple's entries (memoized).
- [Backdrop on web] → the backdrop is an absolute `Pressable` in the tab screen; it is
  checked on web and on the phone, since the web has no `BackHandler`.
- [Android Back while the menu is open] → handled with `BackHandler`. The listener is
  removed when the menu closes or the screen unmounts.

## Migration Plan

App-only release; nothing to migrate. Archive `on-this-day-and-celebrations` before
archiving this change, so the `couple-celebrations` main spec exists when this change's
requirements are added to it.
