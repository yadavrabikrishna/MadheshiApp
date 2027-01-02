/**
 * The Tools tab: the catalogue, its search, and opening the existing
 * calculators from it.
 */
import { act, cleanup, screen } from '@testing-library/react-native';
import { Alert, type AlertButton } from 'react-native';

import { TOOL_CATEGORIES, TOOLS } from '../src/features/tools';
import { resources } from '../src/i18n';
import { headerTitles } from '../src/test-utils/headerTitles';
import { launchApp } from '../src/test-utils/launchApp';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('../src/storage/database', () => ({
  getDatabase: () => {
    throw new Error('the native database is not available in tests');
  },
}));

const { en, np } = resources;

afterEach(async () => {
  await cleanup();
  jest.restoreAllMocks();
});

type App = Awaited<ReturnType<typeof launchApp>>;

const bottomTab = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name}, tab`) });

async function openTools() {
  const app = await launchApp();
  await app.user.press(bottomTab('Tools'));
  return app;
}

const shownTools = () =>
  screen
    .queryAllByTestId(/^tool-(?!category|scroll)/)
    .map(node => node.props.testID.replace('tool-', ''));
const shownCategories = () =>
  screen
    .queryAllByTestId(/^tool-category-/)
    .map(node => node.props.testID.replace('tool-category-', ''));

const search = (app: App, text: string) =>
  app.user.type(screen.getByLabelText(en['tools.search.label']), text);

it('shows every category and all 21 tools on one page', async () => {
  await openTools();

  expect(headerTitles()).toContain('Tools');
  expect(shownCategories()).toEqual(TOOL_CATEGORIES.map(c => c.id));
  expect(shownTools()).toEqual(TOOLS.map(tool => tool.id));
  expect(screen.getAllByText('3 tools')).toHaveLength(5);
  expect(screen.getByText('6 tools')).toBeOnTheScreen();
});

it('shows Coming Soon tools as information, not as buttons', async () => {
  await openTools();

  expect(screen.getByTestId('tool-ludo').props.accessibilityLabel).toContain(
    en['tools.status.comingSoon'],
  );
  expect(screen.queryByRole('button', { name: /^Ludo,/ })).toBeNull();
  expect(
    screen.getByRole('button', { name: /^Simple Interest,/ }),
  ).toBeOnTheScreen();
});

it('filters while typing, shows an empty state and clears', async () => {
  const app = await openTools();

  await search(app, 'ropani');
  expect(shownCategories()).toEqual(['land']);
  expect(shownTools()).toEqual(['landUnitConverter']);
  expect(screen.getByText('1 tool')).toBeOnTheScreen();

  await search(app, 'zzz');
  expect(shownTools()).toEqual([]);
  expect(screen.getByText(en['tools.search.empty'])).toBeOnTheScreen();

  await app.user.press(
    screen.getByRole('button', { name: en['tools.search.clear'] }),
  );
  expect(shownTools()).toHaveLength(21);
});

it('translates the catalogue into Nepali', async () => {
  const app = await openTools();
  await app.user.press(
    screen.getByRole('button', { name: en['header.changeLanguage'] }),
  );
  await app.user.press(screen.getByRole('radio', { name: 'नेपाली' }));

  expect(bottomTab(np['tabs.tools'])).toBeOnTheScreen();
  expect(screen.getByText(np['tools.category.freePlay'])).toBeOnTheScreen();
  expect(screen.getByText(np['tools.quiz.name'])).toBeOnTheScreen();
  expect(screen.getByText('६ टुल')).toBeOnTheScreen();
});

it.each([
  ['simpleInterest', 'Simple Interest'],
  ['compoundInterest', 'Compound Interest'],
  ['ageCalculator', 'Age (BS)'],
  ['landUnitConverter', 'Land (Terai)'],
])('opens the existing calculator from %s', async (tool, title) => {
  const app = await openTools();

  await app.user.press(screen.getByTestId(`tool-${tool}`));

  expect(headerTitles()).toEqual([title]);
  expect(app.navigationRef.getCurrentRoute()?.name).toBe('Calculators');
});

it('returns to the catalogue when the Tools tab is pressed again', async () => {
  const app = await openTools();
  await app.user.press(screen.getByTestId('tool-ageCalculator'));

  await app.user.press(bottomTab('Home'));
  await app.user.press(bottomTab('Tools'));
  expect(headerTitles()).toEqual(['Age (BS)']);

  await app.user.press(bottomTab('Tools'));
  expect(await screen.findByTestId('tools-scroll')).toBeOnTheScreen();
  expect(app.navigationRef.getCurrentRoute()?.name).toBe('ToolsList');
});

describe('a calculator turned off in Calculator Settings', () => {
  // Simple Calculator is off on a new installation.
  async function tapSimpleCalculator() {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const app = await openTools();
    expect(screen.getByText(en['tools.off'])).toBeOnTheScreen();
    await app.user.press(screen.getByTestId('tool-simpleCalculator'));
    expect(alert).toHaveBeenCalledTimes(1);
    const buttons = alert.mock.calls[0][2] as AlertButton[];
    return { app, buttons };
  }

  it('is not turned on when the user cancels', async () => {
    const { app, buttons } = await tapSimpleCalculator();

    expect(buttons[0].style).toBe('cancel');
    expect(app.navigationRef.getCurrentRoute()?.name).toBe('ToolsList');
    expect(screen.getByText(en['tools.off'])).toBeOnTheScreen();
  });

  it('is turned on and opened when the user agrees', async () => {
    const { buttons } = await tapSimpleCalculator();

    await act(async () => buttons[1].onPress!());

    expect(headerTitles()).toEqual([en['calculator.basic.title']]);
  });
});
