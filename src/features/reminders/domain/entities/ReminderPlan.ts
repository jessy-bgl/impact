import { parseDayKey } from "@carbonFootprint/domain/entities/history/FootprintSnapshot";
import {
  ReminderSettings,
  ReminderTime,
} from "@reminders/domain/entities/ReminderSettings";

export type PlannedReminder =
  | { kind: "footprint"; date: Date; months: number }
  | {
      kind: "action";
      date: Date;
      actionId: string;
      actionLabel: string;
      weeks: number;
    };

export type InProgressAction = { id: string; label: string; startedAt: string };

/** iOS keeps the 64 soonest local notifications of an app. */
export const MAX_PLANNED_REMINDERS = 60;

export const PLANNED_FOOTPRINT_REMINDERS = 2;

/** How far ahead action reminders are planned, in intervals. */
export const ACTION_PLANNING_INTERVALS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Deterministic: the same settings and data give the same plan, whenever it
 * is computed. At most one action reminder per day, and none on a footprint
 * reminder day.
 */
export const planReminders = ({
  settings,
  lastFootprintDay,
  inProgressActions,
  now,
}: {
  settings: ReminderSettings;
  lastFootprintDay: string | undefined;
  inProgressActions: InProgressAction[];
  now: Date;
}): PlannedReminder[] => {
  const footprintReminders =
    settings.footprint.enabled && lastFootprintDay !== undefined
      ? _planFootprintReminders(settings, lastFootprintDay, now)
      : [];

  const actionReminders = settings.actions.enabled
    ? _planActionReminders(
        settings,
        inProgressActions,
        now,
        new Set(footprintReminders.map(({ date }) => _dayNumber(date))),
      )
    : [];

  return [...footprintReminders, ...actionReminders]
    .filter(({ date }) => date > now)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, MAX_PLANNED_REMINDERS);
};

// Past occurrences are kept: they occupy their day for the action reminders.
const _planFootprintReminders = (
  settings: ReminderSettings,
  lastFootprintDay: string,
  now: Date,
): PlannedReminder[] => {
  const lastFootprint = parseDayKey(lastFootprintDay);
  const reminders: PlannedReminder[] = [];
  let upcoming = 0;
  for (let k = 1; upcoming < PLANNED_FOOTPRINT_REMINDERS; k++) {
    const months = k * settings.footprint.intervalMonths;
    const date = _at(_addMonths(lastFootprint, months), settings.time);
    reminders.push({ kind: "footprint", date, months });
    if (date > now) upcoming++;
  }
  return reminders;
};

const _addMonths = (day: Date, months: number): Date => {
  const target = new Date(day.getFullYear(), day.getMonth() + months, 1);
  const daysInMonth = new Date(
    target.getFullYear(),
    target.getMonth() + 1,
    0,
  ).getDate();
  target.setDate(Math.min(day.getDate(), daysInMonth));
  return target;
};

// An occurrence pushed back to the next one of the same action is dropped:
// the queue stays bounded when actions outnumber the days of an interval.
const _planActionReminders = (
  settings: ReminderSettings,
  inProgressActions: InProgressAction[],
  now: Date,
  takenDays: Set<number>,
): PlannedReminder[] => {
  const interval = settings.actions.intervalWeeks * 7;
  const lastDay = _dayNumber(now) + ACTION_PLANNING_INTERVALS * interval;

  const occurrences = inProgressActions
    .flatMap((action) => {
      const start = _dayNumber(parseDayKey(action.startedAt));
      const dueDays: {
        action: InProgressAction;
        due: number;
        weeks: number;
      }[] = [];
      for (let due = start + interval; due <= lastDay; due += interval)
        dueDays.push({ action, due, weeks: (due - start) / 7 });
      return dueDays;
    })
    .sort(
      (a, b) =>
        a.due - b.due ||
        a.action.startedAt.localeCompare(b.action.startedAt) ||
        a.action.id.localeCompare(b.action.id),
    );

  const reminders: PlannedReminder[] = [];
  for (const { action, due, weeks } of occurrences) {
    let day = due;
    while (takenDays.has(day)) day++;
    if (day >= due + interval) continue;
    takenDays.add(day);
    reminders.push({
      kind: "action",
      date: _at(_fromDayNumber(day), settings.time),
      actionId: action.id,
      actionLabel: action.label,
      weeks,
    });
  }
  return reminders;
};

// Calendar days, immune to daylight saving changes.
const _dayNumber = (date: Date): number =>
  Math.round(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS,
  );

const _fromDayNumber = (dayNumber: number): Date => {
  const utc = new Date(dayNumber * DAY_MS);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
};

const _at = (day: Date, { hour, minute }: ReminderTime): Date =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);
