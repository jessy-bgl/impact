import {
  ImportedSnapshotError,
  ImportedSnapshotInput,
  insertImportedSnapshot,
  lastImportableDay,
  toDayKey,
} from "@carbonFootprint/domain/entities/history/FootprintSnapshot";
import { isProfileCompleted } from "@carbonFootprint/domain/entities/profile/profileCompletion";
import { FootprintsHistoryRepository } from "@carbonFootprint/domain/repositories/footprintsHistory.repository";
import { ProfileRepository } from "@carbonFootprint/domain/repositories/profile.repository";
import { Clock } from "@common/domain/Clock";

export type AddImportedSnapshotResult =
  "added" | "profileIncomplete" | ImportedSnapshotError;

/** Adds a past footprint, e.g. one estimated in another app. */
export const createAddImportedFootprintsSnapshot = (
  clock: Clock,
  profileRepository: ProfileRepository,
  footprintsHistoryRepository: FootprintsHistoryRepository,
) => {
  const addImportedFootprintsSnapshot = (
    input: ImportedSnapshotInput,
  ): AddImportedSnapshotResult => {
    // Tracking only starts once the profile is complete.
    if (!isProfileCompleted(profileRepository.fetchProfileCompletion()))
      return "profileIncomplete";

    const result = insertImportedSnapshot(
      footprintsHistoryRepository.fetchHistory(),
      input,
      toDayKey(clock.now()),
    );
    if ("error" in result) return result.error;

    footprintsHistoryRepository.saveHistory(result.history);
    return "added";
  };

  const fetchLastImportableDay = (): string =>
    lastImportableDay(
      footprintsHistoryRepository.fetchHistory(),
      toDayKey(clock.now()),
    );

  return { addImportedFootprintsSnapshot, fetchLastImportableDay };
};
