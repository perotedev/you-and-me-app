import { describe, expect, it } from 'vitest';

import { LOCALE_STORAGE_KEY, saveLocaleChoice, type KeyValueStorage } from './preference';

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
  it('writes a manual choice', async () => {
    const storage = new FakeStorage();
    await saveLocaleChoice(storage, 'es');
    expect(storage.values.get(LOCALE_STORAGE_KEY)).toBe('es');
  });

  it('clears the manual choice when going back to the device language', async () => {
    const storage = new FakeStorage();
    await saveLocaleChoice(storage, 'en');
    await saveLocaleChoice(storage, 'device');
    expect(storage.values.has(LOCALE_STORAGE_KEY)).toBe(false);
  });
});
