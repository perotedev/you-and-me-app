# Proposal: app-localization

## Why

The app must work in English, Brazilian Portuguese and Spanish. If language support arrives
after the first screens, every hardcoded string becomes rework; with 13 changes ahead, it is
cheaper to build the base now, while the app has a single screen.

**Roadmap phase:** 1. Foundation, right after `setup-monorepo` and before
`auth-google-and-email`. Depends on `setup-monorepo` being applied.

## What Changes

- The app shows all text in en, pt-BR or es, from translation catalogs. No user-visible
  text is hardcoded.
- On first launch, the language is detected from the device or browser language list.
  Regional variants fall back to the base language (pt-PT → pt-BR, es-MX → es,
  en-GB → en); any other language falls back to English.
- A Settings screen, reachable from the home screen, lets the user pick a language or go back
  to "Use device language". The switch applies immediately, without a restart, and is saved
  on the device.
- Dates, month names and numbers are formatted according to the language and the device region.
- On web, the page's `lang` attribute follows the active language (screen readers and translators).
- The catalogs and the language list live in `packages/shared`, so Edge Functions
  (e-mails, AI) can use the same translations in later changes.
- An automated check ensures the three catalogs have the same keys.
- The `setup-monorepo` placeholder screen is converted to use the catalogs.
- `openspec/config.yaml` already records the language rule for the next proposals.

## Capabilities

### New Capabilities

- `app-localization`: supported languages, language detection and selection, fallback for
  missing strings, and date and number formatting according to the language.

### Modified Capabilities

None (there are no archived specs yet).

## Out of Scope

- Saving the language in the user's profile: there is no sign-in yet. The
  `auth-google-and-email` change must store the language in `profiles` so e-mails go out in
  the right language.
- Translated e-mail templates (changes 2, 3 and 12), AI content in the user's language
  (8, 11, 13 and 14) and country-specific celebration dates (12). Each of those changes
  follows the rule recorded in `config.yaml`.
- Translating content the couple writes themselves (titles, descriptions): it stays as typed.
- Right-to-left languages and languages beyond these three.
- Translated store name and publishing metadata.

## Impact

- **Code:** `packages/shared` (language list, catalogs and language resolution),
  `apps/app` (i18n initialization, Settings screen, placeholder screen).
- **New dependencies:** an i18n library, device language detection and local storage for
  the preference (see design).
- **RLS:** no impact. Nothing goes to the database; the preference stays on the device.
- **Cost:** zero. The catalogs ship inside the app; no storage, bandwidth or AI.
- **Privacy:** the language preference stays on the device and is not shared with the
  partner. No couple data is involved, so the spec has no access-denied scenarios.
