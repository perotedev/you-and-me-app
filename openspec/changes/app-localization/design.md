# Design: app-localization

## Context

This change builds on the state left by `setup-monorepo` (not applied yet): an Expo app with
Expo Router and a placeholder screen, and `packages/shared` consumed as TypeScript source and
read by both Metro and Vitest. The requirements are in `specs/app-localization/spec.md`.
Later changes will need the same translations outside the app, in Deno Edge Functions
(e-mails and AI prompts).

## Goals / Non-Goals

**Goals:**
- Language resolution and formatting logic live in pure functions in `shared`, testable
  with Vitest without React Native.
- Translation keys are typed: using a nonexistent key is a typecheck error.
- Hardcoded text in JSX is blocked by lint.

**Non-Goals:**
- Complex pluralization or grammatical gender beyond what i18next offers by default.
- Loading catalogs on demand over the network: all three languages ship in the bundle.

## Data Model

No database change. The only persisted value is the manual choice, in the device's local
storage, under the key `settings.locale` with value `en | pt-BR | es`. Without the key,
"Use device language" applies. Storing it in `profiles` is left to `auth-google-and-email`.

## Decisions

1. **i18next + react-i18next.** No compile step; runs on React Native, web and Deno
   (via `npm:i18next`); supports typed keys through declaration merging.
   *Alternatives:* Lingui requires Babel macros and an extract/compile step, one more piece in
   Metro; react-intl (FormatJS) is heavier and does not help in Edge Functions.

2. **`expo-localization` to read device languages.** `getLocales()` returns the ordered
   preference list, with `languageTag`, `languageCode` and `regionCode`, on iOS, Android and
   web (it reads `navigator.languages`). The `useLocales()` hook re-renders when the user
   changes the system language, keeping "Use device language" mode up to date.

3. **`@react-native-async-storage/async-storage` to save the choice.** Works on native and web
   (backed by `localStorage`) and will likely be reused for the Supabase session in the auth
   change. *Alternative:* `expo-secure-store`. Rejected because it does not run on web and the
   language preference is not sensitive data.

4. **Catalogs in `packages/shared/src/i18n/locales/{en,pt-BR,es}.json`.** English is the
   source: the key type comes from `typeof en`, and the parity test compares pt-BR and es
   against it. Keys are grouped by area (`common`, `home`, `settings`); each future change
   adds its own group. The language names in the picker (`English`, `Português (Brasil)`,
   `Español`) live in a single constant outside the catalogs, since they are not translated.

5. **Pure functions in `packages/shared/src/i18n/`:**
   - `SUPPORTED_LOCALES = ['en', 'pt-BR', 'es']` and the Zod schema `localeSchema`.
   - `resolveLocale(saved, deviceLocales)`: returns `saved` if valid; otherwise the first
     device language whose `languageCode` is `en`, `pt` or `es` (mapped to en, pt-BR and es);
     otherwise `en`.
   - `formattingLocale(appLocale, deviceLocales)`: uses the device `languageTag` (e.g. en-GB)
     when its base language matches the active language. Otherwise it uses the active
     language's default: `en-US`, `pt-BR` or `es`.
   - `formatDate(date, style, locale)` and `formatNumber(n, locale)`, on top of
     `Intl.DateTimeFormat` and `Intl.NumberFormat`, with no date library.

6. **App initialization** (`apps/app/src/i18n/`): i18next is initialized synchronously with
   the device language, to avoid flashing empty text. Then the saved choice is read and
   applied; on a fresh install it does not exist and nothing changes. `fallbackLng: 'en'`.
   A `LocaleProvider` exposes `locale`, `setLocale(locale | 'device')` and `formattingLocale`.
   On a language switch it calls `i18n.changeLanguage`, writes or clears `settings.locale`
   and, on web, updates `document.documentElement.lang`.

7. **Lint against hardcoded text:** `eslint-plugin-i18next` with the `no-literal-string` rule,
   JSX only, applied to `apps/app`. Non-text attributes (`testID`, `style`, route names) are
   allowed. *Alternative:* relying on review alone, which erodes over time.

8. **Settings screen** at `app/settings.tsx`, linked from the home screen. For now it only has
   the Language section: four options ("Use device language" and the three languages), with
   the active one marked.

## Risks / Trade-offs

- [Hermes may not implement `Intl.PluralRules`, which i18next uses for plurals] → task 3.1
  checks on Android and iOS. If missing, add the `@formatjs/intl-pluralrules` polyfill for the
  three languages only, flagged first since it is a new dependency.
  **Outcome (task 3.1):** Hermes in Expo Go on Android had neither `Intl.PluralRules` nor
  `Intl.Locale` (`Intl.getCanonicalLocales` was present). Approved and added
  `@formatjs/intl-pluralrules` (with en, es and pt data only) and its prerequisite
  `@formatjs/intl-locale`, loaded in `apps/app/src/i18n/polyfills.ts` before i18next
  initializes. Both install themselves only when the feature is missing.
- [`Intl` output differs slightly between Hermes and browsers (spaces, abbreviations)] →
  formatting tests run on Node (Vitest) and check the essential parts (day, month, year and
  separators) instead of comparing whole strings character by character.
- [Spanish translations not reviewed by a native speaker] → the initial strings are few.
  Before store release, someone fluent reviews the catalogs (Follow-up).
- [A new key added only in pt-BR] → the parity test fails in CI, and the type derived from
  English makes typecheck fail where it is used.
- [The saved choice is read asynchronously, so the device language may show for an instant]
  → the read happens before the splash screen is hidden.

## Migration Plan

Not applicable: no users or data. The existing placeholder screen is converted to the
catalogs within this change.
