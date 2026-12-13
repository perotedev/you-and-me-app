/** Translation keys for chapter and milestone errors (`story.errors` catalog group). */
export type StoryErrorKey =
  | 'story.errors.nameRequired'
  | 'story.errors.nameTooLong'
  | 'story.errors.noteTooLong'
  | 'story.errors.invalidDate'
  | 'story.errors.futureDate'
  | 'story.errors.dateTaken'
  | 'story.errors.kindTaken'
  | 'story.errors.generic';

/** Codes raised by the chapter and milestone triggers. */
const KEY_BY_CODE: Readonly<Record<string, StoryErrorKey>> = {
  invalid_name: 'story.errors.nameRequired',
  invalid_note: 'story.errors.noteTooLong',
  future_date: 'story.errors.futureDate',
};

/** Unique constraints whose violation the person can fix. */
const KEY_BY_CONSTRAINT: Readonly<Record<string, StoryErrorKey>> = {
  chapters_one_per_start: 'story.errors.dateTaken',
  milestones_one_per_kind: 'story.errors.kindTaken',
};

const FORM_KEYS: ReadonlySet<string> = new Set<StoryErrorKey>([
  'story.errors.nameRequired',
  'story.errors.nameTooLong',
  'story.errors.noteTooLong',
  'story.errors.invalidDate',
  'story.errors.futureDate',
]);

/**
 * Maps a database error (PostgREST `{ code, message }`) to a translation key. Unknown
 * errors fall back to a generic message; server messages are never shown.
 */
export function storyErrorKey(
  error: { code?: string | null; message?: string | null } | null | undefined,
): StoryErrorKey {
  const message = error?.message ?? '';
  if (Object.hasOwn(KEY_BY_CODE, message)) return KEY_BY_CODE[message] as StoryErrorKey;
  if (error?.code === '23505') {
    for (const [constraint, key] of Object.entries(KEY_BY_CONSTRAINT)) {
      if (message.includes(constraint)) return key;
    }
  }
  return 'story.errors.generic';
}

/** Narrows a schema issue message to its translation key, with a generic fallback. */
export function storyFormErrorKey(message: string | undefined): StoryErrorKey {
  return message && FORM_KEYS.has(message) ? (message as StoryErrorKey) : 'story.errors.generic';
}
