# Google Play In-App Updates (Issue #119)

Settings → **App** shows the app version and **Check for Updates**. The app also checks quietly at startup and when it returns to the foreground. All update decisions come from the Google Play In-App Updates API; the app never claims an update unless Play reports one, and it never contains a Play Store URL or listing details.

> **Validation status.** Everything below marked "automated" was run locally with a _fake_ Google Play. The signed Android release has since been built and tested on a physical phone (2026-12-04), but **no real Play update has been tested**: that needs a build installed from Google Play. Section 7 lists the steps.

## 1. Library choice

Selected: **`sp-react-native-in-app-updates` 2.0.0**, pinned exactly in `package.json`.

Chosen by reading the library's actual native implementation, not its README:

- Android code is a **TurboModule** (`SpInAppUpdates`) built on Google Play Core `com.google.android.play:app-update:2.1.0`, so it is compatible with the New Architecture that React Native 0.89.1 uses (not yet rebuilt or device-tested on 0.89.1).
- It exposes what the issue needs: update availability, allowed types (`isFlexibleUpdateAllowed`, `isImmediateUpdateAllowed`), update priority, total bytes, download status events, a start call for FLEXIBLE or IMMEDIATE, and a complete-update call.
- No extra manifest permissions are needed (Play Core uses the app's existing `INTERNET` access through Play).

Library limitations found in its source, and how the app handles them:

| Limitation                                                                                              | Handling                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Its JS wrapper compares `versionCode` to `versionName` with semver and needs `react-native-device-info` | The app does **not** use the wrapper. `src/features/appUpdate/playUpdates.ts` lazy-loads only the native spec (`lib/commonjs/NativeSpInAppUpdates`) and talks to it directly.                                                                                                                                                                                                                                                                         |
| `getUpdateInfo` has no `installStatus` field                                                            | The app persists `startedVersionCode` and re-attaches (see 4).                                                                                                                                                                                                                                                                                                                                                                                        |
| No way to resume an interrupted IMMEDIATE update                                                        | The app reports Play's `DEVELOPER_TRIGGERED` state as "Google Play is already installing an update" and does not start another flow. **Known gap:** Play's guidance is that the app should resume an interrupted immediate update itself, and this library offers no call for that, so an interrupted immediate update is not resumed by the app. Needs verification on a device (step 9); a custom native call would be the follow-up if it matters. |
| Play reports only `versionCode`, not a version name                                                     | The UI says "build N" (Devanagari digits in Nepali).                                                                                                                                                                                                                                                                                                                                                                                                  |

Alternatives not chosen: the library's JS wrapper (above), and writing a custom native module (more native code to maintain for no extra capability).

## 2. Behaviour

Code: `src/features/appUpdate/` (types, adapter, pure model, Redux slice), `src/screens/AppUpdate/` (host dialogs), `src/screens/Settings/AppSection.tsx`.

- **Update type.** FLEXIBLE for normal updates. IMMEDIATE only when Play reports priority ≥ 4 **and** immediate is allowed, or when immediate is the only allowed type. A type Play does not allow is never started. If neither is allowed the user sees "an update exists but Play cannot install it right now".
- **Prompt.** Bilingual dialog with the build number, an explanation, **Update Now** and **Later**. Nothing starts before Update Now.
- **Flexible download.** Progress banner (percent when Play gives total bytes). At `DOWNLOADED` the app asks **Restart now / Later** and only then calls Play's complete-update. If the user chooses Later, Settings shows "Restart to finish updating".
- **Cancel / failure.** A declined consent dialog, a `CANCELED` or `FAILED` status, or an exception each end in a clear message; the "started" marker is cleared.
- **Suppression.** "Later" hides the same build's prompt for 3 days. A newer build, a critical update, or a manual check always prompts. Automatic checks run at most once per 24 h; a failed check does not use up the day.
- **Persisted state.** SQLite `preferences` key `appUpdateState` (`lastCheckedAt`, `dismissed`, `startedVersionCode`) via `PreferencesRepository.loadUpdateState/saveUpdateState`. No schema migration. Storage failures never block updating.
- **Unavailable states** (all with localized text): not installed from Google Play (Play error −10: debug, sideloaded or unpublished build), Play Store missing (−9) or API unavailable (−3), no native module (iOS, Jest), offline/other errors, Play returning an unknown state (nothing is claimed).

### Deliberate deviation

Play's flexible flow normally lets the app call complete-update immediately. This app asks for confirmation first, because completing restarts the app and could discard what the user is doing.

## 3. Android configuration reviewed (no native files changed)

Values read from the repository:

- `applicationId` / namespace: `com.madheshi` (finalized in Issue #126; it cannot change after the first Play upload)
- `versionCode 4`, `versionName "1.0.3"` (hard-coded in `android/app/build.gradle`; `package.json` `version` is also `1.0.3`; see `docs/RELEASE_PREPARATION.md`)
- `minSdk 24`, `targetSdk 37`, `compileSdk 37` (`android/build.gradle`). Re-check the current Play target-API requirement in Play Console before each release. The in-app update feature itself needed no SDK change; `targetSdk` was raised by the React Native 0.89.1 upgrade.
- Manifest permissions: `INTERNET`, `WRITE_EXTERNAL_STORAGE` (limited to old Android). Nothing was added for updates.
- The new dependency is autolinked; a native rebuild is required (`npm install`, then rebuild the Android app).

**Owner decisions before Play distribution:**

1. ~~Release signed with the debug keystore~~ — resolved: release builds use the upload key (`docs/RELEASE_PREPARATION.md`); Play App Signing is used.
2. ~~`applicationId` must be final~~ — finalized as `com.madheshi` in Issue #126.
3. `versionCode` must be raised for every upload (1 for v1.0.0, 2 for v1.0.1, 3 for v1.0.2, 4 for v1.0.3); keep the version name in step with `package.json`.

## 4. Interrupted and background updates

- When a flexible download is started, the build number is stored. If the app is killed or backgrounded and reopened, the next check bypasses the 24 h throttle; if Play still offers the same build the app re-attaches by calling the flexible start again **without a new prompt**, so the status listener and the restart prompt come back. **Assumption to verify:** that Play re-attaches (rather than shows a new consent dialog) when the update is already downloading or downloaded.
- If Play then reports the app is up to date, the stored marker is cleared.
- A started update for an older build never suppresses the prompt for a newer build.

## 5. Automated validation (local, fake Play)

- `src/features/appUpdate/__tests__/updateModel.test.ts`, `playUpdates.test.ts` (adapter and error mapping), `appUpdateSlice.test.ts` (state machine with real SQLite persistence): availability states, allowed types, never forcing a type, download → restart → complete, cancel/failure paths, suppression, throttle, relaunch recovery, storage failure.
- `__tests__/AppUpdateUi.test.tsx`: Settings section/row/status messages, prompt actions, progress, restart dialog, critical text, English and Nepali.
- Run: `npx tsc --noEmit`, `npm run lint`, `npx prettier --check …`, `npx jest --runInBand --forceExit`.

## 6. What automated tests cannot show

Real Play behaviour: eligibility, consent dialog, real progress events, re-attach, immediate flow, restart, priority handling, and the Android build/codegen of the new native dependency.

## 7. Manual Internal Testing steps (NOT yet performed)

1. In Play Console create the app with the final `applicationId`, enable Play App Signing, and produce a **release-signed** App Bundle (not the debug key).
2. Build version **A** (for example `versionCode 2`) and upload it to the **Internal testing** track. Add your Google account to the internal testers list and accept the opt-in link.
3. On a real device (or an emulator with Play Store) signed in with that tester account, install A **from Google Play** (internal-testing link). Sideloaded or Android Studio installs are _not eligible_ and are expected to show "not available for this installation".
4. Build version **B** with a **higher `versionCode`** (for example 3), same applicationId and signing, and upload it to Internal testing. Roll it out and wait until Play shows the update (can take minutes to hours; open the Play Store page for the app to refresh).
5. Open A. Expect the prompt "Update available … build 3". Also test **Settings → App → Check for Updates**.
6. **Flexible:** Update Now → accept Play's dialog → progress → "Restart now". Confirm the app restarts into B. Repeat and choose Later on both dialogs; confirm the Settings row "Restart to finish updating" works.
7. **Cancel:** decline Play's consent dialog; confirm the cancelled message and that the prompt is not repeated for 3 days.
8. **Background/kill:** start the download, background the app (and separately swipe it away), reopen; confirm the download continues or completes and the restart prompt appears without a new prompt.
9. **Immediate:** upload another build with a higher `versionCode` and set its in-app update priority to 4 or 5 (Play Developer API, `inAppUpdatePriority`, or Play Console's release tooling). Confirm the important-update text and Play's full-screen flow; kill the app mid-update and reopen to see whether Play resumes it.
10. **Offline:** enable airplane mode and check; expect the "could not check" message.
11. **Not eligible:** install a debug or sideloaded build and check; expect the "installed from Google Play only" message.
12. Repeat once with the language set to नेपाली.

Record results in `PROJECT_STATUS.md`; do not mark the feature verified until steps 5–9 pass on a Play-distributed build.
