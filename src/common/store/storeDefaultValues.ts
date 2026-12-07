import { AdemeComputeEngine } from "@carbonFootprint/domain/entities/engine/AdemeComputeEngine";
import { AppStore } from "@common/store/store";
import { defaultReminderSettings } from "@reminders/domain/entities/ReminderSettings";

const ademeComputeEngine = new AdemeComputeEngine();

export const defaultAppStoreValues: AppStore = {
  theme: "auto",
  shouldShowIntro: {
    app: true,
    profile: true,
    actions: true,
  },
  profile: {
    ademe: {},
    completion: {
      transport: {
        car: false,
        otherTransport: false,
        plane: false,
        publicTransport: false,
        twoWheeler: false,
      },
      food: {
        drinks: false,
        meals: false,
        waste: false,
      },
      housing: {
        energy: false,
        home: false,
        leisure: false,
      },
      everydayThings: {
        clothes: false,
        digital: false,
        furniture: false,
        hobbies: false,
        householdAppliances: false,
        pets: false,
        tobacco: false,
      },
      societalServices: {
        publicServices: true,
        merchantServices: true,
      },
    },
    completionVersions: {
      transport: {},
      food: {},
      housing: {},
      everydayThings: {},
      societalServices: {},
    },
  },
  footprints: {
    transport: ademeComputeEngine.computeTransportFootprint(),
    food: ademeComputeEngine.computeFoodFootprint(),
    housing: ademeComputeEngine.computeHousingFootprint(),
    everydayThings: ademeComputeEngine.computeEverydayThingsFootprint(),
    societalServices: ademeComputeEngine.computeSocietalServicesFootprint(),
  },
  footprintsHistory: [],
  actions: [],
  analyticsConsent: {
    state: "unset",
    decidedAt: null,
    policyVersion: null,
  },
  reminders: defaultReminderSettings,
};
