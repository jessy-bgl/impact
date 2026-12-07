import { PlannedReminder } from "@reminders/domain/entities/ReminderPlan";
import {
  NotificationPermission,
  NotificationsRepository,
} from "@reminders/domain/repositories/notifications.repository";

export class NotificationsStubRepository implements NotificationsRepository {
  permission: NotificationPermission = "granted";
  /** The permission the user gives when asked. */
  answer: NotificationPermission = "granted";
  requestCount = 0;
  scheduled: PlannedReminder[] = [];

  async getPermission(): Promise<NotificationPermission> {
    return this.permission;
  }

  async requestPermission(): Promise<NotificationPermission> {
    this.requestCount++;
    this.permission = this.answer;
    return this.permission;
  }

  async replaceScheduled(reminders: PlannedReminder[]): Promise<void> {
    this.scheduled = reminders;
  }
}
