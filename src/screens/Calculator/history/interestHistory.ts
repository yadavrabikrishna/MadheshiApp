import {
  buildFingerprint,
  type HistoryCalculatorType,
  type HistoryRecordInput,
} from '../../../features/calculationHistory';
import type { InterestRateConfig } from '../../../types/interestRateConfig';
import type {
  InterestCalculationResult,
  InterestEngine,
  InterestType,
} from '../InterestCalculator/interestCalculatorConfig';
import {
  createInterestFormReducer,
  initialInterestForm,
  type DurationMode,
  type InterestFormState,
} from '../InterestCalculator/interestForm';

export const INTEREST_HISTORY_TYPE: Record<
  InterestType,
  HistoryCalculatorType
> = { simple: 'simpleInterest', compound: 'compoundInterest' };

/**
 * Everything that defines one interest calculation. Only the active duration
 * mode's fields are kept (the other mode's are blank), so a hidden leftover
 * value never makes two identical calculations look different.
 */
export interface InterestHistoryPayload {
  principal: string;
  rate: string;
  rateConfig: InterestRateConfig;
  durationMode: DurationMode;
  startDate: string;
  endDate: string;
  years: string;
  months: string;
  days: string;
}

export function toInterestPayload(
  form: InterestFormState,
): InterestHistoryPayload {
  const direct = form.durationMode === 'direct';
  return {
    principal: form.principal,
    rate: form.rate,
    rateConfig: form.rateConfig,
    durationMode: form.durationMode,
    startDate: direct ? '' : form.startDate,
    endDate: direct ? '' : form.endDate,
    years: direct ? form.years : '',
    months: direct ? form.months : '',
    days: direct ? form.days : '',
  };
}

/** The history record for a successful calculation (`form.result` is set). */
export function buildInterestRecord(
  type: InterestType,
  form: InterestFormState,
): HistoryRecordInput {
  const payload = toInterestPayload(form);
  const c = payload.rateConfig;
  const calculatorType = INTEREST_HISTORY_TYPE[type];
  return {
    calculatorType,
    fingerprint: buildFingerprint(calculatorType, [
      payload.principal.trim(),
      payload.rate.trim(),
      c.rateInputMode,
      c.percentagePeriod,
      c.rupeesPeriod,
      c.compoundingPeriod,
      c.denominatorMode,
      c.customDenominator,
      payload.durationMode,
      payload.startDate,
      payload.endDate,
      payload.years.trim(),
      payload.months.trim(),
      payload.days.trim(),
    ]),
    payload,
    // Decimal values serialize as exact decimal strings.
    result: JSON.parse(JSON.stringify(form.result)),
  };
}

/** Reads a stored payload back, or null when it is not an interest payload. */
export function parseInterestPayload(
  value: unknown,
): InterestHistoryPayload | null {
  const p = value as Partial<InterestHistoryPayload> | null;
  if (
    !p ||
    typeof p !== 'object' ||
    typeof p.principal !== 'string' ||
    typeof p.rate !== 'string' ||
    typeof p.rateConfig !== 'object' ||
    p.rateConfig === null ||
    (p.durationMode !== 'dateRange' && p.durationMode !== 'direct')
  ) {
    return null;
  }
  return {
    principal: p.principal,
    rate: p.rate,
    rateConfig: p.rateConfig,
    durationMode: p.durationMode,
    startDate: p.startDate ?? '',
    endDate: p.endDate ?? '',
    years: p.years ?? '',
    months: p.months ?? '',
    days: p.days ?? '',
  };
}

/**
 * Recalculates a stored entry from its own inputs with the same form logic the
 * calculator uses. Nothing here touches the calculator's live state.
 */
export function replayInterest(
  payload: InterestHistoryPayload,
  engine: InterestEngine | null,
): InterestCalculationResult | null {
  const reducer = createInterestFormReducer(engine);
  return reducer({ ...initialInterestForm, ...payload }, { type: 'calculate' })
    .result;
}
