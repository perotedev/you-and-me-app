import type { AppLocale, ChapterKind, MilestoneKind } from 'shared';

import { supabase } from '@/lib/supabase';

const MEDIA = 'id, thumb_key, storage_key, storage_provider, taken_at, created_at';

export interface Photo {
  id: string;
  thumbKey: string;
  storageKey: string;
  /** Where the full photo is kept; thumbnails are always in Supabase Storage. */
  provider: 'supabase' | 'gdrive';
  /** When the photo was taken, from its metadata; null when unknown. */
  takenAt: string | null;
  /** The moment or milestone it belongs to. */
  entry: { kind: 'moment' | 'milestone'; id: string };
}

export interface Chapter {
  id: string;
  kind: ChapterKind;
  title: string | null;
  startedOn: string;
  createdAt: string;
}

export interface Milestone {
  id: string;
  kind: MilestoneKind;
  title: string | null;
  happenedOn: string;
  note: string | null;
  createdAt: string;
  photos: Photo[];
}

export interface Moment {
  id: string;
  title: string;
  happenedOn: string;
  endedOn: string | null;
  place: string | null;
  description: string | null;
  language: AppLocale;
  createdAt: string;
  photos: Photo[];
}

export interface CoupleData {
  chapters: Chapter[];
  milestones: Milestone[];
  moments: Moment[];
}

interface MediaRow {
  id: string;
  thumb_key: string;
  storage_key: string;
  storage_provider: string;
  taken_at: string | null;
  created_at: string;
}

function photos(rows: MediaRow[], entry: Photo['entry']): Photo[] {
  return [...rows]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((row) => ({
      id: row.id,
      thumbKey: row.thumb_key,
      storageKey: row.storage_key,
      provider: row.storage_provider === 'gdrive' ? ('gdrive' as const) : ('supabase' as const),
      takenAt: row.taken_at,
      entry,
    }));
}

/** The couple's chapters, milestones and moments with their photos; throws on failure. */
export async function fetchCoupleData(coupleId: string): Promise<CoupleData> {
  if (!supabase) throw new Error('not configured');
  const [chapters, milestones, moments] = await Promise.all([
    supabase
      .from('chapters')
      .select('id, kind, title, started_on, created_at')
      .eq('couple_id', coupleId),
    supabase
      .from('milestones')
      .select(`id, kind, title, happened_on, note, created_at, media (${MEDIA})`)
      .eq('couple_id', coupleId),
    supabase
      .from('moments')
      .select(
        `id, title, happened_on, ended_on, place, description, language, created_at, media (${MEDIA})`,
      )
      .eq('couple_id', coupleId),
  ]);
  if (chapters.error || milestones.error || moments.error) throw new Error('load failed');
  return {
    chapters: chapters.data.map((row) => ({
      id: row.id,
      kind: row.kind as ChapterKind,
      title: row.title,
      startedOn: row.started_on,
      createdAt: row.created_at,
    })),
    milestones: milestones.data.map((row) => ({
      id: row.id,
      kind: row.kind as MilestoneKind,
      title: row.title,
      happenedOn: row.happened_on,
      note: row.note,
      createdAt: row.created_at,
      photos: photos(row.media as MediaRow[], { kind: 'milestone', id: row.id }),
    })),
    moments: moments.data.map((row) => ({
      id: row.id,
      title: row.title,
      happenedOn: row.happened_on,
      endedOn: row.ended_on,
      place: row.place,
      description: row.description,
      // The database only accepts the supported locales (check constraint).
      language: row.language as AppLocale,
      createdAt: row.created_at,
      photos: photos(row.media as MediaRow[], { kind: 'moment', id: row.id }),
    })),
  };
}
