import { Linking, Platform } from 'react-native';

import NativeExternalBrowser from '../../../specs/NativeExternalBrowser';

/**
 * Opens a web address in a browser, never in this app. On Android this needs
 * the native module: `Linking.openURL` would hand a madheshi.com address straight
 * back to the app. Resolves false when nothing could open it.
 */
export async function openInBrowser(url: string): Promise<boolean> {
  try {
    if (NativeExternalBrowser) {
      return await NativeExternalBrowser.open(url);
    }
    if (Platform.OS === 'android') {
      return false;
    }
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}
