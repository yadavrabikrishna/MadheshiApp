import { resources } from '../../../i18n';
import { TOOL_CATEGORIES, TOOLS, searchTools } from '..';

const EXPECTED = {
  date: ['dateConverter', 'dateDifference', 'ageCalculator'],
  interest: ['simpleInterest', 'compoundInterest', 'emiCalculator'],
  land: ['landUnitConverter', 'landValuation', 'boundaryCalculator'],
  general: [
    'simpleCalculator',
    'weightConverter',
    'lengthConverter',
    'volumeConverter',
    'temperatureConverter',
    'traditionalMeasurements',
  ],
  management: ['loanManager', 'shareManager', 'groupSaving'],
  freePlay: ['quiz', 'ticTacToe', 'ludo'],
};

const grouped = (query: string) =>
  Object.fromEntries(
    searchTools(query).map(({ category, tools }) => [
      category.id,
      tools.map(tool => tool.id),
    ]),
  );

describe('tools catalogue', () => {
  it('has six categories and 21 tools in the approved order', () => {
    expect(TOOL_CATEGORIES.map(category => category.id)).toEqual(
      Object.keys(EXPECTED),
    );
    expect(TOOLS.map(tool => tool.id)).toEqual(Object.values(EXPECTED).flat());
    expect(TOOLS).toHaveLength(21);
    expect(grouped('')).toEqual(EXPECTED);
  });

  it('has unique IDs', () => {
    const categories = TOOL_CATEGORIES.map(category => category.id);
    const tools = TOOLS.map(tool => tool.id);
    expect(new Set(categories).size).toBe(categories.length);
    expect(new Set(tools).size).toBe(tools.length);
  });

  it.each(['en', 'np'] as const)('has every name and description in %s', l => {
    const keys = [
      ...TOOL_CATEGORIES.map(category => category.nameKey),
      ...TOOLS.flatMap(tool => [tool.nameKey, tool.descriptionKey]),
    ];
    keys.forEach(key => expect(resources[l][key]).toBeTruthy());
    TOOLS.forEach(tool => expect(tool.keywords[l].length).toBeGreaterThan(0));
  });

  it('marks only the tools with a working screen as available', () => {
    expect(
      TOOLS.filter(tool => tool.availability === 'available').map(tool => [
        tool.id,
        tool.calculators,
      ]),
    ).toEqual([
      ['ageCalculator', ['ageBs', 'ageAd']],
      ['simpleInterest', ['simpleInterest']],
      ['compoundInterest', ['compoundInterest']],
      ['landUnitConverter', ['terai', 'hillMountain']],
      ['simpleCalculator', ['basic']],
    ]);
  });
});

describe('tool search', () => {
  it('matches a name, whatever the case', () => {
    expect(grouped('  SHARE manager ')).toEqual({
      management: ['shareManager'],
    });
  });

  it('matches a description', () => {
    expect(grouped('kelvin')).toEqual({ general: ['temperatureConverter'] });
  });

  it('matches a keyword', () => {
    expect(grouped('ropani')).toEqual({ land: ['landUnitConverter'] });
  });

  it.each([
    ['घरेलु', { interest: ['simpleInterest'] }],
    ['बेयरिङ', { land: ['boundaryCalculator'] }],
    ['ढुकुटी', { management: ['groupSaving'] }],
  ])('matches Nepali text %s', (query, result) => {
    expect(grouped(query)).toEqual(result);
  });

  it('keeps category and tool order across categories', () => {
    expect(grouped('loan')).toEqual({
      interest: ['simpleInterest', 'emiCalculator'],
      management: ['loanManager'],
    });
  });

  it('requires every word', () => {
    expect(grouped('interest weekly-nothing')).toEqual({});
  });

  it('returns nothing for no match and everything again when cleared', () => {
    expect(searchTools('zzzz')).toEqual([]);
    expect(grouped('   ')).toEqual(EXPECTED);
    expect(TOOLS).toHaveLength(21);
  });
});
