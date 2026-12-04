/**
 * Issue #119: the update state machine against a fake Google Play and a real
 * (Node SQLite) preferences repository, so persistence is exercised too.
 */
import type { DatabaseSync } from 'node:sqlite';

import {
  createRawTestDatabase,
  createTestDatabase,
} from '../../../test-utils/createTestDatabase';
import {
  INSTALL_STATUS,
  PlayUpdateError,
  UPDATE_AVAILABILITY,
  createFakePlay,
  infoOf,
} from '../../../test-utils/fakePlay';
import { runMigrations } from '../../../storage/migrations';
import { createPreferencesRepository } from '../../../storage/preferencesRepository';
import { createAppStore } from '../../../store';
import {
  PROMPT_SUPPRESSION_MS,
  checkForUpdates,
  completeUpdate,
  flowResultReceived,
  hydrateAppUpdate,
  installEventReceived,
  postponeUpdate,
  restartPromptClosed,
  setPlayUpdates,
  startUpdateNow,
  UPDATE_TYPE,
  AUTO_CHECK_INTERVAL_MS,
} from '..';

const DAY = AUTO_CHECK_INTERVAL_MS;
let clock = 1_000 * DAY;

async function launch(file: DatabaseSync, play = createFakePlay()) {
  setPlayUpdates(play, () => clock);
  const db = createTestDatabase(file);
  await runMigrations(db);
  const repository = createPreferencesRepository(db);
  const store = createAppStore({
    preferencesRepository: repository,
    getSystemTheme: () => 'light',
  } as never);
  await store.dispatch(hydrateAppUpdate());
  // The host forwards Play's events and results to Redux; do the same here.
  play.subscribe({
    onInstallEvent: e => store.dispatch(installEventReceived(e)),
    onFlowResult: r => store.dispatch(flowResultReceived(r)),
  });
  const state = () => store.getState().appUpdate;
  const auto = () => store.dispatch(checkForUpdates({ manual: false }));
  const manual = () => store.dispatch(checkForUpdates({ manual: true }));
  return { store, play, state, auto, manual, repository };
}

beforeEach(() => {
  clock = 1_000 * DAY;
});
afterAll(() => setPlayUpdates());

describe('availability', () => {
  it('claims an update only after Play verifies one', async () => {
    const app = await launch(createRawTestDatabase());
    expect(app.state().status).toBe('idle');
    await app.manual();
    expect(app.state()).toMatchObject({
      status: 'available',
      prompt: 'update',
      available: { type: UPDATE_TYPE.FLEXIBLE, versionCode: 12 },
    });
  });

  it('says up to date when Play reports no update', async () => {
    const play = createFakePlay(
      infoOf({ updateAvailability: UPDATE_AVAILABILITY.NOT_AVAILABLE }),
    );
    const app = await launch(createRawTestDatabase(), play);
    await app.manual();
    expect(app.state()).toMatchObject({
      status: 'upToDate',
      prompt: null,
      available: null,
    });
  });

  it('claims nothing when Play answers with an unknown state', async () => {
    const play = createFakePlay(
      infoOf({ updateAvailability: UPDATE_AVAILABILITY.UNKNOWN }),
    );
    const app = await launch(createRawTestDatabase(), play);
    await app.manual();
    expect(app.state()).toMatchObject({
      status: 'error',
      available: null,
      prompt: null,
    });
  });

  it('reports "not allowed" when no update type is allowed, and offers nothing', async () => {
    const play = createFakePlay(
      infoOf({
        isFlexibleUpdateAllowed: false,
        isImmediateUpdateAllowed: false,
      }),
    );
    const app = await launch(createRawTestDatabase(), play);
    await app.manual();
    expect(app.state()).toMatchObject({
      status: 'notAllowed',
      prompt: null,
      available: null,
    });
  });

  it('reports an update that Play is already installing', async () => {
    const play = createFakePlay(
      infoOf({ updateAvailability: UPDATE_AVAILABILITY.DEVELOPER_TRIGGERED }),
    );
    const app = await launch(createRawTestDatabase(), play);
    await app.manual();
    expect(app.state().status).toBe('inProgress');
  });

  it.each([
    ['notEligible', 'notEligible'],
    ['unsupported', 'unsupported'],
    ['error', 'error'],
  ] as const)('a %s Play failure ends as %s', async (kind, status) => {
    const play = createFakePlay(new PlayUpdateError(kind, 'x'));
    const app = await launch(createRawTestDatabase(), play);
    await app.manual();
    expect(app.state()).toMatchObject({
      status,
      available: null,
      prompt: null,
    });
  });

  it('is unsupported without the native module and never calls Play', async () => {
    const play = createFakePlay();
    play.supported = false;
    const app = await launch(createRawTestDatabase(), play);
    await app.manual();
    expect(app.state().status).toBe('unsupported');
    expect(play.getUpdateInfo).not.toHaveBeenCalled();
  });
});

describe('update types are never forced', () => {
  it('starts FLEXIBLE for a normal update even when IMMEDIATE is allowed', async () => {
    const play = createFakePlay(infoOf({ isImmediateUpdateAllowed: true }));
    const app = await launch(createRawTestDatabase(), play);
    await app.manual();
    await app.store.dispatch(startUpdateNow());
    expect(play.startUpdate).toHaveBeenCalledTimes(1);
    expect(play.startUpdate).toHaveBeenCalledWith(UPDATE_TYPE.FLEXIBLE);
  });

  it('starts IMMEDIATE only for a critical update Play allows as immediate', async () => {
    const play = createFakePlay(
      infoOf({ updatePriority: 5, isImmediateUpdateAllowed: true }),
    );
    const app = await launch(createRawTestDatabase(), play);
    await app.manual();
    expect(app.state().available?.type).toBe(UPDATE_TYPE.IMMEDIATE);
    await app.store.dispatch(startUpdateNow());
    expect(play.startUpdate).toHaveBeenCalledWith(UPDATE_TYPE.IMMEDIATE);
  });

  it('never starts a flow before the user says "Update Now"', async () => {
    const play = createFakePlay();
    const app = await launch(createRawTestDatabase(), play);
    await app.manual();
    await app.store.dispatch(postponeUpdate());
    expect(play.startUpdate).not.toHaveBeenCalled();
  });
});

describe('flexible download', () => {
  async function started() {
    const app = await launch(createRawTestDatabase());
    await app.manual();
    await app.store.dispatch(startUpdateNow());
    return app;
  }

  it('shows progress, then DOWNLOADED asks to restart; completing calls Play', async () => {
    const app = await started();
    expect(app.state().status).toBe('starting');
    app.play.emitResult('accepted');
    await Promise.resolve();
    expect(app.state().status).toBe('downloading');
    app.play.emitInstall({
      status: INSTALL_STATUS.DOWNLOADING,
      bytesDownloaded: 500,
    });
    await Promise.resolve();
    expect(app.state()).toMatchObject({
      status: 'downloading',
      progress: { bytesDownloaded: 500, totalBytes: 1000 },
    });
    app.play.emitInstall({
      status: INSTALL_STATUS.DOWNLOADED,
      bytesDownloaded: 1000,
    });
    await Promise.resolve();
    expect(app.state()).toMatchObject({
      status: 'downloaded',
      prompt: 'restart',
    });
    expect(app.play.completeUpdate).not.toHaveBeenCalled();
    await app.store.dispatch(completeUpdate());
    expect(app.play.completeUpdate).toHaveBeenCalledTimes(1);
    expect(app.state().status).toBe('installing');
  });

  it('"Later" on the restart prompt keeps the update downloaded', async () => {
    const app = await started();
    app.play.emitInstall({ status: INSTALL_STATUS.DOWNLOADED });
    await Promise.resolve();
    app.store.dispatch(restartPromptClosed());
    expect(app.state()).toMatchObject({ status: 'downloaded', prompt: null });
    await app.store.dispatch(completeUpdate());
    expect(app.play.completeUpdate).toHaveBeenCalledTimes(1);
  });

  it('completeUpdate does nothing unless the download finished', async () => {
    const app = await started();
    await app.store.dispatch(completeUpdate());
    expect(app.play.completeUpdate).not.toHaveBeenCalled();
  });

  it('a declined consent dialog is a cancellation and forgets the started update', async () => {
    const app = await started();
    expect((await app.repository.loadUpdateState()).startedVersionCode).toBe(
      12,
    );
    app.play.emitResult('canceled');
    await new Promise(r => setImmediate(r));
    expect(app.state().status).toBe('cancelled');
    expect(
      (await app.repository.loadUpdateState()).startedVersionCode,
    ).toBeNull();
  });

  it('a FAILED or CANCELED download ends as failed or cancelled', async () => {
    let app = await started();
    app.play.emitInstall({ status: INSTALL_STATUS.FAILED });
    await new Promise(r => setImmediate(r));
    expect(app.state().status).toBe('failed');
    app = await started();
    app.play.emitInstall({ status: INSTALL_STATUS.CANCELED });
    await new Promise(r => setImmediate(r));
    expect(app.state().status).toBe('cancelled');
  });

  it('INSTALLED ends as installed and clears the available update', async () => {
    const app = await started();
    app.play.emitInstall({ status: INSTALL_STATUS.INSTALLED });
    await new Promise(r => setImmediate(r));
    expect(app.state()).toMatchObject({ status: 'installed', available: null });
    expect(
      (await app.repository.loadUpdateState()).startedVersionCode,
    ).toBeNull();
  });

  it('a start that Play rejects ends as failed (or not eligible) and forgets the start', async () => {
    const play = createFakePlay();
    const app = await launch(createRawTestDatabase(), play);
    await app.manual();
    play.startError = new Error('Update type unavailable');
    await app.store.dispatch(startUpdateNow());
    expect(app.state().status).toBe('failed');
    expect(
      (await app.repository.loadUpdateState()).startedVersionCode,
    ).toBeNull();
    play.startError = new PlayUpdateError('notEligible', 'x');
    await app.manual();
    await app.store.dispatch(startUpdateNow());
    expect(app.state().status).toBe('notEligible');
  });

  it('a failing native completeUpdate ends as failed instead of crashing', async () => {
    const app = await started();
    app.play.emitInstall({ status: INSTALL_STATUS.DOWNLOADED });
    await Promise.resolve();
    app.play.completeUpdate.mockImplementation(() => {
      throw new Error('boom');
    });
    await app.store.dispatch(completeUpdate());
    expect(app.state().status).toBe('failed');
  });
});

describe('immediate update', () => {
  it('accepted: Play installs and restarts the app; declined: cancelled', async () => {
    const play = createFakePlay(
      infoOf({ updatePriority: 5, isImmediateUpdateAllowed: true }),
    );
    let app = await launch(createRawTestDatabase(), play);
    await app.manual();
    await app.store.dispatch(startUpdateNow());
    play.emitResult('accepted');
    await Promise.resolve();
    expect(app.state().status).toBe('installing');
    app = await launch(createRawTestDatabase(), play);
    await app.manual();
    await app.store.dispatch(startUpdateNow());
    play.emitResult('canceled');
    await new Promise(r => setImmediate(r));
    expect(app.state().status).toBe('cancelled');
  });
});

describe('suppression and rechecks', () => {
  it('"Later" hides the same version on later launches until the period passes', async () => {
    const file = createRawTestDatabase();
    let app = await launch(file);
    await app.auto();
    expect(app.state().prompt).toBe('update');
    await app.store.dispatch(postponeUpdate());
    expect(app.state()).toMatchObject({ prompt: null, status: 'available' });
    expect((await app.repository.loadUpdateState()).dismissed).toEqual({
      versionCode: 12,
      at: clock,
    });

    clock += DAY + 1; // next day: Play is asked again, but the prompt stays hidden
    app = await launch(file);
    await app.auto();
    expect(app.play.getUpdateInfo).toHaveBeenCalledTimes(1);
    expect(app.state()).toMatchObject({ status: 'available', prompt: null });

    clock += PROMPT_SUPPRESSION_MS; // the period has passed
    app = await launch(file);
    await app.auto();
    expect(app.state().prompt).toBe('update');
  });

  it('a newer version prompts at once', async () => {
    const file = createRawTestDatabase();
    let app = await launch(file);
    await app.auto();
    await app.store.dispatch(postponeUpdate());
    clock += DAY + 1;
    app = await launch(file, createFakePlay(infoOf({ versionCode: 13 })));
    await app.auto();
    expect(app.state().prompt).toBe('update');
  });

  it('a manual check ignores the suppression', async () => {
    const file = createRawTestDatabase();
    let app = await launch(file);
    await app.auto();
    await app.store.dispatch(postponeUpdate());
    app = await launch(file);
    await app.manual();
    expect(app.state().prompt).toBe('update');
  });

  it('a critical update is not suppressed', async () => {
    const file = createRawTestDatabase();
    const critical = () =>
      createFakePlay(
        infoOf({ updatePriority: 5, isImmediateUpdateAllowed: true }),
      );
    let app = await launch(file, critical());
    await app.auto();
    await app.store.dispatch(postponeUpdate());
    clock += DAY + 1;
    app = await launch(file, critical());
    await app.auto();
    expect(app.state().prompt).toBe('update');
  });

  it('automatic checks run at most once a day; a failed check does not use up the day', async () => {
    const file = createRawTestDatabase();
    let app = await launch(
      file,
      createFakePlay(new PlayUpdateError('error', 'offline')),
    );
    await app.auto();
    expect(app.state().status).toBe('error');
    app = await launch(file); // not recorded as checked: asks again at once
    await app.auto();
    expect(app.state().status).toBe('available');
    app = await launch(file);
    await app.auto(); // within the day: no call
    expect(app.play.getUpdateInfo).not.toHaveBeenCalled();
    expect(app.state().status).toBe('idle');
  });

  it('an ineligible install is remembered and not asked again every launch', async () => {
    const file = createRawTestDatabase();
    let app = await launch(
      file,
      createFakePlay(new PlayUpdateError('notEligible', 'x')),
    );
    await app.auto();
    expect(app.state().status).toBe('notEligible');
    app = await launch(
      file,
      createFakePlay(new PlayUpdateError('notEligible', 'x')),
    );
    await app.auto();
    expect(app.play.getUpdateInfo).not.toHaveBeenCalled();
  });

  it('does not run two checks at once', async () => {
    const app = await launch(createRawTestDatabase());
    await Promise.all([app.manual(), app.manual()]);
    expect(app.play.getUpdateInfo).toHaveBeenCalledTimes(1);
  });
});

describe('interrupted and reopened updates', () => {
  it('a flexible update started before the app was closed is picked up again, without a new prompt', async () => {
    const file = createRawTestDatabase();
    let app = await launch(file);
    await app.manual();
    await app.store.dispatch(startUpdateNow());
    expect((await app.repository.loadUpdateState()).startedVersionCode).toBe(
      12,
    );

    // The app was closed (or sent to the background and killed) and is opened again soon after.
    app = await launch(file);
    await app.auto();
    expect(app.play.getUpdateInfo).toHaveBeenCalledTimes(1); // throttle bypassed
    expect(app.state().prompt).toBeNull();
    expect(app.play.startUpdate).toHaveBeenCalledWith(UPDATE_TYPE.FLEXIBLE);
    app.play.emitInstall({ status: INSTALL_STATUS.DOWNLOADED });
    await Promise.resolve();
    expect(app.state()).toMatchObject({
      status: 'downloaded',
      prompt: 'restart',
    });
  });

  it('forgets the started update once Play says it is installed', async () => {
    const file = createRawTestDatabase();
    let app = await launch(file);
    await app.manual();
    await app.store.dispatch(startUpdateNow());
    app = await launch(
      file,
      createFakePlay(
        infoOf({ updateAvailability: UPDATE_AVAILABILITY.NOT_AVAILABLE }),
      ),
    );
    await app.auto();
    expect(app.state().status).toBe('upToDate');
    expect(
      (await app.repository.loadUpdateState()).startedVersionCode,
    ).toBeNull();
  });

  it('a started update for an older version does not skip the prompt for a newer one', async () => {
    const file = createRawTestDatabase();
    let app = await launch(file);
    await app.manual();
    await app.store.dispatch(startUpdateNow());
    app = await launch(file, createFakePlay(infoOf({ versionCode: 14 })));
    await app.auto();
    expect(app.state().prompt).toBe('update');
    expect(app.play.startUpdate).not.toHaveBeenCalled();
  });

  it('an update Play is already installing (immediate) is reported, not restarted', async () => {
    const app = await launch(
      createRawTestDatabase(),
      createFakePlay(
        infoOf({ updateAvailability: UPDATE_AVAILABILITY.DEVELOPER_TRIGGERED }),
      ),
    );
    await app.auto();
    expect(app.state().status).toBe('inProgress');
    expect(app.play.startUpdate).not.toHaveBeenCalled();
  });
});

describe('storage failures never break an update', () => {
  it('still works when remembering fails', async () => {
    const app = await launch(createRawTestDatabase());
    jest.spyOn(app.repository, 'saveUpdateState');
    const broken = {
      ...app.repository,
      saveUpdateState: () => Promise.reject(new Error('disk full')),
      loadUpdateState: () => Promise.reject(new Error('disk full')),
    };
    const store = createAppStore({
      preferencesRepository: broken,
      getSystemTheme: () => 'light',
    } as never);
    await store.dispatch(hydrateAppUpdate());
    await store.dispatch(checkForUpdates({ manual: true }));
    expect(store.getState().appUpdate.status).toBe('available');
    await store.dispatch(startUpdateNow());
    expect(store.getState().appUpdate.status).toBe('starting');
  });
});
