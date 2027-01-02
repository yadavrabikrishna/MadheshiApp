import { Linking, Platform } from 'react-native';

import { PLAY_STORE_URL, openExternalLink, type OpenLinkResult } from '../about';

const PLAY_STORE_MARKET_URL =
  'market://details?id=com.madheshi&showAllReviews=true';
const PLAY_STORE_REVIEWS_URL = `${PLAY_STORE_URL}&showAllReviews=true`;

/**
 * Opens the Madheshi reviews section on Google Play.
 * On Android, tries the native `market://` intent first so the Play Store app
 * opens directly, and falls back to the HTTPS Play Store URL in the browser.
 * Note: `showAllReviews=true` requests the reviews section; it does not
 * guarantee that Google Play opens the review-writing form directly.
 */
export async function openPlayStoreListing(): Promise<OpenLinkResult> {
  if (Platform.OS === 'android') {
    try {
      const canOpenMarket = await Linking.canOpenURL(PLAY_STORE_MARKET_URL);
      if (canOpenMarket) {
        await Linking.openURL(PLAY_STORE_MARKET_URL);
        return 'opened';
      }
    } catch {
      // Fall through to the HTTPS Play Store URL.
    }
  }
  return openExternalLink(PLAY_STORE_REVIEWS_URL);
}
