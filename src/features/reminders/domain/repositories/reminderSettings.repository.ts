import { ReminderSettings } from "@reminders/domain/entities/ReminderSettings";

export interface ReminderSettingsRepository {
  getSettings(): ReminderSettings;
  saveSettings(settings: ReminderSettings): void;
}
