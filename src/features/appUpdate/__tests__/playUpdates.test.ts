import { Platform } from 'react-native';

import { classifyPlayError, playErrorCode } from '../playErrors';
import { playUpdates, resetPlayUpdatesModuleCache } from '../playUpdates';
import { PlayUpdateError } from '../types';

const mockNative = {
  checkNeedsUpdate: jest.fn(),
  startUpdate: jest.fn(),
  installUpdate: jest.fn(),
  setStatusUpdateSubscription: jest.fn(),
  addListener: jest.fn(),
  removeListeners: jest.fn(),
};

jest.mock(
  'sp-react-native-in-app-updates/lib/commonjs/NativeSpInAppUpdates',
  () => ({ __esModule: true, default: mockNative }),
  { virtual: true },
);

const setPlatform = (os: 'android' | 'ios') =>
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });

beforeEach(() => {
  jest.clearAllMocks();
  resetPlayUpdatesModuleCache();
  setPlatform('android');
});
afterAll(() => setPlatform('ios'));

describe('Play error classification', () => {
  it('reads the install error code', () => {
    expect(
      playErrorCode('InstallException: Install Error(-10): not owned'),
    ).toBe(-10);
    expect(playErrorCode('boom')).toBeNull();
  });
  it('maps a not-owned install (sideloaded/debug) to notEligible', () => {
    expect(
      classifyPlayError(new Error('Install Error(-10): not owned')).kind,
    ).toBe('notEligible');
  });
  it('maps a missing Play Store / API to unsupported', () => {
    expect(classifyPlayError('Install Error(-9): no store').kind).toBe(
      'unsupported',
    );
    expect(classifyPlayError('Install Error(-3): api').kind).toBe(
      'unsupported',
    );
  });
  it('maps everything else, including network failures, to a retryable error', () => {
    expect(
      classifyPlayError(new Error('Install Error(-100): internal')).kind,
    ).toBe('error');
    expect(classifyPlayError(undefined).kind).toBe('error');
  });
});

describe('the native adapter', () => {
  it('is unsupported off Android', () => {
    setPlatform('ios');
    expect(playUpdates.isSupported()).toBe(false);
  });

  it("passes Play's answer through without comparing versions", async () => {
    mockNative.checkNeedsUpdate.mockResolvedValue({
      updateAvailability: 2,
      isFlexibleUpdateAllowed: true,
      isImmediateUpdateAllowed: false,
      updatePriority: 3,
      versionCode: 41,
      totalBytes: 2048,
    });
    expect(playUpdates.isSupported()).toBe(true);
    expect(await playUpdates.getUpdateInfo()).toEqual({
      updateAvailability: 2,
      isFlexibleUpdateAllowed: true,
      isImmediateUpdateAllowed: false,
      updatePriority: 3,
      versionCode: 41,
      dayStaleness: undefined,
      totalBytes: 2048,
    });
  });

  it('turns a rejected check into a classified error', async () => {
    mockNative.checkNeedsUpdate.mockRejectedValue(
      'Install Error(-10): not owned',
    );
    await expect(playUpdates.getUpdateInfo()).rejects.toMatchObject({
      name: 'PlayUpdateError',
      kind: 'notEligible',
    });
  });

  it('starts only the requested type, and completes through the mockNative call', async () => {
    mockNative.startUpdate.mockResolvedValue(undefined);
    await playUpdates.startUpdate(0);
    expect(mockNative.startUpdate).toHaveBeenCalledWith(0);
    playUpdates.completeUpdate();
    expect(mockNative.installUpdate).toHaveBeenCalledTimes(1);
  });

  it('reports a failed start as an error', async () => {
    mockNative.startUpdate.mockRejectedValue(
      new Error('Update type unavailable'),
    );
    await expect(playUpdates.startUpdate(1)).rejects.toBeInstanceOf(
      PlayUpdateError,
    );
  });

  it('is unsupported (not a crash) when the mockNative module cannot load', async () => {
    jest.resetModules();
    jest.doMock(
      'sp-react-native-in-app-updates/lib/commonjs/NativeSpInAppUpdates',
      () => {
        throw new Error(
          "TurboModuleRegistry: 'SpInAppUpdates' could not be found",
        );
      },
      { virtual: true },
    );
    const fresh = require('../playUpdates') as typeof import('../playUpdates');
    expect(fresh.playUpdates.isSupported()).toBe(false);
    await expect(fresh.playUpdates.getUpdateInfo()).rejects.toMatchObject({
      kind: 'unsupported',
    });
    jest.dontMock(
      'sp-react-native-in-app-updates/lib/commonjs/NativeSpInAppUpdates',
    );
  });
});
