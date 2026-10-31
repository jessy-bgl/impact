import { deleteSnapshot } from "@carbonFootprint/domain/entities/history/FootprintSnapshot";
import { FootprintsHistoryRepository } from "@carbonFootprint/domain/repositories/footprintsHistory.repository";

export const createDeleteFootprintsSnapshot = (
  footprintsHistoryRepository: FootprintsHistoryRepository,
) => {
  /** Returns `false` when nothing was deleted, such as on the current footprint. */
  const deleteFootprintsSnapshot = (date: string): boolean => {
    const updatedHistory = deleteSnapshot(
      footprintsHistoryRepository.fetchHistory(),
      date,
    );
    if (!updatedHistory) return false;

    footprintsHistoryRepository.saveHistory(updatedHistory);
    return true;
  };

  return { deleteFootprintsSnapshot };
};
