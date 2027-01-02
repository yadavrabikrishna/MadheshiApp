# Changelog

All notable changes to the Madheshi app. Each release has detailed notes and a test report in `docs/releases/`.

## v1.0.3 — In development

Version identity prepared: version name `1.0.3`, Android `versionCode 4`, and iOS build number `4`. The full release scope is not defined; entries are added as work is prepared and merged. Release notes and a test report will be written when there is a scope to record.

- **Android App Links:** article links on madheshi.com open in Article Detail, other addresses go to a browser, and saved copies are used offline ([details](docs/APP_LINKS.md)). On branch `feat/android-app-links`; not compiled, device tested or deployed.
- **News categories and search (Issue #166):** category chips and a search box on the News screen, combined on the WordPress server; offline they filter the news already saved on the device. Adds database migration 5 (category list). Not device tested.
- **Tools screen (Issue #168):** the Calculator tab is now Tools, a searchable catalogue of 21 tools in six categories. The existing calculators open from it; the other tools are shown as Coming Soon. It has a Grid view (default) and a List view (Issue #169), chosen with two icons, and remembers the choice. The Grid view is not device tested.
- **Framework:** React Native 0.88.1 to 0.89.1, Community CLI 21.1.2, Kotlin 2.3.21, NDK 28.2.13676358, `targetSdk` 37. No Android build or device verification yet.
- **Database driver:** `react-native-nitro-sqlite` 10.3.0 to 10.5.1 (`react-native-nitro-modules` stays 0.37.2). No schema or migration change. Keeping existing data across an in-place update is not yet verified on a device.

## v1.0.2 — Submitted to Google Play (Android)

Released on GitHub as tag [`v1.0.2`](https://github.com/yadavrabikrishna/MadheshiApp/releases/tag/v1.0.2) on 2026-12-27.

Version name `1.0.2`, Android `versionCode 3`, and iOS build number `3` (no iOS release). The Android App Bundle has been built and submitted to Google Play for public production release; approval and public availability are not recorded here.

- **Calculator history filename case collision:** renamed the Basic, Interest and Land history helper modules to `*HistoryUtils.ts`. They differed from their `.tsx` components only by letter case, which broke the TypeScript check and Jest on case-insensitive filesystems (Windows, default macOS). No behaviour, storage or UI change.
- **Android edge-to-edge layout (Issue #158):** Calculator, Calculator Settings, Settings and the News screens respect the left and right safe areas; Calculator Settings keeps the focused field and Save above the keyboard; the update download bar sits above the tab bar. PR #159 records owner device checks of layout, keyboard and the update bar; devices and Android versions are not recorded.
- **Home Featured News carousel (Issue #156):** Home's Featured News is now a looping carousel of the newest four articles of the existing WordPress feed (same RTK Query data and offline cache; no new request), showing 1 card on phones, 2 on tablets (window width from 600) and 3 on wide screens (from 900). It swipes by hand and advances one card every 5 seconds, pausing while dragging, in the background and with reduce-motion on. Tapping a card opens that article. Loading, error, empty and saved-copy states are unchanged; with 4 or fewer articles that all fit in view the row is static. Latest News now starts after the four featured articles, so none is shown twice.
- **Home announcement carousel (Issue #154):** under the greeting, a "Coming to Madheshi" carousel of seven roadmap items (BS ↔ AD Date Converter, Unit Converter, Traditional Nepali Measurements, EMI Calculator, Loan Manager, Share Manager, Group Saving) as text-and-icon cards marked Planned. It swipes by hand and advances by itself in an endless loop, pausing while dragging, in the background and with reduce-motion on. Bundled local data (works offline) behind a provider interface so a future Firebase/WordPress source can supply the same model. English and Nepali. The announced tools are not implemented and the cards are not tappable.
- **Basic Calculator history (Issue #150):** the Basic Calculator keeps its own collapsible, scrollable history at the top of its screen (newest first). Each finished calculation (`=`) is saved in SQLite using the shared history infrastructure; entries read oldest to newest (newest at the bottom), without dates or pinning; tapping an entry restores its expression and result, entries can be deleted, and a small Clear All button in the History header asks first. Only the history list scrolls, not the calculator screen. It is separate from the four other histories; Age calculators are unchanged.
- **Share App (Issue #152):** Settings > About & Support > Share App shares an invitation with the Google Play listing link through the device's share sheet. English and Nepali.
- **Calculation history (Issue #148):** Simple Interest, Compound Interest, Terai Land and Hill Land each keep their own history on their own screen. Successful calculations are saved automatically in SQLite; a repeat of the same inputs refreshes its entry. Entries can be expanded (with Copy, Share and Save Image), pinned, deleted, or cleared with Clear All (pinned entries are kept). Age calculators are unchanged. Local only; account sync is not implemented.

- Release notes: [docs/releases/V1.0.2-RELEASE-NOTES.md](docs/releases/V1.0.2-RELEASE-NOTES.md)
- Test report: [docs/releases/V1.0.2-TEST-REPORT.md](docs/releases/V1.0.2-TEST-REPORT.md)

## v1.0.1 — Closed testing (Android)

Version preparation: version name `1.0.1`, Android `versionCode 2`, and iOS build number 2.

- **Compound Interest (PR #138):** Added an independent Compounding Period setting: Same as rate period, Yearly, Half-yearly, Quarterly, Monthly, Weekly or Daily. Available in Percentage and Rupees rate modes. Simple Interest is unchanged; the default Same as rate period preserves the previous behaviour.
- **News attribution (PR #143):** Displays the original source name and source link when valid, alongside date and author on Article Detail and the News list. On Home, the author appears above the title and the date/source row below the image. Metadata is retained in cached and saved articles.
- **Contact Us (PR #142):** Added Settings > About & Support > Contact Us with the publisher contact email `madheshi.p2@gmail.com`, opening the device email app.
- **Google Play News and Magazines policy remediation:** Publisher contact details are available through the website contact page and the in-app Contact Us entry; the Play declaration contact URL is configured separately in Play Console.
- **Distribution status:** V1.0.1 AAB generated and submitted to closed testing. More than 15 tester email addresses were submitted and all testers have installed the app, according to the release owner. The 14-day testing period and production-access process are still in progress. This is not a public production release.

- Release notes: [docs/releases/V1.0.1-RELEASE-NOTES.md](docs/releases/V1.0.1-RELEASE-NOTES.md)
- Test report: [docs/releases/V1.0.1-TEST-REPORT.md](docs/releases/V1.0.1-TEST-REPORT.md)

## v1.0.0 — 2026-12-05 (Android)

First release: News from Madheshi.com (with Saved News and offline reading), Interest (Simple/Compound), Age (AD/BS) and Land (Terai, Hill/Mountain) calculators, optional Basic Calculator, English/नेपाली, light/dark theme and Google Play in-app updates.

- Release notes: [docs/releases/V1.0.0-RELEASE-NOTES.md](docs/releases/V1.0.0-RELEASE-NOTES.md)
- Test report: [docs/releases/V1.0.0-TEST-REPORT.md](docs/releases/V1.0.0-TEST-REPORT.md)
