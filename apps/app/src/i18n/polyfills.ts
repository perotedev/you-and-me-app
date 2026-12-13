// Hermes on Android lacks Intl.Locale and Intl.PluralRules, which i18next needs for plurals.
// Each polyfill installs itself only when the feature is missing (no-op on web and iOS).
// Plural data is loaded only for the base languages of the supported locales.
import '@formatjs/intl-locale/polyfill.js';
import '@formatjs/intl-pluralrules/polyfill.js';
import '@formatjs/intl-pluralrules/locale-data/en.js';
import '@formatjs/intl-pluralrules/locale-data/es.js';
import '@formatjs/intl-pluralrules/locale-data/pt.js';
