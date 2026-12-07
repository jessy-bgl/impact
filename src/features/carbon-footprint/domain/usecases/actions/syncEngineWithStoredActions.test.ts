import { ActionsStubRepository } from "@carbonFootprint/data/repositories/actions.stub.repository";
import {
  Action,
  ActionDoneBy,
  ActionState,
} from "@carbonFootprint/domain/entities/action/Action";
import { ActionStub } from "@carbonFootprint/domain/entities/action/Action.stub";
import { ComputeEngineStub } from "@carbonFootprint/domain/entities/engine/ComputeEngine.stub";
import { createSyncEngineWithStoredActions } from "@carbonFootprint/domain/usecases/actions/syncEngineWithStoredActions";

describe("syncEngineWithStoredActions", () => {
  let computeEngine: ComputeEngineStub;
  let actionsRepository: ActionsStubRepository;
  let syncEngineWithStoredActions: () => void;

  beforeEach(() => {
    computeEngine = new ComputeEngineStub();
    actionsRepository = new ActionsStubRepository();
    ({ syncEngineWithStoredActions } = createSyncEngineWithStoredActions(
      computeEngine,
      actionsRepository,
    ));
  });

  // The engine computes new actions for each profile it is given.
  const setProfileWithActions = (actions: Action[]) => {
    computeEngine.actions = actions;
    computeEngine.setProfile({});
  };

  const engineActions = () => [
    new ActionStub("actions . a"),
    new ActionStub("actions . b"),
    new ActionStub("actions . c"),
  ];

  const findStored = (id: string) =>
    actionsRepository.actions.find((action) => action.id === id);

  describe("engine holds no profile yet", () => {
    it("should leave the stored actions untouched", () => {
      const stored = [new ActionStub("actions . stored")];
      actionsRepository.updateActions(stored);
      computeEngine.actions = engineActions();

      syncEngineWithStoredActions();

      expect(actionsRepository.fetchActions()).toBe(stored);
    });
  });

  describe("actions store is empty", () => {
    it("should populate the store with the engine's actions", () => {
      setProfileWithActions(engineActions());

      syncEngineWithStoredActions();

      expect(actionsRepository.actions).toEqual(computeEngine.actions);
    });
  });

  describe("actions store is not empty", () => {
    beforeEach(() => {
      setProfileWithActions(engineActions());
      syncEngineWithStoredActions();
    });

    describe("profile did not change", () => {
      it("should keep the stored actions as they are", () => {
        const before = actionsRepository.actions;

        syncEngineWithStoredActions();

        expect(actionsRepository.actions).toBe(before);
      });
    });

    describe("profile changed", () => {
      it("should restore each action state independently", () => {
        const [a, b, c] = actionsRepository.actions;
        a.state = "inProgress";
        b.state = "skipped";

        setProfileWithActions(engineActions());
        syncEngineWithStoredActions();

        expect(findStored(a.id)?.state).toBe("inProgress");
        expect(findStored(b.id)?.state).toBe("skipped");
        expect(findStored(c.id)?.state).toBe("notStarted");
      });

      it("should keep the day an action was put in progress", () => {
        const [a] = actionsRepository.actions;
        a.state = "inProgress";
        a.startedAt = "2026-01-05";

        setProfileWithActions(engineActions());
        syncEngineWithStoredActions();

        expect(findStored(a.id)?.startedAt).toBe("2026-01-05");
      });

      it("should recompute savedFootprint from engine, not from store", () => {
        const [target] = actionsRepository.actions;
        target.savedFootprint = 999999;
        const recomputed = engineActions();
        recomputed[0].savedFootprint = 120;

        setProfileWithActions(recomputed);
        syncEngineWithStoredActions();

        expect(findStored(target.id)?.savedFootprint).toBe(120);
      });

      it("should remove stale actions no longer returned by the engine", () => {
        const staleId = "actions . fake . obsolete";
        actionsRepository.actions.push(new ActionStub(staleId));

        setProfileWithActions(engineActions());
        syncEngineWithStoredActions();

        expect(findStored(staleId)).toBeUndefined();
      });

      it("should add new model actions to store with notStarted state", () => {
        const newId = "actions . new";

        setProfileWithActions([...engineActions(), new ActionStub(newId)]);
        syncEngineWithStoredActions();

        expect(findStored(newId)?.state).toBe("notStarted");
      });
    });
  });

  describe("model no longer proposes a stored action", () => {
    const savedAction = (id: string, state: ActionState) => {
      const action = new ActionStub(id);
      action.state = state;
      action.savedFootprint = 120;
      return action;
    };

    beforeEach(() => {
      computeEngine.modelActionIds = ["actions . done"];
    });

    it("marks an action in progress as done by the footprint", () => {
      actionsRepository.updateActions([
        savedAction("actions . done", "inProgress"),
      ]);
      setProfileWithActions(engineActions());

      syncEngineWithStoredActions();

      expect(findStored("actions . done")).toMatchObject({
        state: "done",
        doneBy: "footprint",
        savedFootprint: 120,
      });
    });

    it("keeps an action the user marked done", () => {
      const done = savedAction("actions . done", "done");
      done.doneBy = "user";
      actionsRepository.updateActions([done]);
      setProfileWithActions(engineActions());

      syncEngineWithStoredActions();

      expect(findStored("actions . done")).toMatchObject({
        state: "done",
        doneBy: "user",
      });
    });

    it("drops an available action", () => {
      actionsRepository.updateActions([
        savedAction("actions . done", "notStarted"),
      ]);
      setProfileWithActions(engineActions());

      syncEngineWithStoredActions();

      expect(findStored("actions . done")).toBeUndefined();
    });

    it("drops an action in progress the model removed", () => {
      actionsRepository.updateActions([
        savedAction("actions . removed", "inProgress"),
      ]);
      setProfileWithActions(engineActions());

      syncEngineWithStoredActions();

      expect(findStored("actions . removed")).toBeUndefined();
    });
  });

  describe("model proposes a done action again", () => {
    const storeDone = (doneBy: ActionDoneBy) => {
      const done = new ActionStub("actions . a");
      done.state = "done";
      done.doneBy = doneBy;
      done.startedAt = "2026-01-05";
      actionsRepository.updateActions([done]);
      setProfileWithActions(engineActions());
    };

    it("puts an action done by the footprint back in progress", () => {
      storeDone("footprint");

      syncEngineWithStoredActions();

      expect(findStored("actions . a")).toMatchObject({
        state: "inProgress",
        doneBy: undefined,
        startedAt: "2026-01-05",
      });
    });

    it("keeps an action the user marked done", () => {
      storeDone("user");

      syncEngineWithStoredActions();

      expect(findStored("actions . a")?.state).toBe("done");
    });
  });

  // nosgestesclimat 4.14.4 replaced every action: the ones with a direct
  // equivalent keep the state the user gave them.
  describe("actions stored before the model replaced them", () => {
    const legacyId = "transport . voiture . covoiturage";
    const replacingAction = () => new ActionStub("actions . new", legacyId);

    const storeLegacyAction = (id: string, state: ActionState) => {
      const legacyAction = new ActionStub(id);
      legacyAction.state = state;
      actionsRepository.updateActions([legacyAction]);
    };

    it.each<ActionState>(["inProgress", "skipped"])(
      "carries a %s state over to the equivalent action",
      (state) => {
        storeLegacyAction(legacyId, state);
        setProfileWithActions([replacingAction()]);

        syncEngineWithStoredActions();

        expect(findStored("actions . new")?.state).toBe(state);
      },
    );

    it("drops the legacy action itself", () => {
      storeLegacyAction(legacyId, "inProgress");
      setProfileWithActions([replacingAction()]);

      syncEngineWithStoredActions();

      expect(findStored(legacyId)).toBeUndefined();
    });

    it("drops a legacy action without equivalent", () => {
      storeLegacyAction("transport . voiture . réduire taille", "inProgress");
      setProfileWithActions([replacingAction()]);

      syncEngineWithStoredActions();

      expect(
        actionsRepository.actions.filter(
          (action) => action.state === "inProgress",
        ),
      ).toEqual([]);
    });
  });
});
