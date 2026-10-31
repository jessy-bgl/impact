import { EverydayThingsFootprint } from "@carbonFootprint/domain/entities/footprints/EverydayThingsFootprint";
import { FoodFootprint } from "@carbonFootprint/domain/entities/footprints/FoodFootprint";
import { Footprints } from "@carbonFootprint/domain/entities/footprints/Footprints";
import { HousingFootprint } from "@carbonFootprint/domain/entities/footprints/HousingFootprint";
import { SocietalServicesFootprint } from "@carbonFootprint/domain/entities/footprints/SocietalServicesFootprint";
import { TransportFootprint } from "@carbonFootprint/domain/entities/footprints/TransportFootprint";
import {
  buildSnapshot,
  deleteSnapshot,
  FootprintsHistory,
  footprintsOf,
  haveSameFootprints,
  insertImportedSnapshot,
  lastImportableDay,
  parseDayKey,
  toDayKey,
  totalOf,
  upsertSnapshot,
} from "@carbonFootprint/domain/entities/history/FootprintSnapshot";

const snapshot = (
  date: string,
  transport: number,
  food = 0,
  housing = 0,
  everydayThings = 0,
  societalServices = 0,
) => ({
  date,
  footprints: {
    transport,
    food,
    housing,
    everydayThings,
    societalServices,
  },
});

describe("toDayKey", () => {
  it.each([
    ["2026-03-12T10:00:00", "2026-03-12"],
    ["2026-01-05T00:00:00", "2026-01-05"],
    ["2026-12-31T23:59:59", "2026-12-31"],
  ])("maps %s to %s", (input, expected) => {
    expect(toDayKey(new Date(input))).toBe(expected);
  });

  // The regression this guards: an evening answer in summer is already the next
  // day in UTC, so `toISOString().slice(0, 10)` would file it under 19 August.
  it("keys on the local day, not the UTC day", () => {
    const summerEvening = new Date(2026, 7, 18, 23, 30);

    expect(toDayKey(summerEvening)).toBe("2026-08-18");
  });
});

describe("parseDayKey", () => {
  it.each(["2026-03-12", "2026-01-05", "2026-12-31"])(
    "round-trips %s through toDayKey",
    (dayKey) => {
      expect(toDayKey(parseDayKey(dayKey))).toBe(dayKey);
    },
  );

  it("builds a local midnight, so formatting never shifts the day", () => {
    const date = parseDayKey("2026-03-12");

    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([
      2026, 2, 12,
    ]);
    expect(date.getHours()).toBe(0);
  });
});

const importedTotal = (date: string, total: number) => ({
  date,
  total,
  imported: true as const,
});

const importedDetail = (date: string, transport: number) => ({
  ...snapshot(date, transport),
  imported: true as const,
});

describe("totalOf", () => {
  it("sums every category", () => {
    expect(totalOf(snapshot("2026-03-12", 3100, 2400, 3500, 1200, 1500))).toBe(
      11700,
    );
  });

  it("reads the total of an imported total-only snapshot", () => {
    expect(totalOf(importedTotal("2025-06-01", 9200))).toBe(9200);
  });
});

describe("footprintsOf", () => {
  it("returns the category split of a detailed snapshot", () => {
    expect(footprintsOf(snapshot("2026-03-12", 100))).toEqual(
      snapshot("2026-03-12", 100).footprints,
    );
  });

  it("returns null for an imported total-only snapshot", () => {
    expect(footprintsOf(importedTotal("2025-06-01", 9200))).toBeNull();
  });
});

describe("haveSameFootprints", () => {
  it("ignores the date", () => {
    expect(
      haveSameFootprints(
        snapshot("2026-03-12", 100),
        snapshot("2026-05-14", 100),
      ),
    ).toBe(true);
  });

  it("is false as soon as one category differs", () => {
    expect(
      haveSameFootprints(
        snapshot("2026-03-12", 100, 200),
        snapshot("2026-03-12", 100, 201),
      ),
    ).toBe(false);
  });
});

describe("buildSnapshot", () => {
  const footprints = (): Footprints => ({
    transport: new TransportFootprint({ carFootprint: 3100 }),
    food: new FoodFootprint({ mealsFootprint: 2400 }),
    housing: new HousingFootprint({ homeFootprint: 3500 }),
    everydayThings: new EverydayThingsFootprint({ clothesFootprint: 1200 }),
    societalServices: new SocietalServicesFootprint({
      publicServicesFootprint: 1500,
    }),
  });

  it("reads the annual footprint of every category", () => {
    expect(buildSnapshot("2026-03-12", footprints())).toEqual(
      snapshot("2026-03-12", 3100, 2400, 3500, 1200, 1500),
    );
  });

  // What a rehydrated store looks like: plain objects whose `annualFootprint`
  // getter did not survive JSON serialisation.
  it("returns null when a category total is not a finite number", () => {
    const rehydrated = {
      ...footprints(),
      housing: { homeFootprint: 3500 } as unknown as HousingFootprint,
    };

    expect(buildSnapshot("2026-03-12", rehydrated)).toBeNull();
  });
});

describe("upsertSnapshot", () => {
  it("appends the first snapshot to an empty history", () => {
    expect(upsertSnapshot([], snapshot("2026-03-12", 100))).toEqual([
      snapshot("2026-03-12", 100),
    ]);
  });

  it("appends a new day whose footprints changed", () => {
    const history = [snapshot("2026-03-12", 100)];

    expect(upsertSnapshot(history, snapshot("2026-05-14", 90))).toEqual([
      snapshot("2026-03-12", 100),
      snapshot("2026-05-14", 90),
    ]);
  });

  it("replaces the day's entry when the value changed on the same day", () => {
    const history = [snapshot("2026-03-12", 100), snapshot("2026-05-14", 90)];

    expect(upsertSnapshot(history, snapshot("2026-05-14", 80))).toEqual([
      snapshot("2026-03-12", 100),
      snapshot("2026-05-14", 80),
    ]);
  });

  it("has nothing to write for a new day with unchanged footprints", () => {
    const history = [snapshot("2026-03-12", 100)];

    expect(upsertSnapshot(history, snapshot("2026-05-14", 100))).toBeNull();
  });

  it("has nothing to write when re-recording the day with the same value", () => {
    const history = [snapshot("2026-03-12", 100), snapshot("2026-05-14", 90)];

    expect(upsertSnapshot(history, snapshot("2026-05-14", 90))).toBeNull();
  });

  // Answering, then undoing the answer within the same day must not leave two
  // consecutive identical points behind.
  it("drops the day's entry when it is edited back to the previous day's value", () => {
    const history = [snapshot("2026-03-12", 100), snapshot("2026-05-14", 90)];

    expect(upsertSnapshot(history, snapshot("2026-05-14", 100))).toEqual([
      snapshot("2026-03-12", 100),
    ]);
  });

  it("has nothing to write for a day before the latest entry", () => {
    const history = [snapshot("2026-05-14", 90), snapshot("2026-05-15", 80)];

    expect(upsertSnapshot(history, snapshot("2026-05-14", 70))).toBeNull();
  });

  it("never mutates the history it is given", () => {
    const history = [snapshot("2026-03-12", 100)];

    upsertSnapshot(history, snapshot("2026-05-14", 90));

    expect(history).toEqual([snapshot("2026-03-12", 100)]);
  });
});

describe("upsertSnapshot after an import", () => {
  it("appends a recorded snapshot even when it matches an imported one", () => {
    const history = [importedDetail("2025-06-01", 100)];

    expect(upsertSnapshot(history, snapshot("2026-03-12", 100))).toEqual([
      importedDetail("2025-06-01", 100),
      snapshot("2026-03-12", 100),
    ]);
  });
});

describe("lastImportableDay", () => {
  it("is the day before the latest entry", () => {
    const history = [snapshot("2026-03-12", 100), snapshot("2026-05-14", 90)];

    expect(lastImportableDay(history, "2026-08-18")).toBe("2026-05-13");
  });

  it("is yesterday on an empty history", () => {
    expect(lastImportableDay([], "2026-03-01")).toBe("2026-02-28");
  });
});

describe("insertImportedSnapshot", () => {
  const today = "2026-08-18";
  const history: FootprintsHistory = [
    snapshot("2026-03-12", 100),
    snapshot("2026-05-14", 90),
  ];

  it.each([
    ["before every entry", "2025-06-01", 0],
    ["between two entries", "2026-04-01", 1],
  ])("inserts a total %s, keeping the history sorted", (_, date, index) => {
    const result = insertImportedSnapshot(
      history,
      { date, total: 9200 },
      today,
    );

    expect(result).toEqual({
      history: [
        ...history.slice(0, index),
        importedTotal(date, 9200),
        ...history.slice(index),
      ],
    });
  });

  it("appends to an empty history", () => {
    expect(
      insertImportedSnapshot([], { date: "2026-08-17", total: 9200 }, today),
    ).toEqual({ history: [importedTotal("2026-08-17", 9200)] });
  });

  it("stores a detailed import with rounded categories", () => {
    const { footprints } = snapshot("2025-06-01", 3100.4, 2399.6, 0, 0, 0);

    expect(
      insertImportedSnapshot(
        history,
        { date: "2025-06-01", footprints },
        today,
      ),
    ).toEqual({
      history: [
        {
          ...snapshot("2025-06-01", 3100, 2400),
          imported: true,
        },
        ...history,
      ],
    });
  });

  it.each([
    ["the latest entry's day", "2026-05-14"],
    ["a day after the latest entry", "2026-06-01"],
  ])("refuses %s", (_, date) => {
    expect(
      insertImportedSnapshot(history, { date, total: 9200 }, today),
    ).toEqual({ error: "dateTooRecent" });
  });

  it("refuses a day that already has an entry", () => {
    expect(
      insertImportedSnapshot(
        history,
        { date: "2026-03-12", total: 9200 },
        today,
      ),
    ).toEqual({ error: "dateTaken" });
  });

  it.each([
    ["a zero total", { total: 0 }],
    ["a negative total", { total: -1 }],
    ["a non-finite total", { total: Number.NaN }],
    ["all-zero categories", { footprints: snapshot("", 0).footprints }],
    ["a negative category", { footprints: snapshot("", 100, -1).footprints }],
  ])("refuses %s", (_, values) => {
    expect(
      insertImportedSnapshot(history, { date: "2025-06-01", ...values }, today),
    ).toEqual({ error: "invalidValue" });
  });
});

describe("deleteSnapshot", () => {
  const history: FootprintsHistory = [
    importedTotal("2025-06-01", 9200),
    snapshot("2026-03-12", 100),
    snapshot("2026-05-14", 90),
  ];

  it.each(["2025-06-01", "2026-03-12"])("removes the entry of %s", (date) => {
    expect(deleteSnapshot(history, date)).toEqual(
      history.filter((entry) => entry.date !== date),
    );
  });

  it("keeps the latest entry, the current footprint", () => {
    expect(deleteSnapshot(history, "2026-05-14")).toBeNull();
  });

  it("has nothing to delete for an unknown date", () => {
    expect(deleteSnapshot(history, "2026-04-01")).toBeNull();
  });
});
