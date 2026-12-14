## Why

After `profile-editing` the user tested the app on the phone: the loading skeleton works
but is almost impossible to see. It is drawn in the palette `tint` (for example `#fde8f0`
on the pink palette) on the near-white screen background and pulses down to 50% opacity,
so at its faintest it nearly disappears.

## What Changes

- The skeleton uses a neutral grey shared by every palette instead of the palette tint,
  dark enough to stand out from the screen background and from white cards.
- The pulse moves between two greys (a lighter and a darker one) instead of fading the
  placeholder out, so it is visible at every moment of the pulse. It stays gentle and
  slow, and still under reduced motion (the darker grey, unchanged rule).
- On the gallery's dark backdrop, the placeholder uses a brighter translucent white so it
  is visible there too.
- Applies everywhere the skeleton is used: moments list covers, moment photo grid,
  gallery and profile photos (Settings and home).

Roadmap: a polish change after `profile-editing`, before `couple-space-deletion-grace`.

Out of scope: a shimmer (moving highlight) effect, skeletons for text or whole screens,
and changes to when the skeleton is shown or hidden.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `moment-photos`: "Photo loading placeholders" requires the placeholder to be clearly
  visible against the screen at every point of its pulse, on every palette and on the
  gallery's dark backdrop.

## Impact

- **Code:** `packages/shared` theme colors (two shared skeleton greys, contrast tests);
  the app's `Skeleton` component. No screen changes.
- **Dependencies:** none.
- **RLS / data model:** none.
- **Cost:** none (no storage, bandwidth or AI calls).
- **Privacy:** none; only colors change.
