import type { Celebration } from 'shared';

import type { MediaItem } from '@/media';

import type { Celebrations } from './useCelebrations';

type CoverData = Pick<Celebrations, 'milestones' | 'moments' | 'dayPhotos'>;

/**
 * The photo of a celebration: its moment's or milestone's first photo, or, for a date without
 * its own entry, today's couple photo.
 */
export function coverOf(celebration: Celebration, data: CoverData): MediaItem | undefined {
  const entry = celebration.entry;
  if (entry?.table === 'moment') return data.moments.get(entry.id)?.photos[0];
  if (entry?.table === 'milestone') return data.milestones.get(entry.id)?.photos[0];
  return data.dayPhotos.get(celebration.key);
}

/** The covers of a list of celebrations, once each, for one request of their links. */
export function coversOf(celebrations: Celebration[], data: CoverData): MediaItem[] {
  const covers = new Map<string, MediaItem>();
  for (const celebration of celebrations) {
    const cover = coverOf(celebration, data);
    if (cover) covers.set(cover.id, cover);
  }
  return [...covers.values()];
}
