import { describe, expect, it } from 'vitest';

import { formattingLocale, resolveLocale } from './resolve';
import type { DeviceLocale } from './locales';

const device = (...tags: string[]): DeviceLocale[] =>
  tags.map((languageTag) => ({ languageTag, languageCode: languageTag.split('-')[0] ?? null }));

describe('resolveLocale', () => {
  it('uses a valid saved choice over the device language', () => {
    expect(resolveLocale('es', device('pt-BR'))).toBe('es');
  });

  it('ignores an invalid saved choice', () => {
    expect(resolveLocale('fr', device('pt-BR'))).toBe('pt-BR');
    expect(resolveLocale('pt', device('es-ES'))).toBe('es');
  });

  it('matches pt-BR exactly', () => {
    expect(resolveLocale(null, device('pt-BR'))).toBe('pt-BR');
  });

  it('maps es-MX to es', () => {
    expect(resolveLocale(null, device('es-MX'))).toBe('es');
  });

  it('maps pt-PT to pt-BR', () => {
    expect(resolveLocale(null, device('pt-PT'))).toBe('pt-BR');
  });

  it('uses the first supported language in the list', () => {
    expect(resolveLocale(null, device('fr-FR', 'es-ES'))).toBe('es');
  });

  it('falls back to English for an unsupported language', () => {
    expect(resolveLocale(null, device('fr-FR'))).toBe('en');
  });

  it('falls back to English for an empty list', () => {
    expect(resolveLocale(undefined, [])).toBe('en');
  });

  it('reads the base language from the tag when languageCode is missing', () => {
    expect(resolveLocale(null, [{ languageTag: 'ES-AR', languageCode: null }])).toBe('es');
  });
});

describe('formattingLocale', () => {
  it('uses the device region when it shares the base language', () => {
    expect(formattingLocale('en', device('en-GB'))).toBe('en-GB');
  });

  it('ignores the region of another language', () => {
    expect(formattingLocale('en', device('pt-BR'))).toBe('en-US');
  });

  it('keeps the Spanish region of the device', () => {
    expect(formattingLocale('es', device('es-MX'))).toBe('es-MX');
  });

  it('uses the first matching entry further down the list', () => {
    expect(formattingLocale('en', device('pt-BR', 'en-AU'))).toBe('en-AU');
  });

  it('uses pt-BR for Portuguese on a device without Portuguese', () => {
    expect(formattingLocale('pt-BR', device('fr-FR'))).toBe('pt-BR');
  });
});
