import { ActionsStubRepository } from "@carbonFootprint/data/repositories/actions.stub.repository";
import { ActionState } from "@carbonFootprint/domain/entities/action/Action";
import { ActionStub } from "@carbonFootprint/domain/entities/action/Action.stub";
import { toDayKey } from "@carbonFootprint/domain/entities/history/FootprintSnapshot";
import { createUpdateActionState } from "@carbonFootprint/domain/usecases/actions/updateActionState";
import { ClockStub } from "@common/data/clock.stub";

describe("createUpdateActionState", () => {
  let clock: ClockStub;
  let actionsRepository: ActionsStubRepository;
  let updateActionState: ReturnType<
    typeof createUpdateActionState
  >["updateActionState"];

  beforeEach(() => {
    clock = new ClockStub();
    actionsRepository = new ActionsStubRepository();
    ({ updateActionState } = createUpdateActionState(clock, actionsRepository));
  });

  it.each([
    ["notStarted", "inProgress"],
    ["inProgress", "skipped"],
    ["skipped", "notStarted"],
  ] as [ActionState, ActionState][])(
    "transitions state from %s to %s",
    (from, to) => {
      const action = new ActionStub("some.action");
      action.state = from;
      actionsRepository.actions = [action];

      updateActionState("some.action", to);

      expect(actionsRepository.actions[0].state).toBe(to);
    },
  );

  it("records the day the action is put in progress", () => {
    actionsRepository.actions = [new ActionStub("some.action")];

    updateActionState("some.action", "inProgress");

    expect(actionsRepository.actions[0].startedAt).toBe(toDayKey(clock.now()));
  });

  it.each<ActionState>(["notStarted", "skipped"])(
    "forgets the start day when the action becomes %s",
    (state) => {
      const action = new ActionStub("some.action");
      action.state = "inProgress";
      action.startedAt = "2026-01-05";
      actionsRepository.actions = [action];

      updateActionState("some.action", state);

      expect(actionsRepository.actions[0].startedAt).toBeUndefined();
    },
  );

  it("records that the user marked the action done", () => {
    actionsRepository.actions = [new ActionStub("some.action")];

    updateActionState("some.action", "done");

    expect(actionsRepository.actions[0].doneBy).toBe("user");
  });

  it("forgets who marked the action done when it changes state", () => {
    const action = new ActionStub("some.action");
    action.state = "done";
    action.doneBy = "footprint";
    actionsRepository.actions = [action];

    updateActionState("some.action", "inProgress");

    expect(actionsRepository.actions[0].doneBy).toBeUndefined();
  });

  it("does nothing when the action id does not exist", () => {
    const action = new ActionStub("some.action");
    actionsRepository.actions = [action];

    updateActionState("non-existent", "inProgress");

    expect(action.state).toBe("notStarted");
    expect(actionsRepository.actions).toHaveLength(1);
  });
});
