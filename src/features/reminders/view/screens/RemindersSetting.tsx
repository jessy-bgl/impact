import { useContext, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppState, Linking, ScrollView, StyleSheet, View } from "react-native";
import { Banner, Chip, Divider, List, Switch, Text } from "react-native-paper";
import {
  fr,
  registerTranslation,
  TimePickerModal,
} from "react-native-paper-dates";

import { UsecasesContext } from "@common/context/UsecasesContext";
import { useAppStore } from "@common/store/useStore";
import {
  ACTION_INTERVALS_IN_WEEKS,
  FOOTPRINT_INTERVALS_IN_MONTHS,
  ReminderSettings,
} from "@reminders/domain/entities/ReminderSettings";
import { NotificationPermission } from "@reminders/domain/repositories/notifications.repository";

registerTranslation("fr", fr);

const MONTHS_IN_A_YEAR = 12;
const WEEKS_IN_A_YEAR = 52;

const pad = (value: number) => String(value).padStart(2, "0");

export const RemindersSetting = () => {
  const { t } = useTranslation("reminders");

  const settings = useAppStore((state) => state.reminders);

  const { updateReminderSettings, fetchNotificationPermission } =
    useContext(UsecasesContext);

  const [permission, setPermission] = useState<NotificationPermission>();
  const [isTimePickerOpen, setIsTimePickerOpen] = useState(false);

  // Refreshed on return from the phone settings.
  useEffect(() => {
    const refresh = () => fetchNotificationPermission().then(setPermission);
    refresh();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => subscription.remove();
  }, [fetchNotificationPermission]);

  const update = async (next: ReminderSettings) => {
    const result = await updateReminderSettings(next);
    if (result === "permissionDenied") setPermission("denied");
  };

  const monthsLabel = (months: number) =>
    months === MONTHS_IN_A_YEAR
      ? t("footprint.yearly")
      : t("footprint.interval", { count: months });

  const weeksLabel = (weeks: number) =>
    weeks === WEEKS_IN_A_YEAR
      ? t("actions.yearly")
      : t("actions.interval", { count: weeks });

  return (
    <ScrollView>
      {permission === "denied" && (
        <Banner
          visible
          icon="bell-off-outline"
          actions={[
            {
              label: t("permissionDenied.openSettings"),
              onPress: openSettings,
            },
          ]}
        >
          {t("permissionDenied.message")}
        </Banner>
      )}

      <Text variant="titleMedium" style={styles.description}>
        {t("description")}
      </Text>

      <List.Section>
        <List.Item
          title={t("footprint.title")}
          description={t("footprint.description")}
          descriptionNumberOfLines={3}
          left={(props) => <List.Icon {...props} icon="chart-line" />}
          right={() => (
            <Switch
              testID="footprint-reminder-switch"
              value={settings.footprint.enabled}
              onValueChange={(enabled) =>
                update({
                  ...settings,
                  footprint: { ...settings.footprint, enabled },
                })
              }
            />
          )}
        />
        {settings.footprint.enabled && (
          <IntervalChips
            intervals={FOOTPRINT_INTERVALS_IN_MONTHS}
            selected={settings.footprint.intervalMonths}
            labelOf={monthsLabel}
            onSelect={(intervalMonths) =>
              update({
                ...settings,
                footprint: { ...settings.footprint, intervalMonths },
              })
            }
          />
        )}
      </List.Section>

      <Divider />

      <List.Section>
        <List.Item
          title={t("actions.title")}
          description={t("actions.description")}
          descriptionNumberOfLines={3}
          left={(props) => <List.Icon {...props} icon="check-circle-outline" />}
          right={() => (
            <Switch
              testID="actions-reminder-switch"
              value={settings.actions.enabled}
              onValueChange={(enabled) =>
                update({
                  ...settings,
                  actions: { ...settings.actions, enabled },
                })
              }
            />
          )}
        />
        {settings.actions.enabled && (
          <IntervalChips
            intervals={ACTION_INTERVALS_IN_WEEKS}
            selected={settings.actions.intervalWeeks}
            labelOf={weeksLabel}
            onSelect={(intervalWeeks) =>
              update({
                ...settings,
                actions: { ...settings.actions, intervalWeeks },
              })
            }
          />
        )}
      </List.Section>

      <Divider />

      <List.Item
        title={t("time.title")}
        description={`${pad(settings.time.hour)}:${pad(settings.time.minute)}`}
        left={(props) => <List.Icon {...props} icon="clock-outline" />}
        style={styles.timeItem}
        onPress={() => setIsTimePickerOpen(true)}
      />
      <TimePickerModal
        locale="fr"
        visible={isTimePickerOpen}
        label={t("time.title")}
        hours={settings.time.hour}
        minutes={settings.time.minute}
        use24HourClock
        onDismiss={() => setIsTimePickerOpen(false)}
        onConfirm={({ hours, minutes }) => {
          setIsTimePickerOpen(false);
          update({ ...settings, time: { hour: hours, minute: minutes } });
        }}
      />
    </ScrollView>
  );
};

const openSettings = () => Linking.openSettings();

const IntervalChips = ({
  intervals,
  selected,
  labelOf,
  onSelect,
}: {
  intervals: number[];
  selected: number;
  labelOf: (interval: number) => string;
  onSelect: (interval: number) => void;
}) => (
  <View style={styles.chips}>
    {intervals.map((interval) => (
      <Chip
        key={interval}
        selected={interval === selected}
        showSelectedOverlay
        onPress={() => onSelect(interval)}
      >
        {labelOf(interval)}
      </Chip>
    ))}
  </View>
);

const styles = StyleSheet.create({
  description: {
    padding: 16,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  timeItem: {
    paddingVertical: 16,
  },
});
