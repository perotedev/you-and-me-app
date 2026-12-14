import { Redirect } from 'expo-router';

import { GALLERY, setGalleryView } from '@/photos';

/** The moments list now lives in the Gallery tab: old links open it on "Moments". */
export default function MomentsRedirect() {
  setGalleryView('moments');
  return <Redirect href={GALLERY} />;
}
