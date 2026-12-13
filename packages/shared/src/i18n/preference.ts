import { localeSchema, type AppLocale } from './locales';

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

/**
 * Reads the saved choice. A missing, invalid or unreadable value means "use device
 * language", so a corrupted preference never blocks the app from starting.
 */
export async function loadLocaleChoice(storage: KeyValueStorage): Promise<LocaleChoice> {
  try {
    const saved = localeSchema.safeParse(await storage.getItem(LOCALE_STORAGE_KEY));
    return saved.success ? saved.data : 'device';
  } catch {
    return 'device';
  }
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
