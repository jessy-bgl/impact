import { useContext, useEffect } from "react";
import { AppState } from "react-native";

import { posthog } from "@common/config/posthog";
import { UsecasesContext } from "@common/context/UsecasesContext";
import { useAppStore } from "@common/store/useStore";

/** Keeps the scheduled reminders in line with the settings and the data. */
export const useReminderScheduling = () => {
  const { rescheduleReminders, syncEngineWithStoredActions } =
    useContext(UsecasesContext);

  const settings = useAppStore((state) => state.reminders);

  // An action in progress the footprint now shows done must leave the
  // reminders, without waiting for the actions screen to synchronize it.
  const footprints = useAppStore((state) => state.footprints);
  const remindsActions = settings.actions.enabled;
  useEffect(() => {
    if (!remindsActions) return;
    // Deferred: the synchronization is heavy and synchronous.
    const timeout = setTimeout(syncEngineWithStoredActions, 0);
    return () => clearTimeout(timeout);
  }, [syncEngineWithStoredActions, remindsActions, footprints]);

  const inProgressActions = useAppStore((state) =>
    state.actions
      .filter((action) => action.state === "inProgress")
      .map((action) => `${action.id}:${action.startedAt ?? ""}`)
      .join("|"),
  );

  const lastFootprintDay = useAppStore(
    (state) =>
      state.footprintsHistory[state.footprintsHistory.length - 1]?.date,
  );

  useEffect(() => {
    reschedule(rescheduleReminders);
  }, [rescheduleReminders, settings, inProgressActions, lastFootprintDay]);

  // Moves the planning horizon forward.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") reschedule(rescheduleReminders);
    });
    return () => subscription.remove();
  }, [rescheduleReminders]);
};

const reschedule = (rescheduleReminders: () => Promise<void>) =>
  rescheduleReminders().catch((error) => {
    console.error("Reminders scheduling error:", error);
    posthog.captureException(new Error("reminders_scheduling_failed"));
  });
