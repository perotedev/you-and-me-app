import { z } from 'zod';

import { COUPLE_STAGES, isIsoDate, localToday } from '../couple/schemas';

/**
 * Chapter and milestone schemas. Error messages are translation keys (`story.errors.*`),
 * so screens show them with `t()`. The database checks the same rules (see the
 * chapters_and_milestones migration).
 */

/** Chapter kinds in story order, which is also the order of the pickers. */
export const CHAPTER_KINDS = [...COUPLE_STAGES, 'custom'] as const;
export type ChapterKind = (typeof CHAPTER_KINDS)[number];

export const MILESTONE_KINDS = [
  'first_date',
  'first_kiss',
  'first_trip',
  'moved_in',
  'proposal',
  'wedding',
  'custom',
] as const;
export type MilestoneKind = (typeof MILESTONE_KINDS)[number];

export const STORY_TITLE_MAX_LENGTH = 60;
export const MILESTONE_NOTE_MAX_LENGTH = 280;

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
  .refine(isIsoDate, { error: 'story.errors.invalidDate' })
  .refine((value) => value <= localToday(), { error: 'story.errors.futureDate' });

/** A custom kind needs a name; listed kinds may have one. */
function requireTitleForCustom(
  value: { kind: string; title: string | null },
  context: z.RefinementCtx,
) {
  if (value.kind === 'custom' && !value.title) {
    context.addIssue({ code: 'custom', path: ['title'], message: 'story.errors.nameRequired' });
  }
}

export const chapterSchema = z
  .object({
    kind: z.enum(CHAPTER_KINDS, { error: 'story.errors.generic' }),
    title: optionalText(STORY_TITLE_MAX_LENGTH, 'story.errors.nameTooLong'),
    startedOn: pastDate,
  })
  .superRefine(requireTitleForCustom);

export const milestoneSchema = z
  .object({
    kind: z.enum(MILESTONE_KINDS, { error: 'story.errors.generic' }),
    title: optionalText(STORY_TITLE_MAX_LENGTH, 'story.errors.nameTooLong'),
    happenedOn: pastDate,
    note: optionalText(MILESTONE_NOTE_MAX_LENGTH, 'story.errors.noteTooLong'),
  })
  .superRefine(requireTitleForCustom);

export type ChapterInput = z.input<typeof chapterSchema>;
export type ChapterValues = z.output<typeof chapterSchema>;
export type MilestoneInput = z.input<typeof milestoneSchema>;
export type MilestoneValues = z.output<typeof milestoneSchema>;

/** Translation key of a kind's name, used when the couple gave it no name of their own. */
export function chapterKindKey(kind: ChapterKind): `story.chapterKinds.${ChapterKind}` {
  return `story.chapterKinds.${kind}`;
}

export function milestoneKindKey(kind: MilestoneKind): `story.milestoneKinds.${MilestoneKind}` {
  return `story.milestoneKinds.${kind}`;
}

/**
 * Kinds a new or edited milestone may use: each listed kind once per couple, custom always,
 * and the milestone's own kind when editing.
 */
export function availableMilestoneKinds(
  used: readonly MilestoneKind[],
  own?: MilestoneKind,
): MilestoneKind[] {
  return MILESTONE_KINDS.filter(
    (kind) => kind === 'custom' || kind === own || !used.includes(kind),
  );
}
