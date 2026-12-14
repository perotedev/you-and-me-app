import { describe, expect, it } from 'vitest';

import { coupleErrorKey, coupleFormErrorKey } from './errors';
import { coupleDetailsSchema } from './schemas';

describe('coupleErrorKey', () => {
  it.each([
    ['invalid_name', 'couple.errors.nameRequired'],
    ['future_date', 'couple.errors.futureDate'],
    ['invalid_invite', 'couple.errors.invalidInvite'],
    ['invite_reserved', 'couple.errors.inviteReserved'],
    ['already_in_couple', 'couple.errors.alreadyInCouple'],
    ['not_member', 'couple.errors.notMember'],
    ['partner_already', 'couple.errors.partnerAlready'],
    ['invite_limit', 'couple.errors.inviteLimit'],
    ['too_many_attempts', 'couple.errors.tooManyAttempts'],
    ['invalid_email', 'couple.errors.invalidEmail'],
    ['email_failed', 'couple.errors.emailFailed'],
    ['not_found', 'couple.errors.restoreNotFound'],
    ['expired', 'couple.errors.restoreExpired'],
    ['invalid_stage', 'couple.errors.generic'],
  ])('maps %s to %s', (code, key) => {
    expect(coupleErrorKey(code)).toBe(key);
  });

  it.each(['something_new', 'constructor', '', null, undefined])(
    'falls back to generic for %j',
    (code) => {
      expect(coupleErrorKey(code)).toBe('couple.errors.generic');
    },
  );
});

describe('coupleFormErrorKey', () => {
  it('passes schema messages through', () => {
    const result = coupleDetailsSchema.safeParse({ name: '', startedOn: '2020-01-01' });
    expect(coupleFormErrorKey(result.error?.issues[0]?.message)).toBe('couple.errors.nameRequired');
  });

  it.each(['Invalid input', undefined])('falls back to generic for %j', (message) => {
    expect(coupleFormErrorKey(message)).toBe('couple.errors.generic');
  });
});
