import { describe, expect, it } from 'vitest';

import { counterStart } from './counterStart';

const chapters = [
  { id: 'dating', startedOn: '2019-06-01' },
  { id: 'engaged', startedOn: '2024-05-05' },
];

describe('counterStart', () => {
  it('counts from the space start date when no chapter is chosen', () => {
    expect(counterStart('2021-03-10', null, chapters)).toBe('2021-03-10');
  });

  it('counts from the chosen chapter', () => {
    expect(counterStart('2021-03-10', 'engaged', chapters)).toBe('2024-05-05');
  });

  it('falls back to the start date when the chosen chapter is not loaded', () => {
    expect(counterStart('2021-03-10', 'gone', chapters)).toBe('2021-03-10');
  });

  it('works without chapters', () => {
    expect(counterStart('2021-03-10', null, [])).toBe('2021-03-10');
  });
});
