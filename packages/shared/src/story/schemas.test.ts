import { describe, expect, it } from 'vitest';

import { localToday } from '../couple/schemas';
import {
  availableMilestoneKinds,
  chapterKindKey,
  CHAPTER_KINDS,
  chapterSchema,
  milestoneKindKey,
  milestoneSchema,
} from './schemas';

const firstError = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.success ? undefined : result.error?.issues[0]?.message;

const tomorrow = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return localToday(date);
};

describe('chapterSchema', () => {
  it('lists the kinds in story order, ending with custom', () => {
    expect(CHAPTER_KINDS).toEqual([
      'friendship',
      'dating',
      'living_together',
      'engaged',
      'married',
      'parents',
      'golden_years',
      'custom',
    ]);
  });

  it.each(['friendship', 'parents', 'golden_years'])('accepts the %s kind', (kind) => {
    expect(chapterSchema.safeParse({ kind, startedOn: '2010-03-01' }).success).toBe(true);
  });

  it('accepts a listed kind without a name and turns a blank name into null', () => {
    expect(chapterSchema.parse({ kind: 'engaged', title: '   ', startedOn: '2024-12-24' })).toEqual(
      {
        kind: 'engaged',
        title: null,
        startedOn: '2024-12-24',
      },
    );
  });

  it('trims the name of a custom chapter', () => {
    expect(
      chapterSchema.parse({ kind: 'custom', title: '  Living abroad ', startedOn: '2024-06-01' })
        .title,
    ).toBe('Living abroad');
  });

  it('accepts today', () => {
    expect(chapterSchema.safeParse({ kind: 'dating', startedOn: localToday() }).success).toBe(true);
  });

  it.each([
    [{ kind: 'custom', title: ' ', startedOn: '2024-06-01' }, 'story.errors.nameRequired'],
    [
      { kind: 'dating', title: 'a'.repeat(61), startedOn: '2024-06-01' },
      'story.errors.nameTooLong',
    ],
    [{ kind: 'dating', startedOn: '2023-02-30' }, 'story.errors.invalidDate'],
    [{ kind: 'dating', startedOn: 'tomorrow' }, 'story.errors.invalidDate'],
    [{ kind: 'unknown', startedOn: '2024-06-01' }, 'story.errors.generic'],
  ])('rejects %j', (input, key) => {
    expect(firstError(chapterSchema.safeParse(input))).toBe(key);
  });

  it('rejects a date after today', () => {
    expect(firstError(chapterSchema.safeParse({ kind: 'dating', startedOn: tomorrow() }))).toBe(
      'story.errors.futureDate',
    );
  });

  it('accepts 60 characters', () => {
    expect(
      chapterSchema.safeParse({ kind: 'custom', title: 'a'.repeat(60), startedOn: '2024-06-01' })
        .success,
    ).toBe(true);
  });
});

describe('milestoneSchema', () => {
  it('accepts a listed milestone with a trimmed note', () => {
    expect(
      milestoneSchema.parse({
        kind: 'first_kiss',
        happenedOn: '2021-03-12',
        note: ' At the bus stop ',
      }),
    ).toEqual({
      kind: 'first_kiss',
      title: null,
      happenedOn: '2021-03-12',
      note: 'At the bus stop',
    });
  });

  it('turns a blank note into null', () => {
    expect(
      milestoneSchema.parse({ kind: 'wedding', happenedOn: '2024-01-01', note: '  ' }).note,
    ).toBeNull();
  });

  it.each([
    [{ kind: 'custom', happenedOn: '2023-08-20' }, 'story.errors.nameRequired'],
    [
      { kind: 'first_trip', happenedOn: '2023-08-20', note: 'a'.repeat(281) },
      'story.errors.noteTooLong',
    ],
    [{ kind: 'first_trip', happenedOn: '2023-13-01' }, 'story.errors.invalidDate'],
  ])('rejects %j', (input, key) => {
    expect(firstError(milestoneSchema.safeParse(input))).toBe(key);
  });

  it('accepts a note of 280 characters', () => {
    expect(
      milestoneSchema.safeParse({
        kind: 'first_trip',
        happenedOn: '2023-08-20',
        note: 'a'.repeat(280),
      }).success,
    ).toBe(true);
  });
});

describe('availableMilestoneKinds', () => {
  it('leaves out used listed kinds but keeps custom', () => {
    expect(availableMilestoneKinds(['first_date', 'custom'])).toEqual([
      'first_kiss',
      'first_trip',
      'moved_in',
      'proposal',
      'wedding',
      'custom',
    ]);
  });

  it("keeps the edited milestone's own kind", () => {
    expect(availableMilestoneKinds(['first_date'], 'first_date')).toContain('first_date');
  });
});

describe('kind keys', () => {
  it('point to the catalog groups', () => {
    expect(chapterKindKey('living_together')).toBe('story.chapterKinds.living_together');
    expect(milestoneKindKey('moved_in')).toBe('story.milestoneKinds.moved_in');
  });
});
