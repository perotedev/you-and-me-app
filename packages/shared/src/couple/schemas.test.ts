import { describe, expect, it } from 'vitest';

import {
  COUPLE_STAGES,
  coupleDetailsSchema,
  createCoupleSchema,
  daysTogether,
  formatInviteCode,
  initialEntryDate,
  inviteCodeSchema,
  inviteEmailSchema,
  isIsoDate,
  localToday,
  normalizeInviteCode,
  sendInviteSchema,
} from './schemas';

const firstError = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.success ? undefined : result.error?.issues[0]?.message;

describe('localToday', () => {
  it('formats the local calendar date', () => {
    expect(localToday(new Date(2024, 1, 9, 23, 30))).toBe('2024-02-09');
  });
});

describe('isIsoDate', () => {
  it.each(['2024-02-29', '2000-02-29', '2023-12-31'])('accepts %s', (value) => {
    expect(isIsoDate(value)).toBe(true);
  });

  it.each(['2023-02-29', '1900-02-29', '2024-13-01', '2024-04-31', '24-01-01', '2024-1-1', ''])(
    'rejects %j',
    (value) => {
      expect(isIsoDate(value)).toBe(false);
    },
  );
});

describe('coupleDetailsSchema', () => {
  it('trims the name and accepts today', () => {
    const today = localToday();
    expect(coupleDetailsSchema.parse({ name: '  Ana & Bia ', startedOn: today })).toEqual({
      name: 'Ana & Bia',
      startedOn: today,
    });
  });

  it('rejects an empty name', () => {
    expect(
      firstError(coupleDetailsSchema.safeParse({ name: '   ', startedOn: '2020-01-01' })),
    ).toBe('couple.errors.nameRequired');
  });

  it('accepts 80 characters and rejects 81', () => {
    expect(
      coupleDetailsSchema.safeParse({ name: 'a'.repeat(80), startedOn: '2020-01-01' }).success,
    ).toBe(true);
    expect(
      firstError(coupleDetailsSchema.safeParse({ name: 'a'.repeat(81), startedOn: '2020-01-01' })),
    ).toBe('couple.errors.nameTooLong');
  });

  it('rejects an invalid date', () => {
    expect(firstError(coupleDetailsSchema.safeParse({ name: 'Us', startedOn: '2023-02-30' }))).toBe(
      'couple.errors.invalidDate',
    );
  });

  it('rejects a date after today', () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    expect(
      firstError(coupleDetailsSchema.safeParse({ name: 'Us', startedOn: localToday(tomorrow) })),
    ).toBe('couple.errors.futureDate');
  });
});

describe('initialEntryDate', () => {
  const today = '2026-12-14';

  it.each([
    ['2018-02-14', '2018-02-14'],
    ['2026-12-14', '2026-12-14'],
    ['2026-12-15', today],
    ['2026-02-30', today],
    ['14/02/2018', today],
    ['', today],
    [undefined, today],
    [['2018-02-14'], today],
  ])('%j → %s', (param, expected) => {
    expect(initialEntryDate(param, today)).toBe(expected);
  });
});

describe('createCoupleSchema', () => {
  const details = { name: 'Ana & Bia', startedOn: '2018-02-14' };

  it('leaves the stage out when none is chosen, so no chapter is created', () => {
    expect(createCoupleSchema.parse(details)).toEqual(details);
  });

  it('asks for the date when it is empty', () => {
    expect(firstError(createCoupleSchema.safeParse({ ...details, startedOn: '' }))).toBe(
      'couple.errors.dateRequired',
    );
  });

  it.each(COUPLE_STAGES)('accepts the %s stage', (stage) => {
    expect(createCoupleSchema.parse({ ...details, stage }).stage).toBe(stage);
  });

  it.each(['custom', 'divorced', ''])('refuses the %j stage', (stage) => {
    expect(firstError(createCoupleSchema.safeParse({ ...details, stage }))).toBe(
      'couple.errors.generic',
    );
  });

  it('keeps the couple details rules', () => {
    expect(firstError(createCoupleSchema.safeParse({ ...details, name: ' ' }))).toBe(
      'couple.errors.nameRequired',
    );
  });
});

describe('invite codes', () => {
  it('normalizes case, spaces and dashes', () => {
    expect(normalizeInviteCode(' k7qm-3xrp ')).toBe('K7QM3XRP');
    expect(inviteCodeSchema.parse({ code: 'k7qm 3xrp' })).toEqual({ code: 'K7QM3XRP' });
  });

  it('formats as two groups of four', () => {
    expect(formatInviteCode('k7qm3xrp')).toBe('K7QM-3XRP');
  });

  it.each(['K7QM3XR', 'K7QM3XRPA', 'K7QM3XR0', 'K7QM3XRI', 'K7QM3XRL', 'K7QM3XR1', ''])(
    'rejects %j',
    (code) => {
      expect(firstError(inviteCodeSchema.safeParse({ code }))).toBe('couple.errors.invalidCode');
    },
  );
});

describe('daysTogether', () => {
  it('is zero on the first day', () => {
    expect(daysTogether('2024-05-10', '2024-05-10')).toBe(0);
  });

  it('counts across a leap day', () => {
    expect(daysTogether('2024-02-28', '2024-03-01')).toBe(2);
    expect(daysTogether('2023-02-28', '2023-03-01')).toBe(1);
  });

  it('counts a leap year as 366 days', () => {
    expect(daysTogether('2024-01-01', '2025-01-01')).toBe(366);
  });

  it('is not shifted by daylight saving changes', () => {
    expect(daysTogether('2024-03-01', '2024-04-01')).toBe(31);
    expect(daysTogether('2024-10-01', '2024-11-30')).toBe(60);
  });

  it('never goes negative', () => {
    expect(daysTogether('2024-05-11', '2024-05-10')).toBe(0);
  });

  it('defaults to today', () => {
    expect(daysTogether(localToday())).toBe(0);
  });
});

describe('inviteEmailSchema', () => {
  it('normalizes the address', () => {
    expect(inviteEmailSchema.parse({ email: ' Bia@Example.COM ' })).toEqual({
      email: 'bia@example.com',
    });
  });

  it('rejects an invalid address', () => {
    expect(firstError(inviteEmailSchema.safeParse({ email: 'bia@' }))).toBe(
      'couple.errors.invalidEmail',
    );
  });
});

describe('sendInviteSchema', () => {
  const valid = {
    coupleId: '0b6c4a52-6f43-4d6c-9b8e-3a4f6c2d1e0f',
    email: 'bia@example.com',
    linkBase: 'https://app.example/invite/',
    locale: 'pt-BR',
  };

  it('accepts a valid request', () => {
    expect(sendInviteSchema.parse(valid)).toEqual(valid);
  });

  it.each([
    ['coupleId', 'not-a-uuid'],
    ['locale', 'fr'],
    ['linkBase', ''],
    ['email', 'nope'],
  ])('rejects a bad %s', (field, value) => {
    expect(sendInviteSchema.safeParse({ ...valid, [field]: value }).success).toBe(false);
  });
});
