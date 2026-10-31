import { FootprintsHistoryStubRepository } from "@carbonFootprint/data/repositories/footprintsHistory.stub.repository";
import { FootprintsHistory } from "@carbonFootprint/domain/entities/history/FootprintSnapshot";
import { createDeleteFootprintsSnapshot } from "@carbonFootprint/domain/usecases/history/deleteFootprintsSnapshot";

const history: FootprintsHistory = [
  { date: "2025-06-01", total: 9200, imported: true },
  { date: "2026-03-12", total: 8800, imported: true },
];

describe("createDeleteFootprintsSnapshot", () => {
  let historyRepository: FootprintsHistoryStubRepository;
  let deleteFootprintsSnapshot: (date: string) => boolean;

  beforeEach(() => {
    historyRepository = new FootprintsHistoryStubRepository();
    historyRepository.history = history;
    ({ deleteFootprintsSnapshot } =
      createDeleteFootprintsSnapshot(historyRepository));
  });

  it("removes the entry of that date", () => {
    expect(deleteFootprintsSnapshot("2025-06-01")).toBe(true);
    expect(historyRepository.history).toEqual(history.slice(1));
  });

  it("keeps the current footprint", () => {
    expect(deleteFootprintsSnapshot("2026-03-12")).toBe(false);
    expect(historyRepository.history).toEqual(history);
  });
});
