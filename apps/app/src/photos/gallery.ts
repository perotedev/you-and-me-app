import type { MilestoneKind } from 'shared';

import { supabase } from '@/lib/supabase';
import { type MediaItem } from '@/media';

/** Photos per gallery page. */
export const GALLERY_PAGE_SIZE = 60;

/** The moment or milestone a gallery photo belongs to. */
export type GalleryEntry =
  | { kind: 'moment'; id: string; title: string; happenedOn: string; endedOn: string | null }
  | {
      kind: 'milestone';
      id: string;
      title: string | null;
      milestoneKind: MilestoneKind;
      happenedOn: string;
    };

export interface GalleryPhoto extends MediaItem {
  /** The day the gallery is ordered and grouped by: its moment's or milestone's date. */
  sortOn: string;
  /** Order inside a day: when the photo was taken, else when it was added. */
  sortAt: string;
  entry: GalleryEntry;
}

/** Where the next page starts: after the last photo of the previous one. */
export interface GalleryCursor {
  sortOn: string;
  sortAt: string;
  id: string;
}

// The generated types mark every column of a function result as not null; these may be.
interface GalleryRow {
  id: string;
  moment_id: string | null;
  milestone_id: string | null;
  storage_key: string;
  thumb_key: string;
  storage_provider: string;
  available: boolean;
  width: number;
  height: number;
  taken_at: string | null;
  uploaded_by: string | null;
  created_at: string;
  sort_on: string;
  sort_at: string;
  entry_title: string | null;
  milestone_kind: MilestoneKind | null;
  entry_happened_on: string;
  entry_ended_on: string | null;
}

function toGalleryPhoto(row: GalleryRow): GalleryPhoto {
  const entry: GalleryEntry = row.milestone_id
    ? {
        kind: 'milestone',
        id: row.milestone_id,
        title: row.entry_title,
        milestoneKind: row.milestone_kind ?? 'custom',
        happenedOn: row.entry_happened_on,
      }
    : {
        kind: 'moment',
        id: row.moment_id ?? '',
        title: row.entry_title ?? '',
        happenedOn: row.entry_happened_on,
        endedOn: row.entry_ended_on,
      };
  return {
    id: row.id,
    momentId: row.moment_id,
    milestoneId: row.milestone_id,
    storageKey: row.storage_key,
    thumbKey: row.thumb_key,
    provider: row.storage_provider === 'gdrive' ? 'gdrive' : 'supabase',
    available: row.available,
    width: row.width,
    height: row.height,
    takenAt: row.taken_at,
    uploadedBy: row.uploaded_by,
    createdAt: row.created_at,
    sortOn: row.sort_on,
    sortAt: row.sort_at,
    entry,
  };
}

/**
 * One page of the couple's photos, newest first. Returns null on a network or database
 * error. Row-level security limits it to the member's own couple.
 */
export async function fetchGalleryPage(
  coupleId: string,
  after: GalleryCursor | null,
  pageSize = GALLERY_PAGE_SIZE,
): Promise<GalleryPhoto[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('gallery_page', {
    target_couple: coupleId,
    page_size: pageSize,
    ...(after ? { before_on: after.sortOn, before_at: after.sortAt, before_id: after.id } : {}),
  });
  if (error) return null;
  return (data as GalleryRow[]).map(toGalleryPhoto);
}
