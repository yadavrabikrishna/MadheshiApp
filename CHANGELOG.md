# Changelog

All notable changes to the Madheshi app. Each release has detailed notes and a test report in `docs/releases/`.

## v1.0.1 — Unreleased (Android)

Release preparation: version raised to 1.0.1 (Android `versionCode` 2, iOS build number 2). Add user-facing changes here as they are merged into `develop`.

- News: the original news source (`acf.source_name`, linked to `acf.source_url` when it is a valid web address) is shown between the date and the author on Article Detail, the News list and Home (featured card and latest previews), always in the same order, Date · Source · Author, on one row spread across the full width; hidden when no source name is supplied. On Home the author is shown above the title in place of the category and the row below is Date · Source. It is kept in the offline cache and in saved articles (Issue #141, PR pending owner review).
- Settings > About & Support > Contact Us: new screen showing the contact email `madheshi.p2@gmail.com`; tapping it opens the device's email app (Issue #140, PR pending owner review).
- Compound Interest: new independent **Compounding Period** setting in Calculator Settings (Same as rate period, Yearly, Half-yearly, Quarterly, Monthly, Weekly, Daily), in both Percentage and Rupees modes. The rate period still only says how the entered rate is read; the compounding period decides when interest is capitalized. The default, Same as rate period, keeps every existing result unchanged. Simple Interest is unchanged (Issue #135, PR pending owner review).

- Release notes: [docs/releases/V1.0.1-RELEASE-NOTES.md](docs/releases/V1.0.1-RELEASE-NOTES.md)
- Test report: [docs/releases/V1.0.1-TEST-REPORT.md](docs/releases/V1.0.1-TEST-REPORT.md)

## v1.0.0 — 2026-12-05 (Android)

First release: News from Madheshi.com (with Saved News and offline reading), Interest (Simple/Compound), Age (AD/BS) and Land (Terai, Hill/Mountain) calculators, optional Basic Calculator, English/नेपाली, light/dark theme and Google Play in-app updates.

- Release notes: [docs/releases/V1.0.0-RELEASE-NOTES.md](docs/releases/V1.0.0-RELEASE-NOTES.md)
- Test report: [docs/releases/V1.0.0-TEST-REPORT.md](docs/releases/V1.0.0-TEST-REPORT.md)