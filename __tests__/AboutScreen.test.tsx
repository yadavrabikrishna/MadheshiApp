/**
 * Issue #117: the About Madheshi screen. Runs the real app on a Node SQLite test
 * database: it opens from Settings > About & Support, shows the website and six
 * social links first, the bilingual website and app descriptions, and the app
 * version read from package.json.
 */
import { screen, within } from '@testing-library/react-native';
import { Linking, StyleSheet } from 'react-native';
import { act } from 'react';
import { CommonActions } from '@react-navigation/native';

import { ABOUT_LINKS } from '../src/features/about';
import { en } from '../src/i18n/resources/en';
import { np } from '../src/i18n/resources/np';
import { installFakeClipboard } from '../src/test-utils/fakeClipboard';
import { installFakeWordPress } from '../src/test-utils/fakeWordPress';
import { launchApp } from '../src/test-utils/launchApp';
import { appColors } from '../src/theme/colors';

const glyphs =
  require('@react-native-vector-icons/ionicons/glyphmaps/Ionicons.json') as Record<
    string,
    number
  >;
const { version: PACKAGE_VERSION } = require('../package.json') as {
  version: string;
};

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

beforeEach(() => {
  installFakeWordPress(() => ({ body: [], totalPages: 1 }));
  jest.mocked(Linking.openURL).mockReset().mockResolvedValue(undefined);
});

afterEach(() => jest.restoreAllMocks());

async function openAbout(): Promise<App> {
  const app = await launchApp();
  await app.user.press(screen.getByRole('button', { name: /^Settings, tab/ }));
  await app.user.press(
    screen.getByRole('button', { name: en['settings.support.about'] }),
  );
  await screen.findByTestId('about-scroll');
  return app;
}

const tile = (id: string) => screen.getByTestId(`about-link-${id}`);
const headings = () =>
  screen.getAllByRole('header').map(node => node.props.children);

async function chooseNepaliInSettings(app: App) {
  // The header language button is available on every screen.
  await app.user.press(
    screen.getByRole('button', { name: en['header.changeLanguage'] }),
  );
  await app.user.press(screen.getByRole('radio', { name: 'नेपाली' }));
}

describe('navigation', () => {
  it('opens from Settings > About & Support and Back returns to Settings', async () => {
    const { navigationRef } = await openAbout();
    expect(navigationRef.getCurrentRoute()?.name).toBe('About');
    await act(async () => {
      navigationRef.dispatch(CommonActions.goBack());
    });
    expect(navigationRef.getCurrentRoute()?.name).toBe('Settings');
    // Privacy Policy is available too (Issue #120).
    expect(
      screen.getByTestId('settings-support-privacy').props.accessibilityState,
    ).toMatchObject({ disabled: false });
  });
});

describe('website and social links', () => {
  it('shows all seven at the top, before the descriptions, each with its own label and icon', async () => {
    await openAbout();
    const ids = ABOUT_LINKS.map(link => link.id);
    expect(
      screen
        .getAllByTestId(/^about-link-(?!icon)/)
        .map(node => node.props.testID.replace('about-link-', '')),
    ).toEqual(ids);

    ABOUT_LINKS.forEach(link => {
      expect(within(tile(link.id)).getByText(link.label)).toBeOnTheScreen();
      // The icon rendered is the one mapped to that platform.
      expect(
        screen.getByTestId(`about-link-icon-${link.id}`),
      ).toHaveTextContent(String.fromCodePoint(glyphs[link.icon]));
    });
    expect(
      new Set(
        ids.map(
          id => screen.getByTestId(`about-link-icon-${id}`).props.children,
        ),
      ).size,
    ).toBe(7);

    // The links come first: the first heading is the links heading.
    expect(headings()[0]).toBe(en['about.links.title']);
  });

  it('lays the links out as a two-column wrapping grid with 56px tiles and link roles', async () => {
    await openAbout();
    expect(
      StyleSheet.flatten(screen.getByTestId('about-links').props.style),
    ).toMatchObject({ flexDirection: 'row', flexWrap: 'wrap' });
    ABOUT_LINKS.forEach(link => {
      expect(StyleSheet.flatten(tile(link.id).props.style)).toMatchObject({
        width: '48%',
        minHeight: 56,
      });
      expect(tile(link.id).props.accessibilityRole).toBe('link');
      expect(tile(link.id).props.accessibilityLabel).toBe(link.label);
    });
  });

  it.each(ABOUT_LINKS.map(link => [link.id, link.url]))(
    'opening %s passes its URL to the system exactly',
    async (id, url) => {
      const { user } = await openAbout();
      await user.press(tile(id));
      expect(Linking.openURL).toHaveBeenCalledTimes(1);
      expect(Linking.openURL).toHaveBeenCalledWith(url);
      expect(screen.queryByText(en['about.link.copied'])).toBeNull();
    },
  );

  it('copies the address and says so when nothing can open the link', async () => {
    installFakeClipboard('working');
    jest.mocked(Linking.openURL).mockRejectedValue(new Error('no handler'));
    const { user } = await openAbout();
    await user.press(tile('telegram'));
    expect(await screen.findByText(en['about.link.copied'])).toBeOnTheScreen();
  });

  it('says so when the link can be neither opened nor copied', async () => {
    installFakeClipboard('silentFailure');
    jest.mocked(Linking.openURL).mockRejectedValue(new Error('no handler'));
    const { user } = await openAbout();
    await user.press(tile('viber'));
    expect(await screen.findByText(en['about.link.failed'])).toBeOnTheScreen();
    // A later success clears the message.
    jest.mocked(Linking.openURL).mockResolvedValue(undefined);
    await user.press(tile('website'));
    expect(screen.queryByText(en['about.link.failed'])).toBeNull();
  });
});

describe('content', () => {
  const siteKeys = [
    'about.site.p1',
    'about.site.p2',
    'about.site.p3',
    'about.site.p4',
    'about.commitments.1',
    'about.commitments.2',
    'about.commitments.3',
    'about.commitments.4',
    'about.commitments.5',
  ] as const;
  const appKeys = [
    'about.app.intro',
    'about.app.news.body',
    'about.app.interest.body',
    'about.app.interest.simple',
    'about.app.interest.compound',
    'about.app.interest.time',
    'about.app.age.body',
    'about.app.land.body',
    'about.app.basic',
  ] as const;

  it('shows the complete English content in order: links, website, commitments, app, version', async () => {
    await openAbout();
    [...siteKeys, ...appKeys].forEach(key =>
      expect(screen.getByText(en[key])).toBeOnTheScreen(),
    );
    expect(headings()).toEqual([
      en['about.links.title'],
      en['about.site.title'],
      en['about.commitments.title'],
      en['about.app.title'],
      en['about.app.news.title'],
      en['about.app.interest.title'],
      en['about.app.age.title'],
      en['about.app.land.title'],
      en['about.info.title'],
    ]);
  });

  it('describes only what the app does: the features and distinctions it really has', async () => {
    await openAbout();
    const text = (id: string) =>
      within(screen.getByTestId(`about-feature-${id}`))
        .getAllByText(/./)
        .map(node => node.props.children)
        .join(' ');
    expect(text('interest')).toMatch(/Simple Interest/);
    expect(text('interest')).toMatch(/never added/);
    expect(text('interest')).toMatch(/capitalizes/);
    expect(text('interest')).toMatch(/30 days/);
    expect(text('age')).toMatch(/AD \(Gregorian\).*BS \(Bikram Sambat\)/);
    expect(text('age')).toMatch(/approximate/);
    [
      'Bigha',
      'Kattha',
      'Dhur',
      'Ropani',
      'Aana',
      'Paisa',
      'Daam',
      'mixed',
    ].forEach(unit => expect(text('land')).toContain(unit));
    // No unimplemented claims on the News card.
    expect(text('news')).not.toMatch(/search|categor/i);
  });

  it('shows the complete Nepali content, and none of the English', async () => {
    const app = await openAbout();
    await chooseNepaliInSettings(app);
    [...siteKeys, ...appKeys].forEach(key =>
      expect(screen.getByText(np[key])).toBeOnTheScreen(),
    );
    [
      np['about.links.title'],
      np['about.site.title'],
      np['about.commitments.title'],
      np['about.app.title'],
      np['about.info.title'],
      np['about.links.hint'],
    ].forEach(text => expect(screen.getByText(text)).toBeOnTheScreen());
    expect(screen.queryByText(en['about.site.p1'])).toBeNull();
    expect(screen.queryByText(en['about.links.title'])).toBeNull();
  });

  it('has every English about.* key also in Nepali, translated', () => {
    const aboutKeys = Object.keys(en).filter(key => key.startsWith('about.'));
    expect(aboutKeys.length).toBeGreaterThanOrEqual(30);
    aboutKeys.forEach(key => {
      expect(np[key as keyof typeof np]).toBeTruthy();
      expect(np[key as keyof typeof np]).not.toBe(en[key as keyof typeof en]);
    });
  });

  it('keeps the seven platform labels in English whatever the app language', async () => {
    const app = await openAbout();
    const labels = [
      'Website',
      'Facebook',
      'Instagram',
      'TikTok',
      'WhatsApp',
      'Telegram',
      'Viber',
    ];
    const shown = () =>
      ABOUT_LINKS.map(
        link => within(tile(link.id)).getAllByText(/./).at(-1)?.props.children,
      );
    expect(shown()).toEqual(labels);
    await chooseNepaliInSettings(app);
    // The page really is in Nepali now ...
    expect(screen.getByText(np['about.links.title'])).toBeOnTheScreen();
    // ... but the labels, and their accessible names, did not change.
    expect(shown()).toEqual(labels);
    ABOUT_LINKS.forEach((link, index) =>
      expect(tile(link.id).props.accessibilityLabel).toBe(labels[index]),
    );
    expect(
      within(screen.getByTestId('about-links')).queryByText(/च्यानल|वेबसाइट/),
    ).toBeNull();
  });
});

describe('app information', () => {
  it('shows the version from package.json', async () => {
    await openAbout();
    expect(
      within(screen.getByTestId('about-version')).getByText(PACKAGE_VERSION),
    ).toBeOnTheScreen();
    expect(
      within(screen.getByTestId('about-version')).getByText(
        en['about.info.version'],
      ),
    ).toBeOnTheScreen();
  });
});

describe('theme and offline', () => {
  it('uses theme colors for the tiles and text in light and dark', async () => {
    const { user } = await openAbout();
    const tileStyle = () => StyleSheet.flatten(tile('facebook').props.style);
    const labelColor = () =>
      StyleSheet.flatten(
        within(tile('facebook')).getByText('Facebook').props.style,
      ).color;
    expect(tileStyle()).toMatchObject({
      backgroundColor: appColors.light.surface,
      borderColor: appColors.light.border,
    });
    expect(labelColor()).toBe(appColors.light.text);
    await user.press(
      screen.getByRole('button', { name: en['header.switchToDark'] }),
    );
    expect(tileStyle()).toMatchObject({
      backgroundColor: appColors.dark.surface,
      borderColor: appColors.dark.border,
    });
    expect(labelColor()).toBe(appColors.dark.text);
  });

  it('colors each icon in its official brand color, and the website icon in the app color', async () => {
    const { user } = await openAbout();
    const color = (id: string) =>
      screen.getByTestId(`about-link-icon-${id}`).props.style?.color ??
      StyleSheet.flatten(
        screen.getByTestId(`about-link-icon-${id}`).props.style,
      ).color;
    expect(color('website')).toBe(appColors.light.primary);
    expect(color('facebook')).toBe('#1877F2');
    expect(color('instagram')).toBe('#E4405F');
    expect(color('tiktok')).toBe('#000000');
    expect(color('whatsapp')).toBe('#25D366');
    expect(color('telegram')).toBe('#26A5E4');
    expect(color('viber')).toBe('#7360F2');

    await user.press(
      screen.getByRole('button', { name: en['header.switchToDark'] }),
    );
    expect(color('website')).toBe(appColors.dark.primary);
    expect(color('tiktok')).toBe('#FFFFFF');
    expect(color('facebook')).toBe('#1877F2');
  });

  it('shows all content and links while the network is down, and uses none itself', async () => {
    installFakeWordPress(() => 'network-error');
    await openAbout();
    expect(screen.getByText(en['about.site.p1'])).toBeOnTheScreen();
    expect(tile('viber')).toBeOnTheScreen();
    expect(screen.getByText(en['about.links.hint'])).toBeOnTheScreen();
  });
});
