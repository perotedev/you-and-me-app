import { describe, expect, it } from 'vitest';

import en from './locales/en.json';
import es from './locales/es.json';
import ptBR from './locales/pt-BR.json';

type Catalog = { [key: string]: string | Catalog };

/** Flattens a nested catalog into `group.key` paths with their values. */
function flatten(catalog: Catalog, prefix = ''): Map<string, unknown> {
  const entries = new Map<string, unknown>();
  for (const [key, value] of Object.entries(catalog)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object') {
      for (const [nested, leaf] of flatten(value, path)) {
        entries.set(nested, leaf);
      }
    } else {
      entries.set(path, value);
    }
  }
  return entries;
}

const source = flatten(en);
const translations: Record<string, Catalog> = { 'pt-BR': ptBR, es };

describe('translation catalogs', () => {
  it('has no empty strings in the English source', () => {
    for (const [key, value] of source) {
      expect(typeof value === 'string' && value.trim() !== '', `en: ${key}`).toBe(true);
    }
  });

  for (const [locale, catalog] of Object.entries(translations)) {
    describe(locale, () => {
      const entries = flatten(catalog);

      it('has every key of en.json and no extra keys', () => {
        expect([...entries.keys()].sort()).toEqual([...source.keys()].sort());
      });

      it('has no empty strings', () => {
        for (const [key, value] of entries) {
          expect(typeof value === 'string' && value.trim() !== '', `${locale}: ${key}`).toBe(true);
        }
      });
    });
  }
});
