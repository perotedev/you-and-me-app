## Context

- `Skeleton` (`apps/app/src/components/Skeleton.tsx`) fills its parent with `colors.tint`
  (`tone: 'light'`) or `rgba(255, 255, 255, 0.14)` (`tone: 'dark'`, gallery) and pulses its
  opacity 1 ↔ 0.5 every 900 ms with Reanimated; still under reduced motion or `paused`.
- It is used only through `RemotePhoto`: moments list covers, `PhotoGrid`, the gallery
  (`ZoomablePhoto`, dark tone) and `Avatar` (Settings 96 px, home 72 px).
- Screens draw on the navigation background, `#f2f2f2`; dialogs and cards are white.
  The tints (`#eef4fc`, `#fde8f0`, `#f1f1f3`) are only 1.01–1.04:1 against `#f2f2f2`, and
  less at half opacity: that is why the placeholder is hard to see.
- `packages/shared/src/theme/palettes.ts` holds `SHARED_COLORS`, already tested for
  contrast with `contrastRatio`.

## Goals / Non-Goals

**Goals:** a placeholder that is plainly visible on every palette at every point of the
pulse, on the light screens and on the gallery's dark backdrop, with no new dependency.

**Non-Goals:** a shimmer effect, theme-dependent (dark mode) placeholders, changing when
placeholders show.

## Decisions

1. **Neutral greys shared by every palette.** Add to `SHARED_COLORS` (so every palette
   keeps them, as the existing test checks): `skeleton: '#d8d8dd'` (light end of the pulse)
   and `skeletonPulse: '#c4c4ca'` (dark end, also the still color). Against `#f2f2f2` they
   are about 1.27:1 and 1.55:1 (1.42:1 and 1.74:1 against white): visible without looking like
   content. Alternative: a darker tint per palette; rejected because it reads as a colored
   button and needs per-palette tuning.

2. **Pulse between two colors, not opacity.** The placeholder stays fully opaque; a shared
   value 0 ↔ 1 drives `interpolateColor(progress, [0, 1], [skeleton, skeletonPulse])`,
   1100 ms each way, ease in-out, repeating and reversing. When still (reduced motion,
   `paused` after a failed load) it shows `skeletonPulse`, the more visible end.

3. **Dark tone.** Over the gallery's black backdrop the pulse runs between
   `rgba(255, 255, 255, 0.16)` and `rgba(255, 255, 255, 0.30)`; still at 0.30. These are
   local constants in `Skeleton`, since they belong to the gallery's backdrop and not to
   a palette.

4. **Tests.** In `palettes.test.ts`: both skeleton greys reach at least 1.25:1 against the
   screen background `#f2f2f2` (exported as `SCREEN_BACKGROUND` with a comment that it is
   the navigation default) and against `white`. The `Palette` type gains the two fields.

## Risks / Trade-offs

- [Grey placeholders over the pink or blue screens look less "branded"] → intended: a
  neutral placeholder reads as "loading", a colored one as content or a control.
- [The navigation background could change later] → the contrast test names it, so a change
  there fails the test instead of silently hiding the skeleton again.

## Migration Plan

App-only. Ship with the next build; rollback is reverting the commit.
