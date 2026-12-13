import { describe, expect, it } from 'vitest';

import { GENDERS, parseGender, profileGenderSchema } from './schemas';

describe('profileGenderSchema', () => {
  it.each([...GENDERS, null])('accepts %j', (value) => {
    expect(profileGenderSchema.safeParse(value).success).toBe(true);
  });

  it.each(['robot', '', 'Male', 1, undefined])('refuses %j', (value) => {
    expect(profileGenderSchema.safeParse(value).success).toBe(false);
  });
});

describe('parseGender', () => {
  it.each(GENDERS)('keeps %s', (value) => {
    expect(parseGender(value)).toBe(value);
  });

  it.each(['robot', null, undefined, 3])('treats %j as not chosen', (value) => {
    expect(parseGender(value)).toBeNull();
  });
});
