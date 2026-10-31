import { useNavigation } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { Button } from "react-native-paper";

import { EmissionsNavigatorProp } from "@app/EmissionsNavigator";

export const HistoryManagementButton = () => {
  const { t } = useTranslation("emissions");
  const navigation = useNavigation<EmissionsNavigatorProp>();

  return (
    <Button
      mode="text"
      icon="pencil-outline"
      style={{ alignSelf: "center" }}
      onPress={() => navigation.navigate("HistoryManagement")}
    >
      {t("history.manageButton")}
    </Button>
  );
};
