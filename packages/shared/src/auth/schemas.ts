import { z } from 'zod';

/**
 * Form schemas for sign-in and the name step. Error messages are translation keys
 * (see the `auth.errors` catalog group), so screens show them with `t()`.
 */
export const emailSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: 'auth.errors.invalidEmail' })),
});

export const otpCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, { error: 'auth.errors.invalidCode' }),
});

export const DISPLAY_NAME_MAX_LENGTH = 80;

export const displayNameSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, { error: 'auth.errors.nameRequired' })
    .max(DISPLAY_NAME_MAX_LENGTH, { error: 'auth.errors.nameTooLong' }),
});

export type EmailInput = z.infer<typeof emailSchema>;
export type OtpCodeInput = z.infer<typeof otpCodeSchema>;
export type DisplayNameInput = z.infer<typeof displayNameSchema>;
