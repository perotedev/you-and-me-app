import { useMemo } from 'react';
import {
  addDays,
  type Celebration,
  type CelebrationInput,
  celebratedDate,
  celebrationsOn,
  type DatedPhoto,
  nearestPhoto,
  localToday,
  twelveMonthsFrom,
  upcomingCelebrations,
} from 'shared';

import { useAuth } from '@/auth';
import { useLocale } from '@/i18n';
import type { MediaItem } from '@/media';
import type { Moment } from '@/moments/data';
import type { Chapter, Milestone } from '@/story';

import { deviceCountry } from './device';

/** How many upcoming dates the Home card lists. */
export const UPCOMING_COUNT = 3;

interface StoryData {
  status: 'loading' | 'ready' | 'error';
  chapters: Chapter[];
  milestones: Milestone[];
  moments: Moment[];
}

export interface Celebrations {
  /** False until the couple's entries are loaded. */
  ready: boolean;
  /** True when the couple has at least one chapter, milestone or moment. */
  hasEntries: boolean;
  today: string;
  /** Today's celebrations, with on this day. */
  todays: Celebration[];
  /** From tomorrow through the next twelve months, without on this day. */
  upcoming: Celebration[];
  /** The input the shared module uses, for the notifications. */
  input: CelebrationInput;
  milestones: Map<string, Milestone>;
  moments: Map<string, Moment>;
  /** A photo from the remembered day for each date without its own moment or milestone. */
  dayPhotos: Map<string, MediaItem>;
}

/**
 * For each date without its own moment or milestone, a photo from the day it remembers, or
 * the nearest one within a couple of weeks. Each photo is dated by its moment or milestone.
 */
function dayPhotosFor(
  celebrations: Celebration[],
  input: CelebrationInput,
  entries: { moments: Moment[]; milestones: Milestone[] },
  today: string,
): Map<string, MediaItem> {
  const byId = new Map<string, MediaItem>();
  const dated: DatedPhoto[] = [];
  for (const moment of entries.moments) {
    for (const photo of moment.photos) {
      byId.set(photo.id, photo);
      dated.push({
        id: photo.id,
        from: moment.happenedOn,
        to: moment.endedOn ?? moment.happenedOn,
      });
    }
  }
  for (const milestone of entries.milestones) {
    for (const photo of milestone.photos) {
      byId.set(photo.id, photo);
      dated.push({ id: photo.id, from: milestone.happenedOn, to: milestone.happenedOn });
    }
  }
  const result = new Map<string, MediaItem>();
  for (const celebration of celebrations) {
    const target = celebratedDate(celebration, input);
    const id = target ? nearestPhoto(target, dated, celebration.key, today) : null;
    const photo = id ? byId.get(id) : undefined;
    if (photo) result.set(celebration.key, photo);
  }
  return result;
}

/**
 * The signed-in member's celebrations, from the couple's entries (as `useStory` loads them),
 * their mesversário setting, the device country and the app language.
 */
export function useCelebrations(story: StoryData): Celebrations {
  const { profile } = useAuth();
  const { locale } = useLocale();
  const monthiversary = profile?.celebrate_monthiversary ?? true;
  const { status, chapters, milestones, moments } = story;

  return useMemo(() => {
    const today = localToday();
    const input: CelebrationInput = {
      chapters,
      milestones,
      moments,
      monthiversary,
      country: deviceCountry(),
      locale,
    };
    const todays = celebrationsOn(today, input);
    const upcoming = upcomingCelebrations(addDays(today, 1), twelveMonthsFrom(today), input);
    return {
      ready: status === 'ready',
      hasEntries: chapters.length + milestones.length + moments.length > 0,
      today,
      todays,
      upcoming,
      input,
      milestones: new Map(milestones.map((milestone) => [milestone.id, milestone])),
      moments: new Map(moments.map((moment) => [moment.id, moment])),
      dayPhotos: dayPhotosFor([...todays, ...upcoming], input, { moments, milestones }, today),
    };
  }, [status, chapters, milestones, moments, monthiversary, locale]);
}
