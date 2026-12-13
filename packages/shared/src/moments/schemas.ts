import { z } from 'zod';

import { isIsoDate, localToday } from '../couple/schemas';
import { SUPPORTED_LOCALES } from '../i18n/locales';

/**
 * Moment schema. Error messages are translation keys (`moments.errors.*`). The database
 * checks the same rules (see the moments_and_media migration).
 */

export const MOMENT_TITLE_MAX_LENGTH = 120;
export const MOMENT_PLACE_MAX_LENGTH = 120;
export const MOMENT_DESCRIPTION_MAX_LENGTH = 2000;

/** Optional text: trimmed, and an empty value becomes null. */
const optionalText = (max: number, tooLong: string) =>
  z
    .string()
    .trim()
    .max(max, { error: tooLong })
    .nullish()
    .transform((value) => (value ? value : null));

const pastDate = z
  .string()
  .refine(isIsoDate, { error: 'moments.errors.invalidDate' })
  .refine((value) => value <= localToday(), { error: 'moments.errors.futureDate' });

export const momentSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, { error: 'moments.errors.titleRequired' })
      .max(MOMENT_TITLE_MAX_LENGTH, { error: 'moments.errors.titleTooLong' }),
    happenedOn: pastDate,
    /** Set only for a period (a moment that lasted several days). */
    endedOn: pastDate.nullish().transform((value) => value ?? null),
    place: optionalText(MOMENT_PLACE_MAX_LENGTH, 'moments.errors.placeTooLong'),
    description: optionalText(MOMENT_DESCRIPTION_MAX_LENGTH, 'moments.errors.descriptionTooLong'),
    language: z.enum(SUPPORTED_LOCALES, { error: 'moments.errors.generic' }),
  })
  .superRefine((value, context) => {
    if (value.endedOn !== null && value.endedOn < value.happenedOn) {
      context.addIssue({
        code: 'custom',
        path: ['endedOn'],
        message: 'moments.errors.invalidPeriod',
      });
    }
  });

export type MomentInput = z.input<typeof momentSchema>;
export type MomentValues = z.output<typeof momentSchema>;
