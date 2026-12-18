import { describe, expect, it } from 'vitest';

import { exifLocation } from './exif';

describe('exifLocation', () => {
  it('reads the iOS {GPS} dictionary with references', () => {
    expect(
      exifLocation({
        '{GPS}': { Latitude: 23.55, LatitudeRef: 'S', Longitude: 46.63, LongitudeRef: 'W' },
      }),
    ).toEqual({ latitude: -23.55, longitude: -46.63 });
  });

  it('reads flat numbers already signed (Android)', () => {
    expect(exifLocation({ GPSLatitude: -23.96, GPSLongitude: -46.33 })).toEqual({
      latitude: -23.96,
      longitude: -46.33,
    });
  });

  it('does not flip a negative value twice when the reference is also S/W', () => {
    expect(
      exifLocation({
        GPSLatitude: -23.96,
        GPSLatitudeRef: 'S',
        GPSLongitude: -46.33,
        GPSLongitudeRef: 'W',
      }),
    ).toEqual({ latitude: -23.96, longitude: -46.33 });
  });

  it('reads rational strings', () => {
    const location = exifLocation({
      GPSLatitude: '22/1,54/1,3000/100',
      GPSLatitudeRef: 'S',
      GPSLongitude: '43/1,12/1,0/1',
      GPSLongitudeRef: 'W',
    });
    expect(location?.latitude).toBeCloseTo(-(22 + 54 / 60 + 30 / 3600), 6);
    expect(location?.longitude).toBeCloseTo(-(43 + 12 / 60), 6);
  });

  it('keeps north and east positive', () => {
    expect(
      exifLocation({
        GPSLatitude: '41.1',
        GPSLatitudeRef: 'N',
        GPSLongitude: '2.17',
        GPSLongitudeRef: 'E',
      }),
    ).toEqual({ latitude: 41.1, longitude: 2.17 });
  });

  it.each([
    null,
    undefined,
    {},
    { GPSLatitude: 10 },
    { GPSLatitude: 0, GPSLongitude: 0 },
    { GPSLatitude: 'abc', GPSLongitude: 1 },
    { GPSLatitude: 95, GPSLongitude: 1 },
    { '{GPS}': {} },
  ])('returns null for %j', (exif) => {
    expect(exifLocation(exif as Record<string, unknown> | null | undefined)).toBeNull();
  });
});
