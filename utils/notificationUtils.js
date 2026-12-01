import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Show notifications even while app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Request local notification permissions (compatible with Expo Go & SDK 58).
 * Returns true if permission is granted.
 */
export async function requestNotificationPermission() {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('planner-reminders', {
        name: 'Planner Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    if (existingStatus === 'granted') {
      return true;
    }

    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.warn('[Notifications] Permission request failed:', error);
    return false;
  }
}

/**
 * Parse YYYY-MM-DD and HH:MM into a local Date object.
 */
export function buildLocalEventDate(dateStr, timeStr) {
  if (!dateStr || !timeStr) return null;
  const dateParts = dateStr.split('-').map(Number);
  const timeParts = timeStr.split(':').map(Number);
  if (
    dateParts.length !== 3 ||
    timeParts.length < 2 ||
    dateParts.some(Number.isNaN) ||
    timeParts.some(Number.isNaN)
  ) {
    return null;
  }
  const [year, month, day] = dateParts;
  const [hours, minutes] = timeParts;
  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

/**
 * Schedule a local reminder notification for an event.
 * Returns the scheduled notificationId or null if the time is in the past or permission is denied.
 */
export async function scheduleEventReminder({ title, description, date, time }) {
  try {
    const hasPermission = await requestNotificationPermission();
    if (!hasPermission) {
      return null;
    }

    const targetDate = buildLocalEventDate(date, time);
    if (!targetDate || targetDate.getTime() <= Date.now()) {
      return null;
    }

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: title || 'Planner Reminder',
        body: description ? description : `Scheduled for ${time}`,
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: targetDate,
        channelId: Platform.OS === 'android' ? 'planner-reminders' : undefined,
      },
    });

    return notificationId;
  } catch (error) {
    console.warn('[Notifications] Failed to schedule reminder:', error);
    return null;
  }
}

/**
 * Cancel a previously scheduled local notification safely.
 */
export async function cancelEventReminder(notificationId) {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.warn('[Notifications] Failed to cancel reminder:', error);
  }
}
