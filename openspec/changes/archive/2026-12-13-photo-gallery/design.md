# Design

## Context

- `apps/app/src/moments/PhotoViewer.tsx` is a React Native `Modal` that shows one photo
  (`Image`, `resizeMode="contain"`) from a signed URL fetched with
  `usePhotoUrls([photo], 'full')`, plus "Close" and "Delete photo" (shared
  `ConfirmDialog`). The moment screen (`app/(app)/moments/[id]/index.tsx`, moved by `moment-editing`) keeps the open photo in
  state and passes it in.
- Thumbnails (`PhotoGrid`, the moments list cover) are React Native `Image`s that render
  nothing until their signed URL arrives, over a `tint` box; the viewer shows a spinner.
- Photos come from `supabaseStorage.viewUrls(items, variant)`: signed URLs valid for one
  hour, kept only in memory. The stored files are JPEG ≤ 2048 px with no EXIF
  (`moments-and-media-upload`).
- `react-native-gesture-handler` (~3.3) and `react-native-reanimated` (4.7, with
  `react-native-worklets`) are installed as Expo Router dependencies but not used yet; the
  app has no `GestureHandlerRootView`.
- On native the global `fetch` is `expo/fetch` (found in `moments-and-media-upload`), so
  file work on native goes through Expo or React Native APIs rather than `fetch` + `Blob`.

## Goals / Non-Goals

**Goals:**
- One gallery component that works on Android, iOS and web from the same code, with smooth
  gestures (running on the UI thread through Reanimated).
- Load full-size photos lazily: only the current photo and its two neighbours.

**Non-Goals:**
- A generic, reusable media viewer for videos or other screens.
- Caching full-size photos on disk between sessions.

## Decisions

1. **Pager: horizontal `FlatList` with `pagingEnabled`, not a pager library.**
   Each page is the window width; `initialScrollIndex` with `getItemLayout` opens at the
   tapped photo; `onMomentumScrollEnd` updates the index. `scrollEnabled` is turned off
   while the current photo is zoomed, so drags move inside the photo. On web, "previous" and
   "next" buttons and a `keydown` listener (ArrowLeft, ArrowRight, Escape) call
   `scrollToIndex`. Alternatives: `react-native-pager-view` (new dependency, no web) and
   a Reanimated-only carousel (more code to get right). `FlatList` is already there and
   works on web.

2. **Zoom: `ZoomablePhoto` built on gesture-handler + Reanimated.**
   `Gesture.Simultaneous(pinch, pan)` raced with `Gesture.Tap().numberOfTaps(2)`. Shared
   values hold `scale` (clamped 1–4) and `translateX/Y` (clamped so the fitted photo's
   edges cannot pass the screen's edges, using the photo's known `width`/`height` from the
   `media` row to compute its fitted size). Double tap toggles between 1 and 2.5, centred on
   the tap point. The pan gesture is enabled only while `scale > 1`, so at scale 1 the
   pager receives the swipe. The photo reports `zoomed` (scale > 1) to the pager through
   `runOnJS`/`scheduleOnRN` to switch `scrollEnabled`. Each page keys its zoom state by
   media id, so it resets when the page changes. The gallery content is wrapped in a
   `GestureHandlerRootView` inside the `Modal`, since Android modals are outside the app's
   root view.
   Alternative: a zoom library (for example `react-native-awesome-gallery`), rejected as an
   extra dependency with its own web gaps.

3. **Lazy full-size URLs.** The gallery asks `usePhotoUrls` for the full variant of
   `photos.slice(index - 1, index + 2)` and shows the already-loaded thumbnail (blurred
   look not needed; plain `contain`) while the full photo loads. The `Image` component is
   `expo-image` (already a dependency) with `contentFit="contain"` and memory caching, so
   swiping back to a neighbour does not reload it.

4. **Share helper `sharePhoto(item)` in `apps/app/src/media/share.ts`, per platform.**
   - Native (`share.native.ts`): create a fresh signed URL for the full photo, download it
     with `expo-file-system` (`File.downloadFileAsync` into `Paths.cache`, named
     `you-and-me-<mediaId>.jpg`), call `Sharing.shareAsync(uri, { mimeType: 'image/jpeg',
     UTI: 'public.jpeg' })`, then delete the cached file in `finally`.
   - Web (`share.web.ts`): fetch the signed URL into a `Blob`, wrap it in a
     `File([blob], name, { type: 'image/jpeg' })`; if `navigator.canShare?.({ files })`,
     call `navigator.share({ files })` (an `AbortError` from closing the sheet is not an
     error); otherwise download with an object URL and a temporary `<a download>`, then
     revoke the URL.
   - Errors map to `media.errors.shareFailed`, shown inline in the gallery bar.
   Alternatives: React Native's built-in `Share` API (shares text or a URL only on
   Android, so it would have to share the signed link, which the spec forbids); saving to
   the gallery with `expo-media-library` (out of scope, extra permission).

5. **Delete keeps the position.** `onDelete` returns as today; on success the gallery keeps
   the same index (now the next photo), moves to `index - 1` when the last photo was
   removed, and calls `onClose` when the list is empty. The moment screen already refreshes
   its photos after a delete; the gallery receives the new `photos` array.

6. **Props change.** `PhotoViewer` becomes `PhotoGallery({ photos, initialIndex, onClose,
   onDelete })`, opened when `initialIndex !== null`. `PhotoGrid` passes the index instead
   of the item.

7. **Translations** (en, pt-BR, es) under `moments.gallery`: `position` ("{{current}} of
   {{total}}"), `previous`, `next`, `share`, `sharing`; `media.errors.shareFailed`; and `media.loading`
   ("Loading photo"), the accessibility label of a photo placeholder.

   Found while implementing: on web, gesture-handler does not follow a shared value given
   to the pan's `enabled`, so the gallery passes a plain `panEnabled` prop (its own
   `zoomed` state, for the photo on screen). The photo inside the gesture area has
   `pointerEvents: 'none'`, because a mouse drag on an `<img>` starts the browser's
   native image drag and cancels the pointer.

8. **Skeleton placeholders.** A shared `Skeleton` (`components/Skeleton.tsx`) is an
   `Animated.View` from Reanimated whose opacity pulses between 1 and 0.5
   (`withRepeat(withTiming(...), -1, true)`, about 900 ms), filling its parent; colour
   `tint` on light screens and a translucent white over the gallery's dark backdrop (a
   `tone` prop). `useReducedMotion()` keeps it still, and a `paused` prop stops it.
   `RemotePhoto({ uri, placeholderUri, contentFit, style })` stacks the skeleton under an
   `expo-image` `Image` and drops the skeleton on `onLoad`; on `onError`, or when the
   link request failed, it keeps the skeleton paused. `PhotoGrid`, the moments list cover
   and each gallery page use it; the gallery passes the thumbnail as `placeholderUri`
   (`expo-image` `placeholder`) so the thumbnail shows while the full photo loads. Upload
   previews are local files and stay as they are. No skeleton library: Reanimated is
   already installed. `usePhotoUrls` also reports whether the link request failed, so a
   failed request pauses the skeletons.

No data model, RLS, Storage or Edge Function changes.

## Risks / Trade-offs

- [Pinch and pan feel on web differs from touch] → web relies on double click, buttons and
  keys; trackpad pinch arrives as `ctrl+wheel` and is not handled in this change.
- [`FlatList` paging and gesture-handler pan can fight on Android] → pan is disabled at
  scale 1 and the list's scroll is disabled while zoomed, so only one of them is active.
- [Sharing downloads the full photo again] → at most 5 MB per share, typically ~400 KB;
  acceptable egress for an explicit action.
- [Web browsers without `canShare({ files })` (most desktop browsers)] → download fallback,
  covered by a scenario.
- [A signed URL expires while the gallery stays open over an hour] → the share helper always
  creates a fresh signed URL; the displayed photos reload when `usePhotoUrls` is refreshed
  by reopening the gallery.

- [Reanimated on web] → the pulse animates only opacity, which Reanimated supports on web;
  checked in task 3.0.

## Migration Plan

App-only change: install `expo-sharing` and `expo-file-system` with `npx expo install`,
ship the app. People using a dev build need a new build; Expo Go already has both modules.
Rollback: revert the app code; nothing on the server changes.
