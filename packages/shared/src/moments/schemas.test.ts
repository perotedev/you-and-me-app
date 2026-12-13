import { describe, expect, it } from 'vitest';

import { localToday } from '../couple/schemas';
import { momentErrorKey, momentFormErrorKey } from './errors';
import { momentSchema } from './schemas';

const firstError = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.success ? undefined : result.error?.issues[0]?.message;

const tomorrow = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return localToday(date);
};

const base = { title: 'Dinner at Lume', happenedOn: '2024-06-12', language: 'pt-BR' } as const;

describe('momentSchema', () => {
  it('trims text and turns blank optional text into null', () => {
    expect(
      momentSchema.parse({ ...base, title: '  Dinner ', place: ' Porto ', description: '  ' }),
    ).toEqual({
      title: 'Dinner',
      happenedOn: '2024-06-12',
      endedOn: null,
      place: 'Porto',
      description: null,
      language: 'pt-BR',
    });
  });

  it('accepts a period', () => {
    expect(momentSchema.parse({ ...base, endedOn: '2024-06-15' }).endedOn).toBe('2024-06-15');
  });

  it.each([
    [{ title: '   ' }, 'moments.errors.titleRequired'],
    [{ title: 'a'.repeat(121) }, 'moments.errors.titleTooLong'],
    [{ place: 'p'.repeat(121) }, 'moments.errors.placeTooLong'],
    [{ description: 'd'.repeat(2001) }, 'moments.errors.descriptionTooLong'],
    [{ happenedOn: '2024-02-30' }, 'moments.errors.invalidDate'],
    [{ happenedOn: tomorrow() }, 'moments.errors.futureDate'],
    [{ endedOn: '2024-06-01' }, 'moments.errors.invalidPeriod'],
    [{ endedOn: tomorrow() }, 'moments.errors.futureDate'],
  ])('refuses %j with %s', (change, key) => {
    expect(firstError(momentSchema.safeParse({ ...base, ...change }))).toBe(key);
  });

  it('refuses an unsupported language', () => {
    expect(momentSchema.safeParse({ ...base, language: 'fr' }).success).toBe(false);
  });
});

describe('momentErrorKey', () => {
  it.each([
    ['invalid_title', 'moments.errors.titleRequired'],
    ['invalid_place', 'moments.errors.placeTooLong'],
    ['invalid_description', 'moments.errors.descriptionTooLong'],
    ['future_date', 'moments.errors.futureDate'],
    ['invalid_period', 'moments.errors.invalidPeriod'],
  ])('maps %s to %s', (message, key) => {
    expect(momentErrorKey({ message })).toBe(key);
  });

  it.each([null, undefined, { message: 'constructor' }, { message: 'boom' }])(
    'falls back for %j',
    (error) => {
      expect(momentErrorKey(error)).toBe('moments.errors.generic');
    },
  );

  it('narrows form keys', () => {
    expect(momentFormErrorKey('moments.errors.invalidPeriod')).toBe('moments.errors.invalidPeriod');
    expect(momentFormErrorKey('something')).toBe('moments.errors.generic');
  });
});
