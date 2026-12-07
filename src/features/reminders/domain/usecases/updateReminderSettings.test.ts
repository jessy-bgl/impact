import { AnalyticsStubRepository } from "@consent/data/repositories/analytics.stub.repository";
import { ConsentStubRepository } from "@consent/data/repositories/consent.stub.repository";
import { createCaptureAnalyticsEvent } from "@consent/domain/usecases/captureAnalyticsEvent";
import { NotificationsStubRepository } from "@reminders/data/repositories/notifications.stub.repository";
import { ReminderSettingsStubRepository } from "@reminders/data/repositories/reminderSettings.stub.repository";
import {
  defaultReminderSettings,
  ReminderSettings,
} from "@reminders/domain/entities/ReminderSettings";
import { createUpdateReminderSettings } from "@reminders/domain/usecases/updateReminderSettings";

describe("updateReminderSettings", () => {
  let settingsRepository: ReminderSettingsStubRepository;
  let notificationsRepository: NotificationsStubRepository;
  let consentRepository: ConsentStubRepository;
  let analyticsRepository: AnalyticsStubRepository;
  let updateReminderSettings: ReturnType<
    typeof createUpdateReminderSettings
  >["updateReminderSettings"];

  const withFootprintReminder: ReminderSettings = {
    ...defaultReminderSettings,
    footprint: { enabled: true, intervalMonths: 6 },
  };

  beforeEach(() => {
    settingsRepository = new ReminderSettingsStubRepository();
    notificationsRepository = new NotificationsStubRepository();
    notificationsRepository.permission = "undetermined";
    consentRepository = new ConsentStubRepository();
    analyticsRepository = new AnalyticsStubRepository();
    const { captureAnalyticsEvent } = createCaptureAnalyticsEvent(
      consentRepository,
      analyticsRepository,
    );
    ({ updateReminderSettings } = createUpdateReminderSettings(
      settingsRepository,
      notificationsRepository,
      captureAnalyticsEvent,
    ));
  });

  it("saves the settings once the user allows notifications", async () => {
    const result = await updateReminderSettings(withFootprintReminder);

    expect(result).toBe("updated");
    expect(notificationsRepository.requestCount).toBe(1);
    expect(settingsRepository.settings).toEqual(withFootprintReminder);
  });

  it("keeps the reminder off when the user refuses notifications", async () => {
    notificationsRepository.answer = "denied";

    const result = await updateReminderSettings(withFootprintReminder);

    expect(result).toBe("permissionDenied");
    expect(settingsRepository.settings).toEqual(defaultReminderSettings);
  });

  it("does not ask again once notifications are allowed", async () => {
    notificationsRepository.permission = "granted";

    await updateReminderSettings(withFootprintReminder);

    expect(notificationsRepository.requestCount).toBe(0);
  });

  it("does not ask for notifications to turn reminders off", async () => {
    settingsRepository.settings = withFootprintReminder;

    await updateReminderSettings(defaultReminderSettings);

    expect(notificationsRepository.requestCount).toBe(0);
    expect(settingsRepository.settings).toEqual(defaultReminderSettings);
  });

  it("captures the new settings when analytics are granted", async () => {
    consentRepository.analyticsConsent.state = "granted";

    await updateReminderSettings(withFootprintReminder);

    expect(analyticsRepository.events).toEqual([
      {
        event: "reminders_settings_changed",
        properties: {
          footprint_enabled: true,
          footprint_interval_months: 6,
          actions_enabled: defaultReminderSettings.actions.enabled,
          actions_interval_weeks: defaultReminderSettings.actions.intervalWeeks,
          hour: defaultReminderSettings.time.hour,
        },
      },
    ]);
  });
});
