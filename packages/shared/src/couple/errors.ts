/** Translation keys for couple and invite errors (`couple.errors` catalog group). */
export type CoupleErrorKey =
  | 'couple.errors.nameRequired'
  | 'couple.errors.nameTooLong'
  | 'couple.errors.dateRequired'
  | 'couple.errors.invalidDate'
  | 'couple.errors.futureDate'
  | 'couple.errors.invalidCode'
  | 'couple.errors.invalidEmail'
  | 'couple.errors.invalidInvite'
  | 'couple.errors.inviteReserved'
  | 'couple.errors.alreadyInCouple'
  | 'couple.errors.notMember'
  | 'couple.errors.partnerAlready'
  | 'couple.errors.inviteLimit'
  | 'couple.errors.tooManyAttempts'
  | 'couple.errors.emailFailed'
  | 'couple.errors.restoreNotFound'
  | 'couple.errors.restoreExpired'
  | 'couple.errors.generic';

/** Error codes raised by the database functions and the send-invite function. */
const KEY_BY_CODE: Readonly<Record<string, CoupleErrorKey>> = {
  invalid_name: 'couple.errors.nameRequired',
  future_date: 'couple.errors.futureDate',
  invalid_invite: 'couple.errors.invalidInvite',
  invite_reserved: 'couple.errors.inviteReserved',
  already_in_couple: 'couple.errors.alreadyInCouple',
  not_member: 'couple.errors.notMember',
  partner_already: 'couple.errors.partnerAlready',
  invite_limit: 'couple.errors.inviteLimit',
  too_many_attempts: 'couple.errors.tooManyAttempts',
  invalid_email: 'couple.errors.invalidEmail',
  email_failed: 'couple.errors.emailFailed',
  not_found: 'couple.errors.restoreNotFound',
  expired: 'couple.errors.restoreExpired',
  invalid_stage: 'couple.errors.generic',
};

const FORM_KEYS: ReadonlySet<string> = new Set<CoupleErrorKey>([
  'couple.errors.nameRequired',
  'couple.errors.nameTooLong',
  'couple.errors.dateRequired',
  'couple.errors.invalidDate',
  'couple.errors.futureDate',
  'couple.errors.invalidCode',
  'couple.errors.invalidEmail',
]);

/**
 * Maps an error code from the database or the send-invite function to a translation key.
 * Unknown codes fall back to a generic message; server messages are never shown.
 */
export function coupleErrorKey(code: string | null | undefined): CoupleErrorKey {
  return code && Object.hasOwn(KEY_BY_CODE, code)
    ? (KEY_BY_CODE[code] as CoupleErrorKey)
    : 'couple.errors.generic';
}

/** Narrows a schema issue message to its translation key, with a generic fallback. */
export function coupleFormErrorKey(message: string | undefined): CoupleErrorKey {
  return message && FORM_KEYS.has(message) ? (message as CoupleErrorKey) : 'couple.errors.generic';
}
