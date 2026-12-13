/** Translation keys for auth errors (`auth.errors` catalog group). */
export type AuthErrorKey =
  | 'auth.errors.linkExpired'
  | 'auth.errors.linkOtherDevice'
  | 'auth.errors.tooManyRequests'
  | 'auth.errors.invalidEmail'
  | 'auth.errors.emailNotAllowed'
  | 'auth.errors.generic';

const KEY_BY_CODE: Readonly<Record<string, AuthErrorKey>> = {
  // A link or code that is wrong, expired or already used: Supabase does not tell them apart.
  otp_expired: 'auth.errors.linkExpired',
  flow_state_expired: 'auth.errors.linkExpired',
  // The link was opened where the PKCE verifier does not exist (another device or browser).
  flow_state_not_found: 'auth.errors.linkOtherDevice',
  bad_code_verifier: 'auth.errors.linkOtherDevice',
  // Raised by the client itself when it holds no verifier for this link.
  pkce_code_verifier_not_found: 'auth.errors.linkOtherDevice',
  over_email_send_rate_limit: 'auth.errors.tooManyRequests',
  over_request_rate_limit: 'auth.errors.tooManyRequests',
  email_address_invalid: 'auth.errors.invalidEmail',
  validation_failed: 'auth.errors.invalidEmail',
  email_address_not_authorized: 'auth.errors.emailNotAllowed',
};

/**
 * Maps a Supabase Auth error code to a translation key. Server messages are never shown,
 * so unknown codes fall back to a generic message.
 */
export function authErrorKey(code: string | null | undefined): AuthErrorKey {
  return (code && KEY_BY_CODE[code]) || 'auth.errors.generic';
}

/** Translation keys used as Zod error messages by the form schemas. */
export type FormErrorKey =
  | 'auth.errors.invalidEmail'
  | 'auth.errors.invalidCode'
  | 'auth.errors.nameRequired'
  | 'auth.errors.nameTooLong';

const FORM_ERROR_KEYS: ReadonlySet<string> = new Set<FormErrorKey>([
  'auth.errors.invalidEmail',
  'auth.errors.invalidCode',
  'auth.errors.nameRequired',
  'auth.errors.nameTooLong',
]);

/** Narrows a schema issue message to its translation key, with a generic fallback. */
export function formErrorKey(message: string | undefined): FormErrorKey | 'auth.errors.generic' {
  return message && FORM_ERROR_KEYS.has(message)
    ? (message as FormErrorKey)
    : 'auth.errors.generic';
}
