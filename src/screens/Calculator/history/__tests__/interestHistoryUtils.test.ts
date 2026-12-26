import { DEFAULT_INTEREST_RATE_CONFIG } from '../../../../types/interestRateConfig';
import { INTEREST_CALCULATOR_CONFIGS } from '../../InterestCalculator/interestCalculatorConfig';
import {
  createInterestFormReducer,
  initialInterestForm,
  type InterestFormState,
} from '../../InterestCalculator/interestForm';
import {
  buildInterestRecord,
  reviveInterestResult,
  serializeInterestResult,
} from '../interestHistoryUtils';

type Overrides = Partial<InterestFormState>;
function record(type: 'simple' | 'compound', overrides: Overrides = {}) {
  const reducer = createInterestFormReducer(
    INTEREST_CALCULATOR_CONFIGS[type].engine,
  );
  const form = reducer(
    {
      ...initialInterestForm,
      principal: '100000',
      rate: '2',
      startDate: '20250101',
      endDate: '20250401',
      ...overrides,
    },
    { type: 'calculate' },
  );
  if (!form.result) {
    throw new Error('calculation failed');
  }
  return buildInterestRecord(type, form, form.result);
}
const config = (c: Partial<typeof DEFAULT_INTEREST_RATE_CONFIG>) => ({
  rateConfig: { ...DEFAULT_INTEREST_RATE_CONFIG, ...c },
});

describe('interest history fingerprints', () => {
  it('ignores settings that are not in effect', () => {
    const base = record('simple').fingerprint;
    // Compounding period does not apply to Simple Interest.
    expect(
      record('simple', config({ compoundingPeriod: 'daily' })).fingerprint,
    ).toBe(base);
    // The Rupees period and denominator do not apply in Percentage mode.
    expect(
      record(
        'simple',
        config({
          rupeesPeriod: 'daily',
          denominatorMode: 'per1000',
          customDenominator: '250',
        }),
      ).fingerprint,
    ).toBe(base);
    // "2.0" is the same calculation as "2".
    expect(
      record('simple', { rate: '2.0', principal: '100000.00' }).fingerprint,
    ).toBe(base);
  });

  it('ignores the other duration mode and treats equal durations as equal', () => {
    const direct = record('simple', {
      durationMode: 'direct',
      years: '1',
      months: '2',
      days: '3',
    });
    const directLeftovers = record('simple', {
      durationMode: 'direct',
      years: '1',
      months: '2',
      days: '3',
      startDate: '20240101',
      endDate: '20240202',
    });
    expect(directLeftovers.fingerprint).toBe(direct.fingerprint);
    expect(direct.fingerprint).not.toBe(record('simple').fingerprint);
  });

  it('separates settings that are in effect', () => {
    const base = record('compound').fingerprint;
    expect(
      record('compound', config({ compoundingPeriod: 'daily' })).fingerprint,
    ).not.toBe(base);
    expect(
      record('compound', config({ percentagePeriod: 'monthly' })).fingerprint,
    ).not.toBe(base);
    expect(record('compound', { rate: '3' }).fingerprint).not.toBe(base);
    const rupees = config({ rateInputMode: 'rupees' });
    const per100 = record('compound', rupees).fingerprint;
    expect(per100).not.toBe(base);
    expect(
      record(
        'compound',
        config({ rateInputMode: 'rupees', denominatorMode: 'per1000' }),
      ).fingerprint,
    ).not.toBe(per100);
    // Same effective denominator, however it was chosen.
    expect(
      record(
        'compound',
        config({
          rateInputMode: 'rupees',
          denominatorMode: 'custom',
          customDenominator: '100',
        }),
      ).fingerprint,
    ).toBe(per100);
  });

  it('never shares a fingerprint across calculator types', () => {
    expect(record('simple').fingerprint).not.toBe(
      record('compound').fingerprint,
    );
  });
});

describe('interest result snapshot', () => {
  it('round-trips the exact saved result', () => {
    const reducer = createInterestFormReducer(
      INTEREST_CALCULATOR_CONFIGS.compound.engine,
    );
    const form = reducer(
      {
        ...initialInterestForm,
        principal: '100000',
        rate: '2',
        startDate: '20250101',
        endDate: '20250401',
      },
      { type: 'calculate' },
    );
    const stored = JSON.parse(
      JSON.stringify(serializeInterestResult(form.result!)),
    );
    const back = reviveInterestResult(stored)!;
    expect(back.total.toFixed()).toBe(form.result!.total.toFixed());
    expect(back.duration).toEqual(form.result!.duration);
    expect(reviveInterestResult({ total: 'x' })).toBeNull();
    expect(reviveInterestResult(null)).toBeNull();
  });
});
