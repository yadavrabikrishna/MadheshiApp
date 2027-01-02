import type { PreferencesRepository } from '../../storage/preferencesRepository';
import { requestInAppReview } from './inAppReview';
import {
  recordAppLaunch,
  recordReviewRequested,
  shouldRequestInAppReview,
  type StoredReviewState,
} from './reviewModel';

/**
 * In-memory session guards so React StrictMode double-effects, re-renders,
 * or rapid AppState transitions cannot record duplicate launches or trigger
 * multiple Play In-App Review requests within the same app session.
 */
let sessionLaunchRecorded = false;
let sessionReviewAttempted = false;
let reviewInFlight = false;

/**
 * Records one app launch in SQLite preferences.
 * Safe to call repeatedly; only the first call per session persists.
 * Never throws or blocks app startup when storage is unavailable.
 */
export async function recordSessionLaunch(
  repository: PreferencesRepository,
  now: () => number = Date.now,
): Promise<StoredReviewState | null> {
  if (sessionLaunchRecorded) {
    return null;
  }
  sessionLaunchRecorded = true;
  try {
    const current = await repository.loadReviewState();
    const next = recordAppLaunch(current, now());
    await repository.saveReviewState(next);
    return next;
  } catch {
    return null;
  }
}

/**
 * Evaluates eligibility and, if eligible, requests Google Play's official
 * In-App Review API without redirecting the user out of the app.
 *
 * - Persists the attempt timestamp before launching the API so repeated calls
 *   cannot bypass the cooldown even if the OS terminates the process.
 * - Does NOT fall back to the Play Store URL automatically: opening an
 *   external store/browser unprompted would disrupt the user. The explicit
 *   "Rate Madheshi on Google Play" button in Settings handles that fallback.
 * - Never claims that a review was submitted and never throws.
 */
export async function maybeRequestAutomaticReview(
  repository: PreferencesRepository,
  now: () => number = Date.now,
): Promise<boolean> {
  if (sessionReviewAttempted || reviewInFlight) {
    return false;
  }
  reviewInFlight = true;
  try {
    const current = await repository.loadReviewState();
    const timestamp = now();
    if (!shouldRequestInAppReview(current, timestamp)) {
      return false;
    }

    sessionReviewAttempted = true;
    const next = recordReviewRequested(current, timestamp);
    await repository.saveReviewState(next);
    return await requestInAppReview();
  } catch {
    return false;
  } finally {
    reviewInFlight = false;
  }
}
