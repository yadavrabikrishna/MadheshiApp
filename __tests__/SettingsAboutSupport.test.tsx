/**
 * Issue #116: the About & Support group in Settings. About Madheshi and Help & FAQ
 * open their screens; Privacy Policy has no destination yet, so it is a disabled
 * "Coming soon" row (no placeholder screen, no guessed link). Runs the real app on a Node SQLite
 * test database.
 */
import { screen, within } from '@testing-library/react-native';
import { Linking, StyleSheet } from 'react-native';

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

beforeEach(() => {
  installFakeWordPress(() => ({ body: [], totalPages: 1 }));
});

afterEach(() => jest.restoreAllMocks());

const IDS = ['about', 'help', 'privacy'] as const;
const EN = [
  en['settings.support.about'],
  en['settings.support.help'],
  en['settings.support.privacy'],
];

async function openSettings() {
  const app = await launchApp();
  await app.user.press(screen.getByRole('button', { name: /^Settings, tab/ }));
  return app;
}

const group = () => screen.getByTestId('settings-about-support');
const entry = (id: (typeof IDS)[number]) =>
  screen.getByTestId(`settings-support-${id}`);

describe('rendering', () => {
  it('shows an About & Support group with the three entries in the approved order', async () => {
    await openSettings();
    expect(
      within(group()).getByRole('header', {
        name: en['settings.support.section'],
      }),
    ).toBeOnTheScreen();
    expect(
      within(group())
        .getAllByRole('button')
        .map(node => node.props.accessibilityLabel),
    ).toEqual(EN);
    IDS.forEach(id => expect(entry(id)).toBeOnTheScreen());
  });

  it('has no Website, Facebook, Connect or Check for Updates entry in Settings', async () => {
    await openSettings();
    expect(
      screen.queryByText(/website|facebook|connect with us|check for updates/i),
    ).toBeNull();
  });

  it('keeps the existing Settings sections, including Startup screen', async () => {
    await openSettings();
    [
      en['settings.appearance'],
      en['settings.language'],
      en['settings.startupScreen'],
      en['tabs.calculator'],
      en['settings.savedNews.section'],
      en['settings.headerShortcuts'],
    ].forEach(title =>
      expect(screen.getByRole('header', { name: title })).toBeOnTheScreen(),
    );
  });

  it('opens About Madheshi and Help & FAQ, and marks Privacy Policy "Coming soon" until it exists', async () => {
    await openSettings();
    (['about', 'help'] as const).forEach(id =>
      expect(entry(id).props.accessibilityState).toMatchObject({
        disabled: false,
      }),
    );
    expect(entry('privacy').props.accessibilityState).toMatchObject({
      disabled: true,
    });
    expect(
      within(group()).getAllByText(en['settings.support.comingSoon']),
    ).toHaveLength(1);
  });
});

describe('navigation safety', () => {
  it('pressing an unavailable entry neither navigates nor opens a link', async () => {
    const openURL = jest.spyOn(Linking, 'openURL');
    const { user, navigationRef } = await openSettings();
    await user.press(entry('privacy'));
    expect(openURL).not.toHaveBeenCalled();
    expect(navigationRef.getCurrentRoute()?.name).toBe('Settings');
  });

  it('opens the About Madheshi screen from its entry', async () => {
    const { user, navigationRef } = await openSettings();
    await user.press(entry('about'));
    expect(navigationRef.getCurrentRoute()?.name).toBe('About');
  });

  it('opens the Help & FAQ screen from its entry', async () => {
    const { user, navigationRef } = await openSettings();
    await user.press(entry('help'));
    expect(navigationRef.getCurrentRoute()?.name).toBe('Help');
  });

  it('leaves the Saved News entry working', async () => {
    const { user, navigationRef } = await openSettings();
    await user.press(
      screen.getByRole('button', { name: en['settings.savedNews.title'] }),
    );
    expect(navigationRef.getCurrentRoute()?.name).toBe('SavedArticles');
  });
});

describe('localization and theme', () => {
  it('shows every label, description and the status in Nepali', async () => {
    const { user } = await openSettings();
    await user.press(screen.getByRole('radio', { name: 'नेपाली' }));
    expect(
      within(group()).getByRole('header', {
        name: np['settings.support.section'],
      }),
    ).toBeOnTheScreen();
    [
      np['settings.support.about'],
      np['settings.support.help'],
      np['settings.support.privacy'],
    ].forEach(name =>
      expect(within(group()).getByRole('button', { name })).toBeOnTheScreen(),
    );
    [
      np['settings.support.about.description'],
      np['settings.support.help.description'],
      np['settings.support.privacy.description'],
    ].forEach(text =>
      expect(within(group()).getByText(text)).toBeOnTheScreen(),
    );
    expect(
      within(group()).getAllByText(np['settings.support.comingSoon']),
    ).toHaveLength(1);
    expect(within(group()).queryByText(EN[0])).toBeNull();
  });

  it('uses theme colors in light and dark', async () => {
    const { user } = await openSettings();
    const label = () =>
      StyleSheet.flatten(
        within(entry('about')).getByText(en['settings.support.about']).props
          .style,
      ).color;
    expect(label()).toBe(appColors.light.text);
    await user.press(
      screen.getByRole('button', { name: en['header.switchToDark'] }),
    );
    expect(label()).toBe(appColors.dark.text);
  });
});
