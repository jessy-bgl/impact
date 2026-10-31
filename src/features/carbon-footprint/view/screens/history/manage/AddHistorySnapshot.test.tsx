import { render, screen, userEvent } from "@testing-library/react-native";
import { PropsWithChildren } from "react";
import { PaperProvider } from "react-native-paper";

import { LightTheme } from "@app/AppTheme";
import { categoryOrder } from "@carbonFootprint/domain/entities/footprints/categoryOrder";
import { FootprintsHistory } from "@carbonFootprint/domain/entities/history/FootprintSnapshot";
import { profileSections } from "@carbonFootprint/domain/entities/profile/profileSections";
import { formatLongDate } from "@carbonFootprint/view/screens/history/historyFormat";
import { AddHistorySnapshot } from "@carbonFootprint/view/screens/history/manage/AddHistorySnapshot";
import { defaultAppStoreValues } from "@common/store/storeDefaultValues";
import { useAppStore } from "@common/store/useStore";
import emissions from "@common/translations/fr/emissions.json";

import "@common/translations/i18n";

const navigation = { wentBack: false };

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({
    goBack: () => {
      navigation.wentBack = true;
    },
  }),
}));

const pickedDate = "2025-06-01";

// The real calendar is driven by gestures and a month grid, and its `color`
// dependency ships ESM that jest does not transform: picking a day in it is the
// library's concern, not this screen's.
jest.mock("react-native-paper-dates", () => {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const { Button } = require("react-native-paper");
  const {
    parseDayKey,
  } = require("@carbonFootprint/domain/entities/history/FootprintSnapshot");
  /* eslint-enable @typescript-eslint/no-require-imports */
  return {
    registerTranslation: () => {},
    fr: {},
    DatePickerModal: ({
      visible,
      onConfirm,
    }: {
      visible: boolean;
      onConfirm: (params: { date: Date }) => void;
    }) =>
      visible && (
        <Button onPress={() => onConfirm({ date: parseDayKey("2025-06-01") })}>
          datePickerStub
        </Button>
      ),
  };
});

const latest = {
  date: "2026-03-01",
  footprints: {
    transport: 3100,
    food: 2400,
    housing: 3500,
    everydayThings: 1200,
    societalServices: 1500,
  },
};

const completeProfile = () =>
  Object.values(profileSections).reduce(
    (completion, { category, subCategory }) => ({
      ...completion,
      [category]: { ...completion[category], [subCategory]: true },
    }),
    structuredClone(defaultAppStoreValues.profile.completion),
  );

const Providers = ({ children }: PropsWithChildren) => (
  <PaperProvider theme={LightTheme}>{children}</PaperProvider>
);

const renderForm = async (footprintsHistory: FootprintsHistory = [latest]) => {
  useAppStore.setState((state) => ({
    ...state,
    footprintsHistory,
    profile: { ...state.profile, completion: completeProfile() },
  }));
  return await render(<AddHistorySnapshot />, { wrapper: Providers });
};

const pickDate = async () => {
  await userEvent.press(screen.getByText(emissions.history.add.pickDate));
  await userEvent.press(screen.getByText("datePickerStub"));
};

const submit = () =>
  userEvent.press(screen.getByText(emissions.history.add.submit));

describe("AddHistorySnapshot", () => {
  beforeEach(() => {
    navigation.wentBack = false;
  });

  it("adds a total-only footprint and goes back", async () => {
    await renderForm();

    await pickDate();
    await userEvent.type(
      screen.getByLabelText(emissions.history.add.total),
      "9200",
    );
    await submit();

    expect(useAppStore.getState().footprintsHistory).toEqual([
      { date: pickedDate, total: 9200, imported: true },
      latest,
    ]);
    expect(navigation.wentBack).toBe(true);
  });

  it("adds a footprint split by category, empty ones counting as zero", async () => {
    await renderForm();

    await pickDate();
    await userEvent.press(screen.getByText(emissions.history.add.detailedMode));
    await userEvent.type(
      screen.getByLabelText(emissions.categories.transport),
      "3000",
    );
    await userEvent.type(
      screen.getByLabelText(emissions.categories.food),
      "2500",
    );
    await submit();

    expect(useAppStore.getState().footprintsHistory[0]).toEqual({
      date: pickedDate,
      footprints: Object.fromEntries(
        categoryOrder.map((category) => [
          category,
          { transport: 3000, food: 2500 }[category as string] ?? 0,
        ]),
      ),
      imported: true,
    });
  });

  it("converts the entered total to tonnes", async () => {
    await renderForm();

    await userEvent.type(
      screen.getByLabelText(emissions.history.add.total),
      "9200",
    );

    expect(
      screen.getByText(
        new RegExp(
          `^${emissions.history.add.inTonnes.replace("{{value}}", "9,20").replace(" {{unit}}", "")}`,
        ),
      ),
    ).toBeOnTheScreen();
  });

  it("shows the picked date", async () => {
    await renderForm();

    await pickDate();

    expect(screen.getByText(formatLongDate(pickedDate))).toBeOnTheScreen();
  });

  it.each([
    ["without a date", false, "9200", emissions.history.add.errors.missingDate],
    ["without a value", true, "", emissions.history.add.errors.invalidValue],
  ])("refuses %s", async (_, withDate, total, message) => {
    await renderForm();

    if (withDate) await pickDate();
    if (total)
      await userEvent.type(
        screen.getByLabelText(emissions.history.add.total),
        total,
      );
    await submit();

    expect(screen.getByText(message)).toBeOnTheScreen();
    expect(useAppStore.getState().footprintsHistory).toEqual([latest]);
    expect(navigation.wentBack).toBe(false);
  });

  it("refuses a date that already has an entry", async () => {
    await renderForm([
      { date: pickedDate, total: 13000, imported: true },
      latest,
    ]);

    await pickDate();
    await userEvent.type(
      screen.getByLabelText(emissions.history.add.total),
      "9200",
    );
    await submit();

    expect(
      screen.getByText(emissions.history.add.errors.dateTaken),
    ).toBeOnTheScreen();
  });
});
