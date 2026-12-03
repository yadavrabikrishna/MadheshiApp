/**
 * Issue #119: Settings > App > Check for Updates and the update dialogs, on the
 * real app with a fake Google Play. This is local automated validation only; it
 * does not replace testing on a Play-distributed build.
 */
import { act, screen, within } from '@testing-library/react-native';

import { setPlayUpdates } from '../src/features/appUpdate';
import { en } from '../src/i18n/resources/en';
import { np } from '../src/i18n/resources/np';
import {
  INSTALL_STATUS,
  PlayUpdateError,
  UPDATE_AVAILABILITY,
  createFakePlay,
  infoOf,
} from '../src/test-utils/fakePlay';
import { createRawTestDatabase } from '../src/test-utils/createTestDatabase';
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
});

afterEach(() => {
  setPlayUpdates();
  jest.restoreAllMocks();
});

const upToDate = () =>
  createFakePlay(
    infoOf({ updateAvailability: UPDATE_AVAILABILITY.NOT_AVAILABLE }),
  );

async function openSettings(app: Awaited<ReturnType<typeof launchApp>>) {
  await app.user.press(screen.getByRole('button', { name: /^Settings, tab/ }));
}

const statusText = () => screen.getByTestId('settings-update-status');
const checkRow = () => screen.getByTestId('settings-check-updates');
const emit = (fn: () => void) => act(async () => fn());

describe('Settings > App', () => {
  it('shows the App section with the version and a Check for Updates row', async () => {
    setPlayUpdates(upToDate());
    const app = await launchApp();
    await openSettings(app);
    expect(
      screen.getByRole('header', { name: en['settings.app.section'] }),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('settings-app-version')).toHaveTextContent(
      /^Version \d/,
    );
    expect(checkRow().props.accessibilityLabel).toBe(en['update.row.title']);
    expect(checkRow().props.accessibilityState).toMatchObject({
      disabled: false,
    });
  });

  it('a manual check with nothing newer says the app is up to date', async () => {
    const play = upToDate();
    setPlayUpdates(play);
    const app = await launchApp();
    await openSettings(app);
    await app.user.press(checkRow());
    expect(statusText()).toHaveTextContent(en['update.status.upToDate']);
    expect(screen.queryByTestId('update-prompt')).toBeNull();
  });

  it.each([
    ['notEligible', 'update.status.notEligible'],
    ['unsupported', 'update.status.unsupported'],
    ['error', 'update.status.error'],
  ] as const)('shows a clear message for a %s failure', async (kind, key) => {
    setPlayUpdates(createFakePlay(new PlayUpdateError(kind, 'x')));
    const app = await launchApp();
    await openSettings(app);
    await app.user.press(checkRow());
    expect(statusText()).toHaveTextContent(en[key]);
  });

  it('says in-app updates are unsupported when the Play module is missing', async () => {
    const play = createFakePlay();
    play.supported = false;
    setPlayUpdates(play);
    const app = await launchApp();
    await openSettings(app);
    await app.user.press(checkRow());
    expect(statusText()).toHaveTextContent(en['update.status.unsupported']);
    expect(play.getUpdateInfo).not.toHaveBeenCalled();
  });

  it('explains when an update exists but Play will not install it now', async () => {
    setPlayUpdates(
      createFakePlay(
        infoOf({
          isFlexibleUpdateAllowed: false,
          isImmediateUpdateAllowed: false,
        }),
      ),
    );
    const app = await launchApp();
    await openSettings(app);
    await app.user.press(checkRow());
    expect(statusText()).toHaveTextContent(en['update.status.notAllowed']);
    expect(screen.queryByTestId('update-prompt')).toBeNull();
  });
});

describe('update prompt', () => {
  it('asks at startup with the version, Update Now and Later', async () => {
    const play = createFakePlay();
    setPlayUpdates(play);
    await launchApp();
    const prompt = await screen.findByTestId('update-prompt');
    expect(
      within(prompt).getByRole('header', { name: en['update.prompt.title'] }),
    ).toBeOnTheScreen();
    expect(
      within(prompt).getByText(
        en['update.prompt.body'].replace('{version}', '12'),
      ),
    ).toBeOnTheScreen();
    expect(
      within(prompt).getByRole('button', { name: 'Update Now' }),
    ).toBeOnTheScreen();
    expect(play.startUpdate).not.toHaveBeenCalled();
  });

  it('Later closes the prompt, starts nothing, and is not asked again on the next launch', async () => {
    const database = createRawTestDatabase();
    const play = createFakePlay();
    setPlayUpdates(play);
    const app = await launchApp({ database });
    const prompt = await screen.findByTestId('update-prompt');
    await app.user.press(within(prompt).getByRole('button', { name: 'Later' }));
    expect(screen.queryByTestId('update-prompt')).toBeNull();
    expect(play.startUpdate).not.toHaveBeenCalled();

    const second = createFakePlay();
    setPlayUpdates(second);
    await launchApp({ database });
    expect(screen.queryByTestId('update-prompt')).toBeNull();
  });

  it('Update Now starts a flexible update, shows progress, then asks to restart', async () => {
    const play = createFakePlay();
    setPlayUpdates(play);
    const app = await launchApp();
    const prompt = await screen.findByTestId('update-prompt');
    await app.user.press(
      within(prompt).getByRole('button', { name: 'Update Now' }),
    );
    expect(play.startUpdate).toHaveBeenCalledWith(0);

    await emit(() => play.emitResult('accepted'));
    await emit(() =>
      play.emitInstall({
        status: INSTALL_STATUS.DOWNLOADING,
        bytesDownloaded: 500,
      }),
    );
    expect(await screen.findByTestId('update-progress')).toHaveTextContent(
      'Downloading update 50%',
    );

    await emit(() =>
      play.emitInstall({
        status: INSTALL_STATUS.DOWNLOADED,
        bytesDownloaded: 1000,
      }),
    );
    const restart = await screen.findByTestId('update-restart-prompt');
    expect(play.completeUpdate).not.toHaveBeenCalled();
    await app.user.press(
      within(restart).getByRole('button', { name: en['update.restart.now'] }),
    );
    expect(play.completeUpdate).toHaveBeenCalledTimes(1);
  });

  it('Later on the restart prompt leaves a "Restart to finish updating" row in Settings', async () => {
    const play = createFakePlay();
    setPlayUpdates(play);
    const app = await launchApp();
    await app.user.press(
      within(await screen.findByTestId('update-prompt')).getByRole('button', {
        name: 'Update Now',
      }),
    );
    await emit(() => play.emitResult('accepted'));
    await emit(() => play.emitInstall({ status: INSTALL_STATUS.DOWNLOADED }));
    const restart = await screen.findByTestId('update-restart-prompt');
    await app.user.press(
      within(restart).getByRole('button', { name: 'Later' }),
    );
    expect(screen.queryByTestId('update-restart-prompt')).toBeNull();

    await openSettings(app);
    expect(checkRow().props.accessibilityLabel).toBe(en['update.row.restart']);
    await app.user.press(checkRow());
    expect(play.completeUpdate).toHaveBeenCalledTimes(1);
  });

  it('a cancelled update shows a cancelled message and starts nothing else', async () => {
    const play = createFakePlay();
    setPlayUpdates(play);
    const app = await launchApp();
    await app.user.press(
      within(await screen.findByTestId('update-prompt')).getByRole('button', {
        name: 'Update Now',
      }),
    );
    await emit(() => play.emitResult('canceled'));
    await openSettings(app);
    expect(statusText()).toHaveTextContent(en['update.status.cancelled']);
    expect(play.startUpdate).toHaveBeenCalledTimes(1);
  });

  it('a failed start shows the failure message', async () => {
    const play = createFakePlay();
    play.startError = new Error('boom');
    setPlayUpdates(play);
    const app = await launchApp();
    await app.user.press(
      within(await screen.findByTestId('update-prompt')).getByRole('button', {
        name: 'Update Now',
      }),
    );
    await openSettings(app);
    expect(statusText()).toHaveTextContent(en['update.status.failed']);
  });

  it('a critical update Play allows as immediate uses the important-update text and an immediate start', async () => {
    const play = createFakePlay(
      infoOf({ updatePriority: 5, isImmediateUpdateAllowed: true }),
    );
    setPlayUpdates(play);
    const app = await launchApp();
    const prompt = await screen.findByTestId('update-prompt');
    expect(
      within(prompt).getByText(
        en['update.prompt.bodyImmediate'].replace('{version}', '12'),
      ),
    ).toBeOnTheScreen();
    await app.user.press(
      within(prompt).getByRole('button', { name: 'Update Now' }),
    );
    expect(play.startUpdate).toHaveBeenCalledWith(1);
  });
});

describe('Nepali', () => {
  it('shows the prompt, progress and restart dialog in Nepali with Devanagari digits', async () => {
    const database = createRawTestDatabase();
    setPlayUpdates(upToDate());
    const first = await launchApp({ database });
    await first.user.press(
      screen.getByRole('button', { name: en['header.changeLanguage'] }),
    );
    await first.user.press(screen.getByRole('radio', { name: 'नेपाली' }));

    const play = createFakePlay();
    setPlayUpdates(play);
    const app = await launchApp({ database });
    // The first launch already checked today, so the automatic check is throttled.
    await app.user.press(screen.getByRole('button', { name: /सेटिङ/ }));
    await app.user.press(checkRow());
    const prompt = await screen.findByTestId('update-prompt');
    expect(
      within(prompt).getByText(
        np['update.prompt.body'].replace('{version}', '१२'),
      ),
    ).toBeOnTheScreen();
    await app.user.press(
      within(prompt).getByRole('button', {
        name: np['update.prompt.updateNow'],
      }),
    );
    await emit(() => play.emitResult('accepted'));
    await emit(() =>
      play.emitInstall({
        status: INSTALL_STATUS.DOWNLOADING,
        bytesDownloaded: 250,
      }),
    );
    expect(await screen.findByTestId('update-progress')).toHaveTextContent(
      np['update.progress.label'].replace('{percent}', '२५'),
    );
    await emit(() => play.emitInstall({ status: INSTALL_STATUS.DOWNLOADED }));
    const restart = await screen.findByTestId('update-restart-prompt');
    expect(
      within(restart).getByRole('header', { name: np['update.restart.title'] }),
    ).toBeOnTheScreen();
  });

  it('shows the Settings row and status in Nepali', async () => {
    const database = createRawTestDatabase();
    setPlayUpdates(upToDate());
    const app = await launchApp({ database });
    await app.user.press(
      screen.getByRole('button', { name: en['header.changeLanguage'] }),
    );
    await app.user.press(screen.getByRole('radio', { name: 'नेपाली' }));
    await app.user.press(screen.getByRole('button', { name: /सेटिङ/ }));
    expect(checkRow().props.accessibilityLabel).toBe(np['update.row.title']);
    await app.user.press(checkRow());
    expect(statusText()).toHaveTextContent(np['update.status.upToDate']);
  });
});
