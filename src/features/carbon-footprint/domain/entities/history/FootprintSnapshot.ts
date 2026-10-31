import {
  footprintCategories,
  FootprintCategory,
  Footprints,
} from "@carbonFootprint/domain/entities/footprints/Footprints";

/**
 * One day's footprints, as plain numbers.
 *
 * Deliberately NOT the `Footprints` classes: their `annualFootprint` is a
 * prototype getter, and anything persisted through AsyncStorage comes back as a
 * bare object where that getter no longer exists. A history made of class
 * instances would rehydrate as a list of `undefined` totals.
 */
export type CategoryFootprints = Record<FootprintCategory, number>;

type DetailedSnapshot = {
  /** Local calendar day, `YYYY-MM-DD`. Primary key of the history. */
  date: string;
  /** kgCO2e/year per category, rounded integers. */
  footprints: CategoryFootprints;
  /** Entered by the user, e.g. from a carbon footprint made in another app. */
  imported?: true;
};

/** An imported footprint that only came with its total. */
type TotalOnlySnapshot = {
  date: string;
  /** kgCO2e/year, rounded integer. */
  total: number;
  imported: true;
};

export type FootprintSnapshot = DetailedSnapshot | TotalOnlySnapshot;

/**
 * Sorted by ascending date, one entry per day at most. The latest entry is the
 * current footprint.
 */
export type FootprintsHistory = FootprintSnapshot[];

/** Below this, there is nothing to draw a trend from and the screen shows an empty state. */
export const MIN_SNAPSHOTS_FOR_CHART = 2;

const pad = (value: number): string => String(value).padStart(2, "0");

/**
 * The day as the user experiences it, in their own timezone.
 *
 * `toISOString().slice(0, 10)` would key on the UTC day instead, filing every
 * French evening answer after 22:00 (summer) under the next day.
 */
export const toDayKey = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/**
 * Inverse of `toDayKey`, for formatting.
 *
 * `new Date("2026-03-12")` would parse as UTC midnight and render as 11 March
 * for anyone west of Greenwich.
 */
export const parseDayKey = (dayKey: string): Date => {
  const [year, month, day] = dayKey.split("-").map(Number);
  return new Date(year, month - 1, day);
};

export const isImported = (snapshot: FootprintSnapshot): boolean =>
  snapshot.imported === true;

/** `null` for an imported total, which has no category split. */
export const footprintsOf = (
  snapshot: FootprintSnapshot,
): CategoryFootprints | null =>
  "footprints" in snapshot ? snapshot.footprints : null;

export const totalOf = (snapshot: FootprintSnapshot): number =>
  "total" in snapshot
    ? snapshot.total
    : footprintCategories.reduce(
        (total, category) => total + snapshot.footprints[category],
        0,
      );

export const haveSameFootprints = (
  a: DetailedSnapshot,
  b: DetailedSnapshot,
): boolean =>
  footprintCategories.every(
    (category) => a.footprints[category] === b.footprints[category],
  );

/**
 * Returns `null` when any category total is not a finite number.
 *
 * That happens in the window between store rehydration and the startup sync:
 * the persisted footprints are bare objects whose `annualFootprint` getter is
 * gone, so they read as `undefined`. Recording then would write a snapshot of
 * `NaN`s over a legitimate history.
 */
export const buildSnapshot = (
  date: string,
  footprints: Footprints,
): DetailedSnapshot | null => {
  const values = {} as CategoryFootprints;

  for (const category of footprintCategories) {
    const value = footprints[category]?.annualFootprint;
    if (typeof value !== "number" || !Number.isFinite(value)) return null;
    values[category] = value;
  }

  return { date, footprints: values };
};

/**
 * Upserts the day's snapshot, keeping the history free of consecutive duplicates.
 *
 * Returns `null` when there is nothing to write, so the caller can skip the
 * store update: without it, every app start would append an identical point and
 * flatten the chart into noise.
 */
export const upsertSnapshot = (
  history: FootprintsHistory,
  snapshot: DetailedSnapshot,
): FootprintsHistory | null => {
  const last = history[history.length - 1];

  // The clock went back (westward travel, a corrected device time). Appending
  // would break the ascending order, then duplicate a date once the clock
  // catches up. Day keys sort lexically, so a string comparison is enough.
  if (last && snapshot.date < last.date) return null;

  // Re-recording the day with an unchanged value: the startup sync does this on
  // every launch, so it must not churn the array reference.
  if (last && last.date === snapshot.date && _isSameRecord(last, snapshot))
    return null;

  const replacesToday = last?.date === snapshot.date;
  const withoutToday = replacesToday ? history.slice(0, -1) : history;

  const previous = withoutToday[withoutToday.length - 1];
  if (previous && _isSameRecord(previous, snapshot))
    // The value is back to the previous day's, so no point is owed. Today's
    // now-redundant entry, if there was one, is dropped rather than duplicated.
    return replacesToday ? withoutToday : null;

  return [...withoutToday, snapshot];
};

/** An imported point is never merged into a recorded one, whatever its values. */
const _isSameRecord = (
  recorded: FootprintSnapshot,
  snapshot: DetailedSnapshot,
): boolean =>
  !isImported(recorded) &&
  "footprints" in recorded &&
  haveSameFootprints(recorded, snapshot);

export type ImportedSnapshotInput = { date: string } & (
  { total: number } | { footprints: CategoryFootprints }
);

export type ImportedSnapshotError =
  "invalidValue" | "dateTooRecent" | "dateTaken";

/**
 * The most recent day a footprint can be imported on: the day before the
 * latest entry, or before today on an empty history. An import any later would
 * take over as the current footprint.
 */
export const lastImportableDay = (
  history: FootprintsHistory,
  today: string,
): string => {
  const latest = history[history.length - 1];
  const day = parseDayKey(latest && latest.date < today ? latest.date : today);
  day.setDate(day.getDate() - 1);
  return toDayKey(day);
};

export const insertImportedSnapshot = (
  history: FootprintsHistory,
  input: ImportedSnapshotInput,
  today: string,
): { history: FootprintsHistory } | { error: ImportedSnapshotError } => {
  const snapshot = _buildImportedSnapshot(input);
  if (!snapshot) return { error: "invalidValue" };

  if (snapshot.date > lastImportableDay(history, today))
    return { error: "dateTooRecent" };

  if (history.some(({ date }) => date === snapshot.date))
    return { error: "dateTaken" };

  const index = history.findIndex(({ date }) => date > snapshot.date);
  return {
    history:
      index === -1
        ? [...history, snapshot]
        : [...history.slice(0, index), snapshot, ...history.slice(index)],
  };
};

const _isValidKg = (value: number): boolean =>
  Number.isFinite(value) && value >= 0;

const _buildImportedSnapshot = (
  input: ImportedSnapshotInput,
): FootprintSnapshot | null => {
  if ("total" in input)
    return _isValidKg(input.total) && input.total > 0
      ? { date: input.date, total: Math.round(input.total), imported: true }
      : null;

  if (!footprintCategories.every((c) => _isValidKg(input.footprints[c])))
    return null;

  const footprints = {} as CategoryFootprints;
  for (const category of footprintCategories)
    footprints[category] = Math.round(input.footprints[category]);

  const snapshot: DetailedSnapshot = {
    date: input.date,
    footprints,
    imported: true,
  };
  return totalOf(snapshot) > 0 ? snapshot : null;
};

/** Returns `null` when the date is not in the history, or is the current footprint. */
export const deleteSnapshot = (
  history: FootprintsHistory,
  date: string,
): FootprintsHistory | null => {
  const index = history.findIndex((snapshot) => snapshot.date === date);
  if (index === -1 || index === history.length - 1) return null;
  return history.filter((_, i) => i !== index);
};
