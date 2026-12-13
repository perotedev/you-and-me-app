import type {} from 'i18next';

import en from './locales/en.json';
import es from './locales/es.json';
import ptBR from './locales/pt-BR.json';
import type { AppLocale } from './locales';

/** English is the source catalog: its shape defines the valid translation keys. */
export type TranslationCatalog = typeof en;

export const DEFAULT_NAMESPACE = 'translation';

/** All catalogs, in the shape i18next expects (`resources[locale][namespace]`). */
export const resources: Record<AppLocale, { translation: TranslationCatalog }> = {
  en: { translation: en },
  'pt-BR': { translation: ptBR },
  es: { translation: es },
};

// Types every `t()` call against the English catalog, so an unknown key fails typecheck.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof DEFAULT_NAMESPACE;
    resources: { translation: TranslationCatalog };
  }
}
