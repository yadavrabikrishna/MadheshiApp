<!-- GENERATED FILE — DO NOT EDIT MANUALLY. Edit Notion and sync. -->
<!-- Source page ID: 4119628c857d81458e31cdcfd484d031 -->
<!-- Notion last edited: 2026-12-03T14:50:00.000Z -->
<!-- Synced at: 2026-12-03T18:41:45+00:00 -->

# V1. Madheshi App — Development Plan, Architecture Boundaries & Test Checklist

**Source:** [V1. Madheshi App — Development Plan, Architecture Boundaries & Test Checklist](https://app.notion.com/p/V1-Madheshi-App-Development-Plan-Architecture-Boundaries-Test-Checklist-4119628c857d81458e31cdcfd484d031)  
**Notion last edited:** 2026-12-03T14:50:00.000Z  
**Snapshot synced:** 2026-12-03T18:41:45+00:00

---

## Current implementation baseline — 2026-12-03

**Repository reference:** GitHub `yadavrabikrishna/MadheshiApp`, branch `develop`, commit `f347ae8f0664f2af6ac97f505eab0599f83328df` (merge of PR #127). This section records the integrated implementation. Read the repository's current `AGENTS.md`, `CONTRIBUTING.md`, `README.md`, `PROJECT_STATUS.md`, `docs/PROJECT_STRUCTURE.md` and `docs/AI_HANDOFF.md` before making code changes; verify their current contents because project status/handoff notes can become stale.

### Implemented architecture

| Layer | Current implementation |
| --- | --- |
| Framework | React Native CLI 0.88.1 + TypeScript |
| Runtime | React 19.3.0; Node engine requirement >= 22.13.0 |
| Package manager | npm; committed `package-lock.json` |
| Styling | React Native `StyleSheet`; no NativeWind/Tailwind |
| Navigation | React Navigation 7; four bottom tabs, root native stack and nested News native stack |
| Shared state | Redux Toolkit + React Redux |
| Remote data | RTK Query using `fetchBaseQuery` against the public WordPress REST API |
| Decimal arithmetic | `decimal.js` `^10.6.0` |
| Local database | SQLite via `react-native-nitro-sqlite` 10.3.0 + `react-native-nitro-modules` 0.37.2 |
| Tests | Jest + React Native Testing Library |
| Icons | `@react-native-vector-icons/ionicons` |

### Actual feature and data boundaries

- **News:** `src/features/news/` maps the public [Madheshi.com](http://madheshi.com/) WordPress REST API. The feed requests 10 posts per page and uses pagination metadata; article detail is fetched by post ID. Article HTML is parsed into display blocks without translating article text. The current app supports feed, detail, share, bookmarks and offline cache. Category metadata is mapped, but category filtering/browsing and News search are not implemented.

- **Offline news:** SQLite stores up to 50 feed posts and 30 opened article snapshots. Bookmarks are stored separately in `article_bookmarks` as self-contained snapshots and are not affected by cache eviction.

- **Interest:** pure engines in `src/features/interest/`; shared fixed-date arithmetic in `src/features/date/`; rate configuration in `src/features/interestRateConfig/`. Simple and Compound have separate persisted configurations. Rate modes: Percentage/Rupees; periods: Yearly/Half-yearly/Quarterly/Monthly/Weekly/Daily; Rupees denominator: Per 100/Per 1,000/Custom. Duration modes: neutral Date Range or Direct Duration. Simple Interest never capitalizes; Compound Interest capitalizes each completed selected period and uses simple interest for the remainder.

- **Age:** `src/features/age/` uses the same fixed 30-day/12-month algorithm as Interest; AD and BS are separate input modes; BS is approximate; no calendar conversion.

- **Land:** `src/features/land/` uses a single square-foot conversion registry, Decimal arithmetic, mixed-unit input, both Terai and Hill/Mountain outputs, and square feet/square metres/hectares/acres.

- **Basic Calculator:** `src/features/simpleCalculator/`; optional and disabled by default. Supports +, −, ×, ÷, `mod` and postfix `%`; no `eval()`, `Function()` or parentheses. If all calculators are disabled, Basic Calculator is automatically enabled.

- **Settings:** persisted theme/language, startup screen, calculator visibility, independent interest-rate configuration, header shortcut visibility, Saved News, About, Help & FAQ, Privacy Policy and Google Play in-app update entry.

- **Persistence:** Redux Toolkit is runtime state; SQLite is durable storage for preferences, calculators/rate settings, bookmarks and news cache. RTK Query owns remote request state. There is no AsyncStorage, app login, cloud sync, or separate application backend.

- **Identity:** display name Madheshi; Android applicationId/namespace and iOS bundle ID `com.madheshi`; app version `1.0.0`; initial Android versionCode and iOS build number `1`.

### Release preparation state

- Android launcher icon resources were added in commit [`2ab8f2d`](https://github.com/yadavrabikrishna/MadheshiApp/commit/2ab8f2d342619c7d0a9ec7f3a77bd978618747c2), now included in `develop`.

- iOS app icon artwork/configuration remains pending.

- Android Release currently uses `signingConfigs.debug` in `android/app/build.gradle`. A separate production upload key and Play App Signing configuration are required before uploading an AAB.

- Real Play Internal Testing and real in-app update verification remain outstanding.

### Current implementation gaps and verification boundary

- News category browsing/filtering and News search are not present in the current build.

- BS↔AD conversion, user accounts, cloud synchronization, subscriptions and push notifications are not implemented.

- The in-app update flow is integrated, but real Play-distributed Internal Testing is a separate verification requirement.

- A passing Jest suite does not prove a production-signed Android AAB, Play eligibility, iOS build, or real-device behavior. Record those checks only after they are actually performed.

---

- Product: Madheshi App

- Release: V1

- Status: Development baseline

- Purpose: Keep implementation focused, testable and aligned with existing project architecture.

## 1. Architecture Direction

**Approved mobile stack: React Native CLI + TypeScript. Expo-managed workflow and Flutter are not used for this project.**

- Use React Native CLI with directly managed native Android and iOS projects; keep the native `android/` and `ios/` projects under version control.

- Use React Native's built-in `StyleSheet` and reusable style/theme modules. Do not add NativeWind or Tailwind CSS.

- Use React Navigation for the four primary bottom tabs: Home, News, Calculator and Settings. News owns a nested native stack for News List, Saved Articles and Article Detail; its tab header is hidden so the nested stack draws one shared header while the bottom tab bar remains visible. About, Help and Calculator Settings are root-stack screens. Calculator shows enabled groups as top-level selector tabs (Interest, Age, Land and optional Basic); each group contains its own modes. If only one calculator is enabled, render it directly. Theme and language quick actions are configurable header shortcuts; language codes are `en` and `np`. Persist preferences in SQLite.

- Use a mutually compatible, explicitly pinned React Native, Node.js, Android Gradle Plugin, Gradle, Kotlin and Android SDK toolchain. Record the selected versions and validate compatibility before upgrades.

- Use npm as the mobile package manager. Commit the generated `package-lock.json` and use npm consistently for dependency installation and scripts; do not mix package managers or retain competing lockfiles.

- Target Android first. Keep iOS compatibility, but do not block V1 Android delivery on iOS-only work.

- Use TypeScript strict mode and feature-oriented source modules.

- Use the existing [Madheshi.com](http://madheshi.com/) WordPress REST API as the editorial source for public news; consume public read-only endpoints directly from the app.

- Do not create a Python/FastAPI backend, PostgreSQL database or separate CMS for V1. The existing WordPress REST API is sufficient for the approved news feature, and the calculators require no server-side computation.

- Use Redux Toolkit for shared in-memory application state and RTK Query for WordPress API requests, remote server state and request caching.

- Use Redux Toolkit and SQLite together with distinct responsibilities: Redux Toolkit is the reactive runtime state layer; SQLite is the durable local persistence layer. On startup, load saved preferences from SQLite and hydrate the Redux preferences state before rendering the app's themed/localized screens. When a preference changes, update Redux immediately for responsive UI, then persist the new value to SQLite. Handle persistence failures without leaving the UI permanently inconsistent; surface or log the failure and reconcile from storage as appropriate.

- Use SQLite through `react-native-nitro-sqlite` 10.3.0 with `react-native-nitro-modules` 0.37.2 as the approved V1 local database driver for structured offline data, including cached news, bookmarks and app preferences. Pin these versions. Nitro SQLite 10.3.0 is ESM-only, so configure Jest to transform this package. Rebuild the native app after installing or changing this native dependency. Redux Toolkit is not a persistence database. Do not add AsyncStorage by default; use SQLite for V1 persistence.

- Use `decimal.js` with the `^10.6.0` semver range as the approved decimal arithmetic library for financial and land-conversion calculations. This allows compatible minor and patch releases within major version 10. Commit `package-lock.json` so the resolved dependency version remains reproducible for installs. Do not require an exact version pin in `package.json`. Construct decimal values from validated input strings (not already-rounded JavaScript numbers), keep intermediate values unrounded, and explicitly apply the V1 rounding rules only at the required output boundary. Keep Decimal configuration isolated in a shared calculation utility (prefer a cloned Decimal constructor) rather than mutating global configuration.

Keep the application feature-oriented:

- News

- Interest calculator

- Age calculator

- Land calculator

- Shared app shell, settings, localization, storage and formatting

Do not create backend services for calculations. Calculations and land conversions run locally on the device.

## 2. System Boundaries

### News

- Remote source: [Madheshi.com](http://madheshi.com/) WordPress REST API.

- WordPress is the editorial source of truth.

- App consumes public read endpoints only.

- Do not embed WordPress administrator credentials in the app.

- Cache only the content needed for the agreed offline experience.

### Calculators

- Interest, age and land calculations run locally.

- No login required for basic calculator use.

- No API call is required to calculate or display a result.

- Do not upload personal calculator inputs/results by default.

### Local preferences and storage

- Use SQLite as the persistent local storage layer for V1 structured data.

- Persist language and theme preferences locally in SQLite.

- Store cached news and explicit bookmarks separately; bookmarks must not be removed by automatic cache cleanup.

- Keep Redux Toolkit as the application state layer, not as the persistent database.

- Do not add AsyncStorage by default. The selected SQLite driver is `react-native-nitro-sqlite` 10.3.0 with `react-native-nitro-modules` 0.37.2; retain this pinned baseline unless a verified compatibility issue requires a change.

- Provide safe cache handling and avoid deleting explicitly saved content during cache cleanup.

## 3. Original implementation order (historical plan)

The sequence below records the original build plan. It is not a list of remaining tasks: the V1 application already exists in `develop`. Use the current implementation baseline at the top of this page and inspect code/tests before treating any item as open.

1. Completed: the React Native CLI TypeScript application is established in this repository. The local workspace directory name is not the Android application ID, iOS bundle ID or public app name.

2. Scaffold the React Native CLI TypeScript app using npm; commit `package-lock.json`, then configure and verify the native Android project on an emulator/device.

3. Install and configure the pinned `react-native-nitro-sqlite` 10.3.0 and `react-native-nitro-modules` 0.37.2 dependencies; configure Jest's ESM transform for Nitro SQLite; verify local database creation, migrations/schema initialization and basic read/write behavior. Do not set up Python, FastAPI, PostgreSQL or a separate backend for V1.

4. Completed: app shell and four React Navigation bottom tabs for Home, News, Calculator and Settings; News has a nested stack, and Calculator groups enabled calculators with per-group mode selectors.

5. Implement and test pure calculation-domain functions independently of UI.

6. Implement Interest Calculator using neutral `YYYY/MM/DD` numeric date inputs, the fixed 30-day/12-month subtraction convention shared with Age, the approved interest/compounding rules, and final-only money rounding/formatting.

7. Implement Age Calculator using the approved fixed 30/12 borrowing algorithm for AD and BS input.

8. Implement Land Calculator using the verified square-foot conversion registry.

9. Integrate [Madheshi.com](http://madheshi.com/) WordPress news, article details, categories, search and offline states.

10. Complete English/Nepali UI localization and Light/Dark theme persistence.

11. Run Android device-size, offline, regression and release tests.

This is a suggested sequence, not a requirement to rewrite working modules. Reuse existing code when it satisfies this V1 contract.

## 4. Code Organization Principles

- Keep each feature in its own module.

- Keep formulas in pure calculation functions/services, not inside screen widgets.

- Keep land conversion constants in one registry.

- Keep date validation and subtraction logic in reusable functions.

- Keep WordPress API access in a dedicated service/repository.

- Keep UI state separate from domain calculation rules.

- Use Redux Toolkit for shared in-memory application state and RTK Query for WordPress API requests, remote server state and request caching. Do not add Zustand or TanStack Query by default.

- Use SQLite for persistent local data. Keep cached news, bookmarks and preferences in clearly separated tables or data domains; protect bookmarks from automatic cache eviction. Bookmarks store a self-contained article snapshot and original saved timestamp, independent of the evictable news cache. Automatic cache eviction must never delete bookmarks.

- Use Redux Toolkit for active theme/language state and SQLite for their persisted values. Hydrate Redux from SQLite before the main app UI renders; dispatch immediate Redux updates for user changes and persist those changes asynchronously.

- Use component-local React state for state that does not need to be shared.

- Use React Native `StyleSheet`; do not add NativeWind or Tailwind CSS.

- Keep WordPress API access and SQLite data access in dedicated service/repository modules. Keep calculation logic independent of storage and UI.

- Avoid duplicate formulas in multiple screens.

- Do not add a general plugin/abstraction layer without a concrete V1 need.

## 5. Minimum Test Matrix

### News

- Latest feed loads and paginates without duplicate posts.

- Category names are mapped from WordPress metadata. **Category selection/filtering is not implemented in the current build; do not mark this test as passed or describe the feature as shipped.**

- Article detail renders available content and metadata.

- Missing featured image has a fallback.

- **News search is not implemented in the current build;** this remains a future requirement, not a current V1 acceptance claim.

- Offline mode displays cached content with a clear cached/offline label.

- Network errors show a friendly retry state, not raw exception text.

- Sharing opens/copies the canonical article URL.

### Interest

- Simple and compound modes are distinct and correct.

- Percentage and Rupees rate-entry modes normalize correctly for Per 100, Per 1,000 and custom denominators.

- Simple and Compound calculators retain independent rate configurations and their own selected period.

- Simple Interest never capitalizes, regardless of elapsed duration.

- Compound Interest capitalizes at each completed selected rate period (yearly, half-yearly, quarterly, monthly, weekly or daily).

- Interest date inputs accept neutral `YYYY/MM/DD` values, auto-insert separators while typing eight digits on one numeric keyboard, and support one-digit Backspace deletion.

- Neutral date validation enforces four-digit year, month 01–12 and day 01–32 without Gregorian/BS calendar validation or conversion.

- Interest duration uses the same fixed 30-day/12-month borrowing algorithm as Age; simple-interest fractional months use `years × 12 + months + days / 30`.

- Compound Interest uses completed selected periods from the fixed duration and simple interest on the current balance for the remaining incomplete period.

- Money display uses locale-appropriate grouping, final round-half-up to at most two decimal places, and trims trailing zeros (`20.00` → `20`, `20.20` → `20.2`, `20.02` → `20.02`).

- Invalid and reversed date ranges are rejected.

### Age

- Same start and end date returns zero.

- Day borrowing always uses 30.

- Month borrowing always uses 12.

- Borrowing cascades correctly from days to months to years.

- Both AD and BS inputs use the same algorithm.

- BS result shows the approximate-accuracy notice.

- Invalid and reversed dates are rejected.

### Land

- Every supported unit converts to its base unit.

- Reverse conversion is correct within display tolerance.

- Terai and Hill/Mountain units remain clearly grouped for input; conversions are calculated through one square-foot base and results include both families.

- Metric conversions use the exact square-foot base factor.

- Zero, negative, decimal and large inputs are handled as specified.

- Conversion registry has source/verification notes.

### App-wide

- Bottom navigation displays exactly Home, News, Calculator and Settings in that order.

- Calculator navigation displays enabled groups (Interest, Age, Land and optional Basic) as top-level selector tabs; each group exposes its own calculator modes (Simple/Compound, AD/BS or Terai/Hill-Mountain). If only one calculator is enabled, it is rendered directly without a selector.

- The shared app header supports configurable theme and language icon actions; Settings can hide/show these and the News bookmarks shortcut. These actions never add bottom tabs.

- Tapping the theme icon immediately switches between Light and Dark across the app; tapping the language icon immediately switches between English and Nepali across the app.

- Theme and language selections persist in SQLite after app restart.

- English and Nepali UI language selection persists in SQLite.

- Light and Dark theme selection persists in SQLite.

- Cached news and explicit bookmarks persist correctly; cache cleanup never deletes bookmarks.

- Core calculators work in airplane mode.

- Only enabled calculators appear. Basic Calculator is optional and off by default; it is automatically enabled if the user disables every calculator.

- No crashes or layout overflow on supported small and large screens.

- Nepali text and digits render correctly according to the selected formatting policy.

## 6. V1 Release Gate

- [ ] V1 scope reviewed; no unapproved feature additions.

- [x] Framework baseline confirmed: React Native CLI + TypeScript; repository creation remains a setup step.

- [x] Styling baseline confirmed: React Native StyleSheet; no NativeWind or Tailwind CSS.

- [x] State/API baseline confirmed: Redux Toolkit + RTK Query.

- [x] V1 server boundary confirmed: no separate Python backend or PostgreSQL database; news uses the existing public WordPress REST API and calculations run locally.

- [x] Local persistence baseline confirmed: SQLite using `react-native-nitro-sqlite` 10.3.0 + `react-native-nitro-modules` 0.37.2; Redux Toolkit manages application state and RTK Query manages remote API data.

- [x] Core News, Interest, Age and Land features implemented in `develop`; Basic Calculator is an optional supporting feature.

- [x] Interest neutral-date fixed 30/12 duration, direct-duration mode, configured compounding periods, partial-period behavior and money formatting are implemented with automated tests.

- [x] Age AD/BS algorithm uses fixed 30-day and 12-month borrowing with automated tests.

- [x] BS age approximate notice is implemented and covered by UI tests.

- [x] Land conversion registry and test vectors are implemented; the registry records its sources and exact square-foot factors.

- [x] WordPress feed, pagination, article detail, mapping and network/offline states are implemented and covered by tests. Category filtering and search remain unimplemented.

- [x] Calculator engines run locally without network requests; manual airplane-mode verification remains a release check.

- [x] Language/theme preferences and calculator/rate settings persist through SQLite; startup hydration is implemented.

- [ ] Manual regression tests pass on target Android devices.

- [ ] Build, signing and release configuration verified.

- [ ] Known limitations are documented in release notes.

## 7. Change Control During V1

- Do not add a new calculator or major feature without an explicit V1 scope decision.

- Fix defects and usability problems within the approved scope.

- If a requirement is unclear, record the exact blocking decision and resolve only that issue; do not expand the product specification.

- Keep calculation rules and conversion factors versioned in code or test fixtures where reproducibility requires it.

- Update these V1 documents only when a real product decision changes or an implementation detail needs to be made authoritative.

- Prefer implementation, tests and working builds over creating additional planning documents.
