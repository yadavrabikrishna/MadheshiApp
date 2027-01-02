import { Linking, Platform } from 'react-native';

import { PLAY_STORE_URL, openExternalLink, type OpenLinkResult } from '../about';

const PLAY_STORE_MARKET_URL = 'market://details?id=com.madheshi';

/**
 * Opens the Madheshi listing on Google Play.
 * On Android, tries the native `market://` intent first so the Play Store app
 * opens directly, and falls back to the HTTPS Play Store URL in the browser.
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
  return openExternalLink(PLAY_STORE_URL);
}
