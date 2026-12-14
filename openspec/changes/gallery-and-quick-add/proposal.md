# Proposal: gallery-and-quick-add

## Why

Photos can live only in moments today, and adding them always starts with a form. The
owner wants three things:

- Photos on milestones too, since milestones are the couple's biggest days.
- A "+" that starts from the photos: pick or take them, then decide where they go.
- One gallery with every photo, where each photo tells its moment or milestone and its
  chapter.

## What Changes

- **Photos on milestones:**
  - A milestone holds photos with the same rules as a moment's photos: compression and
    thumbnail on the device, progress and retry, the couple's quota or Google Drive,
    skeletons, the full-screen viewer and deleting.
  - Deleting a milestone deletes its photos and frees their space.
- **Milestone screen:**
  - A new screen shows a milestone's name, date, note, chapter and photos, with "Add
    photos" and "Edit".
  - The timeline, the gallery and the quick add open it.
  - On the timeline, a milestone with photos shows its cover and its photo count.
- **Quick add:**
  - The "+" on Home and on the Gallery tab opens the gallery or camera first.
  - Then the app asks where the photos go. It first suggests existing moments and
    milestones whose date matches the date the photos were taken. Then it offers "New
    moment", "New milestone", and a searchable list of all entries.
  - A new entry starts on the photos' date.
  - A moment without photos can still be added from a chapter on the Story tab.
- **Gallery tab:**
  - **BREAKING (navigation):** the Moments tab becomes Gallery.
  - It has a "Photos | Moments" switch:
    - **Photos:** every photo of the couple, from moments and milestones. They are
      shown newest first by the date taken, grouped by month and loaded in pages.
    - **Moments:** today's moments list.
  - Opening a photo shows the full-screen viewer across the whole gallery, with where the
    photo belongs: its moment or milestone (with a link), the chapter, and the date
    taken.
- **Data model:**
  - A photo belongs to exactly one moment or one milestone.
  - The space reservation and the upload function accept either.
  - The upload request becomes `{ momentId } | { milestoneId }`. It stays compatible
    with the current app, which sends `momentId`.

## Capabilities

### New Capabilities

- `quick-add-photos`: photos first from Home or the Gallery, then an existing or new
  moment or milestone for them, with a suggestion by the photos' date.
- `couple-gallery`: the Gallery tab, which shows all the couple's photos and where each
  one belongs.

### Modified Capabilities

- `couple-milestones`: milestone photos and the milestone screen, plus covers on the
  timeline.
- `app-navigation`: the Gallery tab replaces Moments, and the "+" on Home and Gallery
  starts the quick add.

## Impact

- **Roadmap:**
  - Extends change 7 (`timeline`) at the owner's request, before change 8
    (`ai-media-analysis`).
  - Archive `timeline` first, so the main specs hold the timeline before this delta is
    merged.
- **Database:**
  - One migration: `media.milestone_id` (nullable, cascade), `media.moment_id` becomes
    nullable, and a check that exactly one of the two is set.
  - An index on `(milestone_id, created_at)` and an index for the gallery's order.
  - `reserve_media` accepts a moment or a milestone.
- **Functions:**
  - `media-upload` validates the new request and checks membership through the
    milestone's couple.
  - The other media functions work by photo id and couple and do not change.
- **App:**
  - New `/milestones/[id]` and `/add` screens.
  - The Moments tab becomes Gallery, with the photo grid and the photo info in the
    viewer.
  - Timeline milestone covers.
  - Milestones load with their photos.
  - New translation keys in en, pt-BR and es.
- **RLS:**
  - The media and milestone policies stay by `couple_id`.
  - pgTAP covers the new column rule, reserving for another couple's milestone, the
    cascade when a milestone is deleted, and that the gallery query returns only the
    couple's photos.
- **Cost:**
  - No new kind of storage. Milestone photos count in the same 50 MB Supabase quota or
    go to the couple's Drive.
  - The gallery loads thumbnails in pages, with the same short-lived links as today.
    Full photos load only when one is opened.
  - The quick add sends one more small query to list the entries.
- **Privacy:**
  - The date suggestion uses the photo date already kept today (EXIF `DateTimeOriginal`
    only), on the device. No location or other EXIF field is read or stored.
  - Photos stay visible only to the couple's members.
- **Out of scope:**
  - Moving a photo between entries.
  - Choosing a milestone's cover (the first photo is the cover).
  - Selecting several photos in the gallery.
  - Videos.
  - Suggestions by place or AI.
