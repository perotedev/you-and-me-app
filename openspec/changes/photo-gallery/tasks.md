# Tasks

## 1. Setup

- [ ] 1.1 Install the approved `expo-sharing` and `expo-file-system` with `npx expo install` (user approved on 2026-12-13); verify `pnpm typecheck` passes and the lockfile changed only for them
- [ ] 1.2 Translation keys `moments.gallery.*` (position, previous, next, share, sharing) and `media.errors.shareFailed` in en, pt-BR and es (design decision 7); verify the catalog parity test passes

## 2. Sharing

- [ ] 2.1 `apps/app/src/media/share.ts` with native and web implementations (decision 4): fresh signed URL, native download to cache + `Sharing.shareAsync` + delete in `finally`, web `navigator.share({ files })` or download fallback, closing the sheet is not an error; verify typecheck and lint
- [ ] 2.2 Verify on web: in a browser without file sharing the photo downloads as `you-and-me-<id>.jpg`, a JPEG with no EXIF; with the network offline the gallery shows the share error and stays open

## 3. Gallery

- [ ] 3.1 `ZoomablePhoto` (decision 2): pinch 1–4x, double tap toggles 2.5x at the tap point, pan only while zoomed and clamped to the edges, reports `zoomed`, resets per photo; `GestureHandlerRootView` inside the modal; verify typecheck and lint
- [ ] 3.2 `PhotoGallery` replaces `PhotoViewer` (decisions 1, 3, 5, 6): paged `FlatList` starting at the tapped photo, position text, scroll disabled while zoomed, previous/next buttons and arrow/Escape keys on web, full-size URLs only for the current photo and neighbours with the thumbnail meanwhile, share and delete for the photo on screen; `PhotoGrid` and the moment screen pass the index; verify typecheck and lint
- [ ] 3.3 Verify on web against the local backend, in en, pt-BR and es: open the second of several photos, buttons and arrow keys move and stop at the ends, position text, double click zooms and returns, Escape closes, delete the middle photo and the only photo (spec scenarios), an outsider opening the moment address sees no photos

## 4. Devices

- [ ] 4.1 With the user on the phone against the cloud: swipe between photos, pinch and double-tap zoom, drag while zoomed does not change photo, share a photo to a messaging app and it arrives as an image, delete from the gallery
- [ ] 4.2 Verify that `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check` and `pnpm supabase test db` pass
