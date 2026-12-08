/**
 * Issue #140: Settings > About & Support > Contact Us. The screen shows the
 * contact email and nothing else; tapping it opens a mailto link. Runs the real
 * app on a Node SQLite test database.
 */
import { screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { CONTACT_EMAIL } from '../src/features/about';
import { en } from '../src/i18n/resources/en';
import { np } from '../src/i18n/resources/np';
import { installFakeClipboard } from '../src/test-utils/fakeClipboard';
import { installFakeWordPress } from '../src/test-utils/fakeWordPress';
import { launchApp } from '../src/test-utils/launchApp';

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

/** The native header draws the title, so read the route's `title` option. */
const routeTitle = (ref: { getCurrentOptions: () => object | undefined }) =>
  (ref.getCurrentOptions() as { title?: string } | undefined)?.title;

async function openContact(language?: 'np') {
  const app = await launchApp();
  await app.user.press(screen.getByRole('button', { name: /^Settings, tab/ }));
  if (language === 'np') {
    await app.user.press(screen.getByRole('radio', { name: 'नेपाली' }));
  }
  await app.user.press(screen.getByTestId('settings-support-contact'));
  return app;
}

describe('Contact Us', () => {
  it('opens from the About & Support group and shows the localized title', async () => {
    const { navigationRef } = await openContact();
    expect(navigationRef.getCurrentRoute()?.name).toBe('Contact');
    expect(routeTitle(navigationRef)).toBe(en['contact.title']);
  });

  it('shows the contact email, as a link, and no other contact detail', async () => {
    await openContact();
    const email = screen.getByTestId('contact-email');
    expect(email.props.accessibilityRole).toBe('link');
    expect(screen.getByText('madheshi.p2@gmail.com')).toBeOnTheScreen();
    expect(CONTACT_EMAIL).toBe('madheshi.p2@gmail.com');
    // Only the email entry: no form, phone, website or social link.
    expect(screen.queryAllByRole('link')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /submit|send/i })).toBeNull();
    expect(screen.queryByText(/https?:\/\/|facebook|phone|\+977/i)).toBeNull();
  });

  it('opens the email app with the mailto link', async () => {
    const { user } = await openContact();
    await user.press(screen.getByTestId('contact-email'));
    expect(Linking.openURL).toHaveBeenCalledTimes(1);
    expect(Linking.openURL).toHaveBeenCalledWith(
      'mailto:madheshi.p2@gmail.com',
    );
    expect(screen.queryByTestId('contact-problem')).toBeNull();
  });

  it('copies the address and says so when no email app can open it', async () => {
    installFakeClipboard('working');
    jest.mocked(Linking.openURL).mockRejectedValue(new Error('no handler'));
    const { user } = await openContact();
    await user.press(screen.getByTestId('contact-email'));
    expect(
      await screen.findByText(en['contact.email.copied']),
    ).toBeOnTheScreen();
  });

  it('says so, without crashing, when it can be neither opened nor copied; success clears it', async () => {
    installFakeClipboard('silentFailure');
    jest.mocked(Linking.openURL).mockRejectedValue(new Error('no handler'));
    const { user } = await openContact();
    await user.press(screen.getByTestId('contact-email'));
    expect(
      await screen.findByText(en['contact.email.failed']),
    ).toBeOnTheScreen();
    jest.mocked(Linking.openURL).mockResolvedValue(undefined);
    await user.press(screen.getByTestId('contact-email'));
    expect(screen.queryByText(en['contact.email.failed'])).toBeNull();
  });

  it('is fully localized in Nepali', async () => {
    const { user, navigationRef } = await openContact('np');
    expect(np['contact.title']).toBe('हामीलाई सम्पर्क गर्नुहोस्');
    expect(routeTitle(navigationRef)).toBe(np['contact.title']);
    expect(screen.getByText(np['contact.email.label'])).toBeOnTheScreen();
    expect(screen.getByTestId('contact-email').props.accessibilityHint).toBe(
      np['contact.email.hint'],
    );
    expect(screen.getByText('madheshi.p2@gmail.com')).toBeOnTheScreen();

    installFakeClipboard('working');
    jest.mocked(Linking.openURL).mockRejectedValue(new Error('no handler'));
    await user.press(screen.getByTestId('contact-email'));
    expect(
      await screen.findByText(np['contact.email.copied']),
    ).toBeOnTheScreen();
  });
});
