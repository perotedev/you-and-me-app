# Proposal: timeline

## Why

The couple's story is split in two places: the Story tab shows chapters and milestones,
and moments live in a separate list. Nothing shows the moments inside the phase of the
relationship they happened in, which is the point of keeping chapters at all. The owner
chose to turn the Story tab into that single timeline.

Roadmap: change 7 (`timeline-and-moment-editing`). Moment editing already shipped on its
own (`moment-editing`), so this change keeps only the timeline.

## What Changes

- **Story tab becomes the timeline:**
  - Each chapter shows its milestones and its moments together, placed by date. A moment
    belongs to the chapter its date (the start date for a period) falls in, like a
    milestone.
  - Newest first: the current chapter at the top, and inside each chapter the newest
    entries first. Entries dated before the first chapter come last, in their own group.
  - A vertical line with a marker per chapter ties the entries together, in the card style
    of the visual refresh.
- **Entries:**
  - A moment shows its cover thumbnail (with the loading skeleton), title, date or period
    and photo count. Choosing it opens the moment, and "Back" returns to the story.
  - A milestone shows its name, date and note, with its own icon. Choosing it opens its
    form, as today.
- **Adding inside a chapter:** each chapter offers "Add milestone" and "Add moment",
  which open the form with the date set to the chapter's start. Earlier chapters can be
  added by hand, with their own dates, and their milestones and moments then appear
  inside them.
- **Relationship stages as chapters:**
  - Three new chapter types: friendship, with children and golden years. The list becomes
    friendship, dating, living together, engaged, married, with children, golden years and
    custom.
  - Creating a space asks the couple's current stage. The first chapter is that stage,
    starting on the couple's start date, instead of always "dating".
  - Existing couples keep their chapters.
- **Regrouping is automatic:** adding, moving or deleting a chapter, or changing a
  moment's or a milestone's date, regroups the entries without changing them.
- **Unchanged:**
  - The Moments tab stays the plain newest-first list.
  - Home keeps the current chapter and the latest moments.
  - "Add chapter" and "Add milestone" stay on the Story tab.

## Capabilities

### New Capabilities
- `couple-timeline`: the story timeline that combines chapters, milestones and moments,
  its order, its groups and what each entry shows and opens.

### Modified Capabilities
- `couple-milestones`: "Milestones grouped by chapter" now orders the entries newest
  first and shares its groups with moments on the timeline.
- `couple-chapters`:
  - "Chapter types and names" gains friendship, with children and golden years.
  - "First chapter" starts with the stage chosen when the space is created.

## Impact

- **Code:**
  - `packages/shared/src/story/timeline.ts`: `buildStory` also places moments, with
    tests.
  - The Story tab screen (`apps/app/src/app/(app)/(tabs)/story.tsx`) and a small entry
    component.
  - `useStory` also loads the couple's moments, reusing `fetchMoments`.
  - The create-space form gains a stage picker.
  - The milestone and new-moment forms accept a starting date.
  - New translation keys in en, pt-BR and es (the "before the first chapter" label
    already exists).
- **Database:** one idempotent migration.
  - The chapter type check accepts the three new types.
  - `create_couple` takes the current stage, defaulting to dating, and starts the first
    chapter with it.
  - pgTAP tests cover the new types, the stage, a refused invalid stage, and that a
    non-member still cannot add chapters. Database types are regenerated.
- **RLS:** no policy changes. The timeline reads the same tables through the same
  member-only policies.
- **Edge Functions:** none.
- **Cost:**
  - One more moments query when the Story tab gains focus.
  - Cover thumbnails come from the existing view links. Thumbnails are small and stay
    in Supabase Storage even for Drive couples.
  - No AI calls and no new storage.
- **Privacy:** none. Only members see their couple's timeline, as today.
- **Dependencies:** none.
- **Out of scope:**
  - Paging or virtualizing very long timelines (pilot scale).
  - Filters and search (change 10).
  - Suggested moments (change 9).
  - Videos.
  - Asking existing couples for their stage.
  - Changing the stage in Settings: a new stage is a new chapter, added on the Story tab.
