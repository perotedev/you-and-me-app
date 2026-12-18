import type { Celebration } from 'shared';

import type { MediaItem } from '@/media';

import type { Celebrations } from './useCelebrations';

/** The cover of a celebration's moment or milestone, when it has photos. */
export function coverOf(
  celebration: Celebration,
  data: Pick<Celebrations, 'milestones' | 'moments'>,
): MediaItem | undefined {
  const entry = celebration.entry;
  if (entry?.table === 'moment') return data.moments.get(entry.id)?.photos[0];
  if (entry?.table === 'milestone') return data.milestones.get(entry.id)?.photos[0];
  return undefined;
}

/** The covers of a list of celebrations, once each, for one request of their links. */
export function coversOf(
  celebrations: Celebration[],
  data: Pick<Celebrations, 'milestones' | 'moments'>,
): MediaItem[] {
  const covers = new Map<string, MediaItem>();
  for (const celebration of celebrations) {
    const cover = coverOf(celebration, data);
    if (cover) covers.set(cover.id, cover);
  }
  return [...covers.values()];
}
