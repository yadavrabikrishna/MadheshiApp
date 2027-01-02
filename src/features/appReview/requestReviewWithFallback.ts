import type { OpenLinkResult } from '../about';
import { requestInAppReview } from './inAppReview';
import { openPlayStoreListing } from './openPlayStoreListing';

export type ReviewAttemptOutcome = 'requested' | OpenLinkResult;

/**
 * Tries Google Play's official In-App Review flow first. If it is unavailable
 * or cannot be launched, falls back to opening the public Play Store listing.
 *
 * Never assumes the user submitted a review and never throws.
 */
export async function requestReviewWithFallback(): Promise<ReviewAttemptOutcome> {
  const launched = await requestInAppReview();
  if (launched) {
    return 'requested';
  }
  return openPlayStoreListing();
}
