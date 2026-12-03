import { NativeEventEmitter, Platform } from 'react-native';

import { classifyPlayError } from './playErrors';
import {
  INSTALL_STATUS,
  PlayUpdateError,
  type PlayFlowResult,
  type PlayInstallEvent,
  type PlayUpdateInfo,
  type PlayUpdateListeners,
  type PlayUpdates,
  type PlayUpdateType,
} from './types';

/**
 * The native TurboModule of `sp-react-native-in-app-updates`, which wraps Google's
 * Play Core `AppUpdateManager`. It is used directly (not through that library's JS
 * wrapper), because the wrapper compares Play's integer `versionCode` with the
 * app's version *name* using semver, which is not a valid comparison, and it
 * needs `react-native-device-info`. Play itself says whether an update is
 * available, so nothing is compared here.
 */
interface NativeSpec {
  setStatusUpdateSubscription(active: boolean): void;
  checkNeedsUpdate(): Promise<PlayUpdateInfo>;
  startUpdate(updateType: number): Promise<void>;
  installUpdate(): void;
  addListener(eventType: string): void;
  removeListeners(count: number): void;
}

const STATUS_EVENT = 'in_app_update_status';
const RESULT_EVENT = 'in_app_update_result';

let cachedModule: NativeSpec | null | undefined;

/** The native module, or `null` where it does not exist (iOS, Jest, an incomplete build). */
function nativeModule(): NativeSpec | null {
  if (Platform.OS !== 'android') {
    return null;
  }
  if (cachedModule === undefined) {
    try {
      // Loaded lazily: this file calls `TurboModuleRegistry.getEnforcing`, which throws without the module.
      cachedModule =
        require('sp-react-native-in-app-updates/lib/commonjs/NativeSpInAppUpdates')
          .default as NativeSpec;
    } catch {
      cachedModule = null;
    }
  }
  return cachedModule;
}

/** Test hook: forget the cached module. */
export function resetPlayUpdatesModuleCache(): void {
  cachedModule = undefined;
}

function requireModule(): NativeSpec {
  const module = nativeModule();
  if (module === null) {
    throw new PlayUpdateError(
      'unsupported',
      'Play in-app updates are not available on this device.',
    );
  }
  return module;
}

const toNumber = (value: unknown): number => {
  const parsed =
    typeof value === 'number' ? value : parseInt(String(value), 10);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const playUpdates: PlayUpdates = {
  isSupported: () => nativeModule() !== null,

  async getUpdateInfo() {
    const module = requireModule();
    try {
      const info = await module.checkNeedsUpdate();
      return {
        updateAvailability: toNumber(info?.updateAvailability),
        isFlexibleUpdateAllowed: info?.isFlexibleUpdateAllowed === true,
        isImmediateUpdateAllowed: info?.isImmediateUpdateAllowed === true,
        updatePriority: toNumber(info?.updatePriority),
        versionCode: toNumber(info?.versionCode),
        dayStaleness:
          info?.dayStaleness === undefined
            ? undefined
            : toNumber(info.dayStaleness),
        totalBytes:
          info?.totalBytes === undefined
            ? undefined
            : toNumber(info.totalBytes),
      };
    } catch (cause) {
      throw classifyPlayError(cause);
    }
  },

  async startUpdate(type: PlayUpdateType) {
    const module = requireModule();
    try {
      await module.startUpdate(type);
    } catch (cause) {
      throw classifyPlayError(cause);
    }
  },

  completeUpdate() {
    requireModule().installUpdate();
  },

  subscribe({ onInstallEvent, onFlowResult }: PlayUpdateListeners) {
    const module = nativeModule();
    if (module === null) {
      return () => undefined;
    }
    const emitter = new NativeEventEmitter(module);
    const status = emitter.addListener(STATUS_EVENT, (event: unknown) => {
      const raw = (event ?? {}) as Record<string, unknown>;
      const parsed: PlayInstallEvent = {
        status: toNumber(raw.status),
        bytesDownloaded: toNumber(raw.bytesDownloaded),
        totalBytesToDownload: toNumber(raw.totalBytesToDownload),
      };
      onInstallEvent(parsed);
    });
    const result = emitter.addListener(RESULT_EVENT, (event: unknown) => {
      // The module sends INSTALLED (4) for "the user agreed" and CANCELED (6) otherwise.
      const flow: PlayFlowResult =
        toNumber(event) === INSTALL_STATUS.CANCELED ? 'canceled' : 'accepted';
      onFlowResult(flow);
    });
    module.setStatusUpdateSubscription(true);
    return () => {
      status.remove();
      result.remove();
      module.setStatusUpdateSubscription(false);
    };
  },
};
