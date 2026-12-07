import { NavigationProp, useNavigation } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { Button, Card, useTheme } from "react-native-paper";

import { AppTabParamList } from "@app/AppNavigator";
import {
  Action,
  ActionState,
  hasKnownSavings,
} from "@carbonFootprint/domain/entities/action/Action";
import { categoryProfileScreens } from "@carbonFootprint/view/hooks/useOpenCategoryProfile";
import { posthog } from "@common/config/posthog";

type Props = {
  action: Action;
  updateState: (newState: ActionState) => void;
};

export const ActionCardButtons = ({ action, updateState }: Props) => {
  const { t } = useTranslation("actions");

  const { colors } = useTheme();

  const { navigate } = useNavigation<NavigationProp<AppTabParamList>>();

  switch (action.state) {
    case "notStarted":
      return (
        <Card.Actions>
          <Button
            mode="text"
            textColor={colors.onSurfaceVariant}
            onPress={() => {
              posthog.capture("action_skipped");
              updateState("skipped");
            }}
          >
            {t("buttons.skip")}
          </Button>
          <Button
            mode="text"
            icon="plus"
            onPress={() => {
              posthog.capture("action_started");
              updateState("inProgress");
            }}
          >
            {t("buttons.start")}
          </Button>
        </Card.Actions>
      );

    // A quantified action is done once the footprint shows it.
    case "inProgress":
      return (
        <Card.Actions>
          <Button
            mode="text"
            textColor={colors.onSurfaceVariant}
            onPress={() => {
              posthog.capture("action_reset", { previous_state: "inProgress" });
              updateState("notStarted");
            }}
          >
            {t("buttons.remove")}
          </Button>
          {hasKnownSavings(action) ? (
            <Button
              mode="text"
              icon="pencil"
              onPress={() => {
                posthog.capture("action_profile_update_opened", {
                  category: action.category,
                });
                navigate("Home", {
                  screen: categoryProfileScreens[action.category],
                });
              }}
            >
              {t("buttons.updateProfile")}
            </Button>
          ) : (
            <Button
              mode="text"
              icon="check"
              onPress={() => {
                posthog.capture("action_done");
                updateState("done");
              }}
            >
              {t("buttons.done")}
            </Button>
          )}
        </Card.Actions>
      );

    // Done by the footprint, it follows the answers: no button to undo it.
    case "done":
      if (action.doneBy !== "user") return null;
      return (
        <Card.Actions>
          <Button
            mode="text"
            icon="restore"
            onPress={() => {
              posthog.capture("action_resumed");
              updateState("inProgress");
            }}
          >
            {t("buttons.resume")}
          </Button>
        </Card.Actions>
      );

    case "skipped":
      return (
        <Card.Actions>
          <Button
            mode="text"
            icon="restore"
            onPress={() => {
              posthog.capture("action_reset", { previous_state: "skipped" });
              updateState("notStarted");
            }}
          >
            {t("buttons.restore")}
          </Button>
        </Card.Actions>
      );
  }
};
