import { describe, expect, it } from 'vitest';

import { storyErrorKey, storyFormErrorKey } from './errors';

describe('storyErrorKey', () => {
  it.each([
    [{ code: 'P0001', message: 'invalid_name' }, 'story.errors.nameRequired'],
    [{ code: 'P0001', message: 'invalid_note' }, 'story.errors.noteTooLong'],
    [{ code: 'P0001', message: 'future_date' }, 'story.errors.futureDate'],
    [
      {
        code: '23505',
        message: 'duplicate key value violates unique constraint "chapters_one_per_start"',
      },
      'story.errors.dateTaken',
    ],
    [
      {
        code: '23505',
        message: 'duplicate key value violates unique constraint "milestones_one_per_kind"',
      },
      'story.errors.kindTaken',
    ],
  ])('maps %j', (error, key) => {
    expect(storyErrorKey(error)).toBe(key);
  });

  it.each([
    { code: '23505', message: 'duplicate key value violates unique constraint "other"' },
    { code: '42501', message: 'new row violates row-level security policy' },
    { code: 'P0001', message: 'constructor' },
    null,
    undefined,
  ])('falls back to generic for %j', (error) => {
    expect(storyErrorKey(error)).toBe('story.errors.generic');
  });
});

describe('storyFormErrorKey', () => {
  it('passes form keys through and falls back to generic', () => {
    expect(storyFormErrorKey('story.errors.noteTooLong')).toBe('story.errors.noteTooLong');
    expect(storyFormErrorKey('Invalid input')).toBe('story.errors.generic');
    expect(storyFormErrorKey(undefined)).toBe('story.errors.generic');
  });
});
