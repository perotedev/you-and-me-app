# Design: timeline

## Context

- **Story today:**
  - `buildStory(chapters, milestones, today)` in `packages/shared/src/story/timeline.ts`
    returns chapters oldest first, each with its derived end, a current flag and its
    milestones. Milestones dated before the first chapter go in `before`.
  - It is covered by `timeline.test.ts`.
  - `useStory` loads chapters and milestones and rebuilds the story on focus. The Story
    tab renders it oldest first, with cards per chapter.
  - Home uses only `story.current`.
- **Moments:**
  - `fetchMoments(coupleId)` returns every moment of the couple with its photos, newest
    first, and `useMoments` reloads it on focus.
  - The Moments tab gets cover thumbnails through `usePhotoUrls(covers, 'thumb')` and
    `RemotePhoto`, which shows the skeleton while loading.
  - Thumbnails always live in Supabase Storage, also for Drive couples.
- **Routes:** `/moments/[id]` and the story forms sit in the stack above the tabs, so
  opening them hides the tab bar, and "Back" returns to the tab that opened them.

## Goals / Non-Goals

**Goals:**
- One Story tab that shows chapters, milestones and moments together, newest first.
- The same grouping rule for moments as for milestones, in one tested place.
- The thumbnail and skeleton behavior of the Moments tab.

**Non-Goals:**
- Policy changes, paging, filters, search, videos.
- Changing the Moments tab, Home, or the forms.

## Decisions

### 1. Grouping lives in `buildStory`

- `buildStory` gains an optional third list, `moments`. Each moment has `happenedOn`
  (its start date for a period) and `createdAt`, the same shape as milestones.
- Every group gets `entries`: a list of `{ kind: 'milestone', milestone }` and
  `{ kind: 'moment', moment }`.
  - Entries are ordered newest date first. On the same date, milestones come before
    moments.
  - Within one kind, entries are ordered newest `createdAt` first.
- The existing `milestones` arrays and `before` stay as they are, so Home and current
  callers keep working. The Story tab switches to `entries`.
- Chapters keep their oldest-first order in `chapters`, because the derived ends depend
  on it. The screen reverses them for display, and the "before" group is shown after
  them.
- **Alternative considered:** a second, separate function for moments. Rejected because
  the ownership rule (the last chapter that started on or before the date) would be
  written twice.

### 2. Data loading

- `useStory` loads the moments together with chapters and milestones (`Promise.all` with
  `fetchMoments`). It keeps the "keep what is on screen after a network error" rule:
  only all three loaded together replace the state.
- Home calls `useStory` too and gets the moments in it. Home keeps its own `useMoments`
  call for the latest moments, which is acceptable at pilot scale. Merging the two is a
  later clean-up, not needed here.
- Covers: one `usePhotoUrls` call for the first photo of every moment on the timeline,
  `'thumb'`, as on the Moments tab.

### 3. Screen

- The Story tab keeps its title and the "Add chapter" and "Add milestone" buttons.
- The timeline is drawn with a vertical line on the start side, with one marker per
  chapter. The current chapter's marker is filled with the accent, and the others are
  outlined.
- Each chapter is a card header: its name, its period, and "Now" when current. Choosing
  it opens the chapter form, as today.
- The chapter's entries follow it on the line:
  - **Moment row:** a 56 px cover (`RemotePhoto` with the skeleton, or a calendar icon
    on the tint when there are no photos), title, date or period (`momentWhen`) and the
    photo count. Choosing it pushes `/moments/[id]`.
  - **Milestone row:** the milestone icon on the tint, name, date and note. Choosing it
    pushes the milestone form, as today.
- Rows are `Pressable` with `accessibilityRole="link"` and a label made of the title and
  date, so screen readers read each entry as one item.
- The group before the first chapter uses the existing `story.before` label. With no
  chapters at all, there is no label, and the empty-state text keeps offering "Add
  chapter".
- New translation keys, in en, pt-BR and es:
  - `story.emptyChapter` ("Nothing here yet"), shown in a chapter with no entries.
  - The two "add here" labels of decision 4.
  - The three new chapter names.
  - `onboarding.create.stageLabel` ("Where are you now?").

### 4. Adding inside a chapter

- The chapter header gets two icon buttons: "Add milestone" (the milestone icon) and
  "Add moment" (the add-photo icon). Each has a translated label: `story.addMilestoneHere`
  and `story.addMomentHere`.
- They push `/story/milestone?date=<startedOn>` and `/moments/new?date=<startedOn>`.
  Both forms read the optional `date` parameter as the initial date only when it is a
  valid `YYYY-MM-DD` not after today; anything else falls back to today, as now.
- After saving, the forms return as today. The timeline reloads on focus and places the
  entry by its date.

### 5. Relationship stages

- **Types:**
  - `CHAPTER_KINDS` becomes `friendship, dating, living_together, engaged, married,
    parents, golden_years, custom`, in story order, which is also the order of the
    pickers.
  - Names in the catalogs:
    - en: Friendship, With children, Golden years
    - pt-BR: Amizade, Com filhos, Melhor idade
    - es: Amistad, Con hijos, Años dorados
- **Migration** (`<timestamp>_chapter_stages.sql`, idempotent):
  - Drops and re-adds the chapter kind check with the new values.
  - Replaces `create_couple(name, started_on)` with
    `create_couple(name, started_on, stage text default 'dating')`. The old two-argument
    function is dropped, so PostgREST has one signature.
  - The new function refuses a stage outside the list, or `custom`, with
    `invalid_stage` (`P0001`). It inserts the first chapter with that kind.
  - The new function keeps the same grants: execute for `authenticated` only.
- **pgTAP:**
  - Each new kind can be inserted by a member, and an unknown kind is refused.
  - `create_couple` with `married` starts a married chapter, and without a stage it
    starts dating.
  - `invalid_stage` is raised for `custom` and an unknown value.
  - `anon` cannot execute the function.
  - A non-member cannot insert a `golden_years` chapter into another couple.
- **Shared:**
  - `createCoupleSchema` extends the couple details with `stage`, an enum of the kinds
    without custom, defaulting to dating.
  - `couple.errors.invalid_stage` maps to the generic error.
- **App:**
  - `CoupleDetailsForm` gets an optional stage picker, shown only by
    `onboarding/create`. It reuses the chip style of `KindPicker`.
  - `createCouple` sends `stage`.
  - Editing the couple does not show the picker.
- **Existing couples:** untouched. They add earlier or later stages as chapters on the
  Story tab.

## Risks / Trade-offs

- **Long timelines:** a `ScrollView` renders every entry. That is fine for a couple's
  pilot data (tens to a few hundred moments). If it grows, the screen can move to a
  `SectionList`. Recorded as a follow-up, not built now.
- **Two moment loads on Home:** `useStory` and `useMoments` both fetch moments while
  Home is focused. It costs one extra small query and keeps this change contained.
- **Changing `create_couple`'s signature:** an app still running the old bundle would
  call the two-argument function and fail after the migration. Deploying the migration
  and the app together avoids this: the pilot runs from one repository, and Expo Go
  reloads the bundle.
- **Order flip:** the Story tab used to show the oldest chapter first. Newest first
  matches the Moments tab and the owner's choice, and nothing is lost: the scroll just
  starts at the present.
