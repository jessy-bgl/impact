import { NavigationContainerRefWithCurrent } from "@react-navigation/native";
import * as Notifications from "expo-notifications";
import { useEffect } from "react";

import { AppTabParamList } from "@app/AppNavigator";

/** Opens the screen a tapped reminder is about, once the tabs are shown. */
export const useReminderNavigation = (
  navigationRef: NavigationContainerRefWithCurrent<AppTabParamList>,
  canNavigate: boolean,
) => {
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!response || !canNavigate) return;
    const { kind } = response.notification.request.content.data ?? {};
    if (kind === "footprint")
      navigationRef.navigate("Home", { screen: "Profile" });
    else if (kind === "action")
      navigationRef.navigate("Actions", { screen: "inProgressActions" });
    Notifications.clearLastNotificationResponse();
  }, [response, canNavigate, navigationRef]);
};
