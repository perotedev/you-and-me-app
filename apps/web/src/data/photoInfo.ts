import type { TFunction } from 'i18next';
import { chapterFor, chapterKindKey, formatDate, milestoneKindKey, photoDay } from 'shared';

import { dateFromIso } from '@/lib/dates';

import type { CoupleData, Photo } from './story';

const LONG = 'long';

/** Where a photo belongs, as the app's photo info shows it. */
export interface PhotoInfo {
  /** The moment's title or the milestone's name. */
  title: string;
  /** The entry's date, or its period. */
  when: string;
  description: string | null;
  /** "Chapter: …" or "Before the first chapter". */
  chapter: string;
  /** "Taken on …" when the photo has a date. */
  takenOn: string | null;
}

/** What the screens show about a moment or milestone; null when it is not in the data. */
export interface EntryInfo {
  title: string;
  when: string;
  description: string | null;
  chapter: string;
}

export function entryInfo(
  entry: Photo['entry'],
  data: CoupleData,
  t: TFunction,
  locale: string,
): EntryInfo | null {
  const date = (iso: string) => formatDate(dateFromIso(iso), LONG, locale);
  let base: { title: string; when: string; day: string; description: string | null } | null = null;
  if (entry.kind === 'moment') {
    const moment = data.moments.find((item) => item.id === entry.id);
    if (moment) {
      base = {
        title: moment.title,
        when:
          moment.endedOn && moment.endedOn !== moment.happenedOn
            ? t('moments.range', { from: date(moment.happenedOn), to: date(moment.endedOn) })
            : date(moment.happenedOn),
        day: moment.happenedOn,
        description: moment.description,
      };
    }
  } else {
    const milestone = data.milestones.find((item) => item.id === entry.id);
    if (milestone) {
      base = {
        title: milestone.title ?? t(milestoneKindKey(milestone.kind)),
        when: date(milestone.happenedOn),
        day: milestone.happenedOn,
        description: milestone.note,
      };
    }
  }
  if (!base) return null;
  const chapter = chapterFor(data.chapters, base.day);
  return {
    title: base.title,
    when: base.when,
    description: base.description,
    chapter: chapter
      ? t('story.inChapter', { name: chapter.title ?? t(chapterKindKey(chapter.kind)) })
      : t('story.before'),
  };
}

/** The info line for a photo, or null when its entry is not in the loaded data. */
export function photoInfo(
  photo: Photo,
  data: CoupleData,
  t: TFunction,
  locale: string,
): PhotoInfo | null {
  const info = entryInfo(photo.entry, data, t, locale);
  if (!info) return null;
  const taken = photoDay(photo.takenAt);
  return {
    ...info,
    takenOn: taken
      ? t('gallery.takenOn', { date: formatDate(dateFromIso(taken), LONG, locale) })
      : null,
  };
}
