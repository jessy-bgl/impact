import { Action } from "@carbonFootprint/domain/entities/action/Action";
import { toDayKey } from "@carbonFootprint/domain/entities/history/FootprintSnapshot";
import { ActionsRepository } from "@carbonFootprint/domain/repositories/actions.repository";
import { FootprintsHistoryRepository } from "@carbonFootprint/domain/repositories/footprintsHistory.repository";
import { Clock } from "@common/domain/Clock";
import {
  InProgressAction,
  planReminders,
} from "@reminders/domain/entities/ReminderPlan";
import { NotificationsRepository } from "@reminders/domain/repositories/notifications.repository";
import { ReminderSettingsRepository } from "@reminders/domain/repositories/reminderSettings.repository";

export const createRescheduleReminders = (
  clock: Clock,
  reminderSettingsRepository: ReminderSettingsRepository,
  actionsRepository: ActionsRepository,
  footprintsHistoryRepository: FootprintsHistoryRepository,
  notificationsRepository: NotificationsRepository,
) => {
  const rescheduleReminders = async () => {
    const now = clock.now();
    const inProgressActions = _datedInProgressActions(toDayKey(now));
    const history = footprintsHistoryRepository.fetchHistory();

    const plan = planReminders({
      settings: reminderSettingsRepository.getSettings(),
      lastFootprintDay: history[history.length - 1]?.date,
      inProgressActions,
      now,
    });

    const isGranted =
      (await notificationsRepository.getPermission()) === "granted";
    await notificationsRepository.replaceScheduled(isGranted ? plan : []);
  };

  // Actions put in progress before reminders existed have no start day: they
  // start counting from the day they are first seen.
  const _datedInProgressActions = (today: string): InProgressAction[] => {
    const actions = actionsRepository.fetchActions();
    const inProgress = actions.filter(({ state }) => state === "inProgress");
    const undated = inProgress.filter(({ startedAt }) => !startedAt);
    if (undated.length > 0) {
      undated.forEach((action) => (action.startedAt = today));
      actionsRepository.updateActions([...actions]);
    }
    return inProgress.map(_toInProgressAction);
  };

  const _toInProgressAction = (action: Action): InProgressAction => ({
    id: action.id,
    label: action.label,
    startedAt: action.startedAt!,
  });

  return { rescheduleReminders };
};
