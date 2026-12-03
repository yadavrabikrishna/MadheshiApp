# Release preparation (Issue #126)

App identity and branding for the first Madheshi V1 release. Nothing here has been built on a device or in a store pipeline; see "Not verified".

## Identity

| Item                                | Value                              | Where                                                                                                  |
| ----------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Display / launcher name             | `Madheshi`                         | Android `strings.xml` (`app_name`), iOS `Info.plist` (`CFBundleDisplayName`), `app.json`               |
| Android applicationId and namespace | `com.madheshi`                     | `android/app/build.gradle`; Kotlin package `com.madheshi` in `android/app/src/main/java/com/madheshi/` |
| iOS bundle identifier               | `com.madheshi` (Debug and Release) | `ios/MadheshiApp.xcodeproj/project.pbxproj`                                                            |
| App version                         | `1.0.0`                            | `package.json`, Android `versionName`, iOS `MARKETING_VERSION`                                         |
| Android `versionCode`               | `1`                                | `android/app/build.gradle` (raise for every Play upload)                                               |
| iOS build number                    | `1`                                | `CURRENT_PROJECT_VERSION` (raise for every App Store upload)                                           |
| React Native component name         | `Madheshi`                         | `app.json` `name`, `MainActivity.getMainComponentName()`, iOS `SceneDelegate` `withModuleName`         |
| npm package name                    | `madheshi`                         | `package.json` (lowercase, valid)                                                                      |

`__tests__/ReleaseIdentity.test.ts` checks these files agree. It reads the project files only; it does not build either platform.

## Kept on purpose

- iOS Xcode project, target, scheme, folder and `Podfile` target remain `MadheshiApp`. They are internal names; renaming them without macOS/Xcode to verify risks breaking the project. The visible name and bundle identifier are the final ones.
- The repository name `MadheshiApp` and generated `docs/notion/` snapshots are unchanged.
- Gallery album for Save Image changed from `MadheshiApp` to `Madheshi` (user-visible folder name; the app is not released yet).

## Launch screens

- iOS: `LaunchScreen.storyboard` shows "Madheshi"; "Powered by React Native" was removed.
- Android: `AppTheme` uses `@drawable/launch_background` (colour `launch_background`, matching the app's light/dark background; `values-night` for system dark mode). Android 12+ draws the launcher icon on that colour (`values-v31`). No new dependency was added. The system theme is used, so a user who chose a different theme inside the app may see the other colour for a moment at launch.
- Neither launch screen has a logo yet; add it with the official assets.

## Still open before the first Play upload

1. **Release signing is not configured.** `release` is still signed with the debug keystore (`signingConfig signingConfigs.debug`). No release/upload keystore exists in the repository or on the build machine this was checked on, and none was created (out of scope for Issue #126). Create an upload key outside Git, keep its secrets out of the repository (`*.jks`, `*.keystore` except `debug.keystore`, `keystore.properties` are already git-ignored), wire it through a git-ignored properties file or CI secrets, and enroll in Play App Signing.
2. **App icons are still the React Native defaults** on both platforms. The owner will supply the official logo; adaptive icons (Android) and the iOS `AppIcon` set must be generated from it.
3. Create the Play Console app with `com.madheshi`.
4. Check the current Play target-API requirement (`targetSdk 36` at the time of writing).
5. iOS: set a development team and provisioning for `com.madheshi`; confirm the bundle identifier is registered.
6. Build a release AAB (`cd android && ./gradlew bundleRelease`) once signing is configured and check it with `bundletool`/Play pre-launch checks.

## Not verified

- Android debug or release build: no Android SDK in the working environment.
- Any iOS build, simulator or device: not available.
- Real Google Play behaviour (see `docs/IN_APP_UPDATES.md`).

## Manual checks (on a machine with Android Studio / Xcode)

1. `npm install`, then `cd android && ./gradlew clean assembleDebug`. If an old `com.madheshiapp` build is installed on a test device, uninstall it first (it is a different app).
2. Install and open: launcher label is "Madheshi", the app starts, Settings shows version 1.0.0 where displayed.
3. `adb shell dumpsys package com.madheshi | grep -E "versionName|versionCode"` shows `1.0.0` and `1`.
4. Launch on Android 12+ and on Android 11 or older; check the launch background in light and dark mode.
5. iOS: `cd ios && pod install`, open the workspace, confirm the bundle identifier and version in Xcode, run on a simulator, check the home-screen name and the launch screen.
6. Save Image from a calculator result: it appears in the gallery under "Madheshi".
