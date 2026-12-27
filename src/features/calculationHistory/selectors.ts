import type { CalculationHistoryState } from './calculationHistorySlice';
import type { HistoryCalculatorType } from './types';

type WithHistory = { calculationHistory: CalculationHistoryState };

/** Only this calculator's list: there is no combined selector by design. */
export const selectHistory =
  (calculatorType: HistoryCalculatorType) => (state: WithHistory) =>
    state.calculationHistory[calculatorType];
