/** Translation keys for moment errors (`moments.errors` catalog group). */
export type MomentErrorKey =
  | 'moments.errors.titleRequired'
  | 'moments.errors.titleTooLong'
  | 'moments.errors.placeTooLong'
  | 'moments.errors.descriptionTooLong'
  | 'moments.errors.invalidDate'
  | 'moments.errors.futureDate'
  | 'moments.errors.invalidPeriod'
  | 'moments.errors.generic';

/** Codes raised by the moments trigger. */
const KEY_BY_CODE: Readonly<Record<string, MomentErrorKey>> = {
  invalid_title: 'moments.errors.titleRequired',
  invalid_place: 'moments.errors.placeTooLong',
  invalid_description: 'moments.errors.descriptionTooLong',
  future_date: 'moments.errors.futureDate',
  invalid_period: 'moments.errors.invalidPeriod',
};

const FORM_KEYS: ReadonlySet<string> = new Set<MomentErrorKey>([
  'moments.errors.titleRequired',
  'moments.errors.titleTooLong',
  'moments.errors.placeTooLong',
  'moments.errors.descriptionTooLong',
  'moments.errors.invalidDate',
  'moments.errors.futureDate',
  'moments.errors.invalidPeriod',
]);

/**
 * Maps a database error (PostgREST `{ message }`) to a translation key. Unknown errors fall
 * back to a generic message; server messages are never shown.
 */
export function momentErrorKey(
  error: { code?: string | null; message?: string | null } | null | undefined,
): MomentErrorKey {
  const message = error?.message ?? '';
  return Object.hasOwn(KEY_BY_CODE, message)
    ? (KEY_BY_CODE[message] as MomentErrorKey)
    : 'moments.errors.generic';
}

/** Narrows a schema issue message to its translation key, with a generic fallback. */
export function momentFormErrorKey(message: string | undefined): MomentErrorKey {
  return message && FORM_KEYS.has(message) ? (message as MomentErrorKey) : 'moments.errors.generic';
}
