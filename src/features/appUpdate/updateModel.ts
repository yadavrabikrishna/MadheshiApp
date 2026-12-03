import {
  UPDATE_AVAILABILITY,
  UPDATE_TYPE,
  type PlayUpdateInfo,
  type PlayUpdateType,
} from './types';

/** Play update priority (0-5, set by the developer per release) at which an update counts as critical. */
export const CRITICAL_UPDATE_PRIORITY = 4;

/** How long a "Later" hides the prompt for the same version. A newer version prompts at once. */
export const PROMPT_SUPPRESSION_MS = 3 * 24 * 60 * 60 * 1000;

/** The least time between automatic (startup/resume) checks. A manual check always runs. */
export const AUTO_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;

export type UpdateCheckOutcome =
  | { kind: 'upToDate' }
  /** Play verified an update; `type` is the only way the app may start it. */
  | {
      kind: 'available';
      type: PlayUpdateType;
      versionCode: number;
      priority: number;
      totalBytes?: number;
    }
  /** Play has an update, but allows neither flow right now (for example, low storage). */
  | { kind: 'notAllowed'; versionCode: number }
  /** An update the app started earlier is still running inside Play. */
  | { kind: 'inProgress' }
  /** Play answered without a usable result. Nothing is claimed. */
  | { kind: 'unknown' };

/**
 * Chooses the update type from what Play reports, and never beyond it.
 * - FLEXIBLE is the normal flow whenever Play allows it.
 * - IMMEDIATE is used only when Play allows it AND either the release is critical
 *   (priority >= `CRITICAL_UPDATE_PRIORITY`) or Play allows nothing else.
 * - If Play allows neither, no update is offered.
 */
export function chooseUpdateType(info: PlayUpdateInfo): PlayUpdateType | null {
  const critical = info.updatePriority >= CRITICAL_UPDATE_PRIORITY;
  if (critical && info.isImmediateUpdateAllowed) {
    return UPDATE_TYPE.IMMEDIATE;
  }
  if (info.isFlexibleUpdateAllowed) {
    return UPDATE_TYPE.FLEXIBLE;
  }
  if (info.isImmediateUpdateAllowed) {
    return UPDATE_TYPE.IMMEDIATE;
  }
  return null;
}

/** Turns Play's answer into the one thing the app may say. Only `available` claims an update exists. */
export function classifyUpdateInfo(info: PlayUpdateInfo): UpdateCheckOutcome {
  switch (info.updateAvailability) {
    case UPDATE_AVAILABILITY.AVAILABLE: {
      const type = chooseUpdateType(info);
      if (type === null) {
        return { kind: 'notAllowed', versionCode: info.versionCode };
      }
      return {
        kind: 'available',
        type,
        versionCode: info.versionCode,
        priority: info.updatePriority,
        totalBytes: info.totalBytes,
      };
    }
    case UPDATE_AVAILABILITY.NOT_AVAILABLE:
      return { kind: 'upToDate' };
    case UPDATE_AVAILABILITY.DEVELOPER_TRIGGERED:
      return { kind: 'inProgress' };
    default:
      return { kind: 'unknown' };
  }
}

/** What is remembered between launches (SQLite). */
export interface StoredUpdateState {
  /** When Play last gave a definite answer (or said this install is not eligible). */
  lastCheckedAt: number | null;
  /** The version the user postponed with "Later", and when. */
  dismissed: { versionCode: number; at: number } | null;
  /** The version of a flexible update this app started, until it is installed. */
  startedVersionCode: number | null;
}

export const EMPTY_STORED_UPDATE_STATE: StoredUpdateState = {
  lastCheckedAt: null,
  dismissed: null,
  startedVersionCode: null,
};

/** Restores a stored value field by field; anything unreadable counts as never saved. */
export function restoreStoredUpdateState(value: unknown): StoredUpdateState {
  if (typeof value !== 'object' || value === null) {
    return EMPTY_STORED_UPDATE_STATE;
  }
  const record = value as Record<string, unknown>;
  const finite = (x: unknown): x is number =>
    typeof x === 'number' && Number.isFinite(x);
  const dismissed = record.dismissed as Record<string, unknown> | null;
  return {
    lastCheckedAt: finite(record.lastCheckedAt) ? record.lastCheckedAt : null,
    dismissed:
      dismissed &&
      typeof dismissed === 'object' &&
      finite(dismissed.versionCode) &&
      finite(dismissed.at)
        ? { versionCode: dismissed.versionCode, at: dismissed.at }
        : null,
    startedVersionCode: finite(record.startedVersionCode)
      ? record.startedVersionCode
      : null,
  };
}

/** Whether a startup/resume check may run now. A clock that moved backwards allows a check. */
export function shouldAutoCheck(
  stored: StoredUpdateState,
  now: number,
): boolean {
  if (stored.lastCheckedAt === null || stored.lastCheckedAt > now) {
    return true;
  }
  return now - stored.lastCheckedAt >= AUTO_CHECK_INTERVAL_MS;
}

/**
 * Whether the optional-update prompt may appear after an automatic check.
 * The same version is not shown again until `PROMPT_SUPPRESSION_MS` has passed
 * since "Later"; a different (newer) version shows at once. Critical updates are
 * not suppressed. A manual check ignores suppression (the user asked).
 */
export function shouldShowPrompt(
  stored: StoredUpdateState,
  update: { versionCode: number; priority: number },
  now: number,
): boolean {
  if (update.priority >= CRITICAL_UPDATE_PRIORITY) {
    return true;
  }
  const { dismissed } = stored;
  if (dismissed === null || dismissed.versionCode !== update.versionCode) {
    return true;
  }
  return dismissed.at > now || now - dismissed.at >= PROMPT_SUPPRESSION_MS;
}

/** Whole percent downloaded (0-100), or `null` when the size is unknown. */
export function downloadPercent(
  bytesDownloaded: number,
  totalBytes: number,
): number | null {
  if (!(totalBytes > 0)) {
    return null;
  }
  return Math.min(
    100,
    Math.max(0, Math.floor((bytesDownloaded / totalBytes) * 100)),
  );
}
