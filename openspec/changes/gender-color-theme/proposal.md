# Proposal

## Why

The app has one fixed blue look. The pilot couple wants each person to see the app in colors
that feel like their own: blue tones for a man, light pink for a woman, and neutral colors for
anyone who picks "Other" or has not chosen. Both palettes must still share common colors so the
app reads as one product.

## What Changes

- New profile field `gender` with the values `male`, `female` and `other`, unset only until the
  person chooses it.
- The first-access step (today's name step) asks for the name and the gender, both required.
  Google accounts see their name already filled in; existing accounts without a gender see the
  step once.
- A gender picker ("Male", "Female", "Other") in Settings, in a new "Appearance" section after the
  language and before the account, to change it later (it cannot be cleared).
- A per-person color theme applied across the whole app:
  - male: blue accent and tints;
  - female: light-pink tints with a deeper rose accent (readable on white text);
  - other or unset: neutral grey accent and tints;
  - shared by all three: text, secondary text, borders, error and white.
- Every screen reads its colors from the theme instead of fixed values. The hardcoded colors in
  Settings, the auth callback and the home avatar move into the theme.
- Signed-out screens use the neutral theme.

## Capabilities

### New Capabilities

- `app-theme`: the per-person color palette chosen from the profile gender, the colors shared by
  every palette, and when each palette applies.

### Modified Capabilities

- `user-profile`: the profile gains a gender, chosen at first access and editable only by its owner.
- `user-auth`: the name step becomes the first-access step and also requires the gender.
- `app-settings`: Settings gains the "Appearance" section between the language and the account.

## Impact

- Roadmap: a small cross-cutting UI change, placed right after `reinvite-partner` and before
  `moments-and-media-upload`, so new media screens are built on the theme from the start.
- Out of scope: dark mode, custom colors, showing gender anywhere else in the app, using gender
  for any purpose other than colors, a couple-wide theme.
- Database: one nullable column on `profiles` with a check constraint; clients get `update` on
  that column only. Existing RLS stays as it is and is covered by a new pgTAP test.
- Cost: none (no storage, bandwidth or AI).
- Privacy: gender is personal data. It is required at first access (with "Other" as a choice), used only to pick colors, never sent to any
  third party, and follows the existing profile privacy: the owner and the partner while both are
  in the couple can read it (the partner never sees it in the UI). It is removed with the account.
- No new dependency.
