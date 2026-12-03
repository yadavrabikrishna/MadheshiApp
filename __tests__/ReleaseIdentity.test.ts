/**
 * Issue #126: the app identity and version must agree across package.json,
 * app.json, Android and iOS. This reads the checked-in native project files;
 * it does not build either platform.
 */
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

import packageJson from '../package.json';
import appJson from '../app.json';

const root = join(__dirname, '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

const APP_ID = 'com.madheshi';
const DISPLAY_NAME = 'Madheshi';
const VERSION = '1.0.0';

describe('JavaScript', () => {
  it('uses the final name and version', () => {
    expect(packageJson.name).toBe('madheshi');
    expect(packageJson.version).toBe(VERSION);
    expect(appJson).toEqual({ name: DISPLAY_NAME, displayName: DISPLAY_NAME });
  });
});

describe('Android', () => {
  const gradle = read('android/app/build.gradle');

  it('has the final application ID, namespace and version', () => {
    expect(gradle).toContain(`namespace "${APP_ID}"`);
    expect(gradle).toContain(`applicationId "${APP_ID}"`);
    expect(gradle).toContain(`versionName "${VERSION}"`);
    expect(gradle).toMatch(/versionCode 1\b/);
  });

  it('keeps the Kotlin sources in the matching package directory', () => {
    ['MainActivity.kt', 'MainApplication.kt'].forEach(file => {
      const path = `android/app/src/main/java/com/madheshi/${file}`;
      expect(read(path)).toMatch(/^package com\.madheshi$/m);
    });
    expect(
      existsSync(join(root, 'android/app/src/main/java/com/madheshiapp')),
    ).toBe(false);
  });

  it('registers the same component name as app.json', () => {
    expect(
      read('android/app/src/main/java/com/madheshi/MainActivity.kt'),
    ).toContain(`getMainComponentName(): String = "${appJson.name}"`);
  });

  it('shows the final launcher name and has a launch background', () => {
    expect(read('android/app/src/main/res/values/strings.xml')).toContain(
      `<string name="app_name">${DISPLAY_NAME}</string>`,
    );
    expect(read('android/app/src/main/res/values/styles.xml')).toContain(
      '@drawable/launch_background',
    );
    expect(read('android/app/src/main/res/values/colors.xml')).toContain(
      'launch_background',
    );
  });
});

describe('iOS', () => {
  const project = read('ios/MadheshiApp.xcodeproj/project.pbxproj');

  it('uses the final bundle identifier for Debug and Release', () => {
    expect(
      project.match(new RegExp(`PRODUCT_BUNDLE_IDENTIFIER = ${APP_ID};`, 'g')),
    ).toHaveLength(2);
    expect(project).not.toContain('org.reactjs.native.example');
  });

  it('uses the final version and build number for Debug and Release', () => {
    expect(
      project.match(new RegExp(`MARKETING_VERSION = ${VERSION};`, 'g')),
    ).toHaveLength(2);
    expect(project.match(/CURRENT_PROJECT_VERSION = 1;/g)).toHaveLength(2);
  });

  it('shows the final display name and registers the same component name', () => {
    expect(read('ios/MadheshiApp/Info.plist')).toMatch(
      new RegExp(
        `<key>CFBundleDisplayName</key>\\s*<string>${DISPLAY_NAME}</string>`,
      ),
    );
    expect(read('ios/MadheshiApp/SceneDelegate.swift')).toContain(
      `withModuleName: "${appJson.name}"`,
    );
  });

  it('has a launch screen without React Native branding', () => {
    const storyboard = read('ios/MadheshiApp/LaunchScreen.storyboard');
    expect(storyboard).toContain(`text="${DISPLAY_NAME}"`);
    expect(storyboard).not.toMatch(/Powered by React Native|MadheshiApp/);
  });
});
