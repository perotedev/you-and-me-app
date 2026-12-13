import { describe, expect, it } from 'vitest';

import { displayNameSchema, emailSchema, otpCodeSchema } from './schemas';

const firstError = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.success ? undefined : result.error?.issues[0]?.message;

describe('emailSchema', () => {
  it('accepts a valid address and normalizes it', () => {
    expect(emailSchema.parse({ email: '  Ana@Outlook.com ' })).toEqual({
      email: 'ana@outlook.com',
    });
  });

  it.each(['', 'ana', 'ana@', '@outlook.com', 'ana outlook.com'])('rejects %j', (email) => {
    expect(firstError(emailSchema.safeParse({ email }))).toBe('auth.errors.invalidEmail');
  });
});

describe('otpCodeSchema', () => {
  it('accepts exactly six digits', () => {
    expect(otpCodeSchema.parse({ code: ' 012345 ' })).toEqual({ code: '012345' });
  });

  it.each(['12345', '1234567', '12a456', '', '12 456'])('rejects %j', (code) => {
    expect(firstError(otpCodeSchema.safeParse({ code }))).toBe('auth.errors.invalidCode');
  });
});

describe('displayNameSchema', () => {
  it('accepts and trims a name', () => {
    expect(displayNameSchema.parse({ displayName: '  Ana  ' })).toEqual({ displayName: 'Ana' });
  });

  it('accepts exactly 80 characters', () => {
    expect(displayNameSchema.safeParse({ displayName: 'x'.repeat(80) }).success).toBe(true);
  });

  it.each(['', '   '])('rejects an empty name %j', (displayName) => {
    expect(firstError(displayNameSchema.safeParse({ displayName }))).toBe(
      'auth.errors.nameRequired',
    );
  });

  it('rejects 81 characters', () => {
    expect(firstError(displayNameSchema.safeParse({ displayName: 'x'.repeat(81) }))).toBe(
      'auth.errors.nameTooLong',
    );
  });
});
