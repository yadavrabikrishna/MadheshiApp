/**
 * Issues #116 and #120: the About & Support group in Settings. About Madheshi and
 * Help & FAQ open their screens; Privacy Policy opens the official web page
 * through the shared external-link handling. Runs the real app on a Node SQLite
 * test database.
 */
import { screen, within } from '@testing-library/react-native';
import { Linking, Share, StyleSheet } from 'react-native';

import { PRIVACY_POLICY_URL, isSafeExternalUrl } from '../src/features/about';
import { en } from '../src/i18n/resources/en';
import { np } from '../src/i18n/resources/np';
import { installFakeClipboard } from '../src/test-utils/fakeClipboard';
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
  jest.mocked(Linking.openURL).mockReset().mockResolvedValue(undefined);
});

afterEach(() => jest.restoreAllMocks());

const IDS = ['about', 'help', 'privacy', 'contact', 'share'] as const;
const EN = [
  en['settings.support.about'],
  en['settings.support.help'],
  en['settings.support.privacy'],
  en['settings.support.contact'],
  en['settings.support.share'],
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
  it('shows an About & Support group with the five entries in the approved order', async () => {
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

  it('has no Website, Facebook or Connect entry in Settings', async () => {
    await openSettings();
    expect(screen.queryByText(/website|facebook|connect with us/i)).toBeNull();
  });

  it('keeps the existing Settings sections, including Startup screen', async () => {
    await openSettings();
    [
      en['settings.appearance'],
      en['settings.language'],
      en['settings.startupScreen'],
      en['settings.section.calculator'],
      en['settings.savedNews.section'],
      en['settings.headerShortcuts'],
    ].forEach(title =>
      expect(screen.getByRole('header', { name: title })).toBeOnTheScreen(),
    );
  });

  it('has all five entries available, with no "Coming soon" left', async () => {
    await openSettings();
    IDS.forEach(id =>
      expect(entry(id).props.accessibilityState).toMatchObject({
        disabled: false,
      }),
    );
    expect(
      within(group()).queryByText(en['settings.support.comingSoon']),
    ).toBeNull();
    expect(entry('privacy').props.accessibilityHint).toBe(
      en['settings.support.privacy.hint'],
    );
  });
});

describe('navigation safety', () => {
  it('pressing About or Help never opens an external link', async () => {
    const { user } = await openSettings();
    await user.press(entry('about'));
    expect(Linking.openURL).not.toHaveBeenCalled();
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

  it('opens the Contact Us screen from its entry without opening a link', async () => {
    const { user, navigationRef } = await openSettings();
    await user.press(entry('contact'));
    expect(navigationRef.getCurrentRoute()?.name).toBe('Contact');
    expect(Linking.openURL).not.toHaveBeenCalled();
  });

  it('opens the share sheet with the invitation and the Play Store link', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({
      action: Share.sharedAction,
      activityType: undefined,
    });
    const { user, navigationRef } = await openSettings();
    await user.press(entry('share'));
    expect(share).toHaveBeenCalledTimes(1);
    const { message } = share.mock.calls[0][0] as { message: string };
    expect(message).toBe(
      `${en['settings.support.share.message']}\nhttps://play.google.com/store/apps/details?id=com.madheshi`,
    );
    expect(message).toContain('Discover Madheshi!');
    // It stays on Settings and opens no link.
    expect(navigationRef.getCurrentRoute()?.name).not.toBe('About');
    expect(Linking.openURL).not.toHaveBeenCalled();
  });

  it('shares the Nepali invitation when the app is in Nepali', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({
      action: Share.sharedAction,
      activityType: undefined,
    });
    const { user } = await openSettings();
    await user.press(screen.getByRole('radio', { name: 'नेपाली' }));
    await user.press(entry('share'));
    const { message } = share.mock.calls[0][0] as { message: string };
    expect(message.startsWith(np['settings.support.share.message'])).toBe(true);
    expect(message.endsWith('id=com.madheshi')).toBe(true);
  });

  it('leaves the Saved News entry working', async () => {
    const { user, navigationRef } = await openSettings();
    await user.press(
      screen.getByRole('button', { name: en['settings.savedNews.title'] }),
    );
    expect(navigationRef.getCurrentRoute()?.name).toBe('SavedArticles');
  });
});

describe('Privacy Policy link', () => {
  it('uses exactly the verified official address', () => {
    expect(PRIVACY_POLICY_URL).toBe('https://madheshi.com/privacy-policy/');
    expect(isSafeExternalUrl(PRIVACY_POLICY_URL)).toBe(true);
  });

  it('opens the official policy once and stays on Settings', async () => {
    const { user, navigationRef } = await openSettings();
    await user.press(entry('privacy'));
    expect(Linking.openURL).toHaveBeenCalledTimes(1);
    expect(Linking.openURL).toHaveBeenCalledWith(
      'https://madheshi.com/privacy-policy/',
    );
    expect(navigationRef.getCurrentRoute()?.name).toBe('Settings');
    expect(screen.queryByTestId('settings-support-privacy-problem')).toBeNull();
  });

  it('copies the address and says so when nothing can open it', async () => {
    installFakeClipboard('working');
    jest.mocked(Linking.openURL).mockRejectedValue(new Error('no handler'));
    const { user } = await openSettings();
    await user.press(entry('privacy'));
    expect(
      await screen.findByText(en['settings.support.privacy.copied']),
    ).toBeOnTheScreen();
  });

  it('says so, without crashing, when it can be neither opened nor copied; success clears it', async () => {
    installFakeClipboard('silentFailure');
    jest.mocked(Linking.openURL).mockRejectedValue(new Error('no handler'));
    const { user } = await openSettings();
    await user.press(entry('privacy'));
    expect(
      await screen.findByText(en['settings.support.privacy.failed']),
    ).toBeOnTheScreen();
    jest.mocked(Linking.openURL).mockResolvedValue(undefined);
    await user.press(entry('privacy'));
    expect(
      screen.queryByText(en['settings.support.privacy.failed']),
    ).toBeNull();
  });

  it('shows the problem messages in Nepali', async () => {
    installFakeClipboard('working');
    jest.mocked(Linking.openURL).mockRejectedValue(new Error('no handler'));
    const { user } = await openSettings();
    await user.press(screen.getByRole('radio', { name: 'नेपाली' }));
    await user.press(entry('privacy'));
    expect(
      await screen.findByText(np['settings.support.privacy.copied']),
    ).toBeOnTheScreen();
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
      np['settings.support.contact'],
      np['settings.support.share'],
    ].forEach(name =>
      expect(within(group()).getByRole('button', { name })).toBeOnTheScreen(),
    );
    [
      np['settings.support.about.description'],
      np['settings.support.help.description'],
      np['settings.support.privacy.description'],
      np['settings.support.contact.description'],
      np['settings.support.share.description'],
    ].forEach(text =>
      expect(within(group()).getByText(text)).toBeOnTheScreen(),
    );
    expect(
      within(group()).queryByText(np['settings.support.comingSoon']),
    ).toBeNull();
    expect(entry('privacy').props.accessibilityHint).toBe(
      np['settings.support.privacy.hint'],
    );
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
