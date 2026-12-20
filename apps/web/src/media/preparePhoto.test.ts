import { describe, expect, it } from 'vitest';

import { fitWithin, metadataFromTags } from './preparePhoto';

describe('metadataFromTags', () => {
  it('reads DateTimeOriginal as local time', () => {
    const { takenAt } = metadataFromTags({ DateTimeOriginal: '2024:06:01 18:30:00' });
    expect(takenAt).toBe(new Date(2024, 5, 1, 18, 30, 0).toISOString());
  });

  it('falls back to CreateDate, then DateTime', () => {
    expect(metadataFromTags({ CreateDate: '2023:01:02 03:04:05' }).takenAt).toBe(
      new Date(2023, 0, 2, 3, 4, 5).toISOString(),
    );
    expect(metadataFromTags({ DateTime: '2022:12:31 23:59:00' }).takenAt).toBe(
      new Date(2022, 11, 31, 23, 59, 0).toISOString(),
    );
  });

  it('refuses impossible dates', () => {
    expect(metadataFromTags({ DateTimeOriginal: '0000:00:00 00:00:00' }).takenAt).toBeNull();
    expect(metadataFromTags({ DateTimeOriginal: '2024:13:01 10:00:00' }).takenAt).toBeNull();
  });

  it('reads the location from degree arrays with their references', () => {
    const { location } = metadataFromTags({
      GPSLatitude: [22, 54, 30],
      GPSLatitudeRef: 'S',
      GPSLongitude: [43, 10, 0],
      GPSLongitudeRef: 'W',
    });
    expect(location?.latitude).toBeCloseTo(-22.9083, 3);
    expect(location?.longitude).toBeCloseTo(-43.1667, 3);
  });

  it('gives nothing for a file without tags', () => {
    expect(metadataFromTags(null)).toEqual({ takenAt: null, location: null });
  });
});

describe('fitWithin', () => {
  it('scales the long side down', () => {
    expect(fitWithin(4000, 3000, 2048)).toEqual({ width: 2048, height: 1536 });
    expect(fitWithin(3000, 4000, 400)).toEqual({ width: 300, height: 400 });
  });

  it('never upscales', () => {
    expect(fitWithin(800, 600, 2048)).toEqual({ width: 800, height: 600 });
  });
});
