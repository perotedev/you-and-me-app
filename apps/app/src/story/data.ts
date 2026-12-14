import {
  storyErrorKey,
  type ChapterKind,
  type ChapterValues,
  type MilestoneKind,
  type MilestoneValues,
  type StoryErrorKey,
} from 'shared';

import { supabase } from '@/lib/supabase';
import {
  MEDIA_COLUMNS,
  StorageError,
  supabaseStorage,
  toMediaItems,
  type MediaItem,
  type MediaRow,
} from '@/media';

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
  /** Ready photos, oldest first. */
  photos: MediaItem[];
}

interface MilestoneRow {
  id: string;
  kind: string;
  title: string | null;
  happened_on: string;
  note: string | null;
  created_at: string;
  media: MediaRow[];
}

/** Loads a couple's chapters and milestones; undefined when they could not be loaded. */
export async function fetchStory(
  coupleId: string,
): Promise<{ chapters: Chapter[]; milestones: Milestone[] } | undefined> {
  if (!supabase) return undefined;
  const [chapters, milestones] = await Promise.all([
    supabase
      .from('chapters')
      .select('id, kind, title, started_on, created_at')
      .eq('couple_id', coupleId),
    supabase
      .from('milestones')
      .select(`id, kind, title, happened_on, note, created_at, media (${MEDIA_COLUMNS})`)
      .eq('couple_id', coupleId),
  ]);
  if (chapters.error || milestones.error) return undefined;
  return {
    chapters: chapters.data.map((row) => ({
      id: row.id,
      // The database only accepts the listed kinds (check constraint).
      kind: row.kind as ChapterKind,
      title: row.title,
      startedOn: row.started_on,
      createdAt: row.created_at,
    })),
    milestones: (milestones.data as unknown as MilestoneRow[]).map((row) => ({
      id: row.id,
      kind: row.kind as MilestoneKind,
      title: row.title,
      happenedOn: row.happened_on,
      note: row.note,
      createdAt: row.created_at,
      photos: toMediaItems(row.media),
    })),
  };
}

const GENERIC: StoryErrorKey = 'story.errors.generic';

/** Creates the chapter, or updates it when `id` is given. Returns an error key or null. */
export async function saveChapter(
  coupleId: string,
  values: ChapterValues,
  id?: string,
): Promise<StoryErrorKey | null> {
  if (!supabase) return GENERIC;
  const row = { kind: values.kind, title: values.title, started_on: values.startedOn };
  const { error } = id
    ? await supabase.from('chapters').update(row).eq('id', id)
    : await supabase.from('chapters').insert({ ...row, couple_id: coupleId });
  return error ? storyErrorKey(error) : null;
}

export async function deleteChapter(id: string): Promise<StoryErrorKey | null> {
  if (!supabase) return GENERIC;
  const { error } = await supabase.from('chapters').delete().eq('id', id);
  return error ? storyErrorKey(error) : null;
}

export async function saveMilestone(
  coupleId: string,
  values: MilestoneValues,
  id?: string,
): Promise<StoryErrorKey | null> {
  if (!supabase) return GENERIC;
  const row = {
    kind: values.kind,
    title: values.title,
    happened_on: values.happenedOn,
    note: values.note,
  };
  const { error } = id
    ? await supabase.from('milestones').update(row).eq('id', id)
    : await supabase.from('milestones').insert({ ...row, couple_id: coupleId });
  return error ? storyErrorKey(error) : null;
}

/** Creates a milestone and returns its id, or an error key. */
export async function createMilestone(
  coupleId: string,
  values: MilestoneValues,
): Promise<{ id: string } | { error: StoryErrorKey }> {
  if (!supabase) return { error: GENERIC };
  const { data, error } = await supabase
    .from('milestones')
    .insert({
      couple_id: coupleId,
      kind: values.kind,
      title: values.title,
      happened_on: values.happenedOn,
      note: values.note,
    })
    .select('id')
    .single();
  if (error) return { error: storyErrorKey(error) };
  return { id: data.id };
}

/** Deletes the milestone and its photos: the files first, then the row (its media rows cascade). */
export async function deleteMilestone(milestone: Milestone): Promise<StoryErrorKey | null> {
  if (!supabase) return GENERIC;
  try {
    await supabaseStorage.remove(milestone.photos);
  } catch (error) {
    if (error instanceof StorageError) return GENERIC;
    throw error;
  }
  const { error } = await supabase.from('milestones').delete().eq('id', milestone.id);
  return error ? storyErrorKey(error) : null;
}
