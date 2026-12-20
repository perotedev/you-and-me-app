// Imports nothing but zod: the send-invite Edge Function (Deno) runs a copy of this file
// from supabase/functions/_shared. After editing, run `pnpm functions:shared`.
import { z } from 'zod';

/**
 * Couple and invite schemas. Error messages are translation keys (`couple.errors.*`), so
 * screens show them with `t()`.
 */

export const COUPLE_NAME_MAX_LENGTH = 80;

/** Symbols used in invite codes: no 0, O, 1, I or L, which are easy to confuse. */
export const INVITE_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const INVITE_CODE_LENGTH = 8;
const INVITE_CODE_PATTERN = /^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{8}$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Today's date on this device as `YYYY-MM-DD` (local time, not UTC). */
export function localToday(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** True for a real calendar date written as `YYYY-MM-DD` (rejects 2023-02-30). */
export function isIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/**
 * Whole days from `startedOn` to `today` (both `YYYY-MM-DD`), counted on the calendar, so
 * time zones and daylight saving never shift the result. Never negative.
 */
/**
 * The starting date of a new entry: a `date` route parameter when it is a valid
 * `YYYY-MM-DD` not after today, otherwise today.
 */
export function initialEntryDate(param: unknown, today: string = localToday()): string {
  return typeof param === 'string' && isIsoDate(param) && param <= today ? param : today;
}

export function daysTogether(startedOn: string, today: string = localToday()): number {
  const toUtc = (iso: string) => {
    const [year, month, day] = iso.split('-').map(Number) as [number, number, number];
    return Date.UTC(year, month - 1, day);
  };
  return Math.max(0, Math.round((toUtc(today) - toUtc(startedOn)) / 86_400_000));
}

/** Upper case, without spaces and dashes: what the database compares. */
export function normalizeInviteCode(code: string): string {
  return code.replace(/[\s-]/g, '').toUpperCase();
}

/** Shows a code as two groups of four, e.g. `K7QM-3XRP`. */
export function formatInviteCode(code: string): string {
  const normalized = normalizeInviteCode(code);
  return `${normalized.slice(0, 4)}-${normalized.slice(4)}`;
}

export const coupleDetailsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: 'couple.errors.nameRequired' })
    .max(COUPLE_NAME_MAX_LENGTH, { error: 'couple.errors.nameTooLong' }),
  startedOn: z
    .string()
    .min(1, { error: 'couple.errors.dateRequired', abort: true })
    .refine(isIsoDate, { error: 'couple.errors.invalidDate' })
    .refine((value) => value <= localToday(), { error: 'couple.errors.futureDate' }),
});

/**
 * Relationship stages a couple can be in, in story order. Creating a space can start its
 * first chapter with one of them; they are the chapter kinds without `custom`.
 */
export const COUPLE_STAGES = [
  'friendship',
  'dating',
  'living_together',
  'engaged',
  'married',
  'parents',
  'golden_years',
] as const;
export type CoupleStage = (typeof COUPLE_STAGES)[number];
/** The stage the Expo app's form starts at; the web asks with no stage chosen. */
export const DEFAULT_COUPLE_STAGE: CoupleStage = 'dating';

/**
 * Creating a space: the couple's details and, only when the person chooses one, the stage
 * that starts its first chapter. Without a stage no chapter is created.
 */
export const createCoupleSchema = coupleDetailsSchema.extend({
  stage: z.enum(COUPLE_STAGES, { error: 'couple.errors.generic' }).optional(),
});

export const inviteCodeSchema = z.object({
  code: z
    .string()
    .transform(normalizeInviteCode)
    .pipe(z.string().regex(INVITE_CODE_PATTERN, { error: 'couple.errors.invalidCode' })),
});

export const inviteEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: 'couple.errors.invalidEmail' })),
});

export const INVITE_LOCALES = ['en', 'pt-BR', 'es'] as const;

/** Body of a request to the send-invite Edge Function. */
export const sendInviteSchema = z.object({
  coupleId: z.uuid(),
  email: inviteEmailSchema.shape.email,
  /** The app's invite link without the code, e.g. `youandme://invite/`; the code is appended. */
  linkBase: z.string().min(1).max(200),
  locale: z.enum(INVITE_LOCALES),
  /** The inviter's IANA time zone, for the expiry shown in the e-mail; UTC when absent. */
  timeZone: z.string().max(64).optional(),
});

export type CoupleDetailsInput = z.infer<typeof coupleDetailsSchema>;
export type CreateCoupleInput = z.input<typeof createCoupleSchema>;
export type InviteCodeInput = z.infer<typeof inviteCodeSchema>;
export type InviteEmailInput = z.infer<typeof inviteEmailSchema>;
export type SendInviteInput = z.infer<typeof sendInviteSchema>;
