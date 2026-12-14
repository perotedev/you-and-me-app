## 1. Colors

- [x] 1.1 Add `skeleton` and `skeletonPulse` to `Palette` and `SHARED_COLORS`, export `SCREEN_BACKGROUND`, and add the contrast tests (design decisions 1 and 4); verify `pnpm test` passes

## 2. Skeleton

- [x] 2.1 `Skeleton` pulses between the two colors with `interpolateColor` (1100 ms, opaque), still at `skeletonPulse` under reduced motion or when paused; dark tone between 0.16 and 0.30 white (decisions 2 and 3); verify typecheck and lint

## 3. Verification

- [x] 3.1 Verify on web against the local backend with a throttled connection: placeholders plainly visible on the moments list, moment screen, gallery (dark), Settings and home avatars, with the blue, pink and neutral palettes; still under reduced motion; still and visible after a failed load
- [x] 3.2 With the user on the phone: placeholders are now easy to see
- [x] 3.3 Verify that `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm format:check` pass
