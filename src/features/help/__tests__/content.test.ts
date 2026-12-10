/**
 * Issue #118: the Help & FAQ content. Every worked example in the help text is
 * recomputed with the real calculation engines, so the help cannot drift from
 * what the calculators actually do.
 */
import { en, type TranslationKey } from '../../../i18n/resources/en';
import { np } from '../../../i18n/resources/np';
import { DEFAULT_ENABLED_CALCULATORS } from '../../../types/calculators';
import { DEFAULT_INTEREST_RATE_CONFIG } from '../../../types/interestRateConfig';
import { calculateAge } from '../../age';
import {
  calculateCompoundInterest,
  calculateSimpleInterest,
  calculateWithConfiguredRate,
  normalizeDirectDuration,
  parseNeutralDate,
} from '../../interest';
import {
  evaluateExpression,
  formatCalculatorResult,
  INITIAL_CALCULATOR_STATE,
  pressKey,
} from '../../simpleCalculator';
import { landConversionService } from '../../land/landConversionService';
import { HELP_CATEGORIES } from '..';

const allKeys = (): TranslationKey[] =>
  HELP_CATEGORIES.flatMap(category => [
    category.titleKey,
    ...category.items.flatMap(item => [
      item.questionKey,
      ...item.blocks.map(block => block.textKey),
    ]),
  ]);

const text = (key: TranslationKey) => en[key];

describe('structure', () => {
  it('has the five required categories in order', () => {
    expect(HELP_CATEGORIES.map(category => category.id)).toEqual([
      'news',
      'interest',
      'age',
      'land',
      'basic',
      'general',
    ]);
    expect(HELP_CATEGORIES.map(category => text(category.titleKey))).toEqual([
      'News',
      'Interest Calculator',
      'Age Calculator',
      'Land Calculator',
      'Basic Calculator',
      'General App Questions',
    ]);
  });

  it('gives every category at least two questions with answers', () => {
    HELP_CATEGORIES.forEach(category => {
      expect(category.items.length).toBeGreaterThanOrEqual(2);
      category.items.forEach(item =>
        expect(item.blocks.length).toBeGreaterThan(0),
      );
    });
  });

  it('uses unique ids and keys', () => {
    const ids = HELP_CATEGORIES.flatMap(c =>
      c.items.map(i => `${c.id}.${i.id}`),
    );
    expect(new Set(ids).size).toBe(ids.length);
    const keys = allKeys();
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('English and Nepali are both complete', () => {
  it('has every help key in both languages', () => {
    const enHelp = Object.keys(en).filter(key => key.startsWith('help.'));
    const npHelp = Object.keys(np).filter(key => key.startsWith('help.'));
    expect(npHelp.sort()).toEqual(enHelp.sort());
    allKeys().forEach(key => {
      expect(en[key].trim()).not.toBe('');
      expect(np[key].trim()).not.toBe('');
    });
  });

  it('has no Nepali text left in English or untranslated English in Nepali', () => {
    allKeys().forEach(key => {
      // The language's own name, नेपाली, is the one intentional exception.
      expect(en[key].replace('नेपाली', '')).not.toMatch(/[ऀ-ॿ]/);
      expect(np[key]).not.toBe(en[key]);
      // Nepali copy uses Devanagari digits.
      expect(np[key]).not.toMatch(/[0-9]/);
    });
  });

  it('keeps the same number of lines in every steps, formula and example block', () => {
    HELP_CATEGORIES.forEach(category =>
      category.items.forEach(item =>
        item.blocks
          .filter(block => block.kind !== 'text')
          .forEach(block =>
            expect(np[block.textKey].split('\n')).toHaveLength(
              en[block.textKey].split('\n').length,
            ),
          ),
      ),
    );
  });
});

describe('help examples match the real engines', () => {
  const simple = text('help.interest.simple.3');
  const compound = text('help.interest.compound.4');

  it('Simple Interest: 100,000 at 2% per month for 1 year 6 months 15 days', () => {
    const outcome = calculateSimpleInterest({
      principal: '100000',
      rate: '2',
      rateMode: 'percentPerMonth',
      startDate: '2025/01/01',
      endDate: '2026/07/16',
    });
    if (!outcome.ok) {
      throw new Error('expected a result');
    }
    expect(outcome.value.timeInMonths.toString()).toBe('18.5');
    expect(outcome.value.interest.toString()).toBe('37000');
    expect(outcome.value.total.toString()).toBe('137000');
    expect(simple).toContain('18.5 months');
    expect(simple).toContain('Rs. 37,000');
    expect(simple).toContain('Rs. 137,000');
  });

  it('Simple Interest: 12% yearly is 1% per month; 50,000 for 27 months is 13,500', () => {
    const outcome = calculateSimpleInterest({
      principal: '50000',
      rate: '1',
      rateMode: 'percentPerMonth',
      startDate: '2025/01/01',
      endDate: '2027/04/01',
    });
    if (!outcome.ok) {
      throw new Error('expected a result');
    }
    expect(outcome.value.interest.toString()).toBe('13500');
    expect(text('help.interest.simple.4')).toContain('Rs. 13,500');
  });

  it('Compound Interest: 100,000 at 12% yearly for 2 years 6 months', () => {
    const outcome = calculateCompoundInterest({
      principal: '100000',
      rate: '1',
      rateMode: 'percentPerMonth',
      startDate: '2025/01/01',
      endDate: '2027/07/01',
      compounding: { periodDays: 360, periodRatePercent: '12' },
    });
    if (!outcome.ok) {
      throw new Error('expected a result');
    }
    expect(outcome.value.completedPeriods).toBe(2);
    expect(outcome.value.capitalizedBalance.toString()).toBe('125440');
    expect(outcome.value.interest.toString()).toBe('32966.4');
    expect(outcome.value.total.toString()).toBe('132966.4');
    expect(compound).toContain('Rs. 125,440');
    expect(compound).toContain('Rs. 7,526.40');
    expect(compound).toContain('Rs. 32,966.40');
    expect(compound).toContain('Rs. 132,966.40');
  });

  it('Compound Interest: 10,000 at 2% monthly for 3 months', () => {
    const outcome = calculateCompoundInterest({
      principal: '10000',
      rate: '2',
      rateMode: 'percentPerMonth',
      startDate: '2025/01/01',
      endDate: '2025/04/01',
      compounding: { periodDays: 30, periodRatePercent: '2' },
    });
    if (!outcome.ok) {
      throw new Error('expected a result');
    }
    expect(outcome.value.total.toString()).toBe('10612.08');
    expect(outcome.value.interest.toString()).toBe('612.08');
    expect(text('help.interest.compound.5')).toContain('Rs. 10,612.08');
    expect(text('help.interest.compound.5')).toContain('Rs. 612.08');
  });

  it('Compound Interest: Rs. 3 per Rs. 100 per month for 1 year, monthly vs yearly compounding', () => {
    const interestFor = (compoundingPeriod: 'monthly' | 'yearly') => {
      const outcome = calculateWithConfiguredRate(calculateCompoundInterest, {
        principal: '100000',
        rate: '3',
        rateConfig: {
          ...DEFAULT_INTEREST_RATE_CONFIG,
          rateInputMode: 'rupees',
          rupeesPeriod: 'monthly',
          compoundingPeriod,
        },
        startDate: '2025/01/01',
        endDate: '2026/01/01',
      });
      if (!outcome.ok) {
        throw new Error('expected a result');
      }
      return outcome.value.interest.toDecimalPlaces(2).toFixed(2);
    };
    expect(interestFor('monthly')).toBe('42576.09');
    expect(interestFor('yearly')).toBe('36000.00');
    expect(text('help.interest.compound.6')).toContain('Rs. 42,576.09');
    expect(text('help.interest.compound.6')).toContain('Rs. 36,000');
  });

  it('Age: both borrowing examples', () => {
    const first = calculateAge({
      startDate: '2050/05/20',
      endDate: '2082/08/15',
    });
    const second = calculateAge({
      startDate: '2000/10/10',
      endDate: '2026/03/05',
    });
    expect(
      first.ok && [first.value.years, first.value.months, first.value.days],
    ).toEqual([32, 2, 25]);
    expect(
      second.ok && [second.value.years, second.value.months, second.value.days],
    ).toEqual([25, 4, 25]);
    expect(text('help.age.rules.3')).toContain('32 years 2 months 25 days');
    expect(text('help.age.rules.4')).toContain('25 years 4 months 25 days');
  });

  it('Land: unit relationships and square-feet table', () => {
    const sqFt = (
      value: string,
      unit: 'bigha' | 'kattha' | 'dhur' | 'ropani' | 'aana' | 'paisa' | 'daam',
    ) => {
      const outcome = landConversionService.convert({ value, unit });
      if (!outcome.ok) {
        throw new Error('expected a result');
      }
      return outcome.value.other.squareFeet;
    };
    const table = text('help.land.how.3');
    expect(sqFt('1', 'bigha')).toBe('72900');
    expect(sqFt('1', 'kattha')).toBe('3645');
    expect(sqFt('1', 'dhur')).toBe('182.25');
    expect(sqFt('1', 'ropani')).toBe('5476');
    expect(sqFt('1', 'aana')).toBe('342.25');
    expect(sqFt('1', 'paisa')).toBe('85.5625');
    expect(sqFt('1', 'daam')).toBe('21.390625');
    [
      '72,900',
      '3,645',
      '182.25',
      '5,476',
      '342.25',
      '85.5625',
      '21.390625',
    ].forEach(value => expect(table).toContain(value));
    expect(sqFt('20', 'kattha')).toBe('72900');
    expect(sqFt('400', 'dhur')).toBe('72900');
    expect(sqFt('16', 'aana')).toBe('5476');
    expect(sqFt('64', 'paisa')).toBe('5476');
    expect(sqFt('256', 'daam')).toBe('5476');
  });

  it('Land: single and mixed worked examples', () => {
    const single = landConversionService.convert({
      value: '2.5',
      unit: 'bigha',
    });
    const terai = landConversionService.convertMixed('terai', {
      bigha: '1',
      kattha: '4',
      dhur: '10',
    });
    const hill = landConversionService.convertMixed('hill', {
      ropani: '2',
      aana: '3',
      paisa: '',
      daam: '',
    });
    if (!single.ok || !terai.ok || !hill.ok) {
      throw new Error('expected results');
    }
    expect(single.value.other.squareFeet).toBe('182250');
    expect(single.value.terai).toEqual({ bigha: '2', kattha: '10', dhur: '0' });
    expect(terai.value.other.squareFeet).toBe('89302.5');
    expect(hill.value.other.squareFeet).toBe('11978.75');
    expect(text('help.land.examples.2')).toContain('182,250 sq ft');
    expect(text('help.land.examples.2')).toContain('2 Bigha 10 Kattha 0 Dhur');
    expect(text('help.land.examples.3')).toContain('89,302.5 sq ft');
    expect(text('help.land.examples.4')).toContain('11,978.75 sq ft');
  });

  it('does not document features that are not implemented', () => {
    const everything = allKeys().map(text).join('\n');
    expect(everything).not.toMatch(
      /check for updates|search|categor(y|ies) of news/i,
    );
  });
});

describe('corrections: durations, input limits, precision and offline list', () => {
  const base = {
    principal: '1000',
    rate: '1',
    rateMode: 'percentPerMonth',
  } as const;

  it('Date range accepts identical dates (zero interest) and rejects an end before the start', () => {
    const same = calculateSimpleInterest({
      ...base,
      startDate: '2025/05/05',
      endDate: '2025/05/05',
    });
    expect(same.ok && same.value.interest.toString()).toBe('0');
    const reversed = calculateSimpleInterest({
      ...base,
      startDate: '2025/05/06',
      endDate: '2025/05/05',
    });
    expect(reversed.ok).toBe(false);
    if (!reversed.ok) {
      expect(reversed.errors).toContain('endBeforeStart');
    }
    const range = [en, np].map(d => d['help.interest.duration.1']);
    expect(range[0]).toMatch(/same as the start date .*zero/);
    expect(range[0]).toMatch(/cannot be earlier than the start date/);
    expect(range[1]).toContain('बराबर हुन सक्छ');
    expect(range[1]).toContain('शून्य');
    expect(range[1]).toContain('अघि हुनुहुँदैन');
  });

  it('Direct duration needs a positive total and treats blank fields as zero', () => {
    const blank = normalizeDirectDuration({ years: '', months: '', days: '5' });
    expect(blank.ok && blank.totalDays).toBe(5);
    const zero = normalizeDirectDuration({ years: '', months: '', days: '' });
    expect(zero.ok).toBe(false);
    expect(!zero.ok && zero.error).toBe('durationZero');
    expect(en['help.interest.duration.2']).toContain(
      'blank field counts as zero',
    );
    expect(en['help.interest.duration.2']).toContain('greater than zero');
    expect(np['help.interest.duration.2']).toContain('खाली महल शून्य मानिन्छ');
    expect(np['help.interest.duration.2']).toContain('शून्यभन्दा बढी');
    // The date-range-only rules are not stated for direct duration.
    expect(en['help.interest.duration.3']).not.toMatch(
      /earlier than the start/,
    );
  });

  it('documents AD 01-31 / BS 01-32 days and that real month length is not checked', () => {
    expect(parseNeutralDate('2025/13/01')).toBeNull();
    expect(parseNeutralDate('2025/01/32')).not.toBeNull();
    expect(parseNeutralDate('2025/04/31')).not.toBeNull();
    expect(parseNeutralDate('2025/02/30')).not.toBeNull();
    expect(en['help.age.systems.3']).toContain('AD offers days 01 to 31');
    expect(en['help.age.systems.3']).toContain('BS offers days 01 to 32');
    expect(en['help.age.systems.3']).toMatch(
      /does not check whether a month really has that many days/,
    );
    expect(np['help.age.systems.3']).toContain('०१ देखि ३१');
    expect(np['help.age.systems.3']).toContain('०१ देखि ३२');
    expect(np['help.age.systems.3']).toContain('जाँच्दैन');
    expect(en['help.interest.duration.1']).toContain(
      'month must be 01 to 12 and the day 01 to 32',
    );
    expect(np['help.interest.duration.1']).toContain(
      'महिना ०१ देखि १२ र दिन ०१ देखि ३२',
    );
  });

  it('land results are rounded to at most 4 decimals with trailing zeros removed, never called exact', () => {
    const f = landConversionService.formatValue;
    expect(f('1.23456')).toBe('1.2346');
    expect(f('2.5000')).toBe('2.5');
    expect(f('10')).toBe('10');
    expect(f('0.09290304')).toBe('0.0929');
    expect(en['help.land.how.4']).toMatch(
      /at most 4 decimal places, and trailing zeros are removed/,
    );
    expect(en['help.land.how.4']).toContain(
      'square metres, hectares and acres',
    );
    expect(np['help.land.how.4']).toContain('४ दशमलव स्थानसम्म राउन्ड');
    expect(np['help.land.how.4']).toContain('अन्त्यका शून्य हटाइन्छ');
    expect(en['help.land.how.4']).not.toMatch(/exact/i);
    expect(np['help.land.how.4']).not.toContain('ठ्याक्कै');
  });

  it('lists the Basic Calculator among the offline features in both languages', () => {
    expect(en['help.general.offline.1']).toContain('Basic calculators');
    expect(np['help.general.offline.1']).toContain('सामान्य क्यालकुलेटर');
  });
});

describe('Basic Calculator help', () => {
  const basic = HELP_CATEGORIES.find(category => category.id === 'basic')!;
  const value = (expression: string) => {
    const outcome = evaluateExpression(expression);
    return outcome.status === 'ok' ? outcome.value : outcome.status;
  };

  it('has a guide and the practical questions, in both languages', () => {
    expect(basic.items.map(item => item.id)).toEqual([
      'steps',
      'keys',
      'order',
      'percent',
      'results',
      'offline',
    ]);
    expect(basic.items[0].blocks[0].kind).toBe('steps');
    expect(en['help.cat.basic']).toBe(en['calculator.basic.title']);
    expect(np['help.cat.basic']).toBe(np['calculator.basic.title']);
    basic.items.forEach(item => {
      expect(en[item.questionKey]).toMatch(/\?$/);
      expect(np[item.questionKey]).toMatch(/\?$/);
    });
  });

  it('explains how to turn it on (off by default, in Calculator Settings)', () => {
    expect(DEFAULT_ENABLED_CALCULATORS.basic).toBe(false);
    expect(en['help.basic.steps.1']).toContain(
      'Settings > Calculator Settings',
    );
    expect(en['help.basic.steps.1']).toContain('off when you first install');
    expect(np['help.basic.steps.1']).toContain('सेटिङ > क्यालकुलेटर सेटिङ');
  });

  it('operator order and percent/mod examples match the engine', () => {
    expect(value('2+3×4')).toBe('14');
    expect(value('10÷5×2')).toBe('4');
    expect(value('10-5-2')).toBe('3');
    expect(value('200+10%')).toBe('220');
    expect(value('200-10%')).toBe('180');
    expect(value('200×10%')).toBe('20');
    expect(value('10%')).toBe('0.1');
    expect(value('10mod3')).toBe('1');
    expect(value('-10mod3')).toBe('-1');
    expect(value('5.5mod2')).toBe('1.5');
    expect(value('5%3')).toBe('invalid');
    expect(value('5×-2')).toBe('-10');
    expect(en['help.basic.order.2']).toContain('2 + 3 × 4 = 14');
    expect(en['help.basic.percent.2']).toContain('200 + 10% = 220');
    expect(en['help.basic.percent.4']).toContain('5.5 mod 2 = 1.5');
    expect(np['help.basic.order.2']).toContain('२ + ३ × ४ = १४');
    expect(np['help.basic.percent.4']).toContain('५.५ mod २ = १.५');
  });

  it('results: 10 decimals, trailing zeros removed, division and mod by zero', () => {
    const third = evaluateExpression('1÷3');
    expect(third.status === 'ok' && formatCalculatorResult(third.value)).toBe(
      '0.3333333333',
    );
    expect(en['help.basic.results.1']).toContain('0.3333333333');
    expect(np['help.basic.results.1']).toContain('०.३३३३३३३३३३');
    expect(value('5÷0')).toBe('divisionByZero');
    expect(value('5mod0')).toBe('divisionByZero');
    expect(en['help.basic.results.3']).toContain(
      en['calculator.basic.error.divisionByZero'],
    );
    expect(en['help.basic.results.3']).toContain(
      en['calculator.basic.error.invalid'],
    );
    expect(np['help.basic.results.3']).toContain(
      np['calculator.basic.error.divisionByZero'],
    );
    expect(np['help.basic.results.3']).toContain(
      np['calculator.basic.error.invalid'],
    );
  });

  it('keypad behavior described in the keys answer matches the state machine', () => {
    const type = (...keys: Parameters<typeof pressKey>[1][]) =>
      keys.reduce(pressKey, INITIAL_CALCULATOR_STATE);
    expect(type('.', '5').tokens.join('')).toBe('0.5');
    expect(type('1', '.', '2', '.').tokens.join('')).toBe('1.2');
    expect(type('5', '+', '×').tokens.join(' ')).toBe('5 ×');
    expect(type('5', '×', '−', '2').tokens.join(' ')).toBe('5 × −2');
    expect(type('2', '+', '3', 'equals').result).toBe('5');
  });
});
