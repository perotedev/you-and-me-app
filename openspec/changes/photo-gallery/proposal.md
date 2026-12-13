# Proposal

## Why

A moment's photos open one at a time in a fixed viewer: there is no way to move to the next
photo without closing it, no way to look closer at a detail, and no way to send a photo to
someone else. The couple asked for the moment's photos to behave like a phone's gallery.

This is a small follow-up to roadmap change 5 (`moments-and-media-upload`), placed before
`profile-editing`. It changes how photos are viewed, not how they are stored.

## What Changes

- Opening a photo from a moment opens a full-screen gallery at that photo. The member can
  swipe left and right (or use arrow buttons and the keyboard's arrow keys on web) to go
  through all the moment's photos, with a position indicator ("2 of 5").
- Zoom: pinch to zoom up to 4x, double-tap (double-click on web) to zoom in and back out,
  and drag to move around a zoomed photo. While zoomed in, swiping moves inside the photo
  instead of changing photo.
- Share: a "Share" action sends the photo file itself (the stored JPEG, without EXIF or
  location) through the system share sheet on Android and iOS. On web it uses the
  browser's share sheet when it can share files, and otherwise downloads the photo.
  Signed links are never shared: they expire in an hour and would expose a private photo.
- "Delete photo" stays in the gallery, now applying to the photo on screen; after a
  delete the gallery shows the next photo (or closes when none is left).
- New app dependencies, approved by the user: `expo-sharing` (system share sheet) and
  `expo-file-system` (download the photo to the app's cache before sharing). Pinch and
  swipe use `react-native-gesture-handler` and `react-native-reanimated`, which are
  already installed.

Out of scope: video, slideshows, editing or rotating photos, sharing several photos at
once, saving to the phone's gallery (`expo-media-library`), and public share links.

## Capabilities

### New Capabilities

- `photo-gallery`: going through a moment's photos full screen: swiping between them,
  zooming, sharing the photo file, and deleting the photo on screen.

### Modified Capabilities

None. `moment-photos` (from `moments-and-media-upload`) keeps "a member can open a photo
full size"; the gallery builds on it.

## Impact

- **Code:** `apps/app/src/moments/PhotoViewer.tsx` becomes a gallery (pager plus zoomable
  photo), new share helper in `apps/app/src/media/`, the moment screen passes all photos
  and the index. New translation keys in en, pt-BR and es.
- **Dependencies:** `expo-sharing`, `expo-file-system` (Expo SDK, installed with
  `npx expo install`). Android and iOS need a new dev build only if a dev build is used;
  Expo Go already includes both.
- **RLS and data model:** none. Photos are read with the same short-lived signed URLs.
- **Cost:** a share downloads one full photo (≤ 5 MB, typically ~400 KB) from Storage,
  which counts as egress; swiping loads full-size photos only for the current photo and
  its neighbours. No AI calls.
- **Privacy:** what is shared is the stored file, which has no EXIF or location. The
  downloaded copy lives in the app's cache only for the share and is deleted afterwards.
  Sharing is an explicit action by the member; nothing is shared automatically.
