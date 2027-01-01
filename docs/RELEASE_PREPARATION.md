# Release preparation (Issue #126)

App identity, branding and Android release build configuration for the first Madheshi V1 release. The identity changes were merged in PR #127; the Android launcher icons were added in commit `2ab8f2d` of the same PR; the Android round icons were replaced in commit `f3b8f73` (merged with PR #130). Release signing and R8 optimization are on branch `chore/release-v1.0.0-android`. Last reviewed against `develop` @ `5f1c722` on 2026-12-04.

The Android V1 release build is complete: it is signed with the upload key, optimized with R8, and every implemented feature was tested on a physical phone (see "Verification").

**v1.0.1 release (2026-12-10):** the version is `1.0.1`, Android `versionCode` is `2` and the iOS build number is `2` in `package.json`, `package-lock.json`, `android/app/build.gradle`, `ios/MadheshiApp.xcodeproj/project.pbxproj` and `__tests__/ReleaseIdentity.test.ts`. The release preparation was merged to `main` through PR #144 and tagged `v1.0.1` at commit `3946ee06a7b2bf9244993ffcdb9fe6baf7ddb2eb`. The AAB has been submitted to Google Play closed testing; public production availability and production access were pending at that date. The exact source commit of the submitted AAB is not recorded. v1.0.0 (`versionCode` 1) was previously released from `main` and tagged `v1.0.0`.

**V1.0.2 release (recorded 2026-12-27):** the version is `1.0.2`, Android `versionCode` is `3` and the iOS build number is `3`, synchronized across `package.json`, `package-lock.json`, `android/app/build.gradle`, `ios/MadheshiApp.xcodeproj/project.pbxproj`, and `__tests__/ReleaseIdentity.test.ts`. The Android App Bundle has been built and submitted to Google Play for public production release; approval and public availability are not recorded. The AAB's source commit and independent artifact verification are not recorded. Scope and test evidence are in `docs/releases/`. The GitHub release carries the source tag and release notes only, never an AAB or APK.

**V1.0.3 development (recorded 2026-12-27):** V1.0.2 is tagged `v1.0.2` and released on GitHub. The next version is prepared as `1.0.3`, Android `versionCode 4` and iOS build number `4`, synchronized across the files listed above. Its scope is not yet defined; no AAB, tag or Play submission exists for it.

For a later release, agree the target version first, then update all identity files and `__tests__/ReleaseIdentity.test.ts` together. Android `versionCode` must increase for every Play upload.

## Identity

| Item                                | Value                              | Where                                                                                                  |
| ----------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Display / launcher name             | `Madheshi`                         | Android `strings.xml` (`app_name`), iOS `Info.plist` (`CFBundleDisplayName`), `app.json`               |
| Android applicationId and namespace | `com.madheshi`                     | `android/app/build.gradle`; Kotlin package `com.madheshi` in `android/app/src/main/java/com/madheshi/` |
| iOS bundle identifier               | `com.madheshi` (Debug and Release) | `ios/MadheshiApp.xcodeproj/project.pbxproj`                                                            |
| App version                         | `1.0.3`                            | `package.json`, Android `versionName`, iOS `MARKETING_VERSION`                                         |
| Android `versionCode`               | `4`                                | `android/app/build.gradle` (raise for every Play upload)                                               |
| iOS build number                    | `4`                                | `CURRENT_PROJECT_VERSION` (raise for every App Store upload)                                           |
| React Native component name         | `Madheshi`                         | `app.json` `name`, `MainActivity.getMainComponentName()`, iOS `SceneDelegate` `withModuleName`         |
| npm package name                    | `madheshi`                         | `package.json` (lowercase, valid)                                                                      |

`__tests__/ReleaseIdentity.test.ts` checks these files agree. It reads the project files only; it does not build either platform.

## Kept on purpose

- iOS Xcode project, target, scheme, folder and `Podfile` target remain `MadheshiApp`. They are internal names; renaming them without macOS/Xcode to verify risks breaking the project. The visible name and bundle identifier are the final ones.
- The repository name `MadheshiApp` and generated `docs/notion/` snapshots are unchanged.
- Gallery album for Save Image changed from `MadheshiApp` to `Madheshi` (user-visible folder name).
- `android.builtInKotlin=false` and `android.newDsl=false` in `android/gradle.properties` stay. They are also in the React Native 0.89 template; the React Native Gradle plugin and native libraries (for example `react-native-nitro-modules`, which calls `libraryVariants`) still use the legacy variant API and the separate Kotlin plugin. Removing them breaks the build. The deprecation warnings refer to AGP 10; removing the flags belongs to a later React Native upgrade task, not to release preparation.

## Launch screens

- iOS: `LaunchScreen.storyboard` shows "Madheshi"; "Powered by React Native" was removed.
- Android: `AppTheme` uses `@drawable/launch_background` (colour `launch_background`, matching the app's light/dark background; `values-night` for system dark mode). Android 12+ draws the launcher icon on that colour (`values-v31`). No new dependency was added. The system theme is used, so a user who chose a different theme inside the app may see the other colour for a moment at launch.

## App icons

| Platform                                 | State on `develop`                                                                                                                                                                                                                                                 |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Android launcher (`ic_launcher`)         | **Committed.** Madheshi logo at every density (`mipmap-ldpi` to `xxxhdpi`), plus an adaptive icon for Android 8+ (`mipmap-anydpi-v26/ic_launcher.xml` with background, foreground and monochrome layers; the monochrome layer is for themed icons on Android 13+). |
| Android round icon (`ic_launcher_round`) | **Committed** (`f3b8f73`). Madheshi logo at every density (`mipmap-ldpi` to `xxxhdpi`), plus `mipmap-anydpi-v26/ic_launcher_round.xml` using the same adaptive background, foreground and monochrome layers. Matches `android:roundIcon` in `AndroidManifest.xml`. |

## Android release build configuration (branch `chore/release-v1.0.0-android`)

### Toolchain

| Item                   | Version | Source                                                                                         |
| ---------------------- | ------- | ---------------------------------------------------------------------------------------------- |
| Gradle wrapper         | 9.4.1   | `android/gradle/wrapper/gradle-wrapper.properties`                                             |
| Android Gradle Plugin  | 9.2.1   | Not pinned in the app; supplied by `@react-native/gradle-plugin` 0.89.1 (`libs.versions.toml`) |
| compileSdk / targetSdk | 37 / 37 | `android/build.gradle`; matches the React Native 0.89.1 template                               |
| minSdk                 | 24      | `android/build.gradle`                                                                         |
| Build Tools            | 37.0.0  | `android/build.gradle`                                                                         |
| Kotlin                 | 2.3.21  | `android/build.gradle`                                                                         |
| NDK                    | 28.2.13676358 | `android/build.gradle`                                                                   |

The Gradle wrapper version and the AGP version are different things; do not confuse them.

### Release signing

- Upload key: created outside the repository and never committed. Back it up with its passwords in two places; losing it requires a Play upload-key reset.
- `android/keystore.properties` (git-ignored) holds `storeFile`, `storePassword`, `keyAlias`, `keyPassword`. `storeFile` may be an absolute path outside the repository. Never commit this file or put its real values in documentation.
- Debug builds never need `keystore.properties`; they keep using `debug.keystore`.
- `validateReleaseSigning` runs before `preReleaseBuild`, so every release task (`assembleRelease`, `packageRelease`, `bundleRelease`, `installRelease`, and anything else in the release variant) fails before compilation if the file is missing, a property is empty, or the keystore file does not exist at build time. The task captures only plain values, so it is configuration-cache compatible (`org.gradle.configuration-cache=true`).
- Local testing only: `-PdebugSignedRelease=true` signs the release build with the debug key so it can be installed on a device. Google Play rejects such builds; never upload one.
- Play App Signing (Google-managed app signing key) is used for the Play Console app.

### Code and resource optimization

- R8 enabled with the legacy DSL (`minifyEnabled` + `shrinkResources`), as Google recommends for AGP below 9.3. On AGP 9.0+ optimized resource shrinking is automatic; R8 full mode is the default (no `android.enableR8.fullMode=false` in `gradle.properties`).
- `proguard-rules.pro` is intentionally empty. Libraries ship their own consumer rules, and no keep rule was needed: the R8 release build works on a device. Add a narrow keep rule only for a specific, observed crash (record it here).
- `ndk { debugSymbolLevel "SYMBOL_TABLE" }`: native symbol tables for readable native crash traces in Play Console; does not affect the installed app size.
- `androidResources { localeFilters += ["en", "ne"] }`: keeps only English and Nepali translations of Android resources contributed by dependencies. Android's code for Nepali is `ne` (the app's internal JS code `np` is unchanged). The app has no locale-specific resource folders (`values`, `values-night`, `values-v31` and the `mipmap-*` folders are not locale qualifiers), and all UI strings are in `src/i18n`, so the app's own text is unaffected.
- Play App Bundle splits (ABI, density, language) are left at their defaults (enabled).

### APK size

The universal release APK contains native libraries for all four ABIs (`armeabi-v7a`, `arm64-v8a`, `x86`, `x86_64`), stored uncompressed. Most of the size is native code (React Native, Hermes, Nitro, SQLite), which R8 does not shrink. This is not the user download size: Play generates per-device APKs from the AAB with one ABI and one density. Play Console > App bundle explorer shows the real download size.

## Building the Play upload

Google Play accepts only the App Bundle:

```bash
cd android
./gradlew :app:bundleRelease
# output: android/app/build/outputs/bundle/release/app-release.aab
keytool -printcert -jarfile app/build/outputs/bundle/release/app-release.aab   # owner must be the upload key, not CN=Android Debug
```

Raise `versionCode` (and `versionName` as appropriate, keeping `package.json` and `__tests__/ReleaseIdentity.test.ts` in sync) for every new upload.

## Verification

The results below are from React Native 0.88.1. No Android build has been run since the 0.89.1 upgrade.

Owner's Windows machine, branch `chore/release-v1.0.0-android`, 2026-12-04:

- `./gradlew :app:assembleDebug`: built.
- `./gradlew :app:packageRelease` without `android/keystore.properties`: failed at `:app:validateReleaseSigning` with "Missing android/keystore.properties. Release signing cannot continue." before any compilation or packaging (3 tasks executed). The fail-fast check works.
- `./gradlew :app:installRelease -PdebugSignedRelease=true`: the full release build completed (JS bundle, native builds for 4 ABIs, R8, packaging, debug-key signing; the debug-key warning was printed).
- `./gradlew :app:assembleRelease` with the upload key: built the signed, R8-optimized release APK.
- The signed release APK was installed on a physical Android phone and every implemented feature was tested and works.

### Known build warnings (not errors; no action for V1)

- AGP: `android.builtInKotlin=false` / `android.newDsl=false` deprecated; `applicationVariants`, `testVariants`, `unitTestVariants`, `libraryVariants` obsolete (removed in AGP 10). See "Kept on purpose".
- `react-native-nitro-sqlite` 10.3.0 C++: `'initialize' is deprecated: Use registerNatives() instead.` Library code; the version is pinned by owner decision.
- CMake (`sp-react-native-in-app-updates` codegen): object file directory path close to the Windows 250-character limit. The build succeeds. If a future build fails with a missing object file, build from a shorter path (for example `subst M: <project folder>` and build from `M:\android`).

## Release checks (repeat for every release build)

1. `npm install`, then `cd android && ./gradlew clean assembleDebug`. If an old `com.madheshiapp` build is installed on a test device, uninstall it first (it is a different app).
2. Release signing fail-fast: without `android/keystore.properties`, `./gradlew :app:packageRelease` and `./gradlew :app:bundleRelease` fail at `validateReleaseSigning` before compilation.
3. Build the signed release (`./gradlew :app:assembleRelease` for a device APK, `./gradlew :app:bundleRelease` for Play) and install it on a physical phone.
4. Launcher label is "Madheshi" and the Madheshi icon is shown; the app starts.
5. `adb shell dumpsys package com.madheshi | grep -E "versionName|versionCode"` shows the expected version.
6. Test News list and article, bookmarks, every calculator, Copy, Share, Save Image (appears in the gallery under "Madheshi"), calculation history, Share App, the Home carousels, Settings, language and theme switching. On a crash, capture `adb logcat *:E` and add only the narrow keep rule needed.
7. iOS: `cd ios && pod install`, open the workspace, confirm the bundle identifier and version in Xcode, run on a simulator, check the home-screen name and the launch screen.
8. Upgrade check: install the previous release (V1.0.2), add settings, saved news and history, then update to the new build and confirm they are kept.
9. App Links: follow the deployment and verification checklist in [APP_LINKS.md](APP_LINKS.md#production-deployment-checklist). It has not been run yet.
10. Record results in `docs/releases/V<version>-RELEASE-NOTES.md` and `V<version>-TEST-REPORT.md` and update `CHANGELOG.md` through a PR into `develop`.
11. Merge `develop` into `main` through a PR, create the annotated tag `v<version>` on `main`, and publish the GitHub release with the source tag and notes only (no AAB or APK). Then bring `develop` up to date with `main`.
