import { createContext } from "react";

import { ActionContentsNgcRepository } from "@carbonFootprint/data/repositories/actionContents.ngc.repository";
import { ActionsStoreRepository } from "@carbonFootprint/data/repositories/actions.store.repository";
import { ActionsStubRepository } from "@carbonFootprint/data/repositories/actions.stub.repository";
import { FootprintsStoreRepository } from "@carbonFootprint/data/repositories/footprints.store.repository";
import { FootprintsHistoryStoreRepository } from "@carbonFootprint/data/repositories/footprintsHistory.store.repository";
import { IntroStoreRepository } from "@carbonFootprint/data/repositories/intro.store.repository";
import { ProfileStoreRepository } from "@carbonFootprint/data/repositories/profile.store.repository";
import { AdemeComputeEngine } from "@carbonFootprint/domain/entities/engine/AdemeComputeEngine";
import { ComputeEngine } from "@carbonFootprint/domain/entities/engine/ComputeEngine";
import { ActionContentsRepository } from "@carbonFootprint/domain/repositories/actionContents.repository";
import { ActionsRepository } from "@carbonFootprint/domain/repositories/actions.repository";
import { FootprintsRepository } from "@carbonFootprint/domain/repositories/footprints.repository";
import { FootprintsHistoryRepository } from "@carbonFootprint/domain/repositories/footprintsHistory.repository";
import { IntroRepository } from "@carbonFootprint/domain/repositories/intro.repository";
import { ProfileRepository } from "@carbonFootprint/domain/repositories/profile.repository";
import { createFetchActionContent } from "@carbonFootprint/domain/usecases/actions/fetchActionContent";
import { createSyncEngineWithStoredActions } from "@carbonFootprint/domain/usecases/actions/syncEngineWithStoredActions";
import { createUpdateActionState } from "@carbonFootprint/domain/usecases/actions/updateActionState";
import { createComputeAnnualFootprint } from "@carbonFootprint/domain/usecases/footprints/computeAnnualFootprint";
import { createComputeFrenchAverageFootprint } from "@carbonFootprint/domain/usecases/footprints/computeFrenchAverageFootprint";
import { createUpdateFootprint } from "@carbonFootprint/domain/usecases/footprints/updateFootprint";
import { createAddImportedFootprintsSnapshot } from "@carbonFootprint/domain/usecases/history/addImportedFootprintsSnapshot";
import { createDeleteFootprintsSnapshot } from "@carbonFootprint/domain/usecases/history/deleteFootprintsSnapshot";
import { createRecordFootprintsSnapshot } from "@carbonFootprint/domain/usecases/history/recordFootprintsSnapshot";
import { createUpdateShowIntro } from "@carbonFootprint/domain/usecases/intro/updateShowIntro";
import { createFetchQuestions } from "@carbonFootprint/domain/usecases/profile/fetchQuestions";
import { createSyncFootprintsProfileWithEngine } from "@carbonFootprint/domain/usecases/profile/syncFootprintsProfileWithEngine";
import { createUpdateProfile } from "@carbonFootprint/domain/usecases/profile/updateProfile";
import { isTestMode } from "@common/constants";
import { ClockStub } from "@common/data/clock.stub";
import { SystemClock } from "@common/data/system.clock";
import { Clock } from "@common/domain/Clock";
import { useAppStore } from "@common/store/useStore";
import { AnalyticsPostHogRepository } from "@consent/data/repositories/analytics.posthog.repository";
import { AnalyticsStubRepository } from "@consent/data/repositories/analytics.stub.repository";
import { ConsentStoreRepository } from "@consent/data/repositories/consent.store.repository";
import { ConsentStubRepository } from "@consent/data/repositories/consent.stub.repository";
import { AnalyticsRepository } from "@consent/domain/repositories/analytics.repository";
import { ConsentRepository } from "@consent/domain/repositories/consent.repository";
import { createCaptureAnalyticsEvent } from "@consent/domain/usecases/captureAnalyticsEvent";
import { createGrantAnalyticsConsent } from "@consent/domain/usecases/grantAnalyticsConsent";
import { createRevokeAnalyticsConsent } from "@consent/domain/usecases/revokeAnalyticsConsent";
import { NotificationsExpoRepository } from "@reminders/data/repositories/notifications.expo.repository";
import { NotificationsStubRepository } from "@reminders/data/repositories/notifications.stub.repository";
import { ReminderSettingsStoreRepository } from "@reminders/data/repositories/reminderSettings.store.repository";
import { NotificationsRepository } from "@reminders/domain/repositories/notifications.repository";
import { ReminderSettingsRepository } from "@reminders/domain/repositories/reminderSettings.repository";
import { createRescheduleReminders } from "@reminders/domain/usecases/rescheduleReminders";
import { createUpdateReminderSettings } from "@reminders/domain/usecases/updateReminderSettings";
import { AppDataStoreRepository } from "@settings/data/repositories/appData.store.repository";
import { SettingsStoreRepository } from "@settings/data/repositories/settings.store.repository";
import { AppDataRepository } from "@settings/domain/repositories/appData.repository";
import { SettingsRepository } from "@settings/domain/repositories/settings.repository";
import { createClearLocalData } from "@settings/domain/usecases/clearLocalData";
import { createSetTheme } from "@settings/domain/usecases/setTheme";

export interface Repositories {
  clock: Clock;
  computeEngine: ComputeEngine;
  profileRepository: ProfileRepository;
  footprintsRepository: FootprintsRepository;
  footprintsHistoryRepository: FootprintsHistoryRepository;
  actionsRepository: ActionsRepository;
  actionContentsRepository: ActionContentsRepository;
  introRepository: IntroRepository;
  settingsRepository: SettingsRepository;
  consentRepository: ConsentRepository;
  analyticsRepository: AnalyticsRepository;
  appDataRepository: AppDataRepository;
  reminderSettingsRepository: ReminderSettingsRepository;
  notificationsRepository: NotificationsRepository;
}

const initRealRepositories = () => ({
  clock: new SystemClock(),
  computeEngine: new AdemeComputeEngine(),
  profileRepository: new ProfileStoreRepository(useAppStore),
  footprintsRepository: new FootprintsStoreRepository(useAppStore),
  footprintsHistoryRepository: new FootprintsHistoryStoreRepository(
    useAppStore,
  ),
  actionsRepository: new ActionsStoreRepository(useAppStore),
  actionContentsRepository: new ActionContentsNgcRepository(),
  introRepository: new IntroStoreRepository(useAppStore),
  settingsRepository: new SettingsStoreRepository(useAppStore),
  consentRepository: new ConsentStoreRepository(useAppStore),
  analyticsRepository: new AnalyticsPostHogRepository(),
  appDataRepository: new AppDataStoreRepository(useAppStore),
  reminderSettingsRepository: new ReminderSettingsStoreRepository(useAppStore),
  notificationsRepository: new NotificationsExpoRepository(),
});

export const initFakeRepositories = () => ({
  clock: new ClockStub(),
  computeEngine: new AdemeComputeEngine(),
  profileRepository: new ProfileStoreRepository(useAppStore),
  footprintsRepository: new FootprintsStoreRepository(useAppStore),
  footprintsHistoryRepository: new FootprintsHistoryStoreRepository(
    useAppStore,
  ),
  actionsRepository: new ActionsStubRepository(),
  actionContentsRepository: new ActionContentsNgcRepository(),
  introRepository: new IntroStoreRepository(useAppStore),
  settingsRepository: new SettingsStoreRepository(useAppStore),
  consentRepository: new ConsentStubRepository(),
  analyticsRepository: new AnalyticsStubRepository(),
  appDataRepository: new AppDataStoreRepository(useAppStore),
  reminderSettingsRepository: new ReminderSettingsStoreRepository(useAppStore),
  notificationsRepository: new NotificationsStubRepository(),
});

const repositories: Repositories = isTestMode
  ? initFakeRepositories()
  : initRealRepositories();

const initUsecases = (repositories: Repositories) => {
  const {
    clock,
    computeEngine,
    profileRepository,
    footprintsRepository,
    footprintsHistoryRepository,
    actionsRepository,
    actionContentsRepository,
    introRepository,
    settingsRepository,
    consentRepository,
    analyticsRepository,
    appDataRepository,
    reminderSettingsRepository,
    notificationsRepository,
  } = repositories;

  // Built first, and kept out of the usecases: only the engine sync records a
  // snapshot, once it has written a consistent set of footprints.
  const { recordFootprintsSnapshot } = createRecordFootprintsSnapshot(
    clock,
    profileRepository,
    footprintsRepository,
    footprintsHistoryRepository,
  );

  const { syncFootprintsProfileWithEngine } =
    createSyncFootprintsProfileWithEngine(
      computeEngine,
      profileRepository,
      footprintsRepository,
      recordFootprintsSnapshot,
    );

  const { captureAnalyticsEvent } = createCaptureAnalyticsEvent(
    consentRepository,
    analyticsRepository,
  );

  return {
    ...createUpdateActionState(clock, actionsRepository),
    ...createSyncEngineWithStoredActions(computeEngine, actionsRepository),
    ...createFetchActionContent(actionContentsRepository),
    ...createFetchQuestions(computeEngine),
    syncFootprintsProfileWithEngine,
    ...createUpdateProfile(
      computeEngine,
      profileRepository,
      footprintsRepository,
    ),
    ...createComputeAnnualFootprint(),
    ...createComputeFrenchAverageFootprint(computeEngine),
    ...createUpdateFootprint(footprintsRepository),
    ...createAddImportedFootprintsSnapshot(
      clock,
      profileRepository,
      footprintsHistoryRepository,
    ),
    ...createDeleteFootprintsSnapshot(footprintsHistoryRepository),
    ...createUpdateShowIntro(introRepository),
    ...createSetTheme(settingsRepository),
    ...createGrantAnalyticsConsent(consentRepository, analyticsRepository),
    ...createRevokeAnalyticsConsent(consentRepository, analyticsRepository),
    captureAnalyticsEvent,
    ...createClearLocalData(appDataRepository, syncFootprintsProfileWithEngine),
    ...createUpdateReminderSettings(
      reminderSettingsRepository,
      notificationsRepository,
      captureAnalyticsEvent,
    ),
    ...createRescheduleReminders(
      clock,
      reminderSettingsRepository,
      actionsRepository,
      footprintsHistoryRepository,
      notificationsRepository,
    ),
  };
};

const usecases = initUsecases(repositories);

export const UsecasesContext = createContext(usecases);
