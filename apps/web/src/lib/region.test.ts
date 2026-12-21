import { describe, expect, it } from 'vitest';

import { regionChanges } from './region';

describe('regionChanges', () => {
  it('writes both values for a profile without any', () => {
    expect(
      regionChanges(
        { time_zone: null, country: null },
        { timeZone: 'America/Sao_Paulo', country: 'BR' },
      ),
    ).toEqual({ time_zone: 'America/Sao_Paulo', country: 'BR' });
  });

  it('writes only what changed', () => {
    expect(
      regionChanges(
        { time_zone: 'America/Sao_Paulo', country: 'BR' },
        { timeZone: 'Europe/Lisbon', country: 'BR' },
      ),
    ).toEqual({ time_zone: 'Europe/Lisbon' });
  });

  it('writes nothing when the profile matches', () => {
    expect(
      regionChanges(
        { time_zone: 'Europe/Madrid', country: 'ES' },
        { timeZone: 'Europe/Madrid', country: 'ES' },
      ),
    ).toEqual({});
  });

  it('keeps the stored country when the browser gives no region', () => {
    expect(
      regionChanges(
        { time_zone: 'Europe/Madrid', country: 'ES' },
        { timeZone: 'Europe/Madrid', country: null },
      ),
    ).toEqual({});
  });
});
