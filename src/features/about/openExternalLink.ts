import { Linking } from 'react-native';

import { openInBrowser } from '../articleLinks/openInBrowser';
import { isSiteUrl } from '../articleLinks/parseArticleUrl';
import { copyTextToClipboard } from '../resultActions/clipboard';

/**
 * - `opened`: the system accepted the link (the matching app, else the browser).
 * - `copied`: nothing on the device could open it, so the address was copied.
 * - `failed`: it could not be opened or copied.
 * - `blocked`: the address is not a plain https link, so it was never passed on.
 */
export type OpenLinkResult = 'opened' | 'copied' | 'failed' | 'blocked';

/** Only plain https addresses may leave the app: no other scheme, no spaces. */
export function isSafeExternalUrl(url: string): boolean {
  return /^https:\/\/[^\s/?#][^\s]*$/i.test(url);
}

/**
 * Opens an external address through the system and never throws. https links to
 * Facebook, WhatsApp, Telegram and the like open in the matching app when it is
 * installed and in the browser otherwise (the system decides). When nothing can
 * open the link, the address is copied so the user can paste it into a browser.
 * The address is passed on exactly as given.
 */
export async function openExternalLink(url: string): Promise<OpenLinkResult> {
  if (!isSafeExternalUrl(url)) {
    return 'blocked';
  }
  try {
    // Android sends website addresses such as the Privacy Policy back to
    // this app, so those are opened in the browser explicitly.
    if (!isSiteUrl(url)) {
      await Linking.openURL(url);
    } else if (!(await openInBrowser(url))) {
      throw new Error('No browser');
    }
    return 'opened';
  } catch {
    return (await copyTextToClipboard(url)) ? 'copied' : 'failed';
  }
}
