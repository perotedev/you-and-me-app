const EXIF_DATE = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/;

/**
 * When a photo was taken, from its EXIF (`DateTimeOriginal`, else `DateTime`), read as the
 * device's local time and returned as an ISO timestamp. Nothing else from EXIF is used.
 * Returns null when there is no valid date.
 */
export function exifTakenAt(exif: Record<string, unknown> | null | undefined): string | null {
  const raw = exif?.DateTimeOriginal ?? exif?.DateTime;
  if (typeof raw !== 'string') return null;
  const match = EXIF_DATE.exec(raw.trim());
  if (!match) return null;
  const [year, month, day, hour, minute, second] = match.slice(1).map(Number) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const date = new Date(year, month - 1, day, hour, minute, second);
  // Rejects impossible values such as month 13 or 0000:00:00, which Date would roll over.
  if (
    year < 1900 ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute
  ) {
    return null;
  }
  return date.toISOString();
}

/** Where a photo was taken, in decimal degrees. Used only on the device. */
export interface PhotoLocation {
  latitude: number;
  longitude: number;
}

/** A coordinate from a number, a decimal string or a rational string ("22/1,54/1,3000/100"). */
function coordinate(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (Array.isArray(raw)) return coordinate(raw.join(','));
  if (typeof raw !== 'string' || raw.trim() === '') return null;
  const parts = raw.split(',').map((part) => {
    const [top, bottom] = part.trim().split('/');
    const value = Number(top) / (bottom === undefined ? 1 : Number(bottom));
    return Number.isFinite(value) ? value : NaN;
  });
  if (parts.length > 3 || parts.some(Number.isNaN)) return null;
  const [degrees = 0, minutes = 0, seconds = 0] = parts;
  return degrees + minutes / 60 + seconds / 3600;
}

/** Applies a reference: S and W are negative, whatever the sign of the value. */
function signed(value: number, ref: unknown, negative: string): number {
  return typeof ref === 'string' && ref.trim().toUpperCase().startsWith(negative)
    ? -Math.abs(value)
    : value;
}

/**
 * Where a photo was taken, from its EXIF: the iOS `{GPS}` dictionary or the flat
 * `GPSLatitude`/`GPSLongitude` tags (numbers or rational strings) with their references.
 * Returns null when missing, out of range, or (0, 0). It is never sent or stored.
 */
export function exifLocation(
  exif: Record<string, unknown> | null | undefined,
): PhotoLocation | null {
  if (!exif) return null;
  const gps = exif['{GPS}'];
  const nested = gps && typeof gps === 'object' ? (gps as Record<string, unknown>) : null;
  const latRaw = nested ? nested.Latitude : exif.GPSLatitude;
  const lonRaw = nested ? nested.Longitude : exif.GPSLongitude;
  const latRef = nested ? nested.LatitudeRef : exif.GPSLatitudeRef;
  const lonRef = nested ? nested.LongitudeRef : exif.GPSLongitudeRef;
  const lat = coordinate(latRaw);
  const lon = coordinate(lonRaw);
  if (lat === null || lon === null) return null;
  const latitude = signed(lat, latRef, 'S');
  const longitude = signed(lon, lonRef, 'W');
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  if (latitude === 0 && longitude === 0) return null;
  return { latitude, longitude };
}
