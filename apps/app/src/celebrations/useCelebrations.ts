import { useMemo } from 'react';
import {
  addDays,
  type Celebration,
  type CelebrationInput,
  celebrationsOn,
  localToday,
  twelveMonthsFrom,
  upcomingCelebrations,
} from 'shared';

import { useAuth } from '@/auth';
import { useLocale } from '@/i18n';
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
    return {
      ready: status === 'ready',
      hasEntries: chapters.length + milestones.length + moments.length > 0,
      today,
      todays: celebrationsOn(today, input),
      upcoming: upcomingCelebrations(addDays(today, 1), twelveMonthsFrom(today), input),
      input,
      milestones: new Map(milestones.map((milestone) => [milestone.id, milestone])),
      moments: new Map(moments.map((moment) => [moment.id, moment])),
    };
  }, [status, chapters, milestones, moments, monthiversary, locale]);
}
