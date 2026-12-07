import { MaterialIcons } from "@expo/vector-icons";
import { NavigationProp, useNavigation } from "@react-navigation/native";
import { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";

import { ActionState } from "@carbonFootprint/domain/entities/action/Action";
import { ACTIONS_TOUR_SCREEN } from "@carbonFootprint/domain/entities/tour/actionsTour";
import { ActionsTabParamList } from "@carbonFootprint/view/screens/actions/Actions";

/** The icon of each tab, from the tab bar's icon set. */
export const actionStateIcons: Record<
  ActionState,
  ComponentProps<typeof MaterialIcons>["name"]
> = {
  notStarted: "apps",
  inProgress: "sync",
  done: "check-circle-outline",
  skipped: "remove-circle-outline",
};

type Props = { state: ActionState };

export const ActionsEmptyState = ({ state }: Props) => {
  const { t } = useTranslation("actions");

  const { colors } = useTheme();

  const { navigate } = useNavigation<NavigationProp<ActionsTabParamList>>();

  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: 32,
        paddingVertical: 32,
      }}
    >
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 36,
          marginBottom: 4,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: colors.surfaceVariant,
        }}
      >
        <MaterialIcons
          name={actionStateIcons[state]}
          size={36}
          color={colors.primary}
        />
      </View>

      <Text variant="titleMedium" style={{ textAlign: "center" }}>
        {t(`noAction.${state}.title`)}
      </Text>

      <Text
        variant="bodyMedium"
        style={{
          textAlign: "center",
          color: colors.onSurfaceVariant,
          maxWidth: 320,
        }}
      >
        {t(`noAction.${state}.body`)}
      </Text>

      {state === "inProgress" && (
        <Button
          mode="contained"
          style={{ marginTop: 8 }}
          onPress={() => navigate(ACTIONS_TOUR_SCREEN)}
        >
          {t("noAction.seeAvailable")}
        </Button>
      )}
    </View>
  );
};
