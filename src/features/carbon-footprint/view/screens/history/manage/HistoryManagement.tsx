import { useNavigation } from "@react-navigation/native";
import { useContext, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";
import {
  Button,
  Dialog,
  IconButton,
  List,
  Portal,
  Text,
  useTheme,
} from "react-native-paper";

import { EmissionsNavigatorProp } from "@app/EmissionsNavigator";
import { buildHistoryEntries } from "@carbonFootprint/domain/entities/history/FootprintsHistoryViewModel";
import { useStoredFootprintsHistory } from "@carbonFootprint/domain/hooks/useFootprintsHistory";
import { maxHistoryContentWidth } from "@carbonFootprint/view/screens/history/HistoryChart";
import { formatLongDate } from "@carbonFootprint/view/screens/history/historyFormat";
import { posthog } from "@common/config/posthog";
import { UsecasesContext } from "@common/context/UsecasesContext";
import { formatTonnes } from "@common/utils/formatTonnes";

export const HistoryManagement = () => {
  const { t } = useTranslation(["emissions", "common"]);
  const { colors } = useTheme();
  const navigation = useNavigation<EmissionsNavigatorProp>();

  const { deleteFootprintsSnapshot } = useContext(UsecasesContext);
  const { history } = useStoredFootprintsHistory();
  const entries = useMemo(() => buildHistoryEntries(history), [history]);

  const [dateToDelete, setDateToDelete] = useState<string | null>(null);

  const handleConfirmDelete = () => {
    if (dateToDelete && deleteFootprintsSnapshot(dateToDelete))
      posthog.capture("history_snapshot_deleted");
    setDateToDelete(null);
  };

  return (
    <>
      <ScrollView
        contentContainerStyle={{
          gap: 16,
          paddingVertical: 16,
          width: "100%",
          maxWidth: maxHistoryContentWidth,
          alignSelf: "center",
        }}
      >
        <Text
          variant="bodyMedium"
          style={{ color: colors.onSurfaceVariant, paddingHorizontal: 16 }}
        >
          {t("history.manage.intro")}
        </Text>

        <Button
          mode="contained"
          icon="plus"
          style={{ alignSelf: "center" }}
          onPress={() => navigation.navigate("AddHistorySnapshot")}
        >
          {t("history.manage.addButton")}
        </Button>

        <List.Section>
          {entries.map(({ date, total, imported, deletable }) => (
            <List.Item
              key={date}
              title={formatLongDate(date)}
              description={[
                `${formatTonnes(total)} ${t("common:footprintTonnesPerYear")}`,
                imported && t("history.manage.imported"),
              ]
                .filter(Boolean)
                .join(" · ")}
              right={() =>
                deletable ? (
                  <IconButton
                    icon="delete-outline"
                    iconColor={colors.error}
                    accessibilityLabel={t("history.manage.deleteA11y", {
                      date: formatLongDate(date),
                    })}
                    onPress={() => setDateToDelete(date)}
                  />
                ) : (
                  <Text
                    variant="labelMedium"
                    style={{ alignSelf: "center", color: colors.primary }}
                  >
                    {t("history.manage.current")}
                  </Text>
                )
              }
            />
          ))}
        </List.Section>
      </ScrollView>

      <Portal>
        <Dialog
          visible={dateToDelete !== null}
          onDismiss={() => setDateToDelete(null)}
        >
          <Dialog.Title>{t("history.manage.deleteTitle")}</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              {dateToDelete &&
                t("history.manage.deleteConfirmation", {
                  date: formatLongDate(dateToDelete),
                })}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDateToDelete(null)}>
              {t("history.manage.deleteCancel")}
            </Button>
            <Button textColor={colors.error} onPress={handleConfirmDelete}>
              {t("history.manage.deleteConfirm")}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
};
