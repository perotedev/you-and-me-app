import { supabase } from '@/lib/supabase';

import type { Photo } from './story';

/** Photos per page, as in the app's gallery. */
export const GALLERY_PAGE_SIZE = 60;

export interface GalleryPhoto extends Photo {
  /** The day of its moment or milestone, which orders the gallery. */
  sortOn: string;
  sortAt: string;
}

// The generated types mark every column of a function result as not null; these may be.
interface GalleryRow {
  id: string;
  moment_id: string | null;
  milestone_id: string | null;
  taken_at: string | null;
  thumb_key: string;
  storage_key: string;
  storage_provider: string;
  sort_on: string;
  sort_at: string;
}

/**
 * One page of the couple's photos, newest first, after `after` when given. Throws on a
 * network or database error. Row-level security limits it to the member's own couple.
 */
export async function fetchGalleryPage(
  coupleId: string,
  after: GalleryPhoto | null,
): Promise<GalleryPhoto[]> {
  if (!supabase) throw new Error('not configured');
  const { data, error } = await supabase.rpc('gallery_page', {
    target_couple: coupleId,
    page_size: GALLERY_PAGE_SIZE,
    ...(after ? { before_on: after.sortOn, before_at: after.sortAt, before_id: after.id } : {}),
  });
  if (error) throw new Error('load failed');
  return (data as GalleryRow[]).map((row) => ({
    id: row.id,
    thumbKey: row.thumb_key,
    storageKey: row.storage_key,
    provider: row.storage_provider === 'gdrive' ? 'gdrive' : 'supabase',
    takenAt: row.taken_at,
    entry: row.milestone_id
      ? { kind: 'milestone', id: row.milestone_id }
      : { kind: 'moment', id: row.moment_id ?? '' },
    sortOn: row.sort_on,
    sortAt: row.sort_at,
  }));
}
