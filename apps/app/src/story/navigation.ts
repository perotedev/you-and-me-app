import type { useRouter } from 'expo-router';

export const STORY = '/story';
export const CHAPTER_FORM = '/story/chapter';
export const MILESTONE_FORM = '/story/milestone';

/** Back to the story: pops the form, or replaces it when opened directly (web reload). */
export function backToStory(router: ReturnType<typeof useRouter>) {
  if (router.canGoBack()) router.back();
  else router.replace(STORY);
}

export const MILESTONE = '/milestones/[id]';

/**
 * To the Story tab, closing every screen above it: after deleting a milestone, whose own
 * screen may be under the form.
 */
export function closeToStory(router: ReturnType<typeof useRouter>) {
  if (router.canDismiss()) router.dismissTo(STORY);
  else router.replace(STORY);
}
