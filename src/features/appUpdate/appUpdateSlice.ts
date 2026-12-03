import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';

import type { PreferencesThunkExtra } from '../preferences';
import { playUpdates } from './playUpdates';
import {
  classifyUpdateInfo,
  EMPTY_STORED_UPDATE_STATE,
  shouldAutoCheck,
  shouldShowPrompt,
  type StoredUpdateState,
} from './updateModel';
import {
  INSTALL_STATUS,
  PlayUpdateError,
  UPDATE_TYPE,
  type PlayFlowResult,
  type PlayInstallEvent,
  type PlayUpdates,
  type PlayUpdateType,
} from './types';

/**
 * Google Play in-app update state. Redux holds the live state; the small
 * amount that must survive a restart (`StoredUpdateState`) is saved through the
 * preferences repository. Everything that talks to Play goes through `PlayUpdates`
 * (the real one is `playUpdates`; tests install a fake with `setPlayUpdates`).
 */

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'upToDate'
  | 'available'
  | 'starting'
  | 'downloading'
  | 'downloaded'
  | 'installing'
  | 'installed'
  | 'inProgress'
  | 'notAllowed'
  | 'cancelled'
  | 'failed'
  | 'notEligible'
  | 'unsupported'
  | 'error';

export interface AvailableUpdate {
  type: PlayUpdateType;
  versionCode: number;
  priority: number;
  totalBytes?: number;
}

export interface AppUpdateState {
  status: UpdateStatus;
  /** Whether the current check was started by the user (Settings) or automatically. */
  manual: boolean;
  available: AvailableUpdate | null;
  progress: { bytesDownloaded: number; totalBytes: number } | null;
  /** Which dialog is open. `update` offers the update; `restart` confirms the install. */
  prompt: 'update' | 'restart' | null;
  stored: StoredUpdateState;
  hydrated: boolean;
}

const initialState: AppUpdateState = {
  status: 'idle',
  manual: false,
  available: null,
  progress: null,
  prompt: null,
  stored: EMPTY_STORED_UPDATE_STATE,
  hydrated: false,
};

let service: PlayUpdates = playUpdates;
let clock: () => number = Date.now;

/** The Play surface in use. */
export const getPlayUpdates = (): PlayUpdates => service;

/** Tests: replace Play and the clock. Call with no arguments to restore the real ones. */
export function setPlayUpdates(
  next: PlayUpdates = playUpdates,
  now: () => number = Date.now,
): void {
  service = next;
  clock = now;
}

type ThunkConfig = { state: { appUpdate: AppUpdateState } } & {
  extra: PreferencesThunkExtra;
};

const BUSY: readonly UpdateStatus[] = [
  'checking',
  'starting',
  'downloading',
  'downloaded',
  'installing',
];

async function persist(
  extra: PreferencesThunkExtra,
  stored: StoredUpdateState,
): Promise<void> {
  try {
    await extra.preferencesRepository.saveUpdateState(stored);
  } catch {
    // Remembering is best effort: a storage problem must never break an update.
  }
}

/** Load what was remembered from the last run. */
export const hydrateAppUpdate = createAsyncThunk<
  StoredUpdateState,
  void,
  ThunkConfig
>('appUpdate/hydrate', async (_, { extra }) => {
  try {
    return await extra.preferencesRepository.loadUpdateState();
  } catch {
    return EMPTY_STORED_UPDATE_STATE;
  }
});

/**
 * Starts the Play flow for `type`. Play must already have reported the type as
 * allowed; the module rejects otherwise.
 */
async function runFlow(
  type: PlayUpdateType,
  versionCode: number,
  extra: PreferencesThunkExtra,
  stored: StoredUpdateState,
): Promise<StoredUpdateState> {
  // A flexible update is remembered, so a restart of the app can pick it up again.
  const next =
    type === UPDATE_TYPE.FLEXIBLE
      ? { ...stored, startedVersionCode: versionCode }
      : stored;
  if (next !== stored) {
    await persist(extra, next);
  }
  await service.startUpdate(type);
  return next;
}

/**
 * Asks Google Play whether an update exists.
 * - `manual: true` (Settings) always asks and always shows the result.
 * - `manual: false` (startup, returning to the app) asks at most once a day, stays quiet
 *   when the install is not eligible, and respects "Later" for the same version.
 * Nothing is reported as available unless Play says so.
 */
export const checkForUpdates = createAsyncThunk<
  void,
  { manual: boolean },
  ThunkConfig
>('appUpdate/check', async ({ manual }, { dispatch, getState, extra }) => {
  const current = getState().appUpdate;
  if (BUSY.includes(current.status)) {
    return;
  }
  if (!service.isSupported()) {
    dispatch(appUpdateSlice.actions.setStatus('unsupported'));
    return;
  }
  const now = clock();
  const stored = current.stored;
  // A flexible update this app started must be picked up again on return, whatever the interval.
  if (
    !manual &&
    stored.startedVersionCode === null &&
    !shouldAutoCheck(stored, now)
  ) {
    return;
  }
  dispatch(appUpdateSlice.actions.checkStarted(manual));
  try {
    const info = await service.getUpdateInfo();
    const outcome = classifyUpdateInfo(info);
    const checked = { ...stored, lastCheckedAt: now };
    switch (outcome.kind) {
      case 'available': {
        const reattach =
          outcome.type === UPDATE_TYPE.FLEXIBLE &&
          stored.startedVersionCode === outcome.versionCode;
        const show =
          !reattach &&
          (manual ||
            shouldShowPrompt(
              stored,
              { versionCode: outcome.versionCode, priority: outcome.priority },
              now,
            ));
        dispatch(
          appUpdateSlice.actions.updateAvailable({
            update: {
              type: outcome.type,
              versionCode: outcome.versionCode,
              priority: outcome.priority,
              totalBytes: outcome.totalBytes,
            },
            stored: checked,
            showPrompt: show,
          }),
        );
        await persist(extra, checked);
        if (reattach) {
          // The user already agreed to this download: ask Play to continue it (progress and
          // completion come back as events) instead of asking the question again.
          dispatch(appUpdateSlice.actions.flowStarting());
          try {
            await service.startUpdate(UPDATE_TYPE.FLEXIBLE);
          } catch (cause) {
            dispatch(appUpdateSlice.actions.flowFailed(failureOf(cause)));
          }
        }
        return;
      }
      case 'upToDate': {
        // Whatever was started has been installed (or is gone).
        const done = { ...checked, startedVersionCode: null };
        dispatch(
          appUpdateSlice.actions.checkFinished({
            status: 'upToDate',
            stored: done,
          }),
        );
        await persist(extra, done);
        return;
      }
      case 'inProgress':
        dispatch(
          appUpdateSlice.actions.checkFinished({
            status: 'inProgress',
            stored: checked,
          }),
        );
        await persist(extra, checked);
        return;
      case 'notAllowed':
        dispatch(
          appUpdateSlice.actions.checkFinished({
            status: 'notAllowed',
            stored: checked,
          }),
        );
        await persist(extra, checked);
        return;
      default:
        // Play answered without a usable result: say nothing about updates.
        dispatch(
          appUpdateSlice.actions.checkFinished({
            status: 'error',
            stored,
          }),
        );
    }
  } catch (cause) {
    const failure = cause instanceof PlayUpdateError ? cause.kind : 'error';
    if (failure === 'notEligible') {
      // Remember it, so an ineligible install is not asked again on every launch.
      const checked = { ...stored, lastCheckedAt: now };
      dispatch(
        appUpdateSlice.actions.checkFinished({
          status: 'notEligible',
          stored: checked,
        }),
      );
      await persist(extra, checked);
    } else {
      dispatch(
        appUpdateSlice.actions.checkFinished({
          status: failure === 'unsupported' ? 'unsupported' : 'error',
          stored,
        }),
      );
    }
  }
});

function failureOf(cause: unknown): UpdateStatus {
  if (cause instanceof PlayUpdateError) {
    if (cause.kind === 'notEligible') {
      return 'notEligible';
    }
    if (cause.kind === 'unsupported') {
      return 'unsupported';
    }
  }
  return 'failed';
}

/** "Update Now": starts the Play flow chosen by the check (never a type Play did not allow). */
export const startUpdateNow = createAsyncThunk<void, void, ThunkConfig>(
  'appUpdate/start',
  async (_, { dispatch, getState, extra }) => {
    const { available, stored, status } = getState().appUpdate;
    if (available === null || BUSY.includes(status)) {
      return;
    }
    dispatch(appUpdateSlice.actions.flowStarting());
    try {
      const next = await runFlow(
        available.type,
        available.versionCode,
        extra,
        stored,
      );
      dispatch(appUpdateSlice.actions.storedChanged(next));
    } catch (cause) {
      dispatch(appUpdateSlice.actions.flowFailed(failureOf(cause)));
      const cleared = { ...stored, startedVersionCode: null };
      dispatch(appUpdateSlice.actions.storedChanged(cleared));
      await persist(extra, cleared);
    }
  },
);

/** "Later" on the update prompt: the same version is not offered automatically for a while. */
export const postponeUpdate = createAsyncThunk<void, void, ThunkConfig>(
  'appUpdate/postpone',
  async (_, { dispatch, getState, extra }) => {
    const { available, stored } = getState().appUpdate;
    dispatch(appUpdateSlice.actions.promptClosed());
    if (available === null) {
      return;
    }
    const next = {
      ...stored,
      dismissed: { versionCode: available.versionCode, at: clock() },
    };
    dispatch(appUpdateSlice.actions.storedChanged(next));
    await persist(extra, next);
  },
);

/** Installs a downloaded flexible update. Play restarts the app. */
export const completeUpdate = createAsyncThunk<void, void, ThunkConfig>(
  'appUpdate/complete',
  async (_, { dispatch, getState }) => {
    if (getState().appUpdate.status !== 'downloaded') {
      return;
    }
    dispatch(appUpdateSlice.actions.installing());
    try {
      service.completeUpdate();
    } catch {
      dispatch(appUpdateSlice.actions.flowFailed('failed'));
    }
  },
);

/** A download/install event from Play. */
export const installEventReceived = createAsyncThunk<
  void,
  PlayInstallEvent,
  ThunkConfig
>('appUpdate/installEvent', async (event, { dispatch, getState, extra }) => {
  dispatch(appUpdateSlice.actions.installEvent(event));
  const { status, stored } = getState().appUpdate;
  // Once the update is installed, failed or cancelled, it is no longer "started".
  if (
    stored.startedVersionCode !== null &&
    (status === 'installed' || status === 'failed' || status === 'cancelled')
  ) {
    const next = { ...stored, startedVersionCode: null };
    dispatch(appUpdateSlice.actions.storedChanged(next));
    await persist(extra, next);
  }
});

/** The answer to Play's consent dialog (flexible) or immediate screen. */
export const flowResultReceived = createAsyncThunk<
  void,
  PlayFlowResult,
  ThunkConfig
>('appUpdate/flowResult', async (result, { dispatch, getState, extra }) => {
  dispatch(appUpdateSlice.actions.flowResult(result));
  const { stored } = getState().appUpdate;
  if (result === 'canceled' && stored.startedVersionCode !== null) {
    const next = { ...stored, startedVersionCode: null };
    dispatch(appUpdateSlice.actions.storedChanged(next));
    await persist(extra, next);
  }
});

const appUpdateSlice = createSlice({
  name: 'appUpdate',
  initialState,
  reducers: {
    setStatus(state, action: PayloadAction<UpdateStatus>) {
      state.status = action.payload;
    },
    checkStarted(state, action: PayloadAction<boolean>) {
      state.status = 'checking';
      state.manual = action.payload;
    },
    checkFinished(
      state,
      action: PayloadAction<{
        status: UpdateStatus;
        stored: StoredUpdateState;
      }>,
    ) {
      state.status = action.payload.status;
      state.stored = action.payload.stored;
      state.available = null;
      state.prompt = null;
    },
    updateAvailable(
      state,
      action: PayloadAction<{
        update: AvailableUpdate;
        stored: StoredUpdateState;
        showPrompt: boolean;
      }>,
    ) {
      state.status = 'available';
      state.available = action.payload.update;
      state.stored = action.payload.stored;
      state.prompt = action.payload.showPrompt ? 'update' : null;
    },
    storedChanged(state, action: PayloadAction<StoredUpdateState>) {
      state.stored = action.payload;
    },
    promptClosed(state) {
      state.prompt = null;
    },
    flowStarting(state) {
      state.status = 'starting';
      state.prompt = null;
      state.progress = null;
    },
    flowFailed(state, action: PayloadAction<UpdateStatus>) {
      state.status = action.payload;
      state.prompt = null;
    },
    installing(state) {
      state.status = 'installing';
      state.prompt = null;
    },
    flowResult(state, action: PayloadAction<PlayFlowResult>) {
      if (state.status !== 'starting') {
        return;
      }
      if (action.payload === 'canceled') {
        state.status = 'cancelled';
      } else {
        // Agreed. A flexible update now downloads (events follow); an immediate
        // update is installed by Play's own screen, which restarts the app.
        state.status =
          state.available?.type === UPDATE_TYPE.IMMEDIATE
            ? 'installing'
            : 'downloading';
      }
    },
    installEvent(state, action: PayloadAction<PlayInstallEvent>) {
      const { status, bytesDownloaded, totalBytesToDownload } = action.payload;
      switch (status) {
        case INSTALL_STATUS.PENDING:
        case INSTALL_STATUS.DOWNLOADING:
          state.status = 'downloading';
          state.progress = {
            bytesDownloaded,
            totalBytes: totalBytesToDownload,
          };
          break;
        case INSTALL_STATUS.DOWNLOADED:
          state.status = 'downloaded';
          state.progress = null;
          state.prompt = 'restart';
          break;
        case INSTALL_STATUS.INSTALLING:
          state.status = 'installing';
          state.prompt = null;
          break;
        case INSTALL_STATUS.INSTALLED:
          state.status = 'installed';
          state.available = null;
          state.prompt = null;
          break;
        case INSTALL_STATUS.FAILED:
          state.status = 'failed';
          state.prompt = null;
          break;
        case INSTALL_STATUS.CANCELED:
          state.status = 'cancelled';
          state.prompt = null;
          break;
        default:
          break;
      }
    },
    /** "Later" on the restart prompt: the update stays downloaded and is offered again in Settings. */
    restartPromptClosed(state) {
      if (state.prompt === 'restart') {
        state.prompt = null;
      }
    },
  },
  extraReducers: builder => {
    builder.addCase(hydrateAppUpdate.fulfilled, (state, action) => {
      state.stored = action.payload;
      state.hydrated = true;
    });
  },
});

export const { restartPromptClosed } = appUpdateSlice.actions;
export const appUpdateReducer = appUpdateSlice.reducer;
