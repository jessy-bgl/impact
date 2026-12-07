import {
  fireEvent,
  render,
  screen,
  userEvent,
} from "@testing-library/react-native";
import { PropsWithChildren } from "react";
import { PaperProvider } from "react-native-paper";

import { LightTheme } from "@app/AppTheme";
import { defaultAppStore } from "@common/store/store";
import { useAppStore } from "@common/store/useStore";
import reminders from "@common/translations/fr/reminders.json";
import {
  ACTION_INTERVALS_IN_WEEKS,
  defaultReminderSettings,
  FOOTPRINT_INTERVALS_IN_MONTHS,
} from "@reminders/domain/entities/ReminderSettings";
import { RemindersSetting } from "@reminders/view/screens/RemindersSetting";

import "@common/translations/i18n";

const pickedTime = { hours: 18, minutes: 30 };

// The real picker's `color` dependency ships ESM that jest does not transform.
jest.mock("react-native-paper-dates", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Button } = require("react-native-paper");
  return {
    registerTranslation: () => {},
    fr: {},
    TimePickerModal: ({
      visible,
      onConfirm,
    }: {
      visible: boolean;
      onConfirm: (params: typeof pickedTime) => void;
    }) =>
      visible && (
        <Button onPress={() => onConfirm(pickedTime)}>timePickerStub</Button>
      ),
  };
});

const Providers = ({ children }: PropsWithChildren) => (
  <PaperProvider theme={LightTheme}>{children}</PaperProvider>
);

const renderScreen = () => render(<RemindersSetting />, { wrapper: Providers });

const interpolate = (label: string, count: number) =>
  label.replace("{{count}}", String(count));

describe("RemindersSetting", () => {
  beforeEach(() => {
    useAppStore.setState(defaultAppStore(), true);
  });

  it("shows the intervals once the footprint reminder is on", async () => {
    await renderScreen();
    const [firstMonths] = FOOTPRINT_INTERVALS_IN_MONTHS;
    const label = interpolate(reminders.footprint.interval_other, firstMonths);
    expect(screen.queryByText(label)).toBeNull();

    await fireEvent(
      screen.getByTestId("footprint-reminder-switch"),
      "valueChange",
      true,
    );

    expect(screen.getByText(label)).toBeOnTheScreen();
    expect(useAppStore.getState().reminders.footprint.enabled).toBe(true);
  });

  it("saves the chosen actions interval", async () => {
    useAppStore.setState((state) => ({
      ...state,
      reminders: {
        ...defaultReminderSettings,
        actions: { enabled: true, intervalWeeks: 4 },
      },
    }));
    const [weeks] = ACTION_INTERVALS_IN_WEEKS;
    await renderScreen();

    // Pressing in would start the chip elevation animation, unsupported by jest.
    await fireEvent.press(
      screen.getByText(interpolate(reminders.actions.interval_other, weeks)),
    );

    expect(useAppStore.getState().reminders.actions.intervalWeeks).toBe(weeks);
  });

  it("saves the picked reminders time", async () => {
    const { hour, minute } = defaultReminderSettings.time;
    const pad = (value: number) => String(value).padStart(2, "0");
    await renderScreen();

    await userEvent.press(screen.getByText(`${pad(hour)}:${pad(minute)}`));
    await userEvent.press(screen.getByText("timePickerStub"));

    expect(useAppStore.getState().reminders.time).toEqual({
      hour: pickedTime.hours,
      minute: pickedTime.minutes,
    });
  });
});
