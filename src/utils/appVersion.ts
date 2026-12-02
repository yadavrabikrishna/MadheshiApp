import packageJson from '../../package.json';

/**
 * The app version, read from the project's package configuration (never typed
 * in by hand), so it follows `package.json` whenever the version is bumped.
 */
export function getAppVersion(): string {
  return packageJson.version;
}
