import {
  INSTALL_STATUS,
  PlayUpdateError,
  UPDATE_AVAILABILITY,
  type PlayFlowResult,
  type PlayInstallEvent,
  type PlayUpdateInfo,
  type PlayUpdateListeners,
  type PlayUpdates,
  type PlayUpdateType,
} from '../features/appUpdate/types';

export const infoOf = (over: Partial<PlayUpdateInfo> = {}): PlayUpdateInfo => ({
  updateAvailability: UPDATE_AVAILABILITY.AVAILABLE,
  isFlexibleUpdateAllowed: true,
  isImmediateUpdateAllowed: false,
  updatePriority: 0,
  versionCode: 12,
  totalBytes: 1000,
  ...over,
});

/** A controllable stand-in for Google Play. */
export function createFakePlay(initial: PlayUpdateInfo | Error = infoOf()) {
  const listeners = new Set<PlayUpdateListeners>();
  const fake = {
    supported: true,
    info: initial as PlayUpdateInfo | Error,
    startError: null as Error | null,
    getUpdateInfo: jest.fn(async (): Promise<PlayUpdateInfo> => {
      if (fake.info instanceof Error) {
        throw fake.info;
      }
      return fake.info;
    }),
    startUpdate: jest.fn(async (_type: PlayUpdateType): Promise<void> => {
      if (fake.startError) {
        throw fake.startError;
      }
    }),
    completeUpdate: jest.fn(),
    isSupported: (): boolean => fake.supported,
    subscribe: jest.fn((l: PlayUpdateListeners): (() => void) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    }),
    emitInstall(event: Partial<PlayInstallEvent> & { status: number }) {
      listeners.forEach(l =>
        l.onInstallEvent({
          bytesDownloaded: 0,
          totalBytesToDownload: 1000,
          ...event,
        }),
      );
    },
    emitResult(result: PlayFlowResult) {
      listeners.forEach(l => l.onFlowResult(result));
    },
  };
  return fake satisfies PlayUpdates & Record<string, unknown>;
}

export { INSTALL_STATUS, PlayUpdateError, UPDATE_AVAILABILITY };
