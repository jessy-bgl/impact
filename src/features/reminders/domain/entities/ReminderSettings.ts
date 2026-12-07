export type ReminderTime = { hour: number; minute: number };

export type ReminderSettings = {
  footprint: { enabled: boolean; intervalMonths: number };
  actions: { enabled: boolean; intervalWeeks: number };
  time: ReminderTime;
};

export const FOOTPRINT_INTERVALS_IN_MONTHS = [1, 2, 3, 6, 12];

export const ACTION_INTERVALS_IN_WEEKS = [1, 2, 4, 8, 12, 26, 52];

export const defaultReminderSettings: ReminderSettings = {
  footprint: { enabled: false, intervalMonths: 3 },
  actions: { enabled: false, intervalWeeks: 4 },
  time: { hour: 10, minute: 0 },
};

/** Whether `next` turns on a reminder that `previous` had off. */
export const enablesAReminder = (
  previous: ReminderSettings,
  next: ReminderSettings,
): boolean =>
  (next.footprint.enabled && !previous.footprint.enabled) ||
  (next.actions.enabled && !previous.actions.enabled);
