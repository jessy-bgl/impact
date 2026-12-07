import { useAppStore } from "@common/store/useStore";
import { ReminderSettings } from "@reminders/domain/entities/ReminderSettings";
import { ReminderSettingsRepository } from "@reminders/domain/repositories/reminderSettings.repository";

export class ReminderSettingsStoreRepository implements ReminderSettingsRepository {
  constructor(private store: typeof useAppStore) {}

  getSettings(): ReminderSettings {
    return this.store.getState().reminders;
  }

  saveSettings(reminders: ReminderSettings): void {
    this.store.setState((state) => ({ ...state, reminders }));
  }
}
