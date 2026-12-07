// The real module warns on import that Expo Go lacks push notifications. Tests
// go through NotificationsStubRepository: only the imported names are needed.
export const SchedulableTriggerInputTypes = { DATE: "date" };
export const AndroidImportance = { DEFAULT: 3 };
export const getPermissionsAsync = async () => ({ status: "undetermined" });
export const requestPermissionsAsync = async () => ({ status: "undetermined" });
export const setNotificationChannelAsync = async () => null;
export const cancelAllScheduledNotificationsAsync = async () => {};
export const scheduleNotificationAsync = async () => "";
export const setNotificationHandler = () => {};
export const useLastNotificationResponse = () => undefined;
export const clearLastNotificationResponse = () => {};
