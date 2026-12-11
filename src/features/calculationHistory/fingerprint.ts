import type { HistoryCalculatorType } from './types';

/**
 * A deterministic fingerprint: the calculator type plus the calculation-defining
 * values, in a fixed order. The displayed result is never part of it, so
 * different inputs stay distinct even when they show the same result.
 */
export function buildFingerprint(
  calculatorType: HistoryCalculatorType,
  parts: readonly (string | number | boolean | null)[],
): string {
  return `${calculatorType}|${JSON.stringify(parts)}`;
}
