import { render, screen, userEvent } from "@testing-library/react-native";
import { PaperProvider } from "react-native-paper";

import {
  ActionDoneBy,
  ActionState,
} from "@carbonFootprint/domain/entities/action/Action";
import { ActionStub } from "@carbonFootprint/domain/entities/action/Action.stub";
import { categoryProfileScreens } from "@carbonFootprint/view/hooks/useOpenCategoryProfile";
import { ActionCardButtons } from "@carbonFootprint/view/screens/actions/ActionCardButtons";
import actions from "@common/translations/fr/actions.json";

import "@common/translations/i18n";

const requestedStates: ActionState[] = [];
const navigations: unknown[][] = [];

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({
    navigate: (...args: unknown[]) => navigations.push(args),
  }),
}));

const renderButtons = async (
  state: ActionState,
  {
    savedFootprint = 0,
    doneBy,
  }: { savedFootprint?: number; doneBy?: ActionDoneBy } = {},
) => {
  const action = new ActionStub("some.action");
  action.state = state;
  action.savedFootprint = savedFootprint;
  action.doneBy = doneBy;
  return await render(
    <ActionCardButtons
      action={action}
      updateState={(newState) => requestedStates.push(newState)}
    />,
    { wrapper: PaperProvider },
  );
};

describe("ActionCardButtons", () => {
  beforeEach(() => {
    requestedStates.length = 0;
    navigations.length = 0;
  });

  it("starts an available action", async () => {
    await renderButtons("notStarted");

    await userEvent.press(screen.getByText(actions.buttons.start));

    expect(requestedStates).toEqual(["inProgress"]);
  });

  it("skips an available action", async () => {
    await renderButtons("notStarted");

    await userEvent.press(screen.getByText(actions.buttons.skip));

    expect(requestedStates).toEqual(["skipped"]);
  });

  it("takes an action in progress back to the available ones", async () => {
    await renderButtons("inProgress");

    await userEvent.press(screen.getByText(actions.buttons.remove));

    expect(requestedStates).toEqual(["notStarted"]);
  });

  it("marks done an action in progress with no known savings", async () => {
    await renderButtons("inProgress");

    await userEvent.press(screen.getByText(actions.buttons.done));

    expect(requestedStates).toEqual(["done"]);
  });

  it("sends an action in progress with known savings to the footprint", async () => {
    await renderButtons("inProgress", { savedFootprint: 120 });

    expect(screen.queryByText(actions.buttons.done)).toBeNull();
    await userEvent.press(screen.getByText(actions.buttons.updateProfile));

    expect(navigations).toEqual([
      ["Home", { screen: categoryProfileScreens[new ActionStub("").category] }],
    ]);
  });

  it("puts an action the user marked done back in progress", async () => {
    await renderButtons("done", { doneBy: "user" });

    await userEvent.press(screen.getByText(actions.buttons.resume));

    expect(requestedStates).toEqual(["inProgress"]);
  });

  it("offers nothing on an action the footprint shows done", async () => {
    await renderButtons("done", { doneBy: "footprint" });

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("restores a skipped action", async () => {
    await renderButtons("skipped");

    await userEvent.press(screen.getByText(actions.buttons.restore));

    expect(requestedStates).toEqual(["notStarted"]);
  });
});
