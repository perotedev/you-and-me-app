import { beforeEach, describe, expect, it, vi } from 'vitest';

interface Result {
  data?: unknown;
  error?: { code?: string; message?: string } | null;
}

/** Every call the fake client receives, in order, e.g. `from:moments`, `delete`, `invoke:media-remove`. */
const calls: string[] = [];
/** The answer of the next awaited query or function call, by table or function name. */
const results = new Map<string, Result>();

function query(table: string) {
  const answer = () => {
    const result = results.get(table) ?? {};
    return Promise.resolve({ data: result.data ?? null, error: result.error ?? null });
  };
  const builder = {
    insert: (row: unknown) => (calls.push(`insert:${JSON.stringify(row)}`), builder),
    update: (row: unknown) => (calls.push(`update:${JSON.stringify(row)}`), builder),
    delete: () => (calls.push('delete'), builder),
    eq: (column: string, value: string) => (calls.push(`eq:${column}=${value}`), builder),
    select: () => builder,
    single: answer,
    maybeSingle: answer,
    then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
      answer().then(resolve, reject),
  };
  return builder;
}

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: (table: string) => {
      calls.push(`from:${table}`);
      return query(table);
    },
    functions: {
      invoke: (name: string, options: { body: unknown }) => {
        calls.push(`invoke:${name}:${JSON.stringify(options.body)}`);
        const result = results.get(name) ?? {};
        return Promise.resolve({ data: result.data ?? {}, error: result.error ?? null });
      },
    },
  },
}));

const {
  createMilestone,
  createMoment,
  deleteChapter,
  deleteMilestone,
  deleteMoment,
  deletePhoto,
  saveChapter,
  saveMilestone,
  updateMoment,
} = await import('./write');

const chapter = { kind: 'engaged' as const, title: null, startedOn: '2024-12-24' };
const milestone = {
  kind: 'wedding' as const,
  title: null,
  happenedOn: '2025-05-10',
  note: null,
};
const moment = {
  title: 'Picnic',
  happenedOn: '2025-04-12',
  endedOn: null,
  place: 'Ibirapuera',
  description: null,
  language: 'pt-BR' as const,
};

beforeEach(() => {
  calls.length = 0;
  results.clear();
});

describe('chapters', () => {
  it('inserts a new chapter for the couple', async () => {
    expect(await saveChapter('c1', chapter)).toBeNull();
    expect(calls).toEqual([
      'from:chapters',
      'insert:{"kind":"engaged","title":null,"started_on":"2024-12-24","couple_id":"c1"}',
    ]);
  });

  it('maps a second chapter on the same date to dateTaken', async () => {
    results.set('chapters', {
      error: {
        code: '23505',
        message: 'duplicate key value violates unique constraint "chapters_one_per_start"',
      },
    });
    expect(await saveChapter('c1', chapter)).toBe('story.errors.dateTaken');
  });

  it('refuses an edit that changes no row', async () => {
    results.set('chapters', { data: null });
    expect(await saveChapter('c1', chapter, 'ch1')).toBe('story.errors.generic');
  });

  it('saves an edit by id', async () => {
    results.set('chapters', { data: { id: 'ch1' } });
    expect(await saveChapter('c1', chapter, 'ch1')).toBeNull();
    expect(calls).toContain('eq:id=ch1');
  });

  it('never shows a server message', async () => {
    results.set('chapters', { error: { code: '42501', message: 'permission denied' } });
    expect(await deleteChapter('ch1')).toBe('story.errors.generic');
  });
});

describe('milestones', () => {
  it('maps a used kind to kindTaken', async () => {
    results.set('milestones', {
      error: { code: '23505', message: 'violates "milestones_one_per_kind"' },
    });
    expect(await saveMilestone('c1', milestone)).toBe('story.errors.kindTaken');
  });

  it('creates one and returns its id', async () => {
    results.set('milestones', { data: { id: 'ms1' } });
    expect(await createMilestone('c1', milestone)).toEqual({ id: 'ms1' });
    expect(calls[0]).toBe('from:milestones');
    expect(calls[1]).toContain('"couple_id":"c1"');
  });

  it('maps a used kind on create', async () => {
    results.set('milestones', {
      error: { code: '23505', message: 'violates "milestones_one_per_kind"' },
    });
    expect(await createMilestone('c1', milestone)).toEqual({ error: 'story.errors.kindTaken' });
  });

  it('removes the photos before the row', async () => {
    expect(await deleteMilestone({ id: 'm1', photos: [{ id: 'p1' }, { id: 'p2' }] })).toBeNull();
    expect(calls).toEqual([
      'invoke:media-remove:{"mediaIds":["p1","p2"]}',
      'from:milestones',
      'delete',
      'eq:id=m1',
    ]);
  });

  it('keeps the row when the photos cannot be removed', async () => {
    results.set('media-remove', { error: { message: 'drive_unavailable' } });
    expect(await deleteMilestone({ id: 'm1', photos: [{ id: 'p1' }] })).toBe(
      'story.errors.generic',
    );
    expect(calls).not.toContain('delete');
  });

  it('skips the function when there are no photos', async () => {
    expect(await deleteMilestone({ id: 'm1', photos: [] })).toBeNull();
    expect(calls[0]).toBe('from:milestones');
  });
});

describe('moments', () => {
  it('returns the new id', async () => {
    results.set('moments', { data: { id: 'mo1' } });
    expect(await createMoment('c1', moment)).toEqual({ id: 'mo1' });
  });

  it('maps a trigger code to its key', async () => {
    results.set('moments', { error: { code: 'P0001', message: 'invalid_period' } });
    expect(await createMoment('c1', moment)).toEqual({ error: 'moments.errors.invalidPeriod' });
  });

  it('reads a missing moment as not found', async () => {
    results.set('moments', { data: null });
    expect(await updateMoment('mo1', moment)).toBe('moments.notFound');
  });

  it('removes the photos before the moment', async () => {
    expect(await deleteMoment({ id: 'mo1', photos: [{ id: 'p1' }] })).toBeNull();
    expect(calls.slice(0, 2)).toEqual(['invoke:media-remove:{"mediaIds":["p1"]}', 'from:moments']);
  });

  it('keeps the moment when the photos cannot be removed', async () => {
    results.set('media-remove', { error: { message: 'generic' } });
    expect(await deleteMoment({ id: 'mo1', photos: [{ id: 'p1' }] })).toBe(
      'moments.errors.generic',
    );
    expect(calls).not.toContain('delete');
  });
});

describe('one photo', () => {
  it('is deleted when the server removed it', async () => {
    results.set('media-remove', { data: { removed: ['p1'] } });
    expect(await deletePhoto('p1')).toBe(true);
  });

  it('fails when the server removed nothing, as for a former partner', async () => {
    results.set('media-remove', { data: { removed: [] } });
    expect(await deletePhoto('p1')).toBe(false);
  });

  it('fails on a function error', async () => {
    results.set('media-remove', { error: { message: 'generic' } });
    expect(await deletePhoto('p1')).toBe(false);
  });
});
