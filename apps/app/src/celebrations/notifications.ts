import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
// Re-exported by the package index through `export *`, which import/namespace cannot follow.
import { AndroidImportance } from 'expo-notifications/build/NotificationChannelManager.types';
import type { TFunction } from 'i18next';
import { Platform } from 'react-native';
import { addDays, type CelebrationInput, celebrationsOn, localToday } from 'shared';

import { dateFromIso } from '@/components/dates';

import { CELEBRATIONS } from './navigation';
import { celebrationText } from './text';

/**
 * Celebration notifications scheduled on the device: no push server. The choice is kept per
 * device, because it depends on that device's permission. Not available on web.
 */
export const NOTIFICATIONS_SUPPORTED = Platform.OS !== 'web';

const SETTING_KEY = 'celebrations.notifications';
const CHANNEL_ID = 'celebrations';
const KIND = 'celebration';
/** Far below the iOS limit of 64 pending notifications. */
const SCHEDULE_DAYS = 30;
const NOTIFY_HOUR = 9;

export type NotificationsResult = 'on' | 'off' | 'denied';

/** Notified when the device choice changes, so the schedule is refreshed. */
const listeners = new Set<() => void>();

export function onNotificationSettingChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function readNotificationsOn(): Promise<boolean> {
  if (!NOTIFICATIONS_SUPPORTED) return false;
  try {
    return (await AsyncStorage.getItem(SETTING_KEY)) === 'on';
  } catch {
    return false;
  }
}

/** Turns the notifications on (asking the permission) or off. */
export async function setNotificationsOn(on: boolean): Promise<NotificationsResult> {
  if (!NOTIFICATIONS_SUPPORTED) return 'off';
  let result: NotificationsResult = 'off';
  if (on) {
    const current = await Notifications.getPermissionsAsync();
    const granted = current.granted || (await Notifications.requestPermissionsAsync()).granted;
    result = granted ? 'on' : 'denied';
  }
  await AsyncStorage.setItem(SETTING_KEY, result === 'on' ? 'on' : 'off');
  for (const listener of listeners) listener();
  return result;
}

let handlerSet = false;

/** Shows a celebration notification even when the app is open. */
function setHandler() {
  if (handlerSet) return;
  handlerSet = true;
  Notifications.setNotificationHandler({
    handleNotification: () =>
      Promise.resolve({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
  });
}

async function cancelScheduled() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((request) => request.content.data?.kind === KIND)
      .map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier)),
  );
}

/**
 * Replaces the scheduled celebration notifications: one at 9:00 local time on each day with
 * celebrations in the next 30 days. With the setting off or no permission, it only cancels.
 */
export async function scheduleCelebrationNotifications(
  input: CelebrationInput,
  t: TFunction,
  numberLocale: string,
  now: Date = new Date(),
): Promise<void> {
  if (!NOTIFICATIONS_SUPPORTED) return;
  setHandler();
  await cancelScheduled();
  if (!(await readNotificationsOn())) return;
  if (!(await Notifications.getPermissionsAsync()).granted) return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: t('celebrations.notification.channel'),
      importance: AndroidImportance.DEFAULT,
    });
  }

  const today = localToday(now);
  for (let day = 0; day < SCHEDULE_DAYS; day++) {
    const date = addDays(today, day);
    const fireAt = dateFromIso(date);
    fireAt.setHours(NOTIFY_HOUR, 0, 0, 0);
    if (fireAt <= now) continue;
    const items = celebrationsOn(date, input);
    const [first, ...rest] = items;
    if (!first) continue;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: celebrationText(first, t, numberLocale),
        body:
          rest.length === 0
            ? ''
            : rest.length <= 2
              ? rest.map((item) => celebrationText(item, t, numberLocale)).join('\n')
              : t('celebrations.notification.more', { count: rest.length }),
        data: { kind: KIND, url: CELEBRATIONS },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fireAt,
        channelId: CHANNEL_ID,
      },
    });
  }
}
