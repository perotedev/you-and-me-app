import { z } from 'zod';

/** Languages the app is translated into. English is the source and the fallback. */
export const SUPPORTED_LOCALES = ['en', 'pt-BR', 'es'] as const;

export const localeSchema = z.enum(SUPPORTED_LOCALES);

export type AppLocale = z.infer<typeof localeSchema>;

export const FALLBACK_LOCALE: AppLocale = 'en';

/** Each language's name in its own language, shown as-is in the language picker. */
export const LOCALE_NAMES: Readonly<Record<AppLocale, string>> = {
  en: 'English',
  'pt-BR': 'Português (Brasil)',
  es: 'Español',
};

/**
 * One entry of the device or browser language preference list. Structurally compatible
 * with `expo-localization`'s `Locale`, so `getLocales()` can be passed in directly.
 */
export interface DeviceLocale {
  languageTag: string;
  languageCode?: string | null;
}
