// Must load before i18next so plural rules exist when it initializes.
import './polyfills';

import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { DEFAULT_NAMESPACE, FALLBACK_LOCALE, resolveLocale, resources } from 'shared';

// Initialized synchronously with the device language so the first render already has text.
// The saved manual choice, if any, is applied by LocaleProvider before the splash hides.
export const i18n = createInstance();

void i18n.use(initReactI18next).init({
  resources,
  lng: resolveLocale(null, getLocales()),
  fallbackLng: FALLBACK_LOCALE,
  supportedLngs: Object.keys(resources),
  defaultNS: DEFAULT_NAMESPACE,
  initAsync: false,
  // React already escapes rendered values.
  interpolation: { escapeValue: false },
});
