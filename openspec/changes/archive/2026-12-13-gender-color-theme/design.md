# Design

## Context

- All colors live in a static `colors` object exported from `apps/app/src/components/form.tsx`
  (`primary`, `text`, `muted`, `border`, `error`, `white`), imported by about 20 files into
  module-level `StyleSheet.create` calls. A few screens still hardcode hex values: Settings
  (language chips), `auth/callback.tsx` and the home avatar placeholder.
- `profiles` (migration `20261213161100_profiles.sql`) has RLS for owner and partner reads and
  owner-only updates; clients hold `update (display_name, avatar_url)` only.
- `AuthProvider` already loads the signed-in profile and exposes `refreshProfile()`.

## Goals / Non-Goals

**Goals:**
- An optional profile gender stored server-side, so the palette follows the person to every device.
- One theme source of truth; every screen reads colors from it and updates live.
- Shared base colors, with only the accent and its tint changing between palettes.

**Non-Goals:**
- Dark mode, custom colors, a couple-wide theme, showing gender to the partner in the UI.

## Decisions

### Data model

```sql
alter table public.profiles add column if not exists gender text
  check (gender in ('male', 'female', 'other'));   -- null = not chosen
grant update (gender) on public.profiles to authenticated;
```

- Nullable: "not chosen" and "other" both map to the neutral palette, but are kept apart so
  the picker can show no selection. No index (read only by primary key).
- No policy changes: the existing `profiles_select_own`, partner read and
  `profiles_update_own` policies already cover the column. A pgTAP test proves owner update,
  invalid value refused, partner and outsider update refused, outsider read empty.
- The check constraint is added idempotently (`add column if not exists` carries it on
  first creation; the migration also guards a named constraint with a `do` block).
- Shared: `genderSchema = z.enum(['male','female','other']).nullable()` in
  `packages/shared/src/profile`, used by the picker and the update call. Types come from
  `pnpm db:types`.

### Palettes

Shared by all: `text #1d1d1f`, `muted #555`, `border #c7c7cc`, `error #b42318`, `white #fff`.

| Palette | `primary` (accent) | `tint` (soft background) | white on primary |
|---|---|---|---|
| male (blue) | `#1a5fb4` (today's blue) | `#eef4fc` | 6.29:1 |
| female (light pink) | `#b0306a` (rose) | `#fde8f0` | 6.04:1 |
| neutral (other / unset / signed out) | `#4a4a52` (graphite) | `#f1f1f3` | 8.78:1 |

The "light pink" shows up in tints, selected chips and the avatar placeholder; the accent is a
deeper rose so white button labels stay at least 4.5:1 (a lighter pink such as `#c2477e`
only reaches 4.67:1 and 4.0:1 on its tint, so it was rejected). Text on every tint is above 14:1.

### Theme plumbing

- `packages/shared/src/theme/palettes.ts`: the table above, `paletteFor(gender)` and a WCAG
  `contrastRatio` used by unit tests (the app has no test runner, and adding one would be a
  new dependency).
- `apps/app/src/theme/`: `ThemeProvider` (reads
  `profile?.gender` from `useAuth()`; signed out → neutral) and `useTheme()` returning the
  palette.
- Screens move from module-level `StyleSheet.create` with `colors.x` to a
  `useThemedStyles(makeStyles)` helper that memoises `StyleSheet.create(makeStyles(palette))`
  per palette. Only color properties depend on the palette; layout stays static.
  Alternative considered: React Context plus inline color props everywhere. Rejected as
  noisier and easy to miss.
- `colors` stays exported during the migration only as long as needed; the last task
  removes it so no screen can keep a fixed accent.
- Live update: saving the gender calls `refreshProfile()`, and the provider re-renders every
  consumer.

### UI

- Settings: new "Appearance" section (after language, before account) with three chips
  "Male", "Female", "Other". Tapping saves right away; the selected chip cannot be cleared.
- First-access step (`complete-profile`): the root layout guard sends a signed-in person whose
  profile lacks a name or a gender there. The name is prefilled from the profile (Google name),
  the gender chips are required (`appearance.required` when missing), and both are saved in one
  update. The column stays nullable because a new account has no gender until this step.
- New i18n keys in en, pt-BR and es: `appearance.title`, `appearance.hint`,
  `appearance.stepLabel`, `appearance.required`, `appearance.male`, `appearance.female`,
  `appearance.other`.

## Risks / Trade-offs

- Touching ~20 files for styles risks visual regressions → web check of every screen in the
  three palettes before marking the change done.
- Gender is sensitive personal data → optional, unset by default, used for colors only, and
  the hint text says so.
- A palette flash on cold start (neutral until the profile loads) → accepted; the profile
  loads before the guarded screens render anyway.
