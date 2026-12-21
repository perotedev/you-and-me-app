import { describe, expect, it } from 'vitest';

import { celebrationsView } from './celebrations';
import type { CoupleData, Photo } from './story';

const TODAY = '2026-04-01';

function photo(id: string, entry: Photo['entry']): Photo {
  return {
    id,
    thumbKey: `thumb/${id}`,
    storageKey: `full/${id}`,
    provider: 'supabase',
    takenAt: null,
    entry,
  };
}

function couple(overrides: Partial<CoupleData> = {}): CoupleData {
  return {
    chapters: [
      {
        id: 'ch-dating',
        kind: 'dating',
        title: null,
        startedOn: '2023-04-10',
        createdAt: '2023-04-10T00:00:00Z',
      },
    ],
    milestones: [],
    moments: [
      {
        id: 'mo-beach',
        title: 'Beach week',
        happenedOn: '2025-04-01',
        endedOn: '2025-04-07',
        place: null,
        description: null,
        language: 'en',
        createdAt: '2025-04-08T00:00:00Z',
        photos: [photo('p-beach', { kind: 'moment', id: 'mo-beach' })],
      },
      {
        id: 'mo-start',
        title: 'Picnic',
        happenedOn: '2023-04-12',
        endedOn: null,
        place: null,
        description: null,
        language: 'en',
        createdAt: '2023-04-12T00:00:00Z',
        photos: [photo('p-picnic', { kind: 'moment', id: 'mo-start' })],
      },
    ],
    ...overrides,
  };
}

const PROFILE = { celebrate_monthiversary: true, country: 'ES' };

describe('celebrationsView', () => {
  it('lists today’s "on this day" with its own photo', () => {
    const view = celebrationsView(couple(), PROFILE, 'en', TODAY);
    const onThisDay = view.todays.find((item) => item.type === 'onThisDay');
    expect(onThisDay?.entry?.id).toBe('mo-beach');
    expect(onThisDay?.count).toBe(1);
    expect(view.covers.get(onThisDay?.key ?? '')?.id).toBe('p-beach');
  });

  it('lists the upcoming dates in order, without "on this day"', () => {
    const view = celebrationsView(couple(), PROFILE, 'en', TODAY);
    const dates = view.upcoming.map((item) => item.date);
    expect(dates).toEqual([...dates].sort());
    expect(dates[0]).toBe('2026-04-10');
    expect(view.upcoming.some((item) => item.type === 'onThisDay')).toBe(false);
    expect(view.upcoming.every((item) => item.date > TODAY)).toBe(true);
  });

  it('shows a photo from the remembered day, nearest within 15 days', () => {
    const view = celebrationsView(couple(), PROFILE, 'en', TODAY);
    const monthiversary = view.upcoming.find((item) => item.type === 'monthiversary');
    expect(monthiversary).toBeDefined();
    // The dating chapter began on 10 April 2023; the picnic was two days later.
    expect(view.covers.get(monthiversary?.key ?? '')?.id).toBe('p-picnic');
  });

  it('shows no photo when none is within 15 days of the remembered day', () => {
    const far = couple({
      moments: couple().moments.map((moment) =>
        moment.id === 'mo-start' ? { ...moment, happenedOn: '2023-06-01' } : moment,
      ),
    });
    const view = celebrationsView(far, PROFILE, 'en', TODAY);
    const monthiversary = view.upcoming.find((item) => item.type === 'monthiversary');
    expect(view.covers.has(monthiversary?.key ?? '')).toBe(false);
  });

  it('leaves out the mesversário when the member turned it off', () => {
    const view = celebrationsView(
      couple(),
      { celebrate_monthiversary: false, country: 'ES' },
      'en',
      TODAY,
    );
    expect(view.upcoming.some((item) => item.type === 'monthiversary')).toBe(false);
  });

  it('uses the browser region when the profile has no country', () => {
    const view = celebrationsView(
      couple(),
      { celebrate_monthiversary: true, country: null },
      'pt-BR',
      TODAY,
      ['pt-BR'],
    );
    const couplesDay = view.upcoming.find((item) => item.type === 'couplesDay');
    expect(couplesDay?.date).toBe('2026-06-12');
  });

  it('marks an empty space', () => {
    const view = celebrationsView(
      { chapters: [], milestones: [], moments: [] },
      PROFILE,
      'en',
      TODAY,
    );
    expect(view.hasEntries).toBe(false);
    expect(celebrationsView(couple(), PROFILE, 'en', TODAY).hasEntries).toBe(true);
  });
});
