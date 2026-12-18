import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState } from 'react-native';

import { useLocale } from '@/i18n';

import { CELEBRATIONS } from './navigation';
import {
  NOTIFICATIONS_SUPPORTED,
  onNotificationSettingChange,
  scheduleCelebrationNotifications,
} from './notifications';
import type { Celebrations } from './useCelebrations';

/**
 * Keeps the device's celebration notifications in step with the couple's dates: refreshed
 * when the dates or settings change, when the device choice changes and when the app
 * becomes active again.
 */
export function useCelebrationNotifications(celebrations: Celebrations): void {
  const { t } = useTranslation();
  const { formattingLocale } = useLocale();
  const [version, setVersion] = useState(0);
  const { ready, input } = celebrations;

  useEffect(() => onNotificationSettingChange(() => setVersion((v) => v + 1)), []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') setVersion((v) => v + 1);
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!NOTIFICATIONS_SUPPORTED || !ready) return;
    // A failure leaves the previous schedule; it is retried on the next refresh.
    scheduleCelebrationNotifications(input, t, formattingLocale).catch(() => undefined);
  }, [ready, input, t, formattingLocale, version]);
}

/** Opens the Celebrations screen when a celebration notification is tapped. */
export function useCelebrationNotificationOpen(): void {
  const router = useRouter();

  useEffect(() => {
    if (!NOTIFICATIONS_SUPPORTED) return;
    function open(response: Notifications.NotificationResponse | null) {
      if (response?.notification.request.content.data?.url !== CELEBRATIONS) return;
      Notifications.clearLastNotificationResponse();
      router.push(CELEBRATIONS);
    }
    // Tapped while the app was closed, then while it runs.
    open(Notifications.getLastNotificationResponse());
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, [router]);
}
