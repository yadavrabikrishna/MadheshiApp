import { Linking } from 'react-native';

import { copyTextToClipboard } from '../resultActions/clipboard';
import type { OpenLinkResult } from './openExternalLink';

/** A plain address only: one @, no spaces, no characters that could extend a mailto link. */
export function isSafeEmailAddress(address: string): boolean {
  return /^[^\s@?&#%<>,;:"']+@[^\s@?&#%<>,;:"']+\.[^\s@?&#%<>,;:"']+$/.test(
    address,
  );
}

/**
 * Opens the device's email app with a new message to `address` (a plain
 * `mailto:` link) and never throws. When no email app can handle it, the address
 * is copied so it can be pasted elsewhere. Results are the same as
 * `openExternalLink`: `opened`, `copied`, `failed`, or `blocked` for an address
 * that is not a plain email address (nothing is passed on).
 */
export async function openEmailLink(address: string): Promise<OpenLinkResult> {
  if (!isSafeEmailAddress(address)) {
    return 'blocked';
  }
  try {
    await Linking.openURL(`mailto:${address}`);
    return 'opened';
  } catch {
    return (await copyTextToClipboard(address)) ? 'copied' : 'failed';
  }
}
