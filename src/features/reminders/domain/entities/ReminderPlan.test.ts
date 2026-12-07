import {
  ACTION_PLANNING_INTERVALS,
  InProgressAction,
  MAX_PLANNED_REMINDERS,
  PLANNED_FOOTPRINT_REMINDERS,
  PlannedReminder,
  planReminders,
} from "@reminders/domain/entities/ReminderPlan";
import {
  defaultReminderSettings,
  ReminderSettings,
} from "@reminders/domain/entities/ReminderSettings";

const footprintOnly = (intervalMonths: number): ReminderSettings => ({
  ...defaultReminderSettings,
  footprint: { enabled: true, intervalMonths },
});

const actionsOnly = (intervalWeeks: number): ReminderSettings => ({
  ...defaultReminderSettings,
  actions: { enabled: true, intervalWeeks },
});

const action = (id: string, startedAt: string): InProgressAction => ({
  id,
  label: `label of ${id}`,
  startedAt,
});

const at = (
  year: number,
  month: number,
  day: number,
  { hour, minute } = defaultReminderSettings.time,
) => new Date(year, month - 1, day, hour, minute);

const datesOf = (reminders: PlannedReminder[]) =>
  reminders.map(({ date }) => date);

const actionIdsOf = (reminders: PlannedReminder[]) =>
  reminders.map((reminder) =>
    reminder.kind === "action" ? reminder.actionId : reminder.kind,
  );

const dayOf = (date: Date) => date.toDateString();

describe("planReminders", () => {
  describe("footprint reminder", () => {
    it("is planned every interval after the last footprint", () => {
      const plan = planReminders({
        settings: footprintOnly(3),
        lastFootprintDay: "2026-01-10",
        inProgressActions: [],
        now: at(2026, 1, 10),
      });

      expect(plan).toEqual([
        { kind: "footprint", date: at(2026, 4, 10), months: 3 },
        { kind: "footprint", date: at(2026, 7, 10), months: 6 },
      ]);
    });

    it("falls on the last day of shorter months", () => {
      const plan = planReminders({
        settings: footprintOnly(1),
        lastFootprintDay: "2026-01-31",
        inProgressActions: [],
        now: at(2026, 1, 31),
      });

      expect(datesOf(plan)).toEqual([at(2026, 2, 28), at(2026, 3, 31)]);
    });

    it("comes back while the footprint is not updated", () => {
      const plan = planReminders({
        settings: footprintOnly(3),
        lastFootprintDay: "2025-06-15",
        inProgressActions: [],
        now: at(2026, 1, 1),
      });

      expect(plan).toHaveLength(PLANNED_FOOTPRINT_REMINDERS);
      expect(plan[0]).toEqual({
        kind: "footprint",
        date: at(2026, 3, 15),
        months: 9,
      });
    });

    it("waits for a first footprint", () => {
      const plan = planReminders({
        settings: footprintOnly(3),
        lastFootprintDay: undefined,
        inProgressActions: [],
        now: at(2026, 1, 1),
      });

      expect(plan).toEqual([]);
    });

    it("is not planned when disabled", () => {
      const plan = planReminders({
        settings: defaultReminderSettings,
        lastFootprintDay: "2026-01-10",
        inProgressActions: [action("a", "2026-01-10")],
        now: at(2026, 1, 10),
      });

      expect(plan).toEqual([]);
    });

    it("is planned at the chosen time", () => {
      const time = { hour: 18, minute: 30 };

      const plan = planReminders({
        settings: { ...footprintOnly(1), time },
        lastFootprintDay: "2026-01-10",
        inProgressActions: [],
        now: at(2026, 1, 10),
      });

      expect(plan[0].date).toEqual(at(2026, 2, 10, time));
    });
  });

  describe("action reminders", () => {
    it("repeat every interval while the action is in progress", () => {
      const plan = planReminders({
        settings: actionsOnly(1),
        lastFootprintDay: undefined,
        inProgressActions: [action("a", "2026-03-01")],
        now: at(2026, 3, 1),
      });

      expect(plan).toHaveLength(ACTION_PLANNING_INTERVALS);
      expect(plan[0]).toEqual({
        kind: "action",
        date: at(2026, 3, 8),
        actionId: "a",
        actionLabel: "label of a",
        weeks: 1,
      });
      expect(datesOf(plan)).toEqual([
        at(2026, 3, 8),
        at(2026, 3, 15),
        at(2026, 3, 22),
      ]);
    });

    it("are spread over the following days when due the same day", () => {
      const plan = planReminders({
        settings: actionsOnly(2),
        lastFootprintDay: undefined,
        inProgressActions: [
          action("c", "2026-03-01"),
          action("a", "2026-03-01"),
          action("b", "2026-03-01"),
        ],
        now: at(2026, 3, 1),
      });

      expect(plan.slice(0, 3)).toMatchObject([
        { actionId: "a", date: at(2026, 3, 15) },
        { actionId: "b", date: at(2026, 3, 16) },
        { actionId: "c", date: at(2026, 3, 17) },
      ]);
    });

    it("leave the footprint reminder day alone", () => {
      const settings: ReminderSettings = {
        ...defaultReminderSettings,
        footprint: { enabled: true, intervalMonths: 2 },
        actions: { enabled: true, intervalWeeks: 2 },
      };

      const plan = planReminders({
        settings,
        lastFootprintDay: "2026-01-15",
        inProgressActions: [action("a", "2026-03-01")],
        now: at(2026, 3, 1),
      });

      expect(actionIdsOf(plan.slice(0, 2))).toEqual(["footprint", "a"]);
      expect(datesOf(plan.slice(0, 2))).toEqual([
        at(2026, 3, 15),
        at(2026, 3, 16),
      ]);
    });

    it("skip a reminder that would reach the next one of the same action", () => {
      const daysInAWeek = 7;
      const actions = Array.from({ length: daysInAWeek + 2 }, (_, index) =>
        action(`action ${index}`, "2026-03-01"),
      );

      const plan = planReminders({
        settings: actionsOnly(1),
        lastFootprintDay: undefined,
        inProgressActions: actions,
        now: at(2026, 3, 1),
      });

      const firstWeek = plan.filter(({ date }) => date < at(2026, 3, 15));
      expect(firstWeek).toHaveLength(daysInAWeek);
      const days = plan.map(({ date }) => dayOf(date));
      expect(new Set(days).size).toBe(days.length);
    });

    it("give the same remaining reminders whenever they are planned", () => {
      const plan = (now: Date) =>
        planReminders({
          settings: actionsOnly(2),
          lastFootprintDay: undefined,
          inProgressActions: [
            action("a", "2026-03-01"),
            action("b", "2026-03-01"),
            action("c", "2026-03-01"),
          ],
          now,
        });

      const later = at(2026, 3, 15, { hour: 12, minute: 0 });
      const plannedEarlier = plan(at(2026, 3, 1)).filter(
        ({ date }) => date > later,
      );

      expect(plan(later).slice(0, 2)).toEqual(plannedEarlier.slice(0, 2));
    });

    it("drop the reminders already past", () => {
      const plan = planReminders({
        settings: actionsOnly(1),
        lastFootprintDay: undefined,
        inProgressActions: [action("a", "2026-03-01")],
        now: at(2026, 3, 8, { hour: 11, minute: 0 }),
      });

      expect(plan[0].date).toEqual(at(2026, 3, 15));
    });
  });

  it("keeps the soonest reminders up to the limit", () => {
    const actions = Array.from({ length: MAX_PLANNED_REMINDERS + 10 }, (_, i) =>
      action(`action ${i}`, "2026-01-01"),
    );

    const plan = planReminders({
      settings: actionsOnly(52),
      lastFootprintDay: undefined,
      inProgressActions: actions,
      now: at(2026, 1, 1),
    });

    expect(plan).toHaveLength(MAX_PLANNED_REMINDERS);
    expect(plan[0].date).toEqual(at(2026, 12, 31));
  });
});
