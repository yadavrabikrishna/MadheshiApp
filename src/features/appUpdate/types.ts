/**
 * Google Play In-App Updates: shared types and constants.
 *
 * The Play numbers below come from the Play Core `app-update` library
 * (`UpdateAvailability`, `InstallStatus`, `AppUpdateType`); the React Native
 * library `sp-react-native-in-app-updates` passes them through unchanged.
 */

/** `AppUpdateType`. */
export const UPDATE_TYPE = { FLEXIBLE: 0, IMMEDIATE: 1 } as const;
export type PlayUpdateType = (typeof UPDATE_TYPE)[keyof typeof UPDATE_TYPE];

/** `UpdateAvailability`. */
export const UPDATE_AVAILABILITY = {
  UNKNOWN: 0,
  NOT_AVAILABLE: 1,
  AVAILABLE: 2,
  /** An update the app started is already running (an interrupted immediate update). */
  DEVELOPER_TRIGGERED: 3,
} as const;

/** `InstallStatus`. */
export const INSTALL_STATUS = {
  UNKNOWN: 0,
  PENDING: 1,
  DOWNLOADING: 2,
  INSTALLING: 3,
  INSTALLED: 4,
  FAILED: 5,
  CANCELED: 6,
  DOWNLOADED: 11,
} as const;

/** What Play reports about the newest version, from `AppUpdateInfo`. */
export interface PlayUpdateInfo {
  updateAvailability: number;
  isFlexibleUpdateAllowed: boolean;
  isImmediateUpdateAllowed: boolean;
  /** 0 (default) to 5, set by the developer when publishing the release. */
  updatePriority: number;
  /** The Play `versionCode` of the available update (Play gives no version name). */
  versionCode: number;
  /** Days since the update became available, when Play knows. */
  dayStaleness?: number;
  totalBytes?: number;
}

/** A download progress/status event from Play. */
export interface PlayInstallEvent {
  status: number;
  bytesDownloaded: number;
  totalBytesToDownload: number;
}

/**
 * The answer to the consent dialog / immediate flow Play shows:
 * `accepted` (the user agreed) or `canceled` (declined, or the flow failed).
 */
export type PlayFlowResult = 'accepted' | 'canceled';

export interface PlayUpdateListeners {
  onInstallEvent: (event: PlayInstallEvent) => void;
  onFlowResult: (result: PlayFlowResult) => void;
}

/** Why Play could not be used. Mapped from Play error codes in `playErrors.ts`. */
export type PlayFailureKind =
  /** Not installed from Google Play (sideloaded, debug or an unpublished build). */
  | 'notEligible'
  /** No update service on this device (Play Store missing or too old). */
  | 'unsupported'
  /** Anything else, including being offline. Worth retrying later. */
  | 'error';

export class PlayUpdateError extends Error {
  readonly kind: PlayFailureKind;
  constructor(kind: PlayFailureKind, message: string) {
    super(message);
    this.name = 'PlayUpdateError';
    this.kind = kind;
  }
}

/** The surface the app needs from Google Play. Implemented by `playUpdates.ts`; faked in tests. */
export interface PlayUpdates {
  /** False where Play updates can never work (not Android, or no native module). */
  isSupported(): boolean;
  /** Asks Play. Rejects with a `PlayUpdateError`. */
  getUpdateInfo(): Promise<PlayUpdateInfo>;
  /** Starts the Play flow for an update type Play reported as allowed. */
  startUpdate(type: PlayUpdateType): Promise<void>;
  /** Installs a downloaded flexible update; the app restarts. */
  completeUpdate(): void;
  /** Listens to download events and flow results. Returns the unsubscribe function. */
  subscribe(listeners: PlayUpdateListeners): () => void;
}
