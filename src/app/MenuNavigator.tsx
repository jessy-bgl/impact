import {
  createStackNavigator,
  StackNavigationProp,
} from "@react-navigation/stack";
import { useTranslation } from "react-i18next";

import { DataPolicy } from "@app/pages/DataPolicy";
import { Menu } from "@app/pages/Menu";
import { Sources } from "@app/pages/Sources";
import { ThemeSetting } from "@app/pages/ThemeSetting";
import { RemindersSetting } from "@reminders/view/screens/RemindersSetting";

type MenuStackParamList = {
  MenuHome: undefined;
  ThemeSetting: undefined;
  RemindersSetting: undefined;
  DataPolicy: undefined;
  Sources: undefined;
};

export type MenuNavigationProp = StackNavigationProp<MenuStackParamList>;

const MenuStack = createStackNavigator<MenuStackParamList>();

export const MenuNavigator = () => {
  const { t } = useTranslation("pages");

  return (
    <MenuStack.Navigator initialRouteName="MenuHome">
      <MenuStack.Screen
        name="MenuHome"
        component={Menu}
        options={{ title: t("Menu") }}
      />
      <MenuStack.Screen
        name="ThemeSetting"
        component={ThemeSetting}
        options={{ title: t("Theme") }}
      />
      <MenuStack.Screen
        name="RemindersSetting"
        component={RemindersSetting}
        options={{ title: t("Reminders") }}
      />
      <MenuStack.Screen
        name="DataPolicy"
        component={DataPolicy}
        options={{ title: t("DataPolicy") }}
      />
      <MenuStack.Screen
        name="Sources"
        component={Sources}
        options={{ title: t("Sources") }}
      />
    </MenuStack.Navigator>
  );
};
