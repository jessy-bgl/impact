import { Action } from "@carbonFootprint/domain/entities/action/Action";

export class ActionStub extends Action {
  constructor(id: string, legacyId?: string) {
    super({ id, label: "", category: "transport", legacyId });
  }
}
