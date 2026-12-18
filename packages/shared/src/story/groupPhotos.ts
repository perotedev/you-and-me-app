import type { PhotoLocation } from '../media/exif';

import { photoDay } from './suggest';

/**
 * Suggested moments for photos picked in the quick add: one group per day taken, split
 * within a day when photos are far apart. Runs on the device only; no AI, nothing is sent.
 */

/** Photos further apart than this on the same day start a new group. */
export const SPLIT_DISTANCE_KM = 50;

export interface GroupablePhoto {
  key: string;
  takenAt: string | null;
  location: PhotoLocation | null;
}

export interface PhotoGroup {
  /** Stable while the review is open: the key of the group's first photo. */
  id: string;
  keys: string[];
  /** First and last local day, both null for the "No date" group. */
  firstDay: string | null;
  lastDay: string | null;
}

const EARTH_RADIUS_KM = 6371;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Great-circle distance in kilometres. */
export function distanceKm(a: PhotoLocation, b: PhotoLocation): number {
  const dLat = radians(b.latitude - a.latitude);
  const dLon = radians(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Groups photos by the local day they were taken, oldest first. Within a day, a photo
 * more than `SPLIT_DISTANCE_KM` from the group's last located photo starts a new group.
 * Photos without a date form one last group.
 */
export function groupPhotos(photos: readonly GroupablePhoto[]): PhotoGroup[] {
  const dated: { photo: GroupablePhoto; day: string; time: number }[] = [];
  const undated: string[] = [];
  for (const photo of photos) {
    const day = photoDay(photo.takenAt);
    if (day && photo.takenAt) dated.push({ photo, day, time: Date.parse(photo.takenAt) });
    else undated.push(photo.key);
  }
  dated.sort((a, b) => a.time - b.time || a.photo.key.localeCompare(b.photo.key));

  const groups: PhotoGroup[] = [];
  let current: PhotoGroup | null = null;
  let lastLocation: PhotoLocation | null = null;
  for (const { photo, day } of dated) {
    const far =
      lastLocation !== null &&
      photo.location !== null &&
      distanceKm(lastLocation, photo.location) > SPLIT_DISTANCE_KM;
    if (!current || current.firstDay !== day || far) {
      current = { id: photo.key, keys: [], firstDay: day, lastDay: day };
      groups.push(current);
      lastLocation = null;
    }
    current.keys.push(photo.key);
    if (photo.location) lastLocation = photo.location;
  }
  const [firstUndated] = undated;
  if (firstUndated !== undefined) {
    groups.push({ id: firstUndated, keys: undated, firstDay: null, lastDay: null });
  }
  return groups;
}

/**
 * Merges the group `id` into the one before it: the photos join, and the period runs from
 * the earliest to the latest day. The first group, or an unknown id, changes nothing.
 */
export function joinWithPrevious(groups: readonly PhotoGroup[], id: string): PhotoGroup[] {
  const index = groups.findIndex((group) => group.id === id);
  const previous = groups[index - 1];
  const group = groups[index];
  if (index < 1 || !previous || !group) return [...groups];
  const days = [previous.firstDay, previous.lastDay, group.firstDay, group.lastDay].filter(
    (day): day is string => day !== null,
  );
  const merged: PhotoGroup = {
    id: previous.id,
    keys: [...previous.keys, ...group.keys],
    firstDay: days.length > 0 ? days.reduce((a, b) => (b < a ? b : a)) : null,
    lastDay: days.length > 0 ? days.reduce((a, b) => (b > a ? b : a)) : null,
  };
  return [...groups.slice(0, index - 1), merged, ...groups.slice(index + 1)];
}
