import { ActionsStubRepository } from "@carbonFootprint/data/repositories/actions.stub.repository";
import { FootprintsHistoryStubRepository } from "@carbonFootprint/data/repositories/footprintsHistory.stub.repository";
import { ActionStub } from "@carbonFootprint/domain/entities/action/Action.stub";
import { toDayKey } from "@carbonFootprint/domain/entities/history/FootprintSnapshot";
import { ClockStub } from "@common/data/clock.stub";
import { NotificationsStubRepository } from "@reminders/data/repositories/notifications.stub.repository";
import { ReminderSettingsStubRepository } from "@reminders/data/repositories/reminderSettings.stub.repository";
import { planReminders } from "@reminders/domain/entities/ReminderPlan";
import { defaultReminderSettings } from "@reminders/domain/entities/ReminderSettings";
import { createRescheduleReminders } from "@reminders/domain/usecases/rescheduleReminders";

describe("rescheduleReminders", () => {
  let clock: ClockStub;
  let settingsRepository: ReminderSettingsStubRepository;
  let actionsRepository: ActionsStubRepository;
  let historyRepository: FootprintsHistoryStubRepository;
  let notificationsRepository: NotificationsStubRepository;
  let rescheduleReminders: () => Promise<void>;

  beforeEach(() => {
    clock = new ClockStub();
    settingsRepository = new ReminderSettingsStubRepository();
    settingsRepository.settings = {
      ...defaultReminderSettings,
      footprint: { enabled: true, intervalMonths: 1 },
      actions: { enabled: true, intervalWeeks: 1 },
    };
    actionsRepository = new ActionsStubRepository();
    historyRepository = new FootprintsHistoryStubRepository();
    notificationsRepository = new NotificationsStubRepository();
    ({ rescheduleReminders } = createRescheduleReminders(
      clock,
      settingsRepository,
      actionsRepository,
      historyRepository,
      notificationsRepository,
    ));
  });

  const inProgress = (id: string, startedAt?: string) => {
    const action = new ActionStub(id);
    action.state = "inProgress";
    action.startedAt = startedAt;
    return action;
  };

  it("schedules the plan of the in-progress actions and last footprint", async () => {
    historyRepository.history = [
      { date: "2026-01-01", total: 9000, imported: true },
      { date: "2026-03-01", total: 8000, imported: true },
    ];
    const notStarted = new ActionStub("not started");
    actionsRepository.actions = [inProgress("a", "2026-03-02"), notStarted];

    await rescheduleReminders();

    expect(notificationsRepository.scheduled).toEqual(
      planReminders({
        settings: settingsRepository.settings,
        lastFootprintDay: "2026-03-01",
        inProgressActions: [{ id: "a", label: "", startedAt: "2026-03-02" }],
        now: clock.now(),
      }),
    );
  });

  it("starts counting from today for actions in progress without start day", async () => {
    actionsRepository.actions = [
      inProgress("a"),
      inProgress("b", "2026-03-02"),
    ];

    await rescheduleReminders();

    expect(actionsRepository.actions.map(({ startedAt }) => startedAt)).toEqual(
      [toDayKey(clock.now()), "2026-03-02"],
    );
  });

  it("schedules nothing without the permission", async () => {
    notificationsRepository.permission = "denied";
    notificationsRepository.scheduled = planReminders({
      settings: settingsRepository.settings,
      lastFootprintDay: "2026-03-01",
      inProgressActions: [],
      now: clock.now(),
    });

    await rescheduleReminders();

    expect(notificationsRepository.scheduled).toEqual([]);
  });
});
