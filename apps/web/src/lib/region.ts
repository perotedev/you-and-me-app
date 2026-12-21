/** The browser's region (ISO country code) from its languages, as the app uses the device region. */
export function browserCountry(languages: readonly string[] = navigator.languages): string | null {
  for (const tag of languages) {
    const region = tag.split('-')[1]?.toUpperCase();
    if (region && /^[A-Z]{2}$/.test(region)) return region;
  }
  return null;
}

/** The browser's IANA time zone, or null when it gives none. */
export function browserTimeZone(): string | null {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return zone && zone.length <= 64 ? zone : null;
  } catch {
    return null;
  }
}

export interface RegionChanges {
  time_zone?: string;
  country?: string;
}

/**
 * What to write so the profile matches the browser: only values the browser gives and that
 * differ from the stored ones. A browser without a region leaves the country as it is.
 */
export function regionChanges(
  stored: { time_zone: string | null; country: string | null },
  browser: { timeZone: string | null; country: string | null },
): RegionChanges {
  const changes: RegionChanges = {};
  if (browser.timeZone && browser.timeZone !== stored.time_zone) {
    changes.time_zone = browser.timeZone;
  }
  if (browser.country && browser.country !== stored.country) changes.country = browser.country;
  return changes;
}
