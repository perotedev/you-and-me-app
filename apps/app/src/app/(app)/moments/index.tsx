import { Redirect } from 'expo-router';

import { STORY } from '@/story';

/** Moments are listed in the Story tab: old links to the moments list open it. */
export default function MomentsRedirect() {
  return <Redirect href={STORY} />;
}
