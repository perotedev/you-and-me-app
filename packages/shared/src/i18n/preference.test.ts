import { describe, expect, it } from 'vitest';

import {
  LOCALE_STORAGE_KEY,
  loadLocaleChoice,
  saveLocaleChoice,
  type KeyValueStorage,
} from './preference';

class FakeStorage implements KeyValueStorage {
  readonly values = new Map<string, string>();

  async getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  async setItem(key: string, value: string) {
    this.values.set(key, value);
  }

  async removeItem(key: string) {
    this.values.delete(key);
  }
}

describe('language preference', () => {
  it('uses the device language on a fresh install', async () => {
    expect(await loadLocaleChoice(new FakeStorage())).toBe('device');
  });

  it('writes a manual choice and reads it back', async () => {
    const storage = new FakeStorage();
    await saveLocaleChoice(storage, 'es');
    expect(storage.values.get(LOCALE_STORAGE_KEY)).toBe('es');
    expect(await loadLocaleChoice(storage)).toBe('es');
  });

  it('clears the manual choice when going back to the device language', async () => {
    const storage = new FakeStorage();
    await saveLocaleChoice(storage, 'en');
    await saveLocaleChoice(storage, 'device');
    expect(storage.values.has(LOCALE_STORAGE_KEY)).toBe(false);
    expect(await loadLocaleChoice(storage)).toBe('device');
  });

  it('ignores an invalid saved value', async () => {
    const storage = new FakeStorage();
    storage.values.set(LOCALE_STORAGE_KEY, 'fr');
    expect(await loadLocaleChoice(storage)).toBe('device');
  });

  it('falls back to the device language when storage cannot be read', async () => {
    const broken: KeyValueStorage = {
      getItem: () => Promise.reject(new Error('unavailable')),
      setItem: () => Promise.resolve(),
      removeItem: () => Promise.resolve(),
    };
    expect(await loadLocaleChoice(broken)).toBe('device');
  });
});
