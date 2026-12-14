# Tasks

## 1. Database

- [x] 1.1 Migration `gallery_and_milestone_photos`: `media.milestone_id` with cascade, nullable `moment_id`, the `media_one_owner` check, the `media_milestone` and gallery indexes, `reserve_media` with a moment or milestone target (`invalid_target`), and `gallery_page` (security invoker, `authenticated` only) (design decision 1); verify it applies twice locally without errors
- [x] 1.2 pgTAP: a row with both or neither owner is refused; `reserve_media` for a milestone of the uploader's couple works and for another couple's milestone raises `not_member`; deleting a milestone removes its media rows; `gallery_page` returns only the caller's couple's ready photos, in order, with keyset paging, and nothing for a non-member, a former partner or anon; `anon` cannot execute either function; verify `pnpm supabase test db` passes
- [x] 1.3 Regenerate database types with `pnpm db:types`; verify typecheck

## 2. Shared and functions

- [x] 2.1 `mediaUploadRequestSchema` with exactly one of `momentId` or `milestoneId`, and `pnpm functions:shared`; verify with schema tests (both, neither, each one)
- [x] 2.2 `media-upload` reads the target from `moments` or `milestones` through RLS and calls the new `reserve_media`; verify locally by uploading to a milestone and getting 403 for another couple's milestone
- [x] 2.3 `suggestDestinations`, `earliestPhotoDay`, `matchesName` and `chapterFor` (design decisions 5 and 6); verify with tests: a matching moment day, a period, a milestone, the score order, undated photos, accents and case in search, and a chapter for each side of a chapter start
- [x] 2.4 Translation keys for the gallery, quick add, milestone screen, `actions.addPhotos` and the milestone delete count, in en, pt-BR and es; verify the catalog parity test passes

## 3. App: milestone photos

- [x] 3.1 Move the photo components and hooks to `@/photos`, and let `usePhotoUploads.upload` take a moment or milestone target; verify typecheck and that adding photos to a moment still works on web
- [x] 3.2 Milestones load with their photos; `deleteMilestone` removes the files first, and the confirmation names the count; verify on web that deleting a milestone with two photos frees their space
- [x] 3.3 `MilestoneFields` and `useMilestoneForm` extracted from the milestone form, with no behavior change; verify editing and creating a milestone on web
- [x] 3.4 Milestone screen `/milestones/[id]`: name, date, note, chapter, photos with "Add photos", the viewer, and "Edit"; the timeline row shows the cover and count and opens the screen; verify on web, including an outsider's link showing nothing

## 4. App: quick add

- [x] 4.1 `/add` screen with its steps (source, destination with suggestions, other entries with search, new moment, new milestone, uploading) (design decision 4); verify on web: photos matching a moment's date suggest it, adding to it opens the moment with the photos, and a new milestone starts on the photos' date (the web picker gives no EXIF date, so date suggestions are covered by unit tests and checked on the phone in 6.3)
- [x] 4.2 Cancel and close paths: cancelling the source or picker returns without changes, closing before upload stores nothing, and an invalid form keeps the photos; verify on web, and that the couple's usage did not change
- [x] 4.3 Home "+" opens the quick add with the "Add photos" label; verify on web

## 5. App: gallery tab

- [x] 5.1 The Moments tab becomes Gallery with the "Photos | Moments" switch kept while the app is open, "Moments" showing the current list, the "+" opening the quick add, and `/moments` leading to the tab; verify on web, including "Back" from a moment returning to the "Moments" view
- [x] 5.2 "Photos": grid by month, paging with `gallery_page`, thumbnails through one signed-links request per page with skeletons, the empty state, and room above "+"; verify on web with photos from moments and milestones, and with more than one page (lower the page size temporarily or add enough local photos)
- [x] 5.3 Viewer from the gallery: moving across all loaded photos, the info panel (entry with link, date, chapter or "Before the first chapter", date taken), and deleting removes the photo from the grid; verify on web, including a chapter added after a photo changing its chapter

## 6. Checks, cloud and devices

- [x] 6.1 Verify `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm supabase test db` and the secret scan pass, and that a person of another couple, a former partner and a signed-out person see none of the couple's photos in the gallery (checked on web with the local test accounts)
- [x] 6.2 With the user's approval, push the migration to the cloud and deploy `media-upload` in the same session; check with read-only queries the new column, the check, both functions' signatures and grants
- [x] 6.3 Walk through on a phone in Expo Go: "+" from Home with the camera and the gallery, a suggested destination, a new milestone with photos, the Gallery tab scrolling through pages, opening a photo and following it to its moment and chapter

## Workflow follow-up

- Archive the `timeline` change before applying this one, so its specs are merged first.
