import {
  buildFingerprint,
  type HistoryCalculatorType,
  type HistoryRecordInput,
} from '../../../features/calculationHistory';
import {
  CalcDecimal,
  parseDecimalInput,
} from '../../../features/interest/decimal';
import {
  resolveCompoundingPeriod,
  resolveDenominator,
  selectedRatePeriod,
  type InterestRateConfig,
} from '../../../types/interestRateConfig';
import type {
  InterestCalculationResult,
  InterestType,
} from '../InterestCalculator/interestCalculatorConfig';
import type {
  DurationMode,
  InterestFormState,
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

/** A plain decimal in one canonical spelling ("2.50" and "2.5" match). */
const canonicalDecimal = (text: string): string => {
  const parsed = parseDecimalInput(text.trim());
  return parsed.kind === 'ok' ? parsed.value.toFixed() : text.trim();
};

/**
 * The fingerprint parts: only what defines the calculation, and only the
 * options that are in effect. The inactive rate period, the denominator while
 * in Percentage mode, the compounding period for Simple Interest, and the
 * other duration mode's fields are left out, so changing them never makes a
 * duplicate. The displayed result is never part of it.
 */
function fingerprintParts(
  type: InterestType,
  payload: InterestHistoryPayload,
  result: InterestCalculationResult,
) {
  const c = payload.rateConfig;
  const rupees = c.rateInputMode === 'rupees';
  const duration =
    payload.durationMode === 'direct'
      ? [result.duration.years, result.duration.months, result.duration.days]
      : [payload.startDate, payload.endDate];
  return [
    canonicalDecimal(payload.principal),
    canonicalDecimal(payload.rate),
    c.rateInputMode,
    selectedRatePeriod(c),
    rupees ? canonicalDecimal(resolveDenominator(c) ?? '') : null,
    type === 'compound' ? resolveCompoundingPeriod(c) : null,
    payload.durationMode,
    ...duration,
  ];
}

const DECIMAL_KEYS = [
  'principal',
  'monthlyRatePercent',
  'monthlyRate',
  'timeInMonths',
  'interest',
  'total',
  'capitalizedBalance',
] as const;

/** The exact result as plain JSON: every decimal becomes its exact string. */
export function serializeInterestResult(
  result: InterestCalculationResult,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...result };
  for (const key of DECIMAL_KEYS) {
    const value = (result as unknown as Record<string, unknown>)[key];
    if (value !== undefined) {
      out[key] = (value as { toFixed(): string }).toFixed();
    }
  }
  return out;
}

/** Reads a stored result back as it was saved; null if it is not readable. */
export function reviveInterestResult(
  value: unknown,
): InterestCalculationResult | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const stored = value as Record<string, unknown>;
  const out: Record<string, unknown> = { ...stored };
  for (const key of DECIMAL_KEYS) {
    if (stored[key] === undefined) {
      continue;
    }
    const parsed = parseDecimalInput(stored[key]);
    if (parsed.kind !== 'ok') {
      return null;
    }
    out[key] = new CalcDecimal(parsed.value);
  }
  const required = ['principal', 'interest', 'total', 'duration'];
  return required.every(key => out[key] !== undefined && out[key] !== null)
    ? (out as unknown as InterestCalculationResult)
    : null;
}

/** The history record for a successful calculation (`form.result` is set). */
export function buildInterestRecord(
  type: InterestType,
  form: InterestFormState,
  result: InterestCalculationResult,
): HistoryRecordInput {
  const payload = toInterestPayload(form);
  const calculatorType = INTEREST_HISTORY_TYPE[type];
  return {
    calculatorType,
    fingerprint: buildFingerprint(
      calculatorType,
      fingerprintParts(type, payload, result),
    ),
    payload,
    result: serializeInterestResult(result),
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
