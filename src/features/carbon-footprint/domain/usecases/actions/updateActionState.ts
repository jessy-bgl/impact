import {
  Action,
  ActionState,
} from "@carbonFootprint/domain/entities/action/Action";
import { toDayKey } from "@carbonFootprint/domain/entities/history/FootprintSnapshot";
import { ActionsRepository } from "@carbonFootprint/domain/repositories/actions.repository";
import { Clock } from "@common/domain/Clock";

export const createUpdateActionState = (
  clock: Clock,
  actionsRepository: ActionsRepository,
) => {
  const updateActionState = (actionId: string, state: ActionState) => {
    const storedActions: Action[] = actionsRepository.fetchActions();
    const actionToUpdate = storedActions.find((a) => a.id === actionId);
    if (!actionToUpdate) return;
    actionToUpdate.state = state;
    actionToUpdate.startedAt =
      state === "inProgress" ? toDayKey(clock.now()) : undefined;
    actionToUpdate.doneBy = state === "done" ? "user" : undefined;
    actionsRepository.updateActions([...storedActions]);
  };

  return { updateActionState };
};
