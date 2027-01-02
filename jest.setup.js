/* eslint-env jest */

// The clipboard library is a native module and cannot load under Jest. Tests
// that need real behavior install a fake with `installFakeClipboard()`.
jest.mock('@react-native-clipboard/clipboard', () =>
  require('@react-native-clipboard/clipboard/jest/clipboard-mock'),
);

// The native capture and share modules do not exist under Jest. Tests set the
// behavior they need (resolved uri, share result, failures) per test.
jest.mock('react-native-view-shot', () => ({
  captureRef: jest.fn(),
  releaseCapture: jest.fn(),
}));
jest.mock('react-native-share', () => ({
  __esModule: true,
  default: { open: jest.fn() },
}));

jest.mock('@react-native-camera-roll/camera-roll', () => ({
  CameraRoll: { saveAsset: jest.fn() },
}));

// No test may reach the real network (the Home and News screens fetch on mount).
// By default every request fails like an offline device; tests that need data
// install a fake with `installFakeWordPress()`.
// (A plain function, not a jest.fn, so spies installed over it start with fresh call counts.)
global.fetch = () => Promise.reject(new TypeError('Network request failed'));

// React Native's Jest preset implements requestAnimationFrame as a timer that
// calls `jest.now()`, and Redux Toolkit notifies store subscribers through it.
// A frame still queued when a test file ends then throws because `jest` is gone,
// and Jest exits with code 1. `Date.now()` is the same clock (also under fake
// timers) and stays available.
global.requestAnimationFrame = callback =>
  setTimeout(() => callback(Date.now()), 0);
