import { FALLBACK_LOCALE, localeSchema, type AppLocale, type DeviceLocale } from './locales';

const LOCALE_BY_BASE_LANGUAGE: Readonly<Record<string, AppLocale>> = {
  en: 'en',
  pt: 'pt-BR',
  es: 'es',
};

/** Formatting locale used when the device has no region for the active language. */
const DEFAULT_FORMATTING_LOCALE: Readonly<Record<AppLocale, string>> = {
  en: 'en-US',
  'pt-BR': 'pt-BR',
  es: 'es',
};

function baseLanguage(locale: DeviceLocale): string {
  const code = locale.languageCode ?? locale.languageTag.split('-')[0] ?? '';
  return code.toLowerCase();
}

/**
 * Picks the app language: the saved manual choice when it is valid, otherwise the first
 * device language whose base language is supported, otherwise English.
 */
export function resolveLocale(saved: unknown, deviceLocales: readonly DeviceLocale[]): AppLocale {
  const savedChoice = localeSchema.safeParse(saved);
  if (savedChoice.success) {
    return savedChoice.data;
  }
  for (const locale of deviceLocales) {
    const match = LOCALE_BY_BASE_LANGUAGE[baseLanguage(locale)];
    if (match) {
      return match;
    }
  }
  return FALLBACK_LOCALE;
}

/**
 * Locale for dates and numbers: the device's own tag (e.g. en-GB) when it shares the active
 * language's base language, otherwise the active language's default region.
 */
export function formattingLocale(
  appLocale: AppLocale,
  deviceLocales: readonly DeviceLocale[],
): string {
  const appBase = appLocale.split('-')[0];
  const regional = deviceLocales.find((locale) => baseLanguage(locale) === appBase);
  return regional?.languageTag ?? DEFAULT_FORMATTING_LOCALE[appLocale];
}
