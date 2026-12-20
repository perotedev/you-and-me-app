import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import {
  DEFAULT_NAMESPACE,
  FALLBACK_LOCALE,
  formattingLocale,
  LOCALE_STORAGE_KEY,
  localeSchema,
  resolveLocale,
  resources,
  saveLocaleChoice,
  type AppLocale,
  type KeyValueStorage,
  type LocaleChoice,
} from 'shared';

const browserLocales = (navigator.languages.length > 0 ? navigator.languages : [navigator.language])
  .filter(Boolean)
  .map((languageTag) => ({ languageTag }));

/** localStorage behind the async interface of `shared`'s language preference helpers. */
const storage: KeyValueStorage = {
  getItem: (key) => Promise.resolve(localStorage.getItem(key)),
  setItem: (key, value) => Promise.resolve(localStorage.setItem(key, value)),
  removeItem: (key) => Promise.resolve(localStorage.removeItem(key)),
};

/** The member's language choice on this device, read synchronously so the first render has it. */
export function languageChoice(): LocaleChoice {
  try {
    const saved = localeSchema.safeParse(localStorage.getItem(LOCALE_STORAGE_KEY));
    return saved.success ? saved.data : 'device';
  } catch {
    return 'device';
  }
}

export const i18n = createInstance();

function apply(locale: string) {
  void i18n.changeLanguage(locale);
  document.documentElement.lang = locale;
}

/** Saves the choice on this device and switches to it ("device" follows the browser). */
export function setLanguageChoice(choice: LocaleChoice) {
  void saveLocaleChoice(storage, choice);
  apply(resolveLocale(choice === 'device' ? null : choice, browserLocales));
}

/** The account's language, used only while no choice is saved on this device. */
export function applyAccountLanguage(locale: unknown) {
  const parsed = localeSchema.safeParse(locale);
  if (languageChoice() === 'device' && parsed.success && parsed.data !== i18n.language) {
    apply(parsed.data);
  }
}

const initialChoice = languageChoice();

void i18n.use(initReactI18next).init({
  resources,
  lng: resolveLocale(initialChoice === 'device' ? null : initialChoice, browserLocales),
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

/** The app language now in use, as one of the supported locales. */
export function appLocale(): AppLocale {
  const parsed = localeSchema.safeParse(i18n.language);
  return parsed.success ? parsed.data : FALLBACK_LOCALE;
}
