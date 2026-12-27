import {
  buildFingerprint,
  type HistoryCalculatorType,
  type HistoryRecordInput,
} from '../../../features/calculationHistory';
import { parseDecimalInput } from '../../../features/interest/decimal';
import type {
  LandConversionGroups,
  LandFamily,
  LandUnit,
} from '../../../features/land';
import type { LandFamilyConfig } from '../LandCalculator/landFamilyConfig';

export const LAND_HISTORY_TYPE: Record<LandFamily, HistoryCalculatorType> = {
  terai: 'teraiLand',
  hill: 'hillLand',
};

/** What was entered: one value and unit, or one value per unit of the family. */
export type LandHistoryPayload =
  | { kind: 'single'; value: string; unit: LandUnit }
  | { kind: 'mixed'; fields: Partial<Record<LandUnit, string>> };

/** "2.50" and "2.5" match; blank means zero; unreadable text is kept as typed. */
const canonicalAmount = (text: string): string => {
  const trimmed = text.trim();
  if (trimmed === '') {
    return '0';
  }
  const parsed = parseDecimalInput(trimmed);
  return parsed.kind === 'ok' ? parsed.value.toFixed() : trimmed;
};

export function buildLandRecord(
  config: LandFamilyConfig,
  input: LandHistoryPayload,
  groups: LandConversionGroups,
): HistoryRecordInput {
  const calculatorType = LAND_HISTORY_TYPE[config.family];
  // Mixed fields are kept in the family's own order; blank means zero.
  const payload: LandHistoryPayload =
    input.kind === 'mixed'
      ? {
          kind: 'mixed',
          fields: Object.fromEntries(
            config.units.map(unit => [unit, (input.fields[unit] ?? '').trim()]),
          ),
        }
      : { kind: 'single', value: input.value.trim(), unit: input.unit };
  return {
    calculatorType,
    fingerprint: buildFingerprint(
      calculatorType,
      payload.kind === 'single'
        ? ['single', payload.unit, canonicalAmount(payload.value)]
        : [
            'mixed',
            ...config.units.map(unit =>
              canonicalAmount(payload.fields[unit] ?? ''),
            ),
          ],
    ),
    payload,
    result: groups,
  };
}

export function parseLandPayload(
  value: unknown,
  config: LandFamilyConfig,
): LandHistoryPayload | null {
  const p = value as { kind?: unknown } | null;
  if (!p || typeof p !== 'object') {
    return null;
  }
  if (p.kind === 'single') {
    const s = value as { value?: unknown; unit?: unknown };
    return typeof s.value === 'string' &&
      (config.units as readonly unknown[]).includes(s.unit)
      ? { kind: 'single', value: s.value, unit: s.unit as LandUnit }
      : null;
  }
  if (p.kind === 'mixed') {
    const fields = (value as { fields?: unknown }).fields;
    return fields && typeof fields === 'object'
      ? { kind: 'mixed', fields: fields as Partial<Record<LandUnit, string>> }
      : null;
  }
  return null;
}
