import {
  momentErrorKey,
  storyErrorKey,
  type ChapterValues,
  type MilestoneValues,
  type MomentErrorKey,
  type MomentValues,
  type StoryErrorKey,
} from 'shared';

import { supabase } from '@/lib/supabase';

/**
 * The story's writes, the same calls as the Expo app (`apps/app/src/story/data.ts` and
 * `apps/app/src/moments/data.ts`). Errors come back as translation keys; server messages
 * are never shown.
 */

const STORY_GENERIC: StoryErrorKey = 'story.errors.generic';
const MOMENT_GENERIC: MomentErrorKey = 'moments.errors.generic';
type NotFound = 'moments.notFound';
const NOT_FOUND: NotFound = 'moments.notFound';

/** Deletes the photos' files (Supabase or Google Drive) through the server; false on failure. */
async function removePhotos(photoIds: readonly string[]): Promise<boolean> {
  if (!supabase) return false;
  if (photoIds.length === 0) return true;
  const { error } = await supabase.functions.invoke('media-remove', {
    body: { mediaIds: photoIds },
  });
  return !error;
}

/**
 * Deletes one photo (its files, then its row); false when it was not deleted. The function
 * skips photos the caller cannot see (another couple, a former partner) and answers with
 * what it removed, so an empty answer is a failure here.
 */
export async function deletePhoto(photoId: string): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase.functions.invoke<{ removed?: string[] }>('media-remove', {
    body: { mediaIds: [photoId] },
  });
  return !error && (data?.removed ?? []).includes(photoId);
}

/** Creates the chapter, or updates it when `id` is given. Returns an error key or null. */
export async function saveChapter(
  coupleId: string,
  values: ChapterValues,
  id?: string,
): Promise<StoryErrorKey | null> {
  if (!supabase) return STORY_GENERIC;
  const row = { kind: values.kind, title: values.title, started_on: values.startedOn };
  if (id) {
    const { data, error } = await supabase
      .from('chapters')
      .update(row)
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) return storyErrorKey(error);
    // No row: the chapter is gone, or the member left the couple.
    return data ? null : STORY_GENERIC;
  }
  const { error } = await supabase.from('chapters').insert({ ...row, couple_id: coupleId });
  return error ? storyErrorKey(error) : null;
}

export async function deleteChapter(id: string): Promise<StoryErrorKey | null> {
  if (!supabase) return STORY_GENERIC;
  const { error } = await supabase.from('chapters').delete().eq('id', id);
  return error ? storyErrorKey(error) : null;
}

/** Creates the milestone, or updates it when `id` is given. Returns an error key or null. */
export async function saveMilestone(
  coupleId: string,
  values: MilestoneValues,
  id?: string,
): Promise<StoryErrorKey | null> {
  if (!supabase) return STORY_GENERIC;
  const row = {
    kind: values.kind,
    title: values.title,
    happened_on: values.happenedOn,
    note: values.note,
  };
  if (id) {
    const { data, error } = await supabase
      .from('milestones')
      .update(row)
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) return storyErrorKey(error);
    return data ? null : STORY_GENERIC;
  }
  const { error } = await supabase.from('milestones').insert({ ...row, couple_id: coupleId });
  return error ? storyErrorKey(error) : null;
}

/** Creates a milestone; returns its id, or the error key to show (quick add). */
export async function createMilestone(
  coupleId: string,
  values: MilestoneValues,
): Promise<{ id: string } | { error: StoryErrorKey }> {
  if (!supabase) return { error: STORY_GENERIC };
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

/** Deletes the milestone and its photos: the files first, then the row (media rows cascade). */
export async function deleteMilestone(milestone: {
  id: string;
  photos: readonly { id: string }[];
}): Promise<StoryErrorKey | null> {
  if (!supabase) return STORY_GENERIC;
  if (!(await removePhotos(milestone.photos.map((photo) => photo.id)))) return STORY_GENERIC;
  const { error } = await supabase.from('milestones').delete().eq('id', milestone.id);
  return error ? storyErrorKey(error) : null;
}

/** Creates a moment; returns its id, or the error key to show. */
export async function createMoment(
  coupleId: string,
  values: MomentValues,
): Promise<{ id: string } | { error: MomentErrorKey }> {
  if (!supabase) return { error: MOMENT_GENERIC };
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
 * Saves a moment's fields. Returns null when saved, or the error key to show; a moment that
 * is gone (or not the member's) changes no row and reads as not found.
 */
export async function updateMoment(
  id: string,
  values: MomentValues,
): Promise<MomentErrorKey | NotFound | null> {
  if (!supabase) return MOMENT_GENERIC;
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
  return data ? null : NOT_FOUND;
}

/** Deletes a moment: its files first, then the moment (its photo rows go with it). */
export async function deleteMoment(moment: {
  id: string;
  photos: readonly { id: string }[];
}): Promise<MomentErrorKey | null> {
  if (!supabase) return MOMENT_GENERIC;
  if (!(await removePhotos(moment.photos.map((photo) => photo.id)))) return MOMENT_GENERIC;
  const { error } = await supabase.from('moments').delete().eq('id', moment.id);
  return error ? MOMENT_GENERIC : null;
}
