import { momentErrorKey, type AppLocale, type MomentErrorKey, type MomentValues } from 'shared';

import { supabase } from '@/lib/supabase';
import { StorageError, supabaseStorage, type MediaItem } from '@/media';

export interface Moment {
  id: string;
  title: string;
  happenedOn: string;
  endedOn: string | null;
  place: string | null;
  description: string | null;
  language: AppLocale;
  createdAt: string;
  /** Ready photos, oldest first. */
  photos: MediaItem[];
}

const MEDIA_COLUMNS =
  'id, moment_id, storage_key, thumb_key, storage_provider, width, height, taken_at, uploaded_by, created_at, drive_connections ( status )';
const MOMENT_COLUMNS = `id, title, happened_on, ended_on, place, description, language, created_at, media (${MEDIA_COLUMNS})`;

interface MediaRow {
  id: string;
  moment_id: string;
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

interface MomentRow {
  id: string;
  title: string;
  happened_on: string;
  ended_on: string | null;
  place: string | null;
  description: string | null;
  language: string;
  created_at: string;
  media: MediaRow[];
}

function toMedia(row: MediaRow): MediaItem {
  return {
    id: row.id,
    momentId: row.moment_id,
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

function toMoment(row: MomentRow): Moment {
  return {
    id: row.id,
    title: row.title,
    happenedOn: row.happened_on,
    endedOn: row.ended_on,
    place: row.place,
    description: row.description,
    language: row.language as AppLocale,
    createdAt: row.created_at,
    photos: row.media.map(toMedia).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  };
}

/** The couple's moments, newest first; undefined when they could not be loaded. */
export async function fetchMoments(coupleId: string): Promise<Moment[] | undefined> {
  if (!supabase) return undefined;
  const { data, error } = await supabase
    .from('moments')
    .select(MOMENT_COLUMNS)
    .eq('couple_id', coupleId)
    .order('happened_on', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) return undefined;
  return (data as unknown as MomentRow[]).map(toMoment);
}

/** One moment; null when it does not exist (or is not visible), undefined on a network error. */
export async function fetchMoment(id: string): Promise<Moment | null | undefined> {
  if (!supabase) return undefined;
  const { data, error } = await supabase
    .from('moments')
    .select(MOMENT_COLUMNS)
    .eq('id', id)
    .maybeSingle();
  if (error) return undefined;
  return data ? toMoment(data as unknown as MomentRow) : null;
}

/** Bytes the couple uses in Supabase Storage; undefined when it could not be read. */
export async function fetchUsage(coupleId: string): Promise<number | undefined> {
  if (!supabase) return undefined;
  const { data, error } = await supabase.rpc('media_usage', { target: coupleId });
  return error ? undefined : Number(data);
}

/** Creates a moment; returns its id, or the error key to show. */
export async function createMoment(
  coupleId: string,
  values: MomentValues,
): Promise<{ id: string } | { error: MomentErrorKey }> {
  if (!supabase) return { error: 'moments.errors.generic' };
  const { data, error } = await supabase
    .from('moments')
    .insert({
      couple_id: coupleId,
      title: values.title,
      happened_on: values.happenedOn,
      ended_on: values.endedOn,
      place: values.place,
      description: values.description,
      language: values.language,
    })
    .select('id')
    .single();
  if (error) return { error: momentErrorKey(error) };
  return { id: data.id };
}

/**
 * Saves a moment's editable fields. Returns null when saved, or the error key to show;
 * a moment that is gone (or not the caller's) changes no row and reads as not found.
 */
export async function updateMoment(
  id: string,
  values: MomentValues,
): Promise<MomentErrorKey | 'moments.notFound' | null> {
  if (!supabase) return 'moments.errors.generic';
  const { data, error } = await supabase
    .from('moments')
    .update({
      title: values.title,
      happened_on: values.happenedOn,
      ended_on: values.endedOn,
      place: values.place,
      description: values.description,
      language: values.language,
    })
    .eq('id', id)
    .select('id')
    .maybeSingle();
  if (error) return momentErrorKey(error);
  return data ? null : 'moments.notFound';
}

/** Deletes a moment: its files first, then the moment (its rows go with it). */
export async function deleteMoment(moment: Moment): Promise<boolean> {
  if (!supabase) return false;
  try {
    await supabaseStorage.remove(moment.photos);
  } catch (error) {
    if (error instanceof StorageError) return false;
    throw error;
  }
  const { error } = await supabase.from('moments').delete().eq('id', moment.id);
  return !error;
}
