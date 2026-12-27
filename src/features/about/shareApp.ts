import { Share } from 'react-native';

import { PLAY_STORE_URL } from './links';

export type ShareAppResult = 'shared' | 'dismissed' | 'failed';

/** The invitation text (already localized) followed by the Google Play address. */
export function buildShareMessage(invitation: string): string {
  return `${invitation}\n${PLAY_STORE_URL}`;
}

/**
 * Opens the system share sheet with the invitation and the Google Play link,
 * using React Native's built-in `Share`. It never throws: a closed sheet is
 * `dismissed`, and any error is `failed`.
 */
export async function shareApp(invitation: string): Promise<ShareAppResult> {
  try {
    const result = await Share.share({
      message: buildShareMessage(invitation),
    });
    return result.action === Share.dismissedAction ? 'dismissed' : 'shared';
  } catch {
    return 'failed';
  }
}
