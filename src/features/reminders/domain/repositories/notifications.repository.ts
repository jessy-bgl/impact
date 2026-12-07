import { PlannedReminder } from "@reminders/domain/entities/ReminderPlan";

export type NotificationPermission = "granted" | "denied" | "undetermined";

export interface NotificationsRepository {
  getPermission(): Promise<NotificationPermission>;
  requestPermission(): Promise<NotificationPermission>;
  /** Cancels every scheduled reminder, then schedules these ones. */
  replaceScheduled(reminders: PlannedReminder[]): Promise<void>;
}
