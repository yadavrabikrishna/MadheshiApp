import {
  buildFingerprint,
  type HistoryRecordInput,
} from '../../../features/calculationHistory';
import {
  expressionText,
  type CalculatorInputState,
} from '../../../features/simpleCalculator';

/** What a Basic Calculator entry keeps: the expression's tokens and its result. */
export interface BasicHistoryPayload {
  tokens: string[];
  result: string;
}

/**
 * The history record for a finished calculation (`=` gave `state.result`).
 * The fingerprint is the expression alone: the same expression is the same
 * calculation, whenever it is repeated.
 */
export function buildBasicRecord(
  state: CalculatorInputState & { result: string },
): HistoryRecordInput {
  const payload: BasicHistoryPayload = {
    tokens: [...state.tokens],
    result: state.result,
  };
  return {
    calculatorType: 'basicCalculator',
    fingerprint: buildFingerprint('basicCalculator', [
      expressionText(state.tokens),
    ]),
    payload,
    result: { value: state.result },
  };
}

export function parseBasicPayload(value: unknown): BasicHistoryPayload | null {
  const p = value as Partial<BasicHistoryPayload> | null;
  return p &&
    typeof p === 'object' &&
    Array.isArray(p.tokens) &&
    p.tokens.length > 0 &&
    p.tokens.every(token => typeof token === 'string') &&
    typeof p.result === 'string'
    ? { tokens: p.tokens, result: p.result }
    : null;
}
