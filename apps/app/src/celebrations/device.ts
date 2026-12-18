import { getCalendars, getLocales } from 'expo-localization';

/** The device region as an ISO country code (such as "BR"), or null when unknown. */
export function deviceCountry(): string | null {
  const region = getLocales()[0]?.regionCode?.toUpperCase() ?? null;
  return region && /^[A-Z]{2}$/.test(region) ? region : null;
}

/** The device's IANA time zone (such as "America/Sao_Paulo"), or null when unknown. */
export function deviceTimeZone(): string | null {
  const zone = getCalendars()[0]?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  return zone && zone.length <= 64 ? zone : null;
}
