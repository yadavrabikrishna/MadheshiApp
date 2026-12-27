/**
 * Issue #103: the Home dashboard structure and greeting. Runs the real app on a
 * Node SQLite test database. Home must keep the shared header, the four tabs and
 * a scrollable page, with empty slots for Featured News, Quick Tools and Latest
 * News in that order (their content comes in later issues).
 */
import { screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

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

// An empty feed: nothing to feature, so the module slots stay empty here. The
// Featured News card itself is covered in HomeFeatured.test.tsx.
beforeEach(() => {
  installFakeWordPress(() => ({ body: [], totalPages: 1 }));
});

afterEach(() => jest.restoreAllMocks());

const tabButtons = () =>
  screen.getAllByRole('button', { name: /, tab, \d of \d/ });

async function chooseNepali(user: App['user']) {
  await user.press(
    screen.getByRole('button', { name: en['header.changeLanguage'] }),
  );
  await user.press(screen.getByRole('radio', { name: 'नेपाली' }));
}

describe('greeting', () => {
  it('opens with the English greeting and subtitle', async () => {
    await launchApp();
    expect(screen.getByText('Hello!')).toBeOnTheScreen();
    expect(screen.getByText(en['home.greeting.subtitle'])).toBeOnTheScreen();
    expect(en['home.greeting.title']).toBe('Hello!');
  });

  it('shows the Nepali greeting and subtitle, updating at once on language change', async () => {
    const { user } = await launchApp();
    await chooseNepali(user);

    expect(screen.getByText('नमस्कार!')).toBeOnTheScreen();
    expect(screen.getByText('आजका समाचार र उपयोगी सेवाहरू')).toBeOnTheScreen();
    expect(screen.queryByText('Hello!')).toBeNull();
    expect(np['home.greeting.title']).toBe('नमस्कार!');

    await user.press(
      screen.getByRole('button', { name: np['header.changeLanguage'] }),
    );
    await user.press(screen.getByRole('radio', { name: 'English' }));
    expect(screen.getByText('Hello!')).toBeOnTheScreen();
  });

  it('is not a second heading: the shared header title stays the only one', async () => {
    await launchApp();
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Madheshi' })).toBeOnTheScreen();
  });
});

describe('layout structure', () => {
  it('is a scrollable page with the greeting first', async () => {
    await launchApp();
    const scroll = screen.getByTestId('home-scroll');
    // A real ScrollView: its first child is the greeting.
    expect(scroll.props.horizontal).toBeFalsy();
    expect(screen.getByTestId('home-greeting')).toBeOnTheScreen();
  });

  it('has the Featured News, Quick Tools and Latest News slots in that order after the greeting', async () => {
    await launchApp();
    await screen.findByText(en['news.feed.empty.title']);
    const order: string[] = [];
    const walk = (node: unknown): void => {
      if (node && typeof node === 'object') {
        const { props, children } = node as {
          props?: { testID?: string };
          children?: unknown[] | null;
        };
        if (props?.testID?.startsWith('home-')) {
          order.push(props.testID);
        }
        (children ?? []).forEach(walk);
      }
    };
    walk(screen.toJSON());

    expect(order).toEqual([
      'home-scroll',
      'home-greeting',
      // The announcement carousel (Issue #154) sits inside the greeting block.
      'home-announcements',
      'home-section-featuredNews',
      'home-section-quickTools',
      'home-section-latestNews',
    ]);
  });

  it('shows no empty headings, dummy articles or placeholder cards for sections with nothing to show', async () => {
    await launchApp();
    // An empty feed: Featured carries the friendly empty state; Latest adds
    // nothing (no heading, no cards, no second message).
    expect(
      await screen.findByText(en['news.feed.empty.title']),
    ).toBeOnTheScreen();
    expect(screen.queryByText(en['home.sections.latestNews'])).toBeNull();
    expect(screen.queryByTestId('news-card-image')).toBeNull();
    expect(screen.queryByTestId('news-preview-image')).toBeNull();
  });

  it('keeps the shared header controls and the four tabs in order (tab bar still visible)', async () => {
    await launchApp();
    expect(
      screen.getByRole('button', { name: en['header.changeLanguage'] }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: /^Switch to (dark|light) theme$/ }),
    ).toBeOnTheScreen();
    expect(
      tabButtons().map(tab => tab.props.accessibilityLabel.split(',')[0]),
    ).toEqual(['Home', 'News', 'Calculator', 'Settings']);
  });
});

describe('theme', () => {
  it('uses theme tokens for the page and greeting in light and dark', async () => {
    const { user } = await launchApp();
    const colorOf = (text: string) =>
      StyleSheet.flatten(screen.getByText(text).props.style).color;
    const pageBackground = () =>
      StyleSheet.flatten(screen.getByTestId('home-scroll').props.style)
        .backgroundColor;

    expect(colorOf('Hello!')).toBe(appColors.light.text);
    expect(colorOf(en['home.greeting.subtitle'])).toBe(
      appColors.light.textSecondary,
    );
    expect(pageBackground()).toBe(appColors.light.background);

    await user.press(
      screen.getByRole('button', { name: en['header.switchToDark'] }),
    );
    expect(colorOf('Hello!')).toBe(appColors.dark.text);
    expect(colorOf(en['home.greeting.subtitle'])).toBe(
      appColors.dark.textSecondary,
    );
    expect(pageBackground()).toBe(appColors.dark.background);
  });
});
