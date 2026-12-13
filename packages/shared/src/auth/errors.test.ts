import { describe, expect, it } from 'vitest';

import { authErrorKey, formErrorKey } from './errors';
import { emailSchema } from './schemas';

describe('authErrorKey', () => {
  it.each([
    ['otp_expired', 'auth.errors.linkExpired'],
    ['flow_state_expired', 'auth.errors.linkExpired'],
    ['flow_state_not_found', 'auth.errors.linkOtherDevice'],
    ['bad_code_verifier', 'auth.errors.linkOtherDevice'],
    ['pkce_code_verifier_not_found', 'auth.errors.linkOtherDevice'],
    ['over_email_send_rate_limit', 'auth.errors.tooManyRequests'],
    ['email_address_invalid', 'auth.errors.invalidEmail'],
    ['validation_failed', 'auth.errors.invalidEmail'],
  ])('maps %s to %s', (code, key) => {
    expect(authErrorKey(code)).toBe(key);
  });

  it.each(['something_new', '', null, undefined])('falls back to generic for %j', (code) => {
    expect(authErrorKey(code)).toBe('auth.errors.generic');
  });
});

describe('formErrorKey', () => {
  it('returns the key a schema issue carries', () => {
    const result = emailSchema.safeParse({ email: 'not-an-email' });
    expect(formErrorKey(result.error?.issues[0]?.message)).toBe('auth.errors.invalidEmail');
  });

  it.each(['Invalid input', '', undefined])('falls back to generic for %j', (message) => {
    expect(formErrorKey(message)).toBe('auth.errors.generic');
  });
});
