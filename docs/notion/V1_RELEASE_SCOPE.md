<!-- GENERATED FILE — DO NOT EDIT MANUALLY. Edit Notion and sync. -->
<!-- Source page ID: 4119628c857d811ab1fbff2b9062d66f -->
<!-- Notion last edited: 2026-12-03T14:50:00.000Z -->
<!-- Synced at: 2026-12-07T00:01:42+00:00 -->

# V1. Madheshi App — Release Scope & Product Overview

**Source:** [V1. Madheshi App — Release Scope & Product Overview](https://app.notion.com/p/V1-Madheshi-App-Release-Scope-Product-Overview-4119628c857d811ab1fbff2b9062d66f)  
**Notion last edited:** 2026-12-03T14:50:00.000Z  
**Snapshot synced:** 2026-12-07T00:01:42+00:00

---

## Current implementation record — 2026-12-03

**As-built authority:** GitHub `develop`, commit `f347ae8f0664f2af6ac97f505eab0599f83328df` (includes the merge of PR #127). This section describes what is present in the integrated application. When a planned requirement below differs from the implementation, use the current `develop` code and tests as the as-built reference; keep gaps explicit rather than describing them as delivered.

### App identity

- Public/store name: **Madheshi: News & Calculator**.

- In-app display name: **Madheshi**.

- Android application ID / namespace: `com.madheshi`.

- iOS bundle identifier: `com.madheshi`.

- App version: `1.0.0`; initial Android versionCode and iOS build number: `1`.

- React Native CLI + TypeScript; npm; Android and iOS native projects are retained.

### Implemented V1 application

- **Navigation and Home:** four bottom tabs in order — Home, News, Calculator, Settings. Home contains a greeting, featured news, latest news and quick calculator shortcuts.

- **News:** paginated read-only [Madheshi.com](http://madheshi.com/) WordPress feed (10 posts per request), article detail, canonical-URL sharing, explicit saved articles/bookmarks, and SQLite offline cache. The feed cache keeps up to 50 posts; the opened-article cache keeps up to 30 articles. Bookmarks are independent article snapshots and are not removed by cache eviction. The News stack is nested inside the News tab, so the tab bar remains visible on article and saved-article screens.

- **News limitations:** category names are mapped from WordPress and displayed as metadata, but category browsing/filtering is not implemented. News search is not implemented. Do not list either capability as available in the current build.

- **Interest:** Simple and Compound modes; neutral arithmetic date-range input or direct duration; separate persisted rate configuration for Simple and Compound; percentage or rupees-based rate entry; yearly, half-yearly, quarterly, monthly, weekly and daily periods; rupees denominator per 100, per 1,000 or custom. Simple Interest never capitalizes. Compound Interest capitalizes each completed selected rate period and calculates the incomplete remainder as simple interest on the current balance.

- **Age:** separate AD and BS calculators using the shared fixed 30-day / 12-month subtraction algorithm. BS results are approximate; there is no BS↔AD conversion engine.

- **Land:** Terai (Bigha/Kattha/Dhur) and Hill/Mountain (Ropani/Aana/Paisa/Daam), including mixed-unit input and conversions to both land families and metric/imperial area outputs.

- **Basic Calculator:** implemented as an optional calculator and disabled by default on first launch. The seven calculator choices can be configured; the app prevents an all-disabled state by enabling Basic Calculator as a fallback.

- **Settings and support:** persisted language (`en` / `np`) and Light/Dark theme; startup-screen choice (Home, News or Calculator); calculator visibility; independent Simple/Compound rate settings; configurable header shortcuts; Saved News; About Madheshi; offline Help & FAQ; external Privacy Policy access; and a Google Play in-app update entry.

- **Persistence and boundaries:** Redux Toolkit for live state, RTK Query for WordPress requests, SQLite via `react-native-nitro-sqlite` for preferences, news cache and bookmarks. Calculations run locally. No app account, cloud sync or separate application backend is part of the current V1 implementation.

### Not delivered in the current implementation

- News category browsing/filtering and News search.

- BS↔AD date conversion, calendar, Panchanga or notifications.

- User accounts, cloud synchronization, subscriptions or a separate backend.

- Any capability not listed as implemented above. A requirement elsewhere in this page remains a target, not proof of delivery, until it exists in `develop` and is tested.

**Verification boundary:** automated tests and code establish implementation behavior; they do not by themselves prove a production-signed build, iOS build, Play Store eligibility, or real Google Play in-app update behavior. Those release checks remain separate.

---

- Product: Madheshi App

- Release: V1

- Status: Approved scope baseline

- Purpose: Define exactly what belongs in the first release and prevent scope expansion during implementation.

- Authority: This V1 document set supersedes conflicting earlier proposals for the V1 release. Older documents remain historical research and decision records; they are not deleted.

## 1. V1 Product Goal

Deliver a small, dependable Madheshi companion app with [Madheshi.com](http://madheshi.com/) news, Nepal-focused calculators, bilingual UI and practical offline support. The current implementation includes News, Simple/Compound Interest, Age (AD/BS), Land (Terai/Hill-Mountain) and an optional Basic Calculator. The Basic Calculator is disabled by default and is a supporting utility, not a general-purpose calculator-suite expansion.

Prioritize calculation correctness, simple UX, offline calculator use and a release that can be maintained.

## 2. Included Features

| Feature | Current V1 implementation | Summary |
| --- | --- | --- |
| Home | Implemented | Greeting, featured news, latest news and quick calculator shortcuts. |
| News | Implemented with explicit gaps | Paginated WordPress feed, article detail, canonical-URL sharing, bookmarks and SQLite offline cache. Category names are displayed, but category browsing/filtering and search are not implemented. |
| Interest calculator | Implemented | Simple and Compound modes; neutral date-range or direct-duration input; independent rate configuration; percentage/rupees entry; six selectable rate periods. Simple Interest never capitalizes; Compound Interest capitalizes at the selected period. |
| Age calculator | Implemented | AD and BS inputs using the fixed 30-day/12-month subtraction algorithm; BS result is approximate. No date conversion. |
| Land calculator | Implemented | Terai and Hill/Mountain units, mixed-unit input, cross-family conversion, and area outputs. |
| Basic Calculator | Implemented; optional | Seven calculator options are configurable; Basic Calculator is off by default and becomes the fallback if every calculator is disabled. |
| Settings and support | Implemented | Language, theme, startup screen, calculator visibility, interest-rate settings, header shortcuts, Saved News, About, Help & FAQ, Privacy Policy and app-update entry. |

## 3. Explicitly Out of Scope for V1

Do not implement these as part of V1:

- NEPSE/share-market calculator or Share Manager.

- Gold/silver weight calculator.

- General unit converter or traditional dry-volume converter.

- BMI, EMI, loan manager or personal loan ledger.

- Standalone BS↔AD date conversion tool.

- Full calendar, Panchanga, festival or horoscope features.

- User accounts, cloud synchronization or subscription features unless a separate approved dependency is demonstrated.

- Advanced financial reports, reminders, charts or exports.

- New backend/CMS solely for the app when the existing WordPress REST API is sufficient.

- Push notifications unless they are already a necessary, working part of the existing approved news implementation; otherwise defer.

## 4. Product and UX Principles

- Keep the app lightweight and straightforward for everyday users in Nepal.

- Use clear Nepali and English UI labels according to the selected app language.

- Do not display parallel Nepali and English labels at the same time.

- Use large readable text, simple forms, numeric keyboards, clear validation and useful error messages.

- Calculators must work offline and must not require an API call to perform arithmetic.

- Keep calculation rules separate from UI labels and presentation.

- News must identify cached/offline content when it is not freshly retrieved.

- Do not imply that approximate BS age results are calendar-exact.

## 5. Approved Navigation

Use a persistent bottom tab navigation with exactly four primary destinations, in this order: Home, News, Calculator and Settings. The News tab contains a nested stack for News List, Saved Articles and Article Detail; the bottom tab bar remains visible on those screens. About, Help and Calculator Settings are root-stack screens.

Inside Calculator, the current implementation shows enabled groups as top-level selector tabs: Interest, Age, Land and optional Basic Calculator. Within each group, users select Simple/Compound, AD/BS or Terai/Hill-Mountain. If only one calculator is enabled, it is rendered directly without a selector. These groups are not bottom tabs.

The shared app header supports separate icon-only theme and language quick actions aligned at the top-right. They switch Light/Dark and English (`en`)/Nepali (`np`, नेपाली) immediately. Their visibility (and the News bookmarks shortcut) is configurable in Settings and persisted in SQLite. They are not bottom-navigation destinations; keep the Settings tab.

## 6. Language, Date and Theme Defaults

- App UI language: English or Nepali, one active language at a time.

- Theme: Light or Dark; persist the selected preference locally.

- Interest Calculator dates are neutral arithmetic values in `YYYY/MM/DD` form, not AD/Gregorian or BS calendar dates. There is no date-system selector or calendar conversion.

- Interest date-range input validates a four-digit year, month 01–12 and day 01–32. It does not use real calendar month lengths or leap-year rules. Direct duration input is also available and normalizes years/months/days using 360 days per year and 30 days per month.

- Age Calculator supports separate AD and BS input modes and applies the same fixed 30-day/12-month subtraction algorithm to both. BS results are explicitly approximate; no BS↔AD conversion is performed.

## 7. Release Acceptance Summary

V1 is ready for release only when:

- Home, News, Interest, Age, Land, optional Basic Calculator and Settings flows are implemented in `develop` and covered by automated tests. Manual device regression and store-pipeline checks must be recorded separately; do not infer them from automated test results.

- Interest tests cover neutral dates, direct duration, configured rate periods, Simple Interest without capitalization, Compound Interest completed-period capitalization and simple-interest remainder, and final money formatting.

- Age tests cover fixed 30-day/12-month borrowing for AD and BS; BS results are clearly labelled approximate.

- Land tests cover the canonical square-foot registry, mixed-unit input, cross-family output, reverse conversion and display rounding.

- News tests cover WordPress pagination, article detail, mapping, sharing, bookmarks and offline cache behavior. Category browsing/filtering and search are not current-build capabilities and must not be represented as complete.

- Language, theme, calculator selection, rate configuration and other saved preferences persist through SQLite.

- Core calculators work without network access.

- Production signing, release build, Play Console testing and any iOS release verification are checked separately in the release checklist.

## 8. Relationship to Existing Documentation

This V1 release scope is the approved product-scope record. GitHub `develop` and its tests are authoritative for what is actually implemented. When an item in this scope is not present in `develop`, record it as a gap or deferred requirement; do not describe it as shipped. Earlier documents such as Raw Requirement and Consolidated Product Requirements & Research retain background, alternatives and research and are historical archives.
