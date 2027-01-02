/**
 * The Tools tab: the catalogue, its search, and opening the existing
 * calculators from it.
 */
import { act, cleanup, screen } from '@testing-library/react-native';
import { Alert, Dimensions, StyleSheet, type AlertButton } from 'react-native';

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
  const turnedOffLabel = () =>
    screen.getByTestId('tool-simpleCalculator').props.accessibilityLabel;

  // Simple Calculator is off on a new installation.
  async function tapSimpleCalculator() {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const app = await openTools();
    expect(turnedOffLabel()).toContain(en['tools.off']);
    await app.user.press(screen.getByTestId('tool-simpleCalculator'));
    expect(alert).toHaveBeenCalledTimes(1);
    const buttons = alert.mock.calls[0][2] as AlertButton[];
    return { app, buttons };
  }

  it('is not turned on when the user cancels', async () => {
    const { app, buttons } = await tapSimpleCalculator();

    expect(buttons[0].style).toBe('cancel');
    expect(app.navigationRef.getCurrentRoute()?.name).toBe('ToolsList');
    expect(turnedOffLabel()).toContain(en['tools.off']);
  });

  it('is turned on and opened when the user agrees', async () => {
    const { buttons } = await tapSimpleCalculator();

    await act(async () => buttons[1].onPress!());

    expect(headerTitles()).toEqual([en['calculator.basic.title']]);
  });
});

describe('List and Grid layouts', () => {
  const choose = (app: App, name: string) =>
    app.user.press(screen.getByRole('radio', { name }));
  const selected = (name: string) =>
    screen.getByRole('radio', { name, selected: true });
  const description = () => screen.queryByText(en['tools.quiz.description']);
  const cardStyle = (id: string) =>
    StyleSheet.flatten(screen.getByTestId(`tool-${id}`).props.style);

  const openList = async () => {
    const app = await openTools();
    await choose(app, en['tools.layout.list']);
    return app;
  };
  /** The layout rows of the saved preferences. */
  const saved = (app: App) =>
    app.database
      .prepare("SELECT value FROM preferences WHERE key = 'toolsLayout'")
      .all()
      .map(row => row.value);
  const restart = async (app: App) => {
    await cleanup();
    const next = await launchApp({ database: app.database });
    await next.user.press(bottomTab('Tools'));
    return next;
  };

  it('is a grid when nothing is saved, and saves nothing by itself', async () => {
    const app = await openTools();

    expect(selected(en['tools.layout.grid'])).toBeOnTheScreen();
    expect(description()).toBeNull();
    expect(cardStyle('quiz').width).toBeGreaterThan(0);
    expect(saved(app)).toEqual([]);
  });

  it('offers two icon buttons without text, marking the selected one', async () => {
    const app = await openTools();
    const list = () => screen.getByTestId('tools-layout-list');
    const grid = () => screen.getByTestId('tools-layout-grid');

    expect(screen.queryByText(en['tools.layout.list'])).toBeNull();
    expect(screen.queryByText(en['tools.layout.grid'])).toBeNull();
    expect(grid().props.accessibilityState).toMatchObject({ checked: true });
    expect(list().props.accessibilityState).toMatchObject({ checked: false });
    [list(), grid()].forEach(button => {
      const style = StyleSheet.flatten(button.props.style);
      expect(style.width).toBeGreaterThanOrEqual(44);
      expect(style.minHeight).toBeGreaterThanOrEqual(44);
    });

    await choose(app, en['tools.layout.list']);
    expect(list().props.accessibilityState).toMatchObject({ checked: true });
    expect(grid().props.accessibilityState).toMatchObject({ checked: false });
  });

  it('shows descriptions in a list, and compact cards in a grid', async () => {
    const app = await openList();

    expect(description()).toBeOnTheScreen();
    expect(cardStyle('quiz').width).toBeUndefined();
    expect(shownTools()).toEqual(TOOLS.map(tool => tool.id));

    await choose(app, en['tools.layout.grid']);
    expect(description()).toBeNull();
    expect(screen.getByText('Quiz')).toBeOnTheScreen();
    expect(screen.getAllByText(en['tools.status.available'])).toHaveLength(5);
    expect(screen.getAllByText(en['tools.status.comingSoon'])).toHaveLength(16);
    expect(shownCategories()).toEqual(TOOL_CATEGORIES.map(c => c.id));
    expect(shownTools()).toEqual(TOOLS.map(tool => tool.id));
    expect(screen.getByLabelText('Quiz, Coming Soon')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Quiz,/ })).toBeNull();
  });

  it.each([
    [320, 3],
    [800, 6],
  ])('fits a %i-wide window with %i columns', async (window, count) => {
    const size = { width: window, height: 800, scale: 2, fontScale: 1 };
    const original = Dimensions.get('window');
    Dimensions.set({ window: size, screen: size });
    try {
      await openTools();
      const width = cardStyle('quiz').width as number;
      const row = count * width + (count - 1) * 8;

      expect(row).toBeLessThanOrEqual(window - 32);
      expect(row + width + 8).toBeGreaterThan(window - 32);
    } finally {
      Dimensions.set({ window: original, screen: original });
    }
  });

  it.each(['list', 'grid'] as const)(
    'keeps the %s layout while searching and opens a calculator',
    async layout => {
      const app = await openTools();
      await choose(app, en[`tools.layout.${layout}`]);

      await search(app, 'ropani');
      expect(shownCategories()).toEqual(['land']);
      expect(shownTools()).toEqual(['landUnitConverter']);
      expect(selected(en[`tools.layout.${layout}`])).toBeOnTheScreen();

      await app.user.press(screen.getByTestId('tool-landUnitConverter'));
      expect(headerTitles()).toEqual(['Land (Terai)']);
    },
  );

  it('asks before turning on a calculator from the grid', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const app = await openTools();

    await app.user.press(screen.getByTestId('tool-simpleCalculator'));

    expect(alert).toHaveBeenCalledTimes(1);
  });

  it('is translated into Nepali', async () => {
    const app = await openTools();
    await app.user.press(
      screen.getByRole('button', { name: en['header.changeLanguage'] }),
    );
    await app.user.press(screen.getByRole('radio', { name: 'नेपाली' }));

    expect(selected(np['tools.layout.grid'])).toBeOnTheScreen();
    expect(screen.getByText(np['tools.quiz.name'])).toBeOnTheScreen();
    expect(screen.queryByText(np['tools.quiz.description'])).toBeNull();
    expect(screen.getAllByText(np['tools.status.comingSoon'])).toHaveLength(16);
  });

  it.each(['list', 'grid'] as const)(
    'restores a saved %s choice after a restart',
    async layout => {
      const first = await openTools();
      // Leave the default first, so that choosing grid is a real change too.
      await choose(first, en['tools.layout.list']);
      await choose(first, en[`tools.layout.${layout}`]);
      expect(saved(first)).toEqual([layout]);

      const second = await restart(first);

      expect(selected(en[`tools.layout.${layout}`])).toBeOnTheScreen();
      expect(description() === null).toBe(layout === 'grid');
      expect(saved(second)).toEqual([layout]);
    },
  );
});
