import { FootprintsHistoryStubRepository } from "@carbonFootprint/data/repositories/footprintsHistory.stub.repository";
import { ProfileStubRepository } from "@carbonFootprint/data/repositories/profile.stub.repository";
import { profileSections } from "@carbonFootprint/domain/entities/profile/profileSections";
import { createAddImportedFootprintsSnapshot } from "@carbonFootprint/domain/usecases/history/addImportedFootprintsSnapshot";
import { ClockStub } from "@common/data/clock.stub";

const recorded = {
  date: "2026-03-12",
  footprints: {
    transport: 3100,
    food: 2400,
    housing: 3500,
    everydayThings: 1200,
    societalServices: 1500,
  },
};

describe("createAddImportedFootprintsSnapshot", () => {
  let clock: ClockStub;
  let profileRepository: ProfileStubRepository;
  let historyRepository: FootprintsHistoryStubRepository;
  let usecases: ReturnType<typeof createAddImportedFootprintsSnapshot>;

  const completeProfile = () =>
    Object.values(profileSections).forEach(({ category, subCategory }) =>
      profileRepository.updateProfileCompletion(category, subCategory, true),
    );

  beforeEach(() => {
    clock = new ClockStub();
    clock.current = new Date(2026, 7, 18, 10, 0);
    profileRepository = new ProfileStubRepository();
    historyRepository = new FootprintsHistoryStubRepository();
    historyRepository.history = [recorded];

    usecases = createAddImportedFootprintsSnapshot(
      clock,
      profileRepository,
      historyRepository,
    );
  });

  it("refuses while the profile is incomplete", () => {
    expect(
      usecases.addImportedFootprintsSnapshot({
        date: "2025-06-01",
        total: 9200,
      }),
    ).toBe("profileIncomplete");
    expect(historyRepository.history).toEqual([recorded]);
  });

  it("saves the imported snapshot before the recorded ones", () => {
    completeProfile();

    expect(
      usecases.addImportedFootprintsSnapshot({
        date: "2025-06-01",
        total: 9200.4,
      }),
    ).toBe("added");
    expect(historyRepository.history).toEqual([
      { date: "2025-06-01", total: 9200, imported: true },
      recorded,
    ]);
  });

  it("reports why an import is refused, saving nothing", () => {
    completeProfile();

    expect(
      usecases.addImportedFootprintsSnapshot({
        date: recorded.date,
        total: 9200,
      }),
    ).toBe("dateTooRecent");
    expect(historyRepository.history).toEqual([recorded]);
  });

  it("offers the day before the latest entry as the last importable one", () => {
    expect(usecases.fetchLastImportableDay()).toBe("2026-03-11");
  });

  it("offers yesterday on an empty history", () => {
    historyRepository.history = [];

    expect(usecases.fetchLastImportableDay()).toBe("2026-08-17");
  });
});
