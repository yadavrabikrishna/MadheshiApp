/**
 * Issue #118: the Help & FAQ screen. Runs the real app on a Node SQLite test
 * database: it opens from Settings > About & Support, shows six expandable
 * categories, switches language, and works with the network down because all
 * content is bundled.
 */
import { act } from 'react';
import { CommonActions } from '@react-navigation/native';
import { screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { HELP_CATEGORIES } from '../src/features/help';
import { en } from '../src/i18n/resources/en';
import { np } from '../src/i18n/resources/np';
import { installFakeWordPress } from '../src/test-utils/fakeWordPress';
import { launchApp } from '../src/test-utils/launchApp';
import { appColors } from '../src/theme/colors';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

jest.mock('../src/storage/database', () => ({
  openDatabase: () => {
    throw new Error('The native database must not be used in tests');
  },
}));

jest.setTimeout(60000);

type App = Awaited<ReturnType<typeof launchApp>>;
let fetchMock: jest.SpyInstance;
let network: 'online' | 'offline';

beforeEach(() => {
  network = 'online';
  fetchMock = installFakeWordPress(() =>
    network === 'offline' ? 'network-error' : { body: [], totalPages: 1 },
  );
});

afterEach(() => jest.restoreAllMocks());

async function openHelp(): Promise<App> {
  const app = await launchApp();
  await app.user.press(screen.getByRole('button', { name: /^Settings, tab/ }));
  await app.user.press(
    screen.getByRole('button', { name: en['settings.support.help'] }),
  );
  await screen.findByTestId('help-scroll');
  return app;
}

const category = (id: string) =>
  screen.getByTestId(`help-category-${id}-header`);
const item = (key: string) => screen.getByTestId(`help-item-${key}-header`);
const expanded = (node: {
  props: { accessibilityState?: { expanded?: boolean } };
}) => node.props.accessibilityState?.expanded;

describe('navigation', () => {
  it('opens from Settings > About & Support and Back returns to Settings', async () => {
    const { navigationRef } = await openHelp();
    expect(navigationRef.getCurrentRoute()?.name).toBe('Help');
    await act(async () => {
      navigationRef.dispatch(CommonActions.goBack());
    });
    expect(navigationRef.getCurrentRoute()?.name).toBe('Settings');
  });
});

describe('categories', () => {
  it('shows the six categories, collapsed, in the required order', async () => {
    await openHelp();
    expect(screen.getByText(en['help.intro'])).toBeOnTheScreen();
    const titles = screen
      .getAllByTestId(/^help-category-[a-z]+-header$/)
      .map(node => node.props.accessibilityLabel);
    expect(titles).toEqual([
      'News',
      'Interest Calculator',
      'Age Calculator',
      'Land Calculator',
      'Basic Calculator',
      'General App Questions',
    ]);
    HELP_CATEGORIES.forEach(({ id }) => {
      expect(category(id).props.accessibilityRole).toBe('button');
      expect(expanded(category(id))).toBe(false);
    });
    expect(screen.queryByTestId(/^help-item-/)).toBeNull();
  });

  it('expands and collapses a category, then a question, and reports the state', async () => {
    const { user } = await openHelp();
    await user.press(category('news'));
    expect(expanded(category('news'))).toBe(true);
    expect(category('news').props.accessibilityHint).toBe(en['help.hint.hide']);
    const newsItems = HELP_CATEGORIES[0].items;
    newsItems.forEach(({ id }) => expect(item(`news.${id}`)).toBeOnTheScreen());
    // Answers stay hidden until their question is opened.
    expect(screen.queryByText(en['help.news.read.1'])).toBeNull();

    await user.press(item('news.read'));
    expect(expanded(item('news.read'))).toBe(true);
    expect(screen.getByText(en['help.news.read.1'])).toBeOnTheScreen();

    await user.press(item('news.read'));
    expect(screen.queryByText(en['help.news.read.1'])).toBeNull();

    await user.press(category('news'));
    expect(expanded(category('news'))).toBe(false);
    expect(screen.queryByTestId('help-item-news.read')).toBeNull();
  });

  it('lets several categories stay open at once', async () => {
    const { user } = await openHelp();
    await user.press(category('news'));
    await user.press(category('land'));
    expect(expanded(category('news'))).toBe(true);
    expect(expanded(category('land'))).toBe(true);
  });
});

describe('content', () => {
  it('shows the Simple Interest formula, variables and worked example', async () => {
    const { user } = await openHelp();
    await user.press(category('interest'));
    await user.press(item('interest.simple'));
    expect(screen.getByText(en['help.interest.simple.1'])).toBeOnTheScreen();
    expect(screen.getByText(en['help.interest.simple.2'])).toBeOnTheScreen();
    expect(screen.getByText(en['help.interest.simple.3'])).toBeOnTheScreen();
    expect(
      screen.getByText(/Simple Interest = P × \(r ÷ 100\) × t/),
    ).toBeOnTheScreen();
    expect(screen.getAllByTestId('help-block-example').length).toBe(2);
    expect(screen.getByTestId('help-block-formula')).toBeOnTheScreen();
  });

  it('shows the Compound Interest rule, including the remainder not being capitalized', async () => {
    const { user } = await openHelp();
    await user.press(category('interest'));
    await user.press(item('interest.compound'));
    expect(
      screen.getByText(/that part is not added to the balance/),
    ).toBeOnTheScreen();
    expect(screen.getByText(/Rs\. 132,966\.40/)).toBeOnTheScreen();
  });

  it('shows the Age borrowing rules, the Land units and the General answers', async () => {
    const { user } = await openHelp();
    await user.press(category('age'));
    await user.press(item('age.rules'));
    expect(screen.getByText(/borrow one month/)).toBeOnTheScreen();

    await user.press(category('land'));
    await user.press(item('land.units'));
    expect(
      screen.getByText(/1 Bigha = 20 Kattha = 400 Dhur/),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(/1 Ropani = 16 Aana = 64 Paisa = 256 Daam/),
    ).toBeOnTheScreen();

    await user.press(category('general'));
    await user.press(item('general.startup'));
    expect(screen.getByText(en['help.general.startup.1'])).toBeOnTheScreen();
  });

  it('shows the corrected duration, day-limit, land-rounding and offline answers', async () => {
    const { user } = await openHelp();
    await user.press(category('interest'));
    await user.press(item('interest.duration'));
    expect(screen.getByText(en['help.interest.duration.2'])).toBeOnTheScreen();
    await user.press(category('age'));
    await user.press(item('age.systems'));
    expect(screen.getByText(en['help.age.systems.3'])).toBeOnTheScreen();
    await user.press(category('land'));
    await user.press(item('land.how'));
    expect(screen.getByText(en['help.land.how.4'])).toBeOnTheScreen();
    await user.press(category('general'));
    await user.press(item('general.offline'));
    expect(screen.getByText(/Basic calculators/)).toBeOnTheScreen();
  });

  it('shows the Basic Calculator guide, keys, order, percent and results answers', async () => {
    const { user } = await openHelp();
    await user.press(category('basic'));
    expect(
      HELP_CATEGORIES.find(c => c.id === 'basic')?.items.length,
    ).toBeGreaterThanOrEqual(5);
    await user.press(item('basic.steps'));
    expect(screen.getByText(en['help.basic.steps.1'])).toBeOnTheScreen();
    await user.press(item('basic.percent'));
    expect(screen.getByText(/200 \+ 10% = 220/)).toBeOnTheScreen();
    expect(screen.getByText(/10 mod 3 = 1/)).toBeOnTheScreen();
    await user.press(item('basic.results'));
    expect(screen.getByText(/0\.3333333333/)).toBeOnTheScreen();
  });

  it('gives formula and example blocks a spoken label with their kind', async () => {
    const { user } = await openHelp();
    await user.press(category('age'));
    await user.press(item('age.rules'));
    expect(
      screen.getByTestId('help-block-formula').props.accessibilityLabel,
    ).toBe(`${en['help.kind.formula']}. ${en['help.age.rules.1']}`);
  });
});

describe('language switching', () => {
  it('shows every category in Nepali and keeps open sections open', async () => {
    const { user } = await openHelp();
    await user.press(category('interest'));
    await user.press(item('interest.types'));
    await user.press(
      screen.getByRole('button', { name: en['header.changeLanguage'] }),
    );
    await user.press(screen.getByRole('radio', { name: 'नेपाली' }));

    expect(screen.getByText(np['help.intro'])).toBeOnTheScreen();
    expect(
      screen
        .getAllByTestId(/^help-category-[a-z]+-header$/)
        .map(node => node.props.accessibilityLabel),
    ).toEqual(HELP_CATEGORIES.map(c => np[c.titleKey]));
    // The open question and its answer switched language and stayed open.
    expect(screen.getByText(np['help.interest.types.q'])).toBeOnTheScreen();
    expect(screen.getByText(np['help.interest.types.1'])).toBeOnTheScreen();
    expect(screen.queryByText(en['help.interest.types.1'])).toBeNull();
    expect(category('interest').props.accessibilityHint).toBe(
      np['help.hint.hide'],
    );
  });

  it('shows the Nepali Simple Interest example with Devanagari digits', async () => {
    const { user } = await openHelp();
    await user.press(
      screen.getByRole('button', { name: en['header.changeLanguage'] }),
    );
    await user.press(screen.getByRole('radio', { name: 'नेपाली' }));
    await user.press(category('interest'));
    await user.press(item('interest.simple'));
    expect(screen.getByText(np['help.interest.simple.3'])).toBeOnTheScreen();
    expect(np['help.interest.simple.3']).toContain('रु. ३७,०००');
  });
});

describe('Basic Calculator help in Nepali', () => {
  it('switches language and keeps the open Basic Calculator question open', async () => {
    const { user } = await openHelp();
    await user.press(category('basic'));
    await user.press(item('basic.order'));
    expect(screen.getByText(en['help.basic.order.1'])).toBeOnTheScreen();
    await user.press(
      screen.getByRole('button', { name: en['header.changeLanguage'] }),
    );
    await user.press(screen.getByRole('radio', { name: 'नेपाली' }));
    expect(category('basic').props.accessibilityLabel).toBe(
      np['help.cat.basic'],
    );
    expect(screen.getByText(np['help.basic.order.q'])).toBeOnTheScreen();
    expect(screen.getByText(np['help.basic.order.1'])).toBeOnTheScreen();
    expect(screen.getByText(np['help.basic.order.2'])).toBeOnTheScreen();
    expect(screen.queryByText(en['help.basic.order.1'])).toBeNull();
  });

  it('shows the Basic Calculator guide offline with no network request', async () => {
    const { user } = await openHelp();
    network = 'offline';
    const before = fetchMock.mock.calls.length;
    await user.press(category('basic'));
    await user.press(item('basic.steps'));
    expect(screen.getByText(en['help.basic.steps.1'])).toBeOnTheScreen();
    expect(fetchMock.mock.calls.length).toBe(before);
  });
});

describe('offline availability', () => {
  it('shows all help content with the network down and makes no request', async () => {
    const { user } = await openHelp();
    network = 'offline';
    const callsBefore = fetchMock.mock.calls.length;

    for (const { id, items } of HELP_CATEGORIES) {
      await user.press(category(id));
      for (const { id: itemId, blocks } of items) {
        await user.press(item(`${id}.${itemId}`));
        blocks.forEach(block =>
          expect(
            within(screen.getByTestId(`help-item-${id}.${itemId}`)).getByText(
              en[block.textKey],
            ),
          ).toBeOnTheScreen(),
        );
        await user.press(item(`${id}.${itemId}`));
      }
    }
    expect(fetchMock.mock.calls.length).toBe(callsBefore);
  });
});

describe('theme', () => {
  it('uses theme colors in light and dark', async () => {
    const { user } = await openHelp();
    const color = () =>
      StyleSheet.flatten(screen.getByText(en['help.intro']).props.style).color;
    expect(color()).toBe(appColors.light.textSecondary);
    await user.press(
      screen.getByRole('button', { name: en['header.switchToDark'] }),
    );
    expect(color()).toBe(appColors.dark.textSecondary);
  });
});
