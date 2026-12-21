import type { AppLocale } from './locales';

/** Device storage key for the manual language choice. Absent means "use device language". */
export const LOCALE_STORAGE_KEY = 'settings.locale';

/** The user's language choice: a supported language or the device language. */
export type LocaleChoice = AppLocale | 'device';

/** The subset of AsyncStorage (or localStorage wrapped in promises) this module needs. */
export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

/** Saves a manual choice, or clears it when the user goes back to the device language. */
export async function saveLocaleChoice(
  storage: KeyValueStorage,
  choice: LocaleChoice,
): Promise<void> {
  if (choice === 'device') {
    await storage.removeItem(LOCALE_STORAGE_KEY);
  } else {
    await storage.setItem(LOCALE_STORAGE_KEY, choice);
  }
}
