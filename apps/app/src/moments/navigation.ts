import type { useRouter } from 'expo-router';

export const MOMENTS = '/moments';
export const NEW_MOMENT = '/moments/new';
export const MOMENT = '/moments/[id]';
export const EDIT_MOMENT = '/moments/[id]/edit';

/** Back to the moments list: pops the screen, or replaces it when opened directly (web reload). */
export function backToMoments(router: ReturnType<typeof useRouter>) {
  if (router.canGoBack()) router.back();
  else router.replace(MOMENTS);
}
