import { PlayUpdateError, type PlayFailureKind } from './types';

/**
 * Play Core `InstallErrorCode`s that mean "this installation cannot use Play updates",
 * as opposed to a passing failure.
 * - -10 ERROR_APP_NOT_OWNED: not installed from Google Play (sideloaded, debug build,
 *   or no Play account owns it). This is the usual result of a development build.
 * - -9 ERROR_PLAY_STORE_NOT_FOUND: no usable Play Store on the device.
 * - -3 ERROR_API_NOT_AVAILABLE: this Play Store/device does not offer the API.
 */
const NOT_ELIGIBLE_CODES = new Set([-10]);
const UNSUPPORTED_CODES = new Set([-9, -3]);

/** The text the native module rejects with looks like `...InstallException: Install Error(-10): ...`. */
export function playErrorCode(message: string): number | null {
  const match = /Install Error\((-?\d+)\)/i.exec(message);
  return match ? Number(match[1]) : null;
}

export function classifyPlayError(cause: unknown): PlayUpdateError {
  if (cause instanceof PlayUpdateError) {
    return cause;
  }
  const message =
    typeof cause === 'string'
      ? cause
      : cause instanceof Error
      ? cause.message
      : String((cause as { message?: unknown } | null)?.message ?? cause);
  const code = playErrorCode(message);
  let kind: PlayFailureKind = 'error';
  if (code !== null && NOT_ELIGIBLE_CODES.has(code)) {
    kind = 'notEligible';
  } else if (code !== null && UNSUPPORTED_CODES.has(code)) {
    kind = 'unsupported';
  }
  return new PlayUpdateError(kind, message);
}
