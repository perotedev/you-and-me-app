import { describe, expect, it } from 'vitest';

import { chunks } from './chunks';

describe('chunks', () => {
  it('splits 45 photos into requests of 20, 20 and 5, in order', () => {
    const items = Array.from({ length: 45 }, (_, index) => index);
    const result = chunks(items);
    expect(result.map((batch) => batch.length)).toEqual([20, 20, 5]);
    expect(result.flat()).toEqual(items);
  });

  it('returns no request for no photos', () => {
    expect(chunks([])).toEqual([]);
  });

  it('keeps exactly 20 in one request', () => {
    expect(chunks(Array.from({ length: 20 }, () => 'x'))).toHaveLength(1);
  });

  it('rejects an invalid size', () => {
    expect(() => chunks([1], 0)).toThrow(RangeError);
  });
});
