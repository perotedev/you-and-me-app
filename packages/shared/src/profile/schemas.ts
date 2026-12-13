import { z } from 'zod';

/** Genders a profile can store. They only choose the app color palette. */
export const GENDERS = ['male', 'female', 'other'] as const;

export const genderSchema = z.enum(GENDERS);
export type Gender = z.infer<typeof genderSchema>;

/** A profile gender as stored: one of {@link GENDERS}, or null when not chosen. */
export const profileGenderSchema = genderSchema.nullable();
export type ProfileGender = z.infer<typeof profileGenderSchema>;

/** Reads a stored gender; anything unexpected counts as not chosen. */
export function parseGender(value: unknown): ProfileGender {
  const parsed = genderSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
