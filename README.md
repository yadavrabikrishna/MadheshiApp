# Madheshi App

Madheshi App is a mobile application project focused on delivering useful information and practical tools for the Madheshi community.

The application is being developed using React Native CLI and TypeScript. V1 uses the existing Madheshi.com WordPress REST API for news, SQLite for local persistence, and on-device calculations; it does not include a separate application backend.

## Project Status

**V1.0.2 (Android)** — version `1.0.2`, `versionCode 3` — has been built and submitted to Google Play for public production release. Google Play approval and public availability are not recorded here. It adds calculation history, Share App, Home announcements, a Featured News carousel and Android edge-to-edge layout fixes; see [the release notes](docs/releases/V1.0.2-RELEASE-NOTES.md). The iOS build number is `3`; there is no iOS release.

The next development version is **V1.0.3** (version `1.0.3`, Android `versionCode 4`, iOS build number `4`). Its scope is not yet defined and it is not a release.

V1.0.2 is the latest release, tagged `v1.0.2`; earlier releases are tagged `v1.0.1` and `v1.0.0`. The `develop` branch is the integration branch for ongoing work. The `main` branch holds reviewed release snapshots; each release is identified by an annotated Git tag. See `CHANGELOG.md`, `PROJECT_STATUS.md` and `docs/RELEASE_PREPARATION.md`.

## Technology Stack

### Mobile application

| Technology | Purpose |
|---|---|
| React Native CLI (0.89.1) | Mobile application framework |
| TypeScript | Application programming language |
| React Native StyleSheet | Component styling |
| React Navigation (bottom tabs, native stack) | Navigation |
| Redux Toolkit | State management |
| RTK Query | API communication and caching |
| Ionicons (`@react-native-vector-icons/ionicons`) | Icons |
| `decimal.js` | Exact decimal arithmetic for calculators |
| npm | Package management |

### V1 server boundary

V1 does not use a separate Python/FastAPI backend or PostgreSQL database. The app reads public editorial content from the existing Madheshi.com WordPress REST API. Calculator operations run locally on the device. SQLite is used for structured local persistence.

### Local database

SQLite stores user preferences, saved news (bookmarks) and the offline news cache through the approved driver, pinned to exact versions:

- `react-native-nitro-sqlite` 10.5.1
- `react-native-nitro-modules` 0.37.2

See `AGENTS.md` for the storage rules and `docs/PROJECT_STRUCTURE.md` for the folder layout.

### Languages

The app supports English (`en`) and Nepali (`np`, shown as "नेपाली"). The internal `np` code maps to the standard `ne-NP` locale for locale-aware formatting.

## V1 Scope

V1 includes:

- News
- Simple interest calculator
- Compound interest calculator
- Age calculator
- Land calculator

Refer to the current feature and architecture documentation for the approved specifications and implementation status.

### Android App Links

Website article links can open in the app. This is implemented but not yet verified on a device or deployed; see [docs/APP_LINKS.md](docs/APP_LINKS.md).

### News categories and search

The News screen can be narrowed by category and search text, online or against the news saved on the device. See `docs/PROJECT_STRUCTURE.md`. Not yet verified on a device.

### Tools screen

The Tools tab (formerly Calculator) lists 21 tools in six categories, with a search in English and Nepali and a saved choice of Grid (default) or List view. Age, Simple Interest, Compound Interest, Land Unit Converter and Simple Calculator open the existing calculators; the rest are Coming Soon.

## Project Requirements

Before starting, install and configure:

- Node.js
- npm
- Git
- Android Studio
- Android SDK
- Android emulator or a physical Android device
- JDK compatible with the installed React Native version

Use the versions and configuration documented for the current development environment.

## Local Development Setup

### 1. Clone the repository

```powershell
git clone <REPOSITORY_URL>
cd MadheshiApp
```

### 2. Read project documentation

Read these files before making changes:

1. `AGENTS.md`
2. `CONTRIBUTING.md`
3. `README.md`

Also read relevant feature and architecture documentation.

### 3. Install dependencies

```powershell
npm install
```

### 4. Start the Android emulator

Example using the configured local Android SDK:

```powershell
& "D:\Dev\SDK\Android\emulator\emulator.exe" -avd Pixel_10a
```

The SDK path and AVD name above are examples from the original development machine. Other developers must use their own Android SDK and emulator paths.

### 5. Run the application

#### Step 1: Start Metro

First, you will need to run **Metro**, the JavaScript build tool for React Native.

To start the Metro dev server, run the following command from the root of your React Native project:

```sh
# Using npm
npm start

# Using npx
npx react-native start --reset-cache
```
#### Step 2: Build and run your app

With Metro running, open a new terminal window/pane from the root of your React Native project, and use one of the following commands to build and run your Android or iOS app:

##### Android

```sh
# Using npm
npm run android

# Using npx
npx react-native run-android --no-packager

npm run android -- --no-packager --active-arch-only

```

##### iOS

For iOS, remember to install CocoaPods dependencies (this only needs to be run on first clone or after updating native deps).

The first time you create a new project, run the Ruby bundler to install CocoaPods itself:

```sh
bundle install
```

Then, and every time you update your native dependencies, run:

```sh
bundle exec pod install
```

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.


For other available commands, inspect `package.json`.

## Git Branch Strategy

The repository uses two permanent branches:

- `main`: stable releases only.
- `develop`: development integration branch.

Temporary task branches must be created from `develop`.

Approved branch prefixes:

- `chore/` — setup, tooling and maintenance.
- `feature/` — new functionality.
- `fix/` — bug fixes.

Example:

```powershell
git switch develop
git switch -c feature/news-screen
```

Contributors must not merge their work into `develop` or `main`. Completed changes are submitted for owner review. The project owner performs the merge manually.

Read `CONTRIBUTING.md` for the complete workflow.

## AI Coding Agent Instructions

AI coding agents must read `AGENTS.md` before doing any work.

They must follow the approved architecture, inspect existing code before changing it, create task-specific branches from `develop`, test their changes, and leave completed work for owner review.

AI agents must never merge their work into `develop` or `main`.

## Project Documentation

Project architecture, feature specifications, implementation decisions, and development checklists should be maintained in the project's documentation.

Keep documentation consistent with the actual implementation. Do not mark proposed or unverified decisions as finalized.

## Contribution

Contributions are welcome through the repository's review process.

Read `CONTRIBUTING.md` before creating branches or submitting changes.

## License

The project's license will be specified by the project owner.