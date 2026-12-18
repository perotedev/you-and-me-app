import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import {
  DEFAULT_NAMESPACE,
  FALLBACK_LOCALE,
  formattingLocale,
  resolveLocale,
  resources,
} from 'shared';

const browserLocales = (navigator.languages.length > 0 ? navigator.languages : [navigator.language])
  .filter(Boolean)
  .map((languageTag) => ({ languageTag }));

export const i18n = createInstance();

void i18n.use(initReactI18next).init({
  resources,
  lng: resolveLocale(null, browserLocales),
  fallbackLng: FALLBACK_LOCALE,
  supportedLngs: Object.keys(resources),
  defaultNS: DEFAULT_NAMESPACE,
  initAsync: false,
  interpolation: { escapeValue: false },
});

document.documentElement.lang = i18n.language;

/** The locale for dates and numbers: the browser's region when it speaks the app language. */
export function numberLocale(): string {
  return formattingLocale(i18n.language as Parameters<typeof formattingLocale>[0], browserLocales);
}
