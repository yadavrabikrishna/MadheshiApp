export interface StoredReviewState {
  /** Number of times the app has been opened on this device. */
  launchCount: number;
  /** Timestamp (ms) of the first recorded launch, or `null` if unknown. */
  firstLaunchAt: number | null;
  /** Timestamp (ms) of the last automatic or fallback review attempt. */
  lastRequestedAt: number | null;
  /** Total number of automatic review requests made. */
  requestCount: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Minimum app launches before an automatic review prompt may be attempted. */
export const REVIEW_MIN_LAUNCHES = 5;

/** Minimum days since first launch before an automatic review prompt may be attempted. */
export const REVIEW_MIN_DAYS_SINCE_FIRST_LAUNCH = 3;

/** Cooldown period (days) between automatic in-app review requests. */
export const REVIEW_COOLDOWN_DAYS = 90;

export const INITIAL_REVIEW_STATE: StoredReviewState = {
  launchCount: 0,
  firstLaunchAt: null,
  lastRequestedAt: null,
  requestCount: 0,
};

function asNonNegativeInt(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : 0;
}

function asTimestamp(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : null;
}

/**
 * Safely restores persisted review state from JSON. Missing, malformed, or
 * invalid fields fall back to safe defaults without throwing.
 */
export function restoreStoredReviewState(value: unknown): StoredReviewState {
  if (typeof value !== 'object' || value === null) {
    return { ...INITIAL_REVIEW_STATE };
  }
  const record = value as Record<string, unknown>;
  return {
    launchCount: asNonNegativeInt(record.launchCount),
    firstLaunchAt: asTimestamp(record.firstLaunchAt),
    lastRequestedAt: asTimestamp(record.lastRequestedAt),
    requestCount: asNonNegativeInt(record.requestCount),
  };
}

/** Records a new app launch without triggering any UI. */
export function recordAppLaunch(
  state: StoredReviewState,
  now: number,
): StoredReviewState {
  return {
    ...state,
    launchCount: state.launchCount + 1,
    firstLaunchAt: state.firstLaunchAt ?? now,
  };
}

/** Records that an in-app review request was attempted. */
export function recordReviewRequested(
  state: StoredReviewState,
  now: number,
): StoredReviewState {
  return {
    ...state,
    lastRequestedAt: now,
    requestCount: state.requestCount + 1,
  };
}

/**
 * Pure eligibility check for automatic in-app review requests.
 * Google Play enforces its own quota and may still choose not to show a dialog.
 */
export function shouldRequestInAppReview(
  state: StoredReviewState,
  now: number,
): boolean {
  if (state.launchCount < REVIEW_MIN_LAUNCHES) {
    return false;
  }
  if (state.firstLaunchAt === null) {
    return false;
  }
  if (now - state.firstLaunchAt < REVIEW_MIN_DAYS_SINCE_FIRST_LAUNCH * DAY_MS) {
    return false;
  }
  if (
    state.lastRequestedAt !== null &&
    now - state.lastRequestedAt < REVIEW_COOLDOWN_DAYS * DAY_MS
  ) {
    return false;
  }
  return true;
}
