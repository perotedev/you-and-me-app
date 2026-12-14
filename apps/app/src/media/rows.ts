import type { MediaItem } from './storage';

/** Columns of a photo, for embedding in a moment or milestone select. */
export const MEDIA_COLUMNS =
  'id, moment_id, milestone_id, storage_key, thumb_key, storage_provider, width, height, taken_at, uploaded_by, created_at, drive_connections ( status )';

/** A `media` row as selected with MEDIA_COLUMNS. */
export interface MediaRow {
  id: string;
  moment_id: string | null;
  milestone_id: string | null;
  storage_key: string;
  thumb_key: string;
  storage_provider: string;
  drive_connections: { status: string } | null;
  width: number;
  height: number;
  taken_at: string | null;
  uploaded_by: string | null;
  created_at: string;
}

export function toMediaItem(row: MediaRow): MediaItem {
  return {
    id: row.id,
    momentId: row.moment_id,
    milestoneId: row.milestone_id,
    storageKey: row.storage_key,
    thumbKey: row.thumb_key,
    provider: row.storage_provider === 'gdrive' ? 'gdrive' : 'supabase',
    available: row.storage_provider !== 'gdrive' || row.drive_connections?.status === 'connected',
    width: row.width,
    height: row.height,
    takenAt: row.taken_at,
    uploadedBy: row.uploaded_by,
    createdAt: row.created_at,
  };
}

/** An entry's photos, oldest first. */
export function toMediaItems(rows: readonly MediaRow[]): MediaItem[] {
  return rows.map(toMediaItem).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
