/**
 * The calculators that keep a history. Each has its own, completely separate
 * history: every query and mutation is scoped by one of these identifiers. The
 * values are stored in SQLite, so they are stable and must never be renamed.
 * The Age calculators deliberately have no entry. `basicCalculator` is the
 * Basic Calculator's own history: its entries are expressions, not saved forms.
 */
export const HISTORY_CALCULATOR_TYPES = [
  'simpleInterest',
  'compoundInterest',
  'teraiLand',
  'hillLand',
  'basicCalculator',
] as const;

export type HistoryCalculatorType = (typeof HISTORY_CALCULATOR_TYPES)[number];

export const isHistoryCalculatorType = (
  value: unknown,
): value is HistoryCalculatorType =>
  (HISTORY_CALCULATOR_TYPES as readonly unknown[]).includes(value);

/** One stored calculation, as the app sees it. `payload` and `result` are plain JSON. */
export interface HistoryEntry {
  /** Stable unique record ID (survives edits, usable as a sync key). */
  id: string;
  calculatorType: HistoryCalculatorType;
  /** What was calculated: the calculation-defining inputs and options. */
  payload: unknown;
  /** The complete result as plain JSON (numbers are exact decimal strings). */
  result: unknown;
  pinned: boolean;
  /** When it was pinned; `null` when it is not. */
  pinnedAt: number | null;
  /** When it was last calculated: the order the list is shown in. */
  calculatedAt: number;
  createdAt: number;
  updatedAt: number;
}

/** What a calculator hands over after a successful calculation. */
export interface HistoryRecordInput {
  calculatorType: HistoryCalculatorType;
  /** Deterministic key of the type plus every calculation-defining input. */
  fingerprint: string;
  payload: unknown;
  result: unknown;
}
