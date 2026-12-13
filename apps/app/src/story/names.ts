import type { TFunction } from 'i18next';
import { chapterKindKey, milestoneKindKey } from 'shared';

import type { Chapter, Milestone } from './data';

/** The couple's own name, or the kind's name in the app language. */
export function chapterName(chapter: Pick<Chapter, 'kind' | 'title'>, t: TFunction): string {
  return chapter.title ?? t(chapterKindKey(chapter.kind));
}

export function milestoneName(milestone: Pick<Milestone, 'kind' | 'title'>, t: TFunction): string {
  return milestone.title ?? t(milestoneKindKey(milestone.kind));
}
