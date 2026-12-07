import {
  CalcDecimal,
  PERIOD_DAYS,
  calculateCompoundInterest,
  calculateSimpleInterest,
  calculateWithConfiguredRate,
  isUsableRateConfig,
  normalizeConfiguredRate,
  selectedCompoundingPeriod,
  type CalcDecimalValue,
} from '..';
import {
  COMPOUNDING_PERIOD_SETTINGS,
  DEFAULT_INTEREST_RATE_CONFIG,
  RATE_PERIODS,
  type CompoundingPeriodSetting,
  type InterestRateConfig,
  type RateInputMode,
  type RatePeriod,
} from '../../../types/interestRateConfig';

// Issue #135: the Compounding Period is independent of the period the rate is
// entered in. The rate period only says how to READ the entered rate; the
// compounding period says WHEN interest is capitalized. The rate for one
// compounding period is the rate carried over by days (rate x compoundingDays /
// rateDays, the 30-day month / 360-day year convention).
//
// Every expected value below was worked out separately from the code under test
// (exact fractions, then rounded half-up to 2 places), not copied from its
// output. Rs. 100,000 at 3% per 30 days; 2025/01/01 to 2026/03/11 is 1 year,
// 2 months, 10 days = 430 fixed days.

type Denominator = 'per100' | 'per1000' | { custom: string };

const config = (
  mode: RateInputMode,
  period: RatePeriod,
  compounding: CompoundingPeriodSetting,
  denominator: Denominator = 'per100',
): InterestRateConfig => ({
  ...DEFAULT_INTEREST_RATE_CONFIG,
  rateInputMode: mode,
  percentagePeriod: period,
  rupeesPeriod: period,
  compoundingPeriod: compounding,
  denominatorMode: typeof denominator === 'string' ? denominator : 'custom',
  customDenominator:
    typeof denominator === 'string' ? null : denominator.custom,
});

function compound(
  rate: string,
  rateConfig: InterestRateConfig,
  endDate: string,
) {
  const outcome = calculateWithConfiguredRate(calculateCompoundInterest, {
    principal: '100000',
    rate,
    rateConfig,
    startDate: '2025/01/01',
    endDate,
  });
  if (!outcome.ok) {
    throw new Error(`unexpected ${outcome.errors.join(',')}`);
  }
  return outcome.value;
}

function simple(rate: string, rateConfig: InterestRateConfig, endDate: string) {
  const outcome = calculateWithConfiguredRate(calculateSimpleInterest, {
    principal: '100000',
    rate,
    rateConfig,
    startDate: '2025/01/01',
    endDate,
  });
  if (!outcome.ok) {
    throw new Error(`unexpected ${outcome.errors.join(',')}`);
  }
  return outcome.value;
}

const money = (value: CalcDecimalValue) => value.toDecimalPlaces(2).toFixed(2);

describe('Issue #135 acceptance example', () => {
  // Rs. 100,000 at Rs. 3 per Rs. 100 per month (= 3% per month) for 1 year.
  const cases = [
    { name: 'Rupees', mode: 'rupees' },
    { name: 'Percentage', mode: 'percentage' },
  ] as const;

  it.each(cases)('$name mode: monthly compounding', ({ mode }) => {
    const r = compound('3', config(mode, 'monthly', 'monthly'), '2026/01/01');
    expect(r.completedPeriods).toBe(12);
    expect(money(r.interest)).toBe('42576.09');
    expect(money(r.total)).toBe('142576.09');
  });

  it.each(cases)('$name mode: yearly compounding', ({ mode }) => {
    const r = compound('3', config(mode, 'monthly', 'yearly'), '2026/01/01');
    expect(r.completedPeriods).toBe(1);
    expect(r.periodDays).toBe(360);
    // 3% a month carried to a year is 3 x 12 = 36% for the one period.
    expect(r.interest.toString()).toBe('36000');
    expect(r.total.toString()).toBe('136000');
  });

  it('changing only the compounding period never changes the entered rate', () => {
    const monthly = normalizeConfiguredRate(
      '3',
      config('percentage', 'monthly', 'monthly'),
    );
    const yearly = normalizeConfiguredRate(
      '3',
      config('percentage', 'monthly', 'yearly'),
    );
    if (!monthly.ok || !yearly.ok) {
      throw new Error('expected both rates to be accepted');
    }
    expect(monthly.monthlyRatePercent.toString()).toBe('3');
    expect(yearly.monthlyRatePercent.toString()).toBe('3');
  });
});

describe('every compounding period, whatever way the same rate is entered', () => {
  // All ten entries below mean exactly 3% per 30 days.
  const sameRate: ReadonlyArray<{
    name: string;
    mode: RateInputMode;
    period: RatePeriod;
    rate: string;
    denominator?: Denominator;
  }> = [
    {
      name: 'Percentage 3 per month',
      mode: 'percentage',
      period: 'monthly',
      rate: '3',
    },
    {
      name: 'Percentage 36 per year',
      mode: 'percentage',
      period: 'yearly',
      rate: '36',
    },
    {
      name: 'Percentage 18 per half-year',
      mode: 'percentage',
      period: 'halfYearly',
      rate: '18',
    },
    {
      name: 'Percentage 9 per quarter',
      mode: 'percentage',
      period: 'quarterly',
      rate: '9',
    },
    {
      name: 'Percentage 0.7 per week',
      mode: 'percentage',
      period: 'weekly',
      rate: '0.7',
    },
    {
      name: 'Percentage 0.1 per day',
      mode: 'percentage',
      period: 'daily',
      rate: '0.1',
    },
    {
      name: 'Rupees 3 per Rs. 100 per month',
      mode: 'rupees',
      period: 'monthly',
      rate: '3',
    },
    {
      name: 'Rupees 360 per Rs. 1,000 per year',
      mode: 'rupees',
      period: 'yearly',
      rate: '360',
      denominator: 'per1000',
    },
    {
      name: 'Rupees 7 per Rs. 1,000 per week',
      mode: 'rupees',
      period: 'weekly',
      rate: '7',
      denominator: 'per1000',
    },
    {
      name: 'Rupees 0.25 per Rs. 250 per day',
      mode: 'rupees',
      period: 'daily',
      rate: '0.25',
      denominator: { custom: '250' },
    },
  ];

  // The 430 days leave a different partial period for each frequency; daily
  // ends exactly on a boundary (no partial period).
  const expected: ReadonlyArray<{
    compounding: RatePeriod;
    periods: number;
    remaining: { months: number; days: number };
    interest: string;
    total: string;
  }> = [
    {
      compounding: 'yearly',
      periods: 1,
      remaining: { months: 2, days: 10 },
      interest: '45520.00',
      total: '145520.00',
    },
    {
      compounding: 'halfYearly',
      periods: 2,
      remaining: { months: 2, days: 10 },
      interest: '48986.80',
      total: '148986.80',
    },
    {
      compounding: 'quarterly',
      periods: 4,
      remaining: { months: 2, days: 10 },
      interest: '51039.23',
      total: '151039.23',
    },
    {
      compounding: 'monthly',
      periods: 14,
      remaining: { months: 0, days: 10 },
      interest: '52771.56',
      total: '152771.56',
    },
    {
      compounding: 'weekly',
      periods: 61,
      remaining: { months: 0, days: 3 },
      interest: '53496.56',
      total: '153496.56',
    },
    {
      compounding: 'daily',
      periods: 430,
      remaining: { months: 0, days: 0 },
      interest: '53692.73',
      total: '153692.73',
    },
  ];

  describe.each(sameRate)('$name', ({ mode, period, rate, denominator }) => {
    it.each(expected)(
      'compounds $compounding',
      ({ compounding, periods, remaining, interest, total }) => {
        const r = compound(
          rate,
          config(mode, period, compounding, denominator),
          '2026/03/11',
        );
        expect(r.periodDays).toBe(PERIOD_DAYS[compounding]);
        expect(r.completedPeriods).toBe(periods);
        expect(r.remaining).toEqual(remaining);
        expect(money(r.interest)).toBe(interest);
        expect(money(r.total)).toBe(total);
      },
    );
  });
});

describe('partial and zero completed periods', () => {
  it('a compounding period longer than the time never capitalizes (equals Simple Interest)', () => {
    // 90 days at 3% per month, yearly compounding: no completed year.
    const c = compound(
      '3',
      config('percentage', 'monthly', 'yearly'),
      '2025/04/01',
    );
    const s = simple(
      '3',
      config('percentage', 'monthly', 'yearly'),
      '2025/04/01',
    );
    expect(c.completedPeriods).toBe(0);
    expect(c.remaining).toEqual({ months: 3, days: 0 });
    expect(money(c.interest)).toBe('9000.00');
    expect(money(c.interest)).toBe(money(s.interest));
  });

  it('an exact boundary leaves no partial period', () => {
    // 6 months, half-yearly compounding of 3% a month = 18% per half-year.
    const r = compound(
      '3',
      config('percentage', 'monthly', 'halfYearly'),
      '2025/07/01',
    );
    expect(r.completedPeriods).toBe(1);
    expect(r.remaining).toEqual({ months: 0, days: 0 });
    expect(r.interest.toString()).toBe('18000');
  });
});

describe('carrying the rate between periods keeps one division of precision', () => {
  it('1% per week compounded monthly is 1 x 30 / 7 % per month (not rounded early)', () => {
    const period = selectedCompoundingPeriod(
      '1',
      config('percentage', 'weekly', 'monthly'),
    );
    expect(period).toEqual({
      periodDays: 30,
      periodRatePercent: new CalcDecimal(30).div(7).toString(),
    });
    // 14 completed months and 10 leftover days on 100,000 (exact model: 82,518.88).
    const r = compound(
      '1',
      config('percentage', 'weekly', 'monthly'),
      '2026/03/11',
    );
    expect(r.completedPeriods).toBe(14);
    expect(money(r.interest)).toBe('82518.88');
    expect(money(r.total)).toBe('182518.88');
  });

  it('Rupees mode divides once: Rs. 1 per Rs. 7 per week compounded daily', () => {
    // 1 x 100 x 1 / (7 x 7) % per day.
    const period = selectedCompoundingPeriod(
      '1',
      config('rupees', 'weekly', 'daily', { custom: '7' }),
    );
    expect(period).toEqual({
      periodDays: 1,
      periodRatePercent: new CalcDecimal(100).div(49).toString(),
    });
  });
});

describe('the default "Same as rate period" keeps every previous result', () => {
  // Before this setting, Compound Interest compounded on the selected rate
  // period with the rate exactly as entered (Percentage) or entered x 100 /
  // denominator (Rupees). These are those values, written by hand.
  const legacy: ReadonlyArray<{
    name: string;
    mode: RateInputMode;
    entered: string;
    denominator: Denominator;
    periodRatePercent: string;
  }> = [
    {
      name: 'Percentage 12.5',
      mode: 'percentage',
      entered: '12.5',
      denominator: 'per100',
      periodRatePercent: '12.5',
    },
    {
      name: 'Rupees 2 per Rs. 100',
      mode: 'rupees',
      entered: '2',
      denominator: 'per100',
      periodRatePercent: '2',
    },
    {
      name: 'Rupees 25 per Rs. 1,000',
      mode: 'rupees',
      entered: '25',
      denominator: 'per1000',
      periodRatePercent: '2.5',
    },
    {
      name: 'Rupees 5 per custom Rs. 250',
      mode: 'rupees',
      entered: '5',
      denominator: { custom: '250' },
      periodRatePercent: '2',
    },
  ];

  describe.each(RATE_PERIODS.map(period => ({ period })))(
    'rate period $period',
    ({ period }) => {
      it.each(legacy)(
        '$name compounds on the rate period with the rate as before',
        ({ mode, entered, denominator, periodRatePercent }) => {
          expect(
            selectedCompoundingPeriod(
              entered,
              config(mode, period, 'sameAsRate', denominator),
            ),
          ).toEqual({ periodDays: PERIOD_DAYS[period], periodRatePercent });
        },
      );

      it.each(legacy)(
        '$name: choosing the same period explicitly changes nothing',
        ({ mode, entered, denominator }) => {
          expect(
            selectedCompoundingPeriod(
              entered,
              config(mode, period, period, denominator),
            ),
          ).toEqual(
            selectedCompoundingPeriod(
              entered,
              config(mode, period, 'sameAsRate', denominator),
            ),
          );
        },
      );

      it('a configuration saved before the setting existed gives the same result', () => {
        const withSetting = config('percentage', period, 'sameAsRate');
        const saved: Partial<InterestRateConfig> = { ...withSetting };
        delete saved.compoundingPeriod; // as an older install stored it
        const old = saved as InterestRateConfig;

        expect(isUsableRateConfig(old)).toBe(true);
        expect(selectedCompoundingPeriod('7', old)).toEqual(
          selectedCompoundingPeriod('7', withSetting),
        );
        expect(money(compound('7', old, '2026/03/11').total)).toBe(
          money(compound('7', withSetting, '2026/03/11').total),
        );
      });
    },
  );

  it('follows the rate period of the ACTIVE rate-entry mode', () => {
    const base: InterestRateConfig = {
      ...DEFAULT_INTEREST_RATE_CONFIG,
      percentagePeriod: 'yearly',
      rupeesPeriod: 'weekly',
      compoundingPeriod: 'sameAsRate',
    };
    expect(
      selectedCompoundingPeriod('10', { ...base, rateInputMode: 'percentage' })
        ?.periodDays,
    ).toBe(360);
    expect(
      selectedCompoundingPeriod('10', { ...base, rateInputMode: 'rupees' })
        ?.periodDays,
    ).toBe(7);
  });

  it('a chosen compounding period applies to both rate-entry modes alike', () => {
    const base: InterestRateConfig = {
      ...DEFAULT_INTEREST_RATE_CONFIG,
      percentagePeriod: 'yearly',
      rupeesPeriod: 'weekly',
      compoundingPeriod: 'quarterly',
    };
    for (const mode of ['percentage', 'rupees'] as const) {
      expect(
        selectedCompoundingPeriod('10', { ...base, rateInputMode: mode })
          ?.periodDays,
      ).toBe(90);
    }
  });
});

describe('Simple Interest is unchanged and never capitalizes', () => {
  const entries = [
    { name: 'Percentage', mode: 'percentage' },
    { name: 'Rupees', mode: 'rupees' },
  ] as const;

  describe.each(entries)('$name mode', ({ mode }) => {
    it.each(COMPOUNDING_PERIOD_SETTINGS.map(setting => ({ setting })))(
      'ignores the compounding setting $setting',
      ({ setting }) => {
        const base = simple(
          '3',
          config(mode, 'monthly', 'sameAsRate'),
          '2026/03/11',
        );
        const changed = simple(
          '3',
          config(mode, 'monthly', setting),
          '2026/03/11',
        );
        // 100,000 x 3% x 430 / 30, on the original principal only.
        expect(money(base.interest)).toBe('43000.00');
        expect(changed.interest.toString()).toBe(base.interest.toString());
        expect(changed.total.toString()).toBe(base.total.toString());
        expect('completedPeriods' in changed).toBe(false);
      },
    );
  });
});

describe('the compounding setting is validated', () => {
  it('rejects an unknown compounding period, never producing a result', () => {
    const bad = {
      ...DEFAULT_INTEREST_RATE_CONFIG,
      compoundingPeriod: 'fortnightly',
    } as unknown as InterestRateConfig;

    expect(isUsableRateConfig(bad)).toBe(false);
    const normalized = normalizeConfiguredRate('3', bad);
    expect(normalized.ok).toBe(false);
    if (!normalized.ok) {
      expect(normalized.error).toBe('rateConfigInvalid');
    }
    const outcome = calculateWithConfiguredRate(calculateCompoundInterest, {
      principal: '100000',
      rate: '3',
      rateConfig: bad,
      startDate: '2025/01/01',
      endDate: '2026/01/01',
    });
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.errors).toContain('rateConfigInvalid');
    }
  });

  it.each(COMPOUNDING_PERIOD_SETTINGS.map(setting => ({ setting })))(
    'accepts $setting',
    ({ setting }) => {
      expect(isUsableRateConfig(config('percentage', 'monthly', setting))).toBe(
        true,
      );
    },
  );
});
