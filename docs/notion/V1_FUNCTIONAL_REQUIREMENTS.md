<!-- GENERATED FILE — DO NOT EDIT MANUALLY. Edit Notion and sync. -->
<!-- Source page ID: 4119628c857d814fb3ebd9946cab3701 -->
<!-- Notion last edited: 2026-12-03T14:50:00.000Z -->
<!-- Synced at: 2026-12-06T00:50:19+00:00 -->

# V1. Madheshi App — Functional Requirements & Calculation Rules

**Source:** [V1. Madheshi App — Functional Requirements & Calculation Rules](https://app.notion.com/p/V1-Madheshi-App-Functional-Requirements-Calculation-Rules-4119628c857d814fb3ebd9946cab3701)  
**Notion last edited:** 2026-12-03T14:50:00.000Z  
**Snapshot synced:** 2026-12-06T00:50:19+00:00

---

## As-built implementation status — 2026-12-03

**Implementation reference:** GitHub `develop` at commit `f347ae8f0664f2af6ac97f505eab0599f83328df`. This is the current behavior record, not a statement that every originally proposed requirement has shipped.

- **Navigation:** Home, News, Calculator and Settings bottom tabs. News contains a nested stack for News List, Saved Articles and Article Detail; the bottom tab bar remains visible. About, Help and Calculator Settings are root-stack screens.

- **Home:** greeting, featured news, latest news and Quick Tools.

- **News:** WordPress feed pagination (10 posts per request), article detail, category metadata, canonical article sharing, saved/bookmarked article snapshots and SQLite offline cache (up to 50 feed posts and 30 opened articles). Category browsing/filtering and search are not implemented in the current build.

- **Interest:** Simple and Compound modes; neutral date-range or direct-duration input; separate persisted rate configuration for each mode; Percentage or Rupees entry; Yearly, Half-yearly, Quarterly, Monthly, Weekly and Daily periods; Rupees denominator Per 100, Per 1,000 or Custom. Simple Interest never capitalizes. Compound Interest capitalizes each completed selected rate period; the incomplete remainder accrues simple interest on the current balance.

- **Age:** AD and BS modes share fixed 30-day/12-month arithmetic; BS results are approximate. There is no BS↔AD conversion.

- **Land:** Terai and Hill/Mountain families; single-unit and mixed-unit input; results include both land families plus square feet, square metres, hectares and acres.

- **Basic Calculator:** optional, disabled by default; supports +, −, ×, ÷, `mod` and postfix `%` with Decimal arithmetic. If every calculator is disabled, Basic Calculator is automatically enabled as the fallback.

- **Settings:** language (`en` / `np`), theme, startup screen (Home/News/Calculator), calculator visibility, Simple/Compound rate settings, header shortcut visibility, Saved News, About, Help & FAQ, Privacy Policy and app-update entry.

- **Persistence:** Redux Toolkit owns live state; RTK Query handles WordPress requests; SQLite stores preferences, news cache and independent bookmark snapshots. No AsyncStorage or separate app backend.

- **Identity:** display name Madheshi; Android applicationId/namespace and iOS bundle ID `com.madheshi`; version `1.0.0`; initial Android versionCode and iOS build number `1`.

### Current-build gaps and release verification

- Category browsing/filtering and News search are not available.

- Accounts, cloud sync, subscriptions, push notifications and BS↔AD conversion are not part of this implementation.

- Automated tests do not replace a production-signed Android build, Play Internal Testing, or iOS build/device verification. Do not mark those release checks complete without evidence.

---

## 0. App Navigation

Use a persistent bottom tab navigation with exactly four primary destinations, in this order: Home, News, Calculator and Settings. News contains a nested stack for News List, Saved Articles and Article Detail; the tab bar remains visible on those screens. About, Help and Calculator Settings are root-stack screens.

Inside Calculator, enabled groups are shown as top-level selector tabs: Interest, Age, Land and optional Basic Calculator. Each group exposes its own calculator modes: Simple/Compound, AD/BS or Terai/Hill-Mountain. If only one calculator is enabled, it is rendered directly without group navigation. These groups are not bottom tabs.

### Shared app-header quick actions

- The shared app header supports separate icon-only theme and language actions at the top-right. They toggle Light/Dark and English (`en`)/Nepali (`np` / नेपाली) immediately.

- Settings can show or hide the theme, language and News bookmarks shortcuts; these visibility preferences are persisted in SQLite.

- These are quick actions, not bottom-navigation destinations. Keep the four bottom tabs unchanged: Home, News, Calculator and Settings.

- Apply the selected theme and language across the app immediately. Persist both preferences in SQLite so they remain selected after the app is closed and reopened.

- The Settings screen remains available for these preferences and any other approved settings; the header icons provide quick access.

- Product: Madheshi App

- Release: V1

- Status: Approved functional baseline; unresolved technical edge cases must be settled before the affected feature is released.

- Purpose: Give developers one implementation reference for the four V1 features.

## 1. News

### 1.1 Content source

- Existing [Madheshi.com](http://madheshi.com/) WordPress REST API is the initial and authoritative editorial source.

- WordPress remains the source of truth for article content, categories, author and publication metadata.

- Do not create a separate CMS or privileged write API for V1.

### 1.2 Core user capabilities

- View latest news feed.

- Open the paginated latest-news feed and an article detail page.

- Read category names mapped from WordPress as article metadata; category browsing/filtering is not implemented in the current `develop` build.

- Share an article using its canonical [Madheshi.com](http://madheshi.com/) URL.

- Save/bookmark articles as independent local snapshots.

- Read cached feed posts and recently opened articles offline.

- **Not implemented in the current build:** category filtering/browsing and News search. Do not present these as shipped capabilities.

### 1.3 Data and UI behavior

- Display title, featured image when available, author, publication date, category and article content.

- Handle pagination using WordPress pagination metadata; do not download the complete archive at once.

- Handle missing images, empty results, loading, refresh failure and offline states.

- Never show raw network/client exception text to the user.

- Distinguish fresh online content from cached content and show the appropriate offline/cached state.

- Do not label old cached content as breaking or newly published.

- Use WordPress category metadata when present; do not invent or hard-code categories that are not present on the site.

- The current implementation requests 10 posts per page, maps the available category names and featured image, and loads more pages as the feed is paginated.

### 1.4 Offline behavior

- Calculators are fully local and do not depend on network access.

- News may show valid locally cached feed posts and previously opened article content when offline.

- Current cache limits: up to 50 feed posts and 30 opened article snapshots; oldest opened articles are trimmed first.

- Explicit bookmarks are stored separately as self-contained article snapshots and are never removed by automatic cache eviction.

- The current implementation does not use bundled fallback articles.

### 1.5 Local persistence architecture

- SQLite is the approved persistent local storage layer for V1 structured data.

- Store cached news, explicit bookmarks and app preferences (language and theme) locally in SQLite, with separate tables or clearly separated data domains.

- Redux Toolkit manages shared, reactive in-memory application state (including the active theme and language); it is not a persistent database.

- SQLite is the approved durable local persistence layer, using `react-native-nitro-sqlite` 10.3.0 with `react-native-nitro-modules` 0.37.2. Persist preferences, cached news and bookmarks in separate tables/data domains. Bookmarks must contain a self-contained article snapshot and saved timestamp, so cache eviction cannot remove saved articles.

- Hydrate Redux preferences from SQLite before the main themed/localized UI renders. For preference changes, update Redux immediately and save to SQLite asynchronously. RTK Query manages WordPress API requests, remote server state and request caching; persisted offline news is stored in SQLite.

- Do not add AsyncStorage by default. The SQLite driver is finalized for V1; pin the approved versions and rebuild the native app after installing/changing the native dependency.

- Do not create a separate Python/FastAPI backend or PostgreSQL database for V1.

## 2. Interest Calculator — CAL-001

### 2.1 One calculator, two modes

Provide one Interest Calculator with a mode selector:

- Simple Interest — घरेलु ब्याज.

- Compound Interest — साहु ब्याज.

Do not create two unrelated calculator features or screens.

### 2.2 Inputs

Inputs and modes:

- Principal amount (Rs.) and rate value.

- Rate-entry mode: Percentage or Rupees.

- Rate period: Yearly, Half-yearly, Quarterly, Monthly, Weekly or Daily.

- In Rupees mode, denominator: Per 100, Per 1,000 or a custom positive amount.

- Separate persisted rate configuration for Simple and Compound Interest.

- Duration mode: Date Range (neutral start/end dates) or Direct Duration (years/months/days).

- Interest mode: Simple or Compound.

**Neutral date input:** Interest dates are arithmetic date values, not AD/Gregorian or BS calendar dates. Do not show a date-system selector, calendar-system label, conversion, or Gregorian leap-year/month-length validation. Each date is entered in one numeric text field using `YYYY/MM/DD`. The user types the eight digits continuously (`YYYYMMDD`); the `/` separators are inserted automatically. Use one numeric keyboard, preserve normal cursor editing, and make Backspace remove the last entered digit one at a time. Validate a four-digit year, month 01–12, and day 01–32. Do not require the user to enter separators.

Validate required values, positive principal, non-negative rate, valid neutral date fields and end date not earlier than start date. Use appropriate numeric keyboards and money formatting.

### 2.3 Rate-entry configuration and normalization

Each calculator (Simple and Compound) has its own saved rate configuration.

- **Percentage mode:** the entered percentage is interpreted for the selected period.

- **Rupees mode:** the entered rupee amount is interpreted per the selected denominator (100, 1,000 or a custom positive amount).

- Available periods in either mode: Yearly, Half-yearly, Quarterly, Monthly, Weekly and Daily.

- The engine normalizes the entered rate to a monthly percentage for the Simple Interest calculation path. The configured period and period rate are also passed to Compound Interest as its capitalization interval.

- Switching between Percentage and Rupees retains each mode's previously selected period. The custom denominator is retained when another denominator is selected.

- For example, Rs. 1 per Rs. 100 per month is 1% monthly and 12% nominal annual. A different selected period is normalized using the fixed 30-day month / 12-month year convention.

### 2.4 Simple Interest — घरेलु ब्याज

- Use simple interest; unpaid interest never becomes principal automatically.

- Monthly rate = X / 100 when the user enters Rs. X per Rs. 100 per month.

- Calculate interest on the original principal for the entire elapsed period.

- Show principal, interest and total amount separately.

### 2.5 Compound Interest — साहु ब्याज

- The selected rate period is also the Compound Interest capitalization period: Yearly (360 fixed days), Half-yearly (180), Quarterly (90), Monthly (30), Weekly (7) or Daily (1).

- Each completed selected period capitalizes interest on the current balance using the configured rate for that period.

- For the incomplete period after the last completed period, accrue simple interest on the current balance in proportion to remaining days / selected-period days. Do not capitalize that remainder.

- An exact period boundary has no partial-period interest.

- Show completed periods, the remaining months/days, principal, interest and total amount separately.

### 2.6 Date system and date counting

- Interest dates are **neutral arithmetic dates**, not Gregorian/AD or BS calendar dates. The same simplified subtraction convention is used regardless of the date values; no calendar conversion, leap-year logic, or real month-length lookup is performed.

- Enter both dates in one numeric field as `YYYY/MM/DD`. Users type eight digits continuously (`YYYYMMDD`); separators are inserted automatically. Use one numeric keyboard, allow cursor-based digit editing, and make Backspace remove the final entered digit one at a time.

- Validate a four-digit year, month 01–12, and day 01–32. Do not validate a day against a real calendar month's length.

- Reject an end date earlier than the start date. Identical dates produce zero duration. The start value is the subtraction baseline and the end value is the endpoint.

- Calculate elapsed duration using exactly the Age Calculator's approved fixed borrowing algorithm: subtract start-day from end-day first; if negative, add 30 days and subtract 1 from the month result. Then subtract start-month from end-month, including the day borrow; if negative, add 12 months and subtract 1 from the year result. Finally subtract start-year from end-year.

- Convert the result to fractional months as `years × 12 + months + days / 30`.

- For simple interest, Interest = Principal × Monthly Rate × Time in Months. Always use the original principal.

- For Compound Interest, the selected rate period defines the capitalization period. Calculate each completed period using its configured rate; calculate any remaining days as simple interest on the current balance and do not capitalize the incomplete period.

- This is a fixed arithmetic convention, not a claim about the actual duration of Gregorian or BS calendar months.

### 2.7 Currency precision and rounding

- Keep full precision through all intermediate calculations. Do not round monthly interest, anniversary balances or partial-period interest during the calculation.

- Implement decimal arithmetic with `decimal.js` using the `^10.6.0` semver range. This allows compatible minor and patch releases within major version 10. Commit `package-lock.json` to keep the resolved dependency version reproducible. Do not require an exact version pin in `package.json`. Construct Decimal values from validated input strings rather than JavaScript numbers that may already have lost precision.

- Keep full Decimal precision through all intermediate calculations. Do not round monthly interest, anniversary balances or partial-period interest during the calculation.

- Round only final displayed currency amounts to 2 decimal places using decimal round-half-up (`Decimal.ROUND_HALF_UP` / explicit 2-decimal-place rounding).

- Format final money values using locale-appropriate digit grouping (including the Nepal/Indian grouping pattern where applicable).

- Round final displayed money values to a maximum of two decimal places using decimal round-half-up, then trim unnecessary trailing decimal zeros and the decimal separator. Examples: `20.00` → `20`, `20.20` → `20.2`, `20.02` → `20.02`, and `1,00,000.00` → `1,00,000`.

- Apply this Money formatting convention consistently to principal, interest, total amount, rate-derived money values, and future Simple/Compound Interest screens. Do not use ordinary ungrouped number formatting for monetary values.

- Calculate the final total from the unrounded principal plus unrounded interest, then format the displayed total independently.

- Test fixed 30-day/12-month borrowing boundaries, month/year borrowing, partial-day-month proration, and values that land exactly on or just above a half-paisa rounding boundary.

Do not implement payment, partial-payment or loan-ledger behavior in V1.

### 2.8 Direct duration input

The current Interest UI offers two duration modes:

- **Date Range:** enter neutral start and end values in `YYYY/MM/DD`.

- **Direct Duration:** enter whole-number Years, Months and Days. Blank fields count as zero; all three zero is rejected. Months and days may exceed the conventional 11 and 29 (for example, 15 months or 45 days); the total is normalized using 360 days per year and 30 days per month.

- The normalized duration is converted into synthetic neutral dates and sent through the same validation and calculation engines as Date Range mode. This keeps both input modes mathematically consistent.

- Values that cannot be represented by the neutral date range are rejected.

## 3. Age Calculator — CAL-005

### 3.1 Scope

- Calculate the difference between a start date and an end date.

- Support AD and BS input.

- Return years, months and days.

- The user selects the date system; both dates must use the same system.

- No separate date conversion library or BS↔AD conversion feature.

### 3.2 Approved simplified subtraction algorithm

Use the same algorithm for both AD and BS:

1. Subtract start-day from end-day.

2. If the day result is negative, add exactly 30 days and subtract 1 from the month result.

3. Subtract start-month from end-month, including any month adjustment from the previous step.

4. If the month result is negative, add exactly 12 months and subtract 1 from the year result.

5. Subtract start-year from end-year.

6. Display the resulting years, months and days.

This is a fixed 30-day / 12-month borrowing algorithm. It does not inspect the actual length of a calendar month.

### 3.3 Accuracy notice

- AD results use the simplified arithmetic rule defined above.

- BS results are approximate because actual BS months have different lengths.

### 3.4 Validation and display

- Require valid start and end date fields in the selected date system.

- Reject an end date earlier than the start date.

- Display years, months and days, including zero-valued units where useful for clarity.

- Test same-day, one-day difference, month borrowing, year borrowing, year boundary and invalid/reversed date cases.

## 4. Land Calculator — CAL-004

### 4.1 Separate measurement families

Keep the two Nepal land-measurement families clearly grouped:

**Terai**

- Bigha

- Katha (also commonly written Kattha)

- Dhur

**Hill / Mountain**

- Ropani

- Aana

- Paisa

- Daam

Do not mix the two families in the interface in a way that confuses users.

### 4.2 Recorded conversion relationships

Terai:

- 1 Bigha = 20 Katha = 400 Dhur.

- 1 Katha = 20 Dhur.

- 1 Dhur = 182.25 sq ft.

- 1 Katha = 3,645 sq ft.

- 1 Bigha = 72,900 sq ft.

Mountain & Hill:

- 1 Ropani = 16 Aana.

- 1 Aana = 4 Paisa.

- 1 Paisa = 4 Daam.

- 1 Ropani = 5,476 sq ft.

- 1 Aana = 342.25 sq ft.

- 1 Paisa = 85.5625 sq ft.

- 1 Daam = 21.390625 sq ft.

Metric:

- 1 sq ft = 0.09290304 m².

- Derive metric values from the square-foot base factors rather than from rounded display values.

### 4.3 Calculator behavior

- Allow the user to enter one source value and unit, or switch to Mixed Units mode and enter multiple units from one family.

- Convert through one exact square-foot base factor per unit. The current implementation displays both Terai and Hill/Mountain results, plus square feet, square metres, hectares and acres.

- Keep conversion calculations at full precision; never convert using rounded display values.

- Implement conversions using `decimal.js` with the `^10.6.0` semver range and exact square-foot base factors. Commit `package-lock.json` to keep the resolved dependency version reproducible. Construct Decimal values from validated input strings; do not use rounded display values as inputs to later conversions.

- Display converted land areas to a maximum of 4 decimal places, using decimal round-half-up and trimming unnecessary trailing zeros.

- Zero is valid; negative values are rejected.

- Reverse conversions must return the original value within the 4-decimal display tolerance.

- Keep Terai and Hill/Mountain units clearly grouped in the input interface. The current implementation converts from either family through the square-foot base and displays results for both families, plus square feet, square metres, hectares and acres.

- Do not add unrelated length, weight, volume or gold/silver conversion features.

### 4.4 Verified V1 conversion baseline

The following factors are approved for V1 and are supported by Government of Nepal technical/land-measurement references:

- Department of Urban Development and Building Construction, Government of Nepal, Resource Book on Building Bylaws and Building Permit System: [https://plgsp.gov.np/sites/default/files/2023-09/Resource_Book_on_Building_Bylaws%20and%20Building%20Permit%20System%20in_Nepal.pdf](https://plgsp.gov.np/sites/default/files/2023-09/Resource_Book_on_Building_Bylaws%20and%20Building%20Permit%20System%20in_Nepal.pdf)

- Government of Nepal technical educational material, Practice Unit of Length / Unit of Land: [https://giwmscdnone.gov.np/media/pdf_upload/Compress-Combine-1.%20Computer%20and%20Drawing%20Grade%209_yoxzmi3.pdf](https://giwmscdnone.gov.np/media/pdf_upload/Compress-Combine-1.%20Computer%20and%20Drawing%20Grade%209_yoxzmi3.pdf)

- Department of Land Management and Archive, land measurement information: [https://www.dolma.gov.np/uploads/files/MLV%202079-080/%E0%A4%A8%E0%A5%8D%E0%A4%AF%E0%A5%82%E0%A4%A8%E0%A4%A4%E0%A5%8D%E0%A4%A4%E0%A4%AE%20%E0%A4%AE%E0%A5%82%E0%A4%B2%E0%A5%8D%E0%A4%AF%E0%A4%BE%E0%A4%95%E0%A4%A8%202080-81/%E0%A4%A7%E0%A4%A8%E0%A4%97%E0%A4%A7%E0%A5%80%20%E0%A4%95%E0%A5%88%E0%A4%B2%E0%A4%BE%E0%A4%B2%E0%A5%80.pdf](https://www.dolma.gov.np/uploads/files/MLV%202079-080/%E0%A4%A8%E0%A5%8D%E0%A4%AF%E0%A5%82%E0%A4%A8%E0%A4%A4%E0%A5%8D%E0%A4%A4%E0%A4%AE%20%E0%A4%AE%E0%A5%82%E0%A4%B2%E0%A5%8D%E0%A4%AF%E0%A4%BE%E0%A4%95%E0%A4%A8%202080-81/%E0%A4%A7%E0%A4%A8%E0%A4%97%E0%A4%A7%E0%A5%80%20%E0%A4%95%E0%A5%88%E0%A4%B2%E0%A4%BE%E0%A4%B2%E0%A5%80.pdf)

The exact square-foot base factors in this document are the implementation source of truth. Some government tables show rounded subunit figures (for example, 85.56 sq ft for a Paisa); the app must derive these subunits exactly from the hierarchy and base factors above:

- Terai: Bigha = 72,900 sq ft; Katha = 3,645 sq ft; Dhur = 182.25 sq ft.

- Hill: Ropani = 5,476 sq ft; Aana = 342.25 sq ft; Paisa = 85.5625 sq ft; Daam = 21.390625 sq ft.

- Metric: 1 sq ft = 0.09290304 m².

Use the exact sq-ft factors as canonical constants. The hierarchy (20 Katha per Bigha; 20 Dhur per Katha; 16 Aana per Ropani; 4 Paisa per Aana; 4 Daam per Paisa) must reconcile exactly with the canonical factors. Metric and any later cross-family values must be derived from square feet without intermediate rounding.

This verifies the standard conversion baseline for the app. It is an informational calculator, not a substitute for a cadastral survey or a land-office determination; users should rely on the official land record/survey for legal boundaries and transactions.

## 5. Basic Calculator — optional supporting feature

The Basic Calculator is implemented as an optional calculator, disabled by default on first launch. It uses Decimal arithmetic and a hand-written expression parser; it does not use `eval()` or `Function()`.

Supported syntax:

- Binary operators: addition (`+`), subtraction (`-`), multiplication (`×`), division (`÷`) and modulo (`mod`).

- Postfix percentage (`%`), with conventional percentage-of-running-total behavior for a standalone percentage after addition/subtraction.

- Multiplication, division and modulo have higher precedence than addition and subtraction; same-precedence operations are evaluated left to right.

- Parentheses are not supported. Division or modulo by zero is reported as an error. Incomplete expressions do not show a misleading partial result.

- If the user disables every calculator in Calculator Settings, Basic Calculator is automatically enabled as the fallback.

## 6. Cross-feature requirements

- Use `decimal.js` with the `^10.6.0` semver range for decimal-safe interest and land-conversion arithmetic; age subtraction remains integer date arithmetic and does not require Decimal. The lockfile records the resolved install version.

- Use shared numeric/date formatting helpers where appropriate.

- Keep formulas and conversion factors outside UI widgets. Keep Decimal configuration isolated in a shared calculation utility (prefer a cloned Decimal constructor) and do not mutate global Decimal configuration.

- Keep labels and translations outside calculation logic.

- Calculations must be deterministic and independently unit-testable.

- Show validation errors beside the relevant input.

- Avoid raw exception messages and unexplained technical terminology in the UI.

- Provide test cases for normal, boundary, zero, invalid and large values.
