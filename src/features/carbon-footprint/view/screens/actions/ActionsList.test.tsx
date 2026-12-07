import { act, render, screen } from "@testing-library/react-native";
import { PropsWithChildren } from "react";
import { PaperProvider } from "react-native-paper";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { LightTheme } from "@app/AppTheme";
import { ActionDoneBy } from "@carbonFootprint/domain/entities/action/Action";
import { ActionStub } from "@carbonFootprint/domain/entities/action/Action.stub";
import { ActionsList } from "@carbonFootprint/view/screens/actions/ActionsList";
import { BottomSheetProvider } from "@common/context/BottomSheetContext";
import { defaultAppStore } from "@common/store/store";
import { useAppStore } from "@common/store/useStore";
import actions from "@common/translations/fr/actions.json";
import { formatTonnes } from "@common/utils/formatTonnes";

import "@common/translations/i18n";

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useIsFocused: () => true,
  useNavigation: () => ({ navigate: () => {} }),
}));

jest.mock("@gorhom/bottom-sheet", () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("@common/test/gorhomBottomSheetStub"),
);

const Providers = ({ children }: PropsWithChildren) => (
  <SafeAreaProvider
    initialMetrics={{
      frame: { x: 0, y: 0, width: 390, height: 844 },
      insets: { top: 0, left: 0, right: 0, bottom: 0 },
    }}
  >
    <PaperProvider theme={LightTheme}>
      <BottomSheetProvider>{children}</BottomSheetProvider>
    </PaperProvider>
  </SafeAreaProvider>
);

const doneAction = (
  id: string,
  savedFootprint: number,
  doneBy: ActionDoneBy,
) => {
  const action = new ActionStub(id);
  action.label = id;
  action.state = "done";
  action.savedFootprint = savedFootprint;
  action.doneBy = doneBy;
  return action;
};

const renderDoneActions = () =>
  render(
    <ActionsList state="done" isLoading={false} changeActionState={() => {}} />,
    { wrapper: Providers },
  );

describe("ActionsList of the done actions", () => {
  afterEach(async () => {
    await act(async () => {
      useAppStore.setState(defaultAppStore(), true);
    });
  });

  it("sums up what the done actions save", async () => {
    useAppStore.setState({
      actions: [
        doneAction("by footprint", 300, "footprint"),
        doneAction("by user", 0, "user"),
      ],
    });

    await renderDoneActions();

    expect(
      screen.getByText(
        actions.doneSummary_other
          .replace("{{tonnes}}", formatTonnes(300))
          .replace("{{count}}", "2"),
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText(actions.doneByFootprint)).toBeOnTheScreen();
  });

  it("tells when no action is done yet", async () => {
    await renderDoneActions();

    expect(screen.getByText(actions.noAction.done.title)).toBeOnTheScreen();
  });
});
