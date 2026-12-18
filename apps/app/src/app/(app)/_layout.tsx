import { useCelebrationNotificationOpen } from '@/celebrations';
import { ThemedStack } from '@/components/ThemedStack';

/** The tabs, with the screens opened from them (a moment, a form) shown over the tab bar. */
export default function GroupLayout() {
  useCelebrationNotificationOpen();
  return <ThemedStack />;
}
