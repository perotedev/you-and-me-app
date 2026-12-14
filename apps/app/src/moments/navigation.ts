import type { useRouter } from 'expo-router';

import { STORY } from '@/story/navigation';

export const NEW_MOMENT = '/moments/new';
export const MOMENT = '/moments/[id]';
export const EDIT_MOMENT = '/moments/[id]/edit';

/** Back from a moment: pops the screen, or opens the Story tab when opened directly (web reload). */
export function backToMoments(router: ReturnType<typeof useRouter>) {
  if (router.canGoBack()) router.back();
  else router.replace(STORY);
}
