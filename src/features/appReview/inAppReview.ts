import { Platform } from 'react-native';

import NativeInAppReview from '../../../specs/NativeInAppReview';

/**
 * Requests Google Play's official In-App Review flow on Android.
 *
 * Returns `true` when the Play Review flow completed without error (Google Play
 * decides whether a dialog actually appeared). Returns `false` on non-Android
 * platforms, in tests without the native module, or if the API is unavailable.
 */
export async function requestInAppReview(): Promise<boolean> {
  if (Platform.OS !== 'android' || !NativeInAppReview) {
    return false;
  }
  try {
    return await NativeInAppReview.requestReview();
  } catch {
    return false;
  }
}
