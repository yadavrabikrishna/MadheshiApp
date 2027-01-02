# Project Structure

Source code lives in `src/`, grouped by responsibility. `App.tsx` only wires the
root together.

```text
App.tsx                      Root: collects website links, then SafeAreaProvider > AppBootstrap > AppRoot
specs/                       TurboModule specs for codegen (NativeExternalBrowser)
website/                     Files to publish on madheshi.com (assetlinks.json)
__tests__/                   App-level (integration) tests
docs/                        Project documentation
src/
  app/                       App startup
    AppBootstrap.tsx           Opens storage, hydrates Redux (including calculation history), then renders the app
    AppRoot.tsx                Themed NavigationContainer and StatusBar
    ArticleLinkHandler.tsx     Opens a website link in Article Detail or the browser (docs/APP_LINKS.md)
  components/                Reusable UI, no business logic
    common/                    Button, FieldError, Icon, MaskedField, ResultActions (Copy / Share / Save
                               Image row, UI only), ScreenPlaceholder, SegmentedControl,
                               SwitchRow, TextField, TopTabs, useKeyboardAwareForm (keyboard
                               inset + scroll-into-view hook), bottomBars (measured bottom-bar
                               heights, so the update banner sits above them)
    header/                    Top-right header controls (theme, language)
  features/                  One folder per feature: Redux slice, selectors, tests
    articleLinks/              App Links: URL parsing, incoming-link hook, browser hand-off and
                               stored-article lookup (see docs/APP_LINKS.md)
    calculationHistory/        Per-calculator history (Simple/Compound Interest, Terai/Hill Land, Basic Calculator): types, fingerprint, slice (load/record/pin/delete/clear), per-type selector; no combined list
    bookmarks/                 bookmarksSlice (ids, pending, failed; hydrate / addBookmark / removeBookmark
                               thunks) and selectors; Redux holds the live state, SQLite the durable one
    news/                      newsApi.ts = RTK Query infinite query on the Madheshi.com WordPress REST API
                               (page-at-a-time, fields limited, featured image embedded); wordpress.ts = maps a
                               WordPress post and decodes its HTML title/excerpt (text is never translated);
                               formatPostDate.ts; useNewsFeed.ts = the feed state the screen renders,
                               optionally narrowed by search and category; categories.ts +
                               useNewsCategories.ts = the category selector (top-level, more than 10
                               posts) and the offline filter of saved posts;
                               wordpress.ts also maps the feed's author and original source (`postSource`, `authorName`);
                               article.ts + articleHtml.ts + articleTypes.ts = the full-article endpoint's
                               mapping (including the original source from the post's own `acf.source_name` /
                               `acf.source_url`, Issue #141) and a dependency-free WordPress HTML -> blocks parser
    announcements/             Home roadmap announcements: source-independent model, `AnnouncementProvider`
                               interface, bundled local provider (text from the translation files),
                               selection rules and `useAnnouncements`
    help/                      `HELP_CATEGORIES` (content.ts): the Help & FAQ structure (ids and translation keys only; the
                               wording is in `i18n/resources`). Tests recompute every worked example with the real engines.
    appUpdate/                 Google Play in-app updates (Issue #119): `types.ts`, `playErrors.ts`, `playUpdates.ts` (adapter over the library's native module; no JS wrapper), `updateModel.ts` (pure rules: update type, suppression, throttle), `appUpdateSlice.ts` (state machine + thunks; remembered state in the SQLite preferences table). See `docs/IN_APP_UPDATES.md`.
    about/                     The seven website/social links (`ABOUT_LINKS`, URLs exactly as supplied, one icon each) and
                               `openExternalLink` (https only, system opens it, falls back to copying the address); `shareApp.ts` shares the Google Play listing link (`PLAY_STORE_URL`)
    newsCache/                 Offline news cache state + thunks (feed and opened articles)
    preferences/               Theme + language + header-shortcut (theme, language, bookmarks icon) + startup-screen state and persistence thunks
    calculators/               Which calculators are enabled + the active one (saved state),
                               calculatorModel.ts = pure navigation/fallback rules
    interestRateConfig/        Per-calculator (Simple / Compound) rate-entry configuration: state,
                               selectors, persistence thunks (model: types/interestRateConfig.ts)
    resultActions/             Copy-to-clipboard for result summaries: clipboard.ts
                               (copyTextToClipboard, verifies by reading back because Android
                               swallows native write errors), useCopyResult.ts (hook: copy +
                               auto-hiding localized feedback), shareImage.ts (captures one view
                               as a PNG with react-native-view-shot and opens the share sheet with
                               react-native-share) and useShareResultImage.ts (hook: ref to the
                               view to capture + share + error-only feedback), saveImage.ts (captures
                               one view and saves it to the Android gallery with
                               @react-native-camera-roll/camera-roll; asks for storage permission
                               only on Android 9 and earlier) and useSaveResultImage.ts (hook:
                               save + success/error feedback); public API via index.ts
    simpleCalculator/          Pure Basic Calculator logic, no React: expressionEngine.ts
                               (evaluateExpression: + - × ÷ mod and a postfix %, Decimal.js, no
                               eval), calculatorInput.ts (the keypad state machine: pressKey
                               decides what each key does and ignores invalid sequences, judged
                               by the engine), formatResult.ts (display rounding to 10 places);
                               `mod` is the remainder, `%` is percent; public API via index.ts
    date/                      Shared pure fixed-date arithmetic used by Interest and Age
                               (fixedDate.ts: YYYY/MM/DD validation + fixed 30-day/12-month
                               duration; no calendar rules); public API via index.ts
    age/                       Pure Age calculation (ageCalculator.ts: calculateAge, validation
                               codes, fixed borrowing algorithm via ../date)
    interest/                  Pure Simple Interest calculation engine (no React/Redux/storage):
                               decimal.ts (cloned Decimal, input parsing),
                               rate.ts (rate-mode normalisation), directDuration.ts (direct Years/Months/Days -> fixed
                               duration and neutral dates), configuredRate.ts (saved rate
                               configuration -> monthly % and compounding period), simpleInterest.ts
                               (calculateSimpleInterest); public API via index.ts
  utils/                     Pure helpers: formatMoney (Decimal, half-up, Indian grouping),
                               maskedInput (value/display masks and caret-preserving edits), fillTemplate,
                               getAppVersion (reads `version` from package.json)
  i18n/                      Centralized translations (en, np) and useTranslation
    resources/                 en.ts defines the keys; np.ts must match
  navigation/                React Navigation setup and route types
                               AppNavigator = root stack + bottom tabs (each tab has a label key for the tab
                               bar; Home also has `headerTitleKey` = the app name "Madheshi" / "मधेशी" for its
                               top header only); headerOptions.ts = the ONE shared
                               header options (theme + language actions); NewsNavigator = the nested News
                               stack (NewsList, ArticleDetail { articleId: number }) inside the News tab,
                               whose own tab header is hidden so the stack draws the single header.
                               Root stack screens above the tabs: CalculatorSettings, About, Help and Contact
  screens/                   One folder per screen (Home, News, Calculator, Settings)
    Help/                      HelpScreen (root stack route `Help`, opened from Settings > About & Support > Help & FAQ):
                               six expandable categories (News, Interest, Age, Land, Basic Calculator, General) of questions with
                               answers, step lists, formulas and worked examples, built from `features/help` and the
                               `help.*` EN/NP keys. Bundled text only: no network. Uses the shared `ExpandableSection`.
    Contact/                   ContactScreen (root stack route `Contact`, opened from Settings > About & Support > Contact Us,
                               Issue #140): shows only the contact email (`CONTACT_EMAIL` in `features/about`) as a `link`;
                               tapping it opens `mailto:` through `openEmailLink` (copies the address when no email app can
                               open it). No form, phone or other contact detail. `contact.*` EN/NP keys.
    About/                     AboutScreen (root stack route `About`, opened from Settings > About & Support): the
                               seven website/social tiles first (two-column grid, platform icon + visible label,
                               `link` role), then the website's description and commitments, then what the app does
                               (News, Interest, Age, Land), then the app version. All text is local EN/NP content
                               (`about.*` keys); only opening a link needs a network. The seven platform labels are fixed English text (`label` in `ABOUT_LINKS`, never translated). Each social icon uses its official brand color (`brandColor` in `ABOUT_LINKS`; TikTok is white on the dark theme; the website icon uses the app's primary color). Icons: Ionicons logos for
                               Facebook/Instagram/TikTok/WhatsApp, `globe-outline` for the website, and the closest
                               Ionicons glyphs (`paper-plane`, `chatbubble-ellipses`) for Telegram and Viber, which
                               the installed set lacks (official artwork to be supplied by the owner).
    Home/                      HomeScreen = the scrollable dashboard page (no second header; side safe-area
                               insets added to its padding), HomeGreeting = compact localized hello + subtitle
                               followed by HomeAnnouncements (heading + `AnnouncementCarousel`, a looping
                               carousel that auto-advances every 5 s),
                               HomeSection = a slot (`home-section-<id>`) that renders nothing until given
                               children, FeaturedNewsSection = the Featured News slot: a looping `ResponsiveCarousel`
                               (1 / 2 / 3 cards by width, auto-advance 5 s; shared `carouselHooks`) of `NewsCard`s
                               (`featured` variant) for the first four suitable posts of the existing News feed
                               (`useNewsFeed`, so the same RTK Query data and offline cache; `selectFeaturedPosts`
                               in `features/news/featured.ts`); compact
                               skeleton card while loading; it also OWNS the news status for all of Home
                               (Latest News stays silent, so each state has one message and one Retry): a saved
                               copy shown after a failed refresh gets a "saved on this device, may be out of
                               date" notice (`news.feed.cachedNotice`) with Try again; no data and no cache gives
                               a friendly error + Try again; an empty feed a "No news yet" message + Try again
                               (test IDs `news-state-*`); tapping opens
                               `News > ArticleDetail { articleId }` with the News list kept underneath.
                               QuickToolsSection = the Quick Tools slot: a two-column wrapping grid (cards 48%
                               wide, theme tokens, Ionicons via `Icon`) of four shortcuts in the order Interest,
                               Age, Land, Saved News (`quick-tool-<id>`). Interest/Age/Land dispatch the existing
                               `setActiveCalculator` (keeping the open calculator when it is already in that
                               group, else `pickCalculatorForGroup`'s default) and navigate to the calculator in the Tools tab;
                               a group turned off in Calculator Settings hides its card. Saved News navigates to
                               `News > SavedArticles` with `initial: false` (News list kept underneath). No new
                               screen, tab or storage.
                               LatestNewsSection = the Latest News slot: up to 5 compact `NewsCard compact` rows
                               (thumbnail or placeholder, first category, title, date; no excerpt) from the SAME
                               `useNewsFeed` data as Featured News and the News tab (one request, same offline
                               cache), chosen by `selectLatestPosts` (suitable posts after the featured ones, no
                               repeated ID, so no featured post is listed twice). A row opens
                               `News > ArticleDetail { articleId }` (`initial: false`); See All (`HomeSection`
                               `action`) opens `News > NewsList`. It adds no loading/error text (the Featured slot
                               carries those) and stays empty, with no heading, until it has posts.
                               Order: greeting, Featured News, Quick Tools, Latest News. A filled section shows its title with the app's
                               `accessibilityRole="header"` (like Settings); the tests that count `heading`
                               roles (the navigation title) are unaffected
    News/                      NewsListScreen = the News feed with NewsSearchField, CategoryChips and
                               useDebouncedSearch (450 ms) above it (FlatList of NewsCard; loading, error + retry,
                               empty, pull-to-refresh, load more), NewsCard = one post (image or placeholder,
                               title, date, excerpt), BookmarkButton = Save / Saved toggle on the article, ShareButton = native share
                               sheet (React Native `Share`; title + canonical link from
                               `features/news/shareArticle.ts`, hidden when the link is invalid),
                               ArticleDetailScreen = the full article for a post ID
                               (image, title, author, date, categories, content; loading / error + retry /
                               not-found / no-content states), ArticleContent = renders the parsed blocks,
                               SavedArticlesScreen + SavedArticleCard = the Saved News list (read from SQLite;
                               loading / error + retry / empty; open, remove), SavedArticlesHeaderButton =
                               bookmark icon in the News list header, useSavedArticle = reads one stored
                               snapshot so Article Detail opens it with no network (route param `fromSaved`)
    Tools/                     ToolsScreen (catalogue, search, layout switch), ToolCard and ToolGridCard
    Calculator/                CalculatorScreen builds its navigation from the SAVED calculator
                               settings in Redux and sets the header title (calculatorLabels.ts),
                               CalculatorGroupView = a group's selector (only when 2+ are enabled),
                               + one folder per calculator
      InterestCalculator/        InterestCalculatorView (Simple / Compound selector),
                                 InterestCalculatorForm = the ONE Interest UI used by both types,
                                 interestCalculatorConfig.ts (InterestType, the InterestEngine
                                 boundary and INTEREST_CALCULATOR_CONFIGS: Simple has the Simple
                                 Interest engine, Compound has the Compound engine), interestForm.ts, interestModeText.ts (per-mode title, interest label, share file name)
                                 (engine-injected form reducer), SimpleInterestView and
                                 CompoundInterestView (thin wrappers that pick a config),
                                 SimpleInterestResultCard, error-message mapping,
                                 simpleInterestDisplay.ts = the displayed text shared by the card
                                 and the copied summary, simpleInterestSummary.ts = plain-text summary
      history/                   CalculationHistory = the shared history list; InterestHistory,
                                 LandHistory and BasicCalculatorHistory adapt it to each calculator;
                                 `*HistoryUtils.ts` build and parse the saved records (the suffix
                                 keeps their names distinct from the components on case-insensitive
                                 filesystems)
      AgeCalculator/             AgeCalculatorView, AdAgeView, BsAgeView
      LandCalculator/            LandCalculatorView, TeraiLandView, HillMountainLandView
      BasicCalculator/           BasicCalculatorView (display + keypad; a feature of this app),
                                 CalculatorKeypad, keypadLayout.ts (key rows: C, DEL, mod, ÷ ...)
    AppUpdate/                 AppUpdateHost (update prompt, progress banner, restart prompt; mounted in AppBootstrap) and useUpdateStatusText.
    Settings/                  SettingsScreen (also: AppSection = the "App" group with the version and Check for Updates; "Startup screen" selector Home/News/Calculator; AboutSupportSection = the "About & Support" group at the bottom (Share App opens the native share sheet; About Madheshi and Help & FAQ open their screens; Privacy Policy opens the official page `PRIVACY_POLICY_URL` (`features/about/links.ts`, https://madheshi.com/privacy-policy/) through `openExternalLink`, with a copied/failed message under the group; the policy text is never copied into the app; any row without an opener is disabled "Coming soon" in `useOpeners`, so there are no placeholder screens, dead taps or guessed URLs; Website/Facebook links belong inside About Madheshi, not Settings); Saved News entry -> News stack `SavedArticles`; "show bookmarks icon" switch), CalculatorSettingsScreen (draft until Save),
                               InterestRateSettingsSection (per-calculator rate entry; applies at once)
  storage/                   SQLite: connection, versioned migrations, repositories (preferencesRepository;
                               bookmarksRepository = table `article_bookmarks`, migration 2;
                               newsCacheRepository = tables `news_feed_cache` + `news_article_cache`, migration 3,
                               and `news_category_cache`, migration 5;
                               historyRepository = table `calculation_history`, migration 4: one row per
                               calculation, always scoped by `calculator_type`, with a unique
                               (calculator_type, fingerprint) key, pin state, tombstone `deleted_at` and a
                               nullable `account_id` kept for future sync; local only)
  store/                     Redux store factory and typed hooks
  test-utils/                Jest helpers (real SQLite via node:sqlite, fakeClipboard, fakeWordPress = fake
                               WordPress API + fixtures, launchApp = the real app on a test database); not shipped
  theme/                     Color tokens, light/dark themes, navigation theme, hooks
  types/                     Shared domain types and constants
```

## Rules

- **Redux owns live state; SQLite owns durable state.** Components read Redux and
  dispatch thunks. They never call SQLite. A change updates Redux immediately,
  then is written to SQLite asynchronously. A failed write sets an error flag in
  Redux (shown in Settings) instead of being ignored.
- **Preference writes are ordered.** The repository runs writes one after another in
  the order requested, so a slow older write can never overwrite a newer selection.
- **Bookmarks are their own data domain.** `article_bookmarks` holds one row per saved
  article: a complete JSON article snapshot (`snapshot`, versioned by `snapshot_version`)
  and `saved_at`, the time it was FIRST saved (saving again refreshes the snapshot and
  keeps it). It has no foreign key or trigger to any news cache, so automatic cache
  cleanup can never delete a bookmark; only `remove` does. Bookmark writes are ordered
  like preference writes. A damaged snapshot is read as "none" (and saving again repairs it).
- **The offline news cache is separate and evictable** (migration 3). `news_feed_cache`
  holds the last fetched feed posts in feed order (replaced in one transaction on every
  successful fetch, at most 50); `news_article_cache` holds each article that was opened
  (full snapshot, the 30 most recent kept). Neither table references `article_bookmarks`.
  Cache writes are best effort and ordered; a cache read/write failure is never shown as
  an error. `src/features/newsCache` is the Redux side (`loadCachedFeed`, `saveCachedFeed`,
  `loadCachedArticle`, `saveCachedArticle`). `useNewsFeed` shows the cached feed while the
  first request runs or when it fails (with a "could not refresh" notice only when the
  request failed); Article Detail falls back to the cached article on a network/server
  error (never on "not found"). Saved News never reads this cache.
- **News search and categories** (Issue #166). Online, WordPress filters (`search`,
  `categories`); each combination is its own RTK Query entry, starts at page 1 and never
  replaces the saved feed. A category matches only posts assigned to it directly, not to
  its subcategories. Only after a transport failure or timeout is the saved feed (at most
  50 posts; title and excerpt) filtered on the device, with no further requests until a
  refresh or retry. HTTP errors show the usual error and retry. The eligible categories are
  stored in `news_category_cache` and replaced only after every page was read.
  Known limits: offline, a refresh or retry shows the loading state until the request
  fails; choosing "All" offline asks the server once; an offline result opens in full only
  if the article cache or Saved News still holds it. A version older than migration 5
  cannot open the upgraded database.
- **Tools tab** (Issue #168). `src/features/tools/catalogue.ts` is the only list of tools
  (IDs, order, translation keys, icon, keywords, availability); `searchTools` groups it for
  the screen and for later layouts. The tab is a stack: `ToolsList`, then the existing
  `Calculators` screen. Its route name stays `Calculator` because that value is saved as a
  startup screen. The List/Grid choice (`LayoutToggle`, Grid when nothing is saved) is the `toolsLayout` preference; `gridColumns` sets the
  column count from the width and text size. Tapping a tool whose calculators are turned off asks before turning them on.
- **Storage is behind repositories** (`src/storage`). The native driver is
  imported in exactly one file (`database.ts`). Schema changes are new entries in
  `migrations.ts`; never edit a released migration.
- **Startup screen.** The `startupScreen` preference (`Home` | `News` | `Calculator`,
  default `Home`) is one more row in the existing `preferences` table, loaded by
  `hydratePreferences` before the app UI renders and changed by `setStartupScreen`
  (Redux first, then SQLite; no migration needed). `TabNavigator` reads it ONCE at
  first mount (a `useRef`) as `initialRouteName`, so it applies on a cold start only:
  changing the setting while running, switching tabs or returning to the app never
  moves the tab. Missing, invalid or unavailable values (including `Settings` or a
  nested screen name) load as `null` and fall back to `Home`. Settings is not an option.
- **Calculator settings: draft vs saved.** Calculator Settings edits a local draft;
  only Save writes it to Redux (`saveCalculatorSettings`) and then to SQLite, in the
  existing `preferences` table under `calculatorsEnabled` (one JSON row, so the seven
  switches are saved as a unit) and `calculatorActive` (last selected). No migration
  was needed. The Calculator screen only ever reads the saved state, and an all-off
  selection is never saved (Basic Calculator is turned on instead).
- **Colors come from theme tokens** (`useAppTheme`, `useThemedStyles`), never
  hard-coded hex values in components.
- **Strings come from `src/i18n/resources`.** Add every new key to `en.ts` and
  `np.ts`; the compiler fails if Nepali is missing one.
- **Digits are localized for display only, in one place** (`src/i18n/localizeDigits.ts`).
  In Nepali, `translate()`/`t()`, `TextField`/`MaskedField` (display and
  placeholder), `Dropdown` (field and rows) and `useTranslation().formatDigits`
  show Devanagari digits (०-९); English is unchanged. Values, input state,
  `YYYY/MM/DD` strings, calculation inputs, storage, API data and test ids stay
  ASCII; inputs accept either kind of digit and report ASCII. Screens format
  composed result text with `formatDigits`; do not add other converters.
- **Icons go through `components/common/Icon`.**
- **Dependencies are injected** into the store (`createAppStore`) so tests can use
  a fake or a Node SQLite database instead of the device driver.
- New features follow the same shape: `features/<name>/` for state, `screens/<Name>/`
  for UI, a storage repository only when data must persist.
