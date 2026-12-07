import * as Notifications from "expo-notifications";
import { t } from "i18next";
import { Platform } from "react-native";

import "@common/translations/i18n";
import { PlannedReminder } from "@reminders/domain/entities/ReminderPlan";
import {
  NotificationPermission,
  NotificationsRepository,
} from "@reminders/domain/repositories/notifications.repository";

const CHANNEL_ID = "reminders";

export class NotificationsExpoRepository implements NotificationsRepository {
  // Each replacement waits for the previous one: interleaved cancel and
  // schedule calls would leave duplicates.
  private replacing: Promise<void> = Promise.resolve();

  async getPermission(): Promise<NotificationPermission> {
    return (await Notifications.getPermissionsAsync()).status;
  }

  async requestPermission(): Promise<NotificationPermission> {
    // Android 13+ only shows the prompt once a channel exists.
    await this._createChannel();
    return (await Notifications.requestPermissionsAsync()).status;
  }

  replaceScheduled(reminders: PlannedReminder[]): Promise<void> {
    this.replacing = this.replacing
      .catch(() => undefined)
      .then(() => this._replaceScheduled(reminders));
    return this.replacing;
  }

  private async _replaceScheduled(reminders: PlannedReminder[]) {
    await this._createChannel();
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const reminder of reminders) {
      await Notifications.scheduleNotificationAsync({
        content: this._contentOf(reminder),
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: reminder.date,
          channelId: CHANNEL_ID,
        },
      });
    }
  }

  private async _createChannel() {
    if (Platform.OS !== "android") return;
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: t("reminders:channel"),
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  private _contentOf(
    reminder: PlannedReminder,
  ): Notifications.NotificationContentInput {
    if (reminder.kind === "footprint")
      return {
        title: t("reminders:notifications.footprint.title"),
        body: t("reminders:notifications.footprint.body", {
          count: reminder.months,
        }),
        data: { kind: reminder.kind },
      };
    return {
      title: t("reminders:notifications.action.title"),
      body: t("reminders:notifications.action.body", {
        label: reminder.actionLabel,
        count: reminder.weeks,
      }),
      data: { kind: reminder.kind, actionId: reminder.actionId },
    };
  }
}
