import {
  defaultReminderSettings,
  ReminderSettings,
} from "@reminders/domain/entities/ReminderSettings";
import { ReminderSettingsRepository } from "@reminders/domain/repositories/reminderSettings.repository";

export class ReminderSettingsStubRepository implements ReminderSettingsRepository {
  settings: ReminderSettings = defaultReminderSettings;

  getSettings(): ReminderSettings {
    return this.settings;
  }

  saveSettings(settings: ReminderSettings): void {
    this.settings = settings;
  }
}
