# Tasks: app-localization

Prerequisite: `setup-monorepo` applied (monorepo, `shared`, Expo app and CI working).

## 1. Core in packages/shared

- [ ] 1.1 Create `src/i18n/locales.ts` with `SUPPORTED_LOCALES`, the Zod schema `localeSchema` and the constant with each language's name in its own language, exported by `shared`; verify with `pnpm --filter shared typecheck`
- [ ] 1.2 Implement `resolveLocale(saved, deviceLocales)` with Vitest tests for: valid saved choice, invalid saved choice, exact pt-BR, es-MX → es, pt-PT → pt-BR, list [fr-FR, es-ES] → es, French only → en, and empty list → en; verify that `pnpm --filter shared test` passes
- [ ] 1.3 Implement `formattingLocale(appLocale, deviceLocales)` with tests for: en on an en-GB device → en-GB, en on a pt-BR device → en-US, and es on an es-MX device → es-MX; verify that the tests pass
- [ ] 1.4 Implement `formatDate` (short and long styles) and `formatNumber` on top of `Intl`, with tests covering 14/02/2026 in pt-BR, 2/14/2026 in en-US and 1.000,5 in pt-BR; verify that the tests pass

## 2. Catalogs

- [ ] 2.1 Add `i18next` to `shared` and create `en.json`, `pt-BR.json` and `es.json` with the `common`, `home` and `settings` groups (strings for the placeholder and Settings screens), plus the type declaration that derives keys from `en.json`; verify that using a nonexistent key breaks typecheck
- [ ] 2.2 Create the parity test, which fails if any catalog has more or fewer keys than `en.json` or an empty value; verify that it passes, then that it fails after temporarily removing a key from `es.json` (revert afterwards)

## 3. App integration

- [ ] 3.1 Add `react-i18next`, `expo-localization` and `@react-native-async-storage/async-storage` to the app (with `npx expo install` for SDK-compatible versions) and check whether `Intl.PluralRules` exists on Hermes. If it does not, stop and ask for approval for the polyfill (design, Risks); verify by rendering a test plural on Android or iOS
- [ ] 3.2 Create `src/i18n/` in the app with synchronous initialization from the device language and `fallbackLng: 'en'`; verify that the app opens in the device language on web and in Expo Go
- [ ] 3.3 Implement the `LocaleProvider` (`locale`, `setLocale`, `formattingLocale`): read the saved choice before hiding the splash, write or clear `settings.locale`, and update `document.documentElement.lang` on web; verify with Vitest tests of the persistence logic using a fake storage that write, read and clear work
- [ ] 3.4 Convert the placeholder screen to `t()` and add the "Settings" link; verify that the screen renders correctly in all three languages
- [ ] 3.5 Create `app/settings.tsx` with the Language section (four options, active one marked, names in their own language); verify that switching is immediate and persists after closing and reopening the app

## 4. Lint

- [ ] 4.1 Add `eslint-plugin-i18next` with `no-literal-string`, JSX only, in the app; verify that `pnpm lint` passes and that a temporary `<Text>Hello</Text>` makes lint fail (revert afterwards)

## 5. Documentation and integrated verification

- [ ] 5.1 Add a "Translations" section to `README.md` (where the catalogs live, English as the source, and how to add a key in all three languages) and a line to `CLAUDE.md`: "All visible text goes through t(); new keys are added to en, pt-BR and es"; verify that the documented steps work by adding a test key
- [ ] 5.2 Walk through the spec scenarios by hand on web and on a device (device in pt-BR; pick English; close and reopen; back to "Use device language"; check `lang` on web and dates on the test screen); verify that all behave as described and that `pnpm typecheck`, `pnpm lint` and `pnpm test` pass

## Workflow follow-up

- Native-speaker review of the Spanish catalogs before store release.
- `auth-google-and-email` must store the language in `profiles` and send Auth e-mails in the user's language.
- Archive the change with `/openspec-archive-change` after review and testing.
