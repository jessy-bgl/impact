import { render, screen, userEvent } from "@testing-library/react-native";
import { PropsWithChildren } from "react";
import { PaperProvider } from "react-native-paper";

import { LightTheme } from "@app/AppTheme";
import { FootprintsHistory } from "@carbonFootprint/domain/entities/history/FootprintSnapshot";
import { formatLongDate } from "@carbonFootprint/view/screens/history/historyFormat";
import { HistoryManagement } from "@carbonFootprint/view/screens/history/manage/HistoryManagement";
import { useAppStore } from "@common/store/useStore";
import emissions from "@common/translations/fr/emissions.json";

import "@common/translations/i18n";

const navigatedTo: string[] = [];

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: (name: string) => navigatedTo.push(name) }),
}));

const history: FootprintsHistory = [
  { date: "2025-06-01", total: 13000, imported: true },
  {
    date: "2026-03-01",
    footprints: {
      transport: 3100,
      food: 2400,
      housing: 3500,
      everydayThings: 1200,
      societalServices: 1500,
    },
  },
];

const deleteLabel = (date: string) =>
  emissions.history.manage.deleteA11y.replace("{{date}}", formatLongDate(date));

const Providers = ({ children }: PropsWithChildren) => (
  <PaperProvider theme={LightTheme}>{children}</PaperProvider>
);

const renderManagement = async () => {
  useAppStore.setState((state) => ({ ...state, footprintsHistory: history }));
  return await render(<HistoryManagement />, { wrapper: Providers });
};

describe("HistoryManagement", () => {
  beforeEach(() => {
    navigatedTo.length = 0;
  });

  it("lists every entry, flagging the added one and the current one", async () => {
    await renderManagement();

    expect(screen.getByText(formatLongDate("2025-06-01"))).toBeOnTheScreen();
    expect(
      screen.getByText(new RegExp(emissions.history.manage.imported)),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(emissions.history.manage.current),
    ).toBeOnTheScreen();
  });

  it("cannot delete the current footprint", async () => {
    await renderManagement();

    expect(screen.queryByLabelText(deleteLabel("2026-03-01"))).toBeNull();
  });

  it("deletes an entry once confirmed", async () => {
    await renderManagement();

    await userEvent.press(screen.getByLabelText(deleteLabel("2025-06-01")));
    await userEvent.press(
      screen.getByText(emissions.history.manage.deleteConfirm),
    );

    expect(useAppStore.getState().footprintsHistory).toEqual(history.slice(1));
  });

  it("keeps the entry when the deletion is cancelled", async () => {
    await renderManagement();

    await userEvent.press(screen.getByLabelText(deleteLabel("2025-06-01")));
    await userEvent.press(
      screen.getByText(emissions.history.manage.deleteCancel),
    );

    expect(useAppStore.getState().footprintsHistory).toEqual(history);
  });

  it("opens the form to add a footprint", async () => {
    await renderManagement();

    await userEvent.press(screen.getByText(emissions.history.manage.addButton));

    expect(navigatedTo).toEqual(["AddHistorySnapshot"]);
  });
});
