import { afterEach, describe, expect, it, vi } from 'vitest';

const rpc = vi.fn();
vi.mock('@/lib/supabase', () => ({ supabase: { rpc: (...args: unknown[]) => rpc(...args) } }));

const {
  activeFilterCount,
  isSearching,
  latestRequests,
  NO_FILTERS,
  SEARCH_RESULT_LIMIT,
  searchArgs,
  searchState,
  searchStory,
} = await import('./search');

const COUPLE = 'couple-1';
const params = (over: Partial<Parameters<typeof searchArgs>[1]> = {}) => ({
  query: '',
  milestoneKinds: [],
  filters: NO_FILTERS,
  chapterRange: null,
  ...over,
});
const hits = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ kind: 'moment' as const, id: `m${index}` }));

afterEach(() => {
  rpc.mockReset();
  vi.useRealTimers();
});

describe('searchArgs', () => {
  it('leaves out empty text and unset filters', () => {
    expect(searchArgs(COUPLE, params({ query: '   ' }))).toEqual({
      target_couple: COUPLE,
      milestone_kinds: [],
      with_photos: false,
    });
  });

  it('sends trimmed text, every filter and the matching milestone kinds', () => {
    expect(
      searchArgs(
        COUPLE,
        params({
          query: '  casamento ',
          milestoneKinds: ['wedding'],
          filters: {
            from: '2024-01-01',
            to: '2024-12-31',
            chapterId: 'c1',
            type: 'milestone',
            withPhotos: true,
          },
          chapterRange: { from: '2022-01-01', to: '2024-03-11' },
        }),
      ),
    ).toEqual({
      target_couple: COUPLE,
      query: 'casamento',
      milestone_kinds: ['wedding'],
      from_on: '2024-01-01',
      to_on: '2024-12-31',
      chapter_from: '2022-01-01',
      chapter_to: '2024-03-11',
      entry_type: 'milestone',
      with_photos: true,
    });
  });

  it('sends only the start of the current chapter', () => {
    const args = searchArgs(COUPLE, params({ chapterRange: { from: '2024-03-12', to: null } }));
    expect(args).toMatchObject({ chapter_from: '2024-03-12' });
    expect(args).not.toHaveProperty('chapter_to');
  });
});

describe('searchStory', () => {
  it('maps the rows to hits in the server order', async () => {
    rpc.mockResolvedValue({
      data: [
        { kind: 'milestone', id: 'a' },
        { kind: 'moment', id: 'b' },
      ],
      error: null,
    });
    await expect(searchStory(COUPLE, params({ query: 'beach' }))).resolves.toEqual([
      { kind: 'milestone', id: 'a' },
      { kind: 'moment', id: 'b' },
    ]);
    expect(rpc).toHaveBeenCalledWith('search_story', expect.objectContaining({ query: 'beach' }));
  });

  it('returns null when the call fails', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'down' } });
    await expect(searchStory(COUPLE, params({ query: 'beach' }))).resolves.toBeNull();
  });
});

describe('activeFilterCount and isSearching', () => {
  it('counts the period once', () => {
    expect(activeFilterCount({ ...NO_FILTERS, from: '2024-01-01', to: '2024-02-01' })).toBe(1);
    expect(
      activeFilterCount({ from: null, to: 'x', chapterId: 'c', type: 'moment', withPhotos: true }),
    ).toBe(4);
  });

  it('is idle with no text and no filter', () => {
    expect(isSearching({ query: '  ', filters: NO_FILTERS })).toBe(false);
    expect(isSearching({ query: 'a', filters: NO_FILTERS })).toBe(true);
    expect(isSearching({ query: '', filters: { ...NO_FILTERS, withPhotos: true } })).toBe(true);
  });
});

describe('searchState', () => {
  it('is idle when not searching', () => {
    expect(searchState(false, 'k', { key: 'k', hits: hits(2) }).status).toBe('idle');
  });

  it('lists at most 100 hits and says there are more', () => {
    const state = searchState(true, 'k', { key: 'k', hits: hits(SEARCH_RESULT_LIMIT + 1) });
    expect(state).toMatchObject({ status: 'ready', more: true });
    expect(state.hits).toHaveLength(SEARCH_RESULT_LIMIT);
    expect(searchState(true, 'k', { key: 'k', hits: hits(100) }).more).toBe(false);
  });

  it('keeps the previous results while a newer search runs', () => {
    const state = searchState(true, 'new', { key: 'old', hits: hits(3) });
    expect(state.status).toBe('loading');
    expect(state.hits).toHaveLength(3);
  });

  it('is an error when the answer failed', () => {
    expect(searchState(true, 'k', { key: 'k', hits: null })).toEqual({
      status: 'error',
      hits: [],
      more: false,
    });
  });
});

describe('latestRequests', () => {
  it('runs only the last request after the pause', async () => {
    vi.useFakeTimers();
    const runner = latestRequests<string>(300);
    const run = vi.fn((value: string) => Promise.resolve(value));
    const answers: string[] = [];
    runner.request(
      () => run('b'),
      (value) => answers.push(value),
    );
    runner.request(
      () => run('be'),
      (value) => answers.push(value),
    );
    await vi.advanceTimersByTimeAsync(299);
    expect(run).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(run).toHaveBeenCalledTimes(1);
    expect(answers).toEqual(['be']);
  });

  it('drops an answer to an older request', async () => {
    vi.useFakeTimers();
    const runner = latestRequests<string>(300);
    let finishOld: (value: string) => void = () => {};
    const answers: string[] = [];
    runner.request(
      () => new Promise<string>((resolve) => (finishOld = resolve)),
      (value) => answers.push(value),
    );
    await vi.advanceTimersByTimeAsync(300);
    runner.request(
      () => Promise.resolve('new'),
      (value) => answers.push(value),
    );
    await vi.advanceTimersByTimeAsync(300);
    finishOld('old');
    await vi.advanceTimersByTimeAsync(0);
    expect(answers).toEqual(['new']);
  });

  it('cancel drops the pending request', async () => {
    vi.useFakeTimers();
    const runner = latestRequests<string>(300);
    const run = vi.fn(() => Promise.resolve('x'));
    runner.request(run, () => {});
    runner.cancel();
    await vi.advanceTimersByTimeAsync(300);
    expect(run).not.toHaveBeenCalled();
  });
});
