import { AnalyticsProperties } from "@consent/domain/entities/Analytics";
import {
  enablesAReminder,
  ReminderSettings,
} from "@reminders/domain/entities/ReminderSettings";
import { NotificationsRepository } from "@reminders/domain/repositories/notifications.repository";
import { ReminderSettingsRepository } from "@reminders/domain/repositories/reminderSettings.repository";

export type UpdateReminderSettingsResult = "updated" | "permissionDenied";

export const createUpdateReminderSettings = (
  reminderSettingsRepository: ReminderSettingsRepository,
  notificationsRepository: NotificationsRepository,
  captureAnalyticsEvent: (
    event: string,
    properties: AnalyticsProperties,
  ) => void,
) => {
  const updateReminderSettings = async (
    settings: ReminderSettings,
  ): Promise<UpdateReminderSettingsResult> => {
    const previous = reminderSettingsRepository.getSettings();
    if (enablesAReminder(previous, settings) && !(await _isPermitted()))
      return "permissionDenied";

    reminderSettingsRepository.saveSettings(settings);
    captureAnalyticsEvent("reminders_settings_changed", {
      footprint_enabled: settings.footprint.enabled,
      footprint_interval_months: settings.footprint.intervalMonths,
      actions_enabled: settings.actions.enabled,
      actions_interval_weeks: settings.actions.intervalWeeks,
      hour: settings.time.hour,
    });
    return "updated";
  };

  const _isPermitted = async () =>
    (await notificationsRepository.getPermission()) === "granted" ||
    (await notificationsRepository.requestPermission()) === "granted";

  const fetchNotificationPermission = () =>
    notificationsRepository.getPermission();

  return { updateReminderSettings, fetchNotificationPermission };
};
