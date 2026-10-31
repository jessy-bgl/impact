import {
  FootprintCategoryViewModel,
  FootprintViewModels,
} from "@carbonFootprint/domain/entities/footprints/FootprintViewModel";
import { FootprintCategory } from "@carbonFootprint/domain/entities/footprints/Footprints";
import {
  FootprintsHistory,
  FootprintSnapshot,
  footprintsOf,
  isImported,
  MIN_SNAPSHOTS_FOR_CHART,
  totalOf,
} from "@carbonFootprint/domain/entities/history/FootprintSnapshot";

export type HistoryFilter = "all" | FootprintCategory;

export type HistoryPoint = {
  date: string;
  /** kgCO2e/year for the active filter. */
  value: number;
};

export type HistoryTrend = "down" | "up" | "stable";

/**
 * Deltas are rounded to the 0,01 t the history displays: a smaller move would
 * show as `+0,00 t` under an up or down arrow, for a change the user cannot see.
 */
export const HISTORY_DELTA_PRECISION_KG = 10;

export type HistoryVariation = {
  /** The point the current value is compared against. */
  fromDate: string;
  /** Rounded to `HISTORY_DELTA_PRECISION_KG`. */
  deltaKg: number;
  /**
   * Absolute, rounded. The sign lives in `trend`, as in
   * `FrenchAverageComparisonViewModel`. `null` when the reference is zero: a
   * category that was at zero has no meaningful ratio to grow from.
   */
  percentage: number | null;
  trend: HistoryTrend;
};

export type HistorySelection = {
  /** The selected point's own date. */
  date: string;
  /** kgCO2e/year at that date, for the active filter. */
  value: number;
  /**
   * That date read against today: `+0,70 t` means it sat 0.70 t above the
   * current footprint. The mirror image of the view model's `variation`, which
   * reads today against that date.
   */
  variation: HistoryVariation;
  /**
   * Category split at that date. Only the total splits into categories, so this
   * stays `null` under a category filter.
   */
  breakdown: FootprintViewModels | null;
};

/**
 * Why there is no chart to draw. `singleSnapshot` carries the value it has:
 * tracking has started, there is just nothing to draw a trend from yet.
 * `firstSnapshotPending` is a complete profile whose first snapshot has not
 * been recorded yet.
 */
export type HistoryEmptyStateVariant =
  | { name: "incompleteProfile" }
  | { name: "firstSnapshotPending" }
  | { name: "singleSnapshot"; value: number };

export type FootprintsHistoryViewModel = {
  points: HistoryPoint[];
  /** Counted on the whole history, whatever the filter. */
  hasEnoughData: boolean;
  /**
   * Whether the active filter has a trend to draw: an imported total has no
   * category split, so it drops out under a category filter.
   */
  filterHasEnoughData: boolean;
  currentValue: number;
  variation: HistoryVariation | null;
  /**
   * The selected point, or `null` when the default comparison (previous point)
   * applies. Not always what the caller asked for: a selection is dropped on the
   * latest point, or on a date the history no longer holds.
   */
  selection: HistorySelection | null;
};

const valueOf = (
  snapshot: FootprintSnapshot,
  filter: HistoryFilter,
): number | null =>
  filter === "all"
    ? totalOf(snapshot)
    : (footprintsOf(snapshot)?.[filter] ?? null);

const buildBreakdown = (
  snapshot: FootprintSnapshot,
): FootprintViewModels | null => {
  const footprints = footprintsOf(snapshot);
  return footprints
    ? FootprintCategoryViewModel.forCategories(footprints, totalOf(snapshot))
    : null;
};

const buildVariation = (
  from: HistoryPoint,
  to: HistoryPoint,
): HistoryVariation => {
  // `|| 0` folds the `-0` that rounding a small drop produces.
  const deltaKg =
    Math.round((to.value - from.value) / HISTORY_DELTA_PRECISION_KG) *
      HISTORY_DELTA_PRECISION_KG || 0;

  return {
    fromDate: from.date,
    deltaKg,
    percentage:
      from.value === 0
        ? null
        : Math.round((Math.abs(deltaKg) / from.value) * 100),
    trend: deltaKg === 0 ? "stable" : deltaKg < 0 ? "down" : "up",
  };
};

export const buildFootprintsHistoryViewModel = (
  history: FootprintsHistory,
  filter: HistoryFilter,
  selectedDate: string | null,
): FootprintsHistoryViewModel => {
  const plotted = history.flatMap((snapshot) => {
    const value = valueOf(snapshot, filter);
    return value === null ? [] : [{ snapshot, value }];
  });
  const points: HistoryPoint[] = plotted.map(({ snapshot, value }) => ({
    date: snapshot.date,
    value,
  }));

  const hasEnoughData = history.length >= MIN_SNAPSHOTS_FOR_CHART;
  const filterHasEnoughData = points.length >= MIN_SNAPSHOTS_FOR_CHART;
  const latest = points[points.length - 1];

  if (!filterHasEnoughData)
    return {
      points,
      hasEnoughData,
      filterHasEnoughData,
      currentValue: latest?.value ?? 0,
      variation: null,
      selection: null,
    };

  const selectedIndex = selectedDate
    ? points.findIndex(({ date }) => date === selectedDate)
    : -1;

  // The latest point *is* "today": comparing it against itself would show 0 %.
  const effectiveIndex =
    selectedIndex >= 0 && selectedIndex < points.length - 1
      ? selectedIndex
      : null;

  const selection =
    effectiveIndex === null
      ? null
      : {
          date: points[effectiveIndex].date,
          value: points[effectiveIndex].value,
          variation: buildVariation(latest, points[effectiveIndex]),
          breakdown:
            filter === "all"
              ? buildBreakdown(plotted[effectiveIndex].snapshot)
              : null,
        };

  const reference = points[effectiveIndex ?? points.length - 2];

  return {
    points,
    hasEnoughData,
    filterHasEnoughData,
    currentValue: latest.value,
    variation: buildVariation(reference, latest),
    selection,
  };
};

/** One row of the history management list. */
type HistoryEntry = {
  date: string;
  /** kgCO2e/year. */
  total: number;
  imported: boolean;
  /** The latest entry is the current footprint, so it cannot be deleted. */
  deletable: boolean;
};

/** Most recent first. */
export const buildHistoryEntries = (
  history: FootprintsHistory,
): HistoryEntry[] =>
  history
    .map((snapshot, index) => ({
      date: snapshot.date,
      total: totalOf(snapshot),
      imported: isImported(snapshot),
      deletable: index < history.length - 1,
    }))
    .reverse();
