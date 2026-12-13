# Tasks

## 1. Database and shared types

- [x] 1.1 Migration `profiles.gender` (nullable, check `male|female|other`, idempotent) and `grant update (gender)` to authenticated
- [x] 1.2 pgTAP `profile_gender.test.sql`: new profile has no gender; owner sets, changes and clears it; `robot` refused; partner and outsider cannot update; outsider reads nothing
- [x] 1.3 Regenerate database types with `pnpm db:types`
- [x] 1.4 `genderSchema` in `packages/shared/src/profile` with unit tests, exported from `shared`

## 2. Theme

- [x] 2.1 Palettes (shared colors plus male, female, neutral) with contrast unit tests in `packages/shared/src/theme`; `ThemeProvider`, `useTheme`, `useThemedStyles` in `apps/app/src/theme`
- [x] 2.2 Mount `ThemeProvider` in the root layout under `AuthProvider` (signed out → neutral)
- [x] 2.3 Move `components/` (form, Dialog, DateField, CenteredScreen) to the theme
- [x] 2.4 Move auth, couple and invite screens to the theme, including the hardcoded colors in `auth/callback.tsx`
- [x] 2.5 Move home, story and settings screens to the theme, including the hardcoded colors in Settings and the home avatar; remove the static `colors` export

## 3. Gender picker

- [x] 3.1 i18n keys `appearance.*` in en, pt-BR and es
- [x] 3.2 Settings "Appearance" section after language and before account: three chips, save on tap, tap again to clear, refresh the profile
- [x] 3.3 Gender chips on the name step, saved with the name

## 4. Gender at first access

- [x] 4.1 Spec update: gender required at first access, not clearable in Settings (user-auth, user-profile, app-theme, app-settings deltas)
- [x] 4.2 Root guard sends a profile without a name or gender to the first-access step; name prefilled; gender required with an error message; Settings picker without clearing; i18n keys updated

## 5. Verification

- [x] 5.1 Typecheck, lint, tests and `supabase test db` pass
- [x] 5.2 Web check: every screen in the blue, pink and neutral palettes; switching in Settings updates right away; two partners see their own palettes; signed-out screens are neutral
- [ ] 5.3 User runs `pnpm supabase db push --remote`; device check on both phones
