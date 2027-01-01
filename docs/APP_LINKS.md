# Android App Links

The authoritative description of how `https://madheshi.com` links open in the Madheshi app.

**Status (2027-01-01):** implemented on branch `feat/android-app-links`; not merged. Covered by Jest only. It has **not** been compiled for Android, tested on a device, or verified against the deployed website.

## Purpose and scope

A shared article link opens in the app's Article Detail screen, using the existing WordPress permalinks (`https://madheshi.com/<slug>/`). Nothing on the website changes except one JSON file. Android only; iOS Universal Links are not implemented. No new JavaScript dependency is used.

## Supported addresses

| Address                                                              | Result              |
| -------------------------------------------------------------------- | ------------------- |
| `https://madheshi.com/<slug>/` or `/<slug>` that is a published post | Article Detail      |
| A known page or category (`NON_ARTICLE_SLUGS`)                       | Browser, no request |
| Any other page, unknown slug, or ambiguous match                     | Browser             |
| `/`, two or more segments, or a segment containing `.`               | Browser             |
| `http://`, `www.`, subdomains, other hosts, a port or `user@`        | Not handled         |

Query strings and fragments are allowed; the address is handed to the browser unchanged.

## How a link travels

1. `AndroidManifest.xml` decides whether Android may offer the link to the app.
2. `useIncomingArticleLink` (above `AppBootstrap`) receives it on a cold start (`Linking.getInitialURL`) or while running (the `url` event).
3. `parseArticleUrl` extracts a single-segment slug.
4. `ArticleLinkHandler` asks WordPress what the slug is and opens Article Detail or the browser.

## Intent filters

Two `activity-alias` entries target `MainActivity`, both with `autoVerify`. Boolean resources enable exactly one:

| Alias                  | Resource                    | `values` (Android 11 and older) | `values-v31` (Android 12+) | Matches                                        |
| ---------------------- | --------------------------- | ------------------------------- | -------------------------- | ---------------------------------------------- |
| `.SiteLinkAlias`       | `site_links_single_segment` | `false`                         | `true`                     | `pathAdvancedPattern` `/[^/.]+` and `/[^/.]+/` |
| `.SiteLinkLegacyAlias` | `site_links_any_path`       | `true`                          | `false`                    | `pathPattern` `/..*` (anything but `/`)        |

`pathAdvancedPattern` needs API 31. On older versions the app also receives categories, tags and files, and hands them back. Keep the manifest, `parseArticleUrl` and the website file in step; `__tests__/AndroidAppLinksConfig.test.ts` checks the resources and filters.

`MainActivity` uses `singleTask`. `onNewIntent` calls `setIntent`, so a link that arrives before React is ready is still returned by `getInitialURL`. `onCreate` drops the data of a recreated activity or one reopened from Recents, so an old article does not reopen.

## Android 15+ dynamic rules and `assetlinks.json`

- Repository file: `website/assetlinks.json` (the only copy; do not add another).
- Deploy to: `https://madheshi.com/.well-known/assetlinks.json`, over HTTPS, status 200, `Content-Type: application/json`, **no redirect**, and reachable without a login, bot check or firewall rule.

`relation_extensions.delegate_permission/common.handle_all_urls.dynamic_app_link_components` excludes every `NON_ARTICLE_SLUGS` entry (with and without the final slash) and then includes `*`. Order matters: exclusions first. Android 15+ devices with Google services re-read these rules periodically, so the exclusion list can change without an app release, within what the manifest declares. A test keeps the file's exclusions equal to `NON_ARTICLE_SLUGS`. A new page or category need not be listed: WordPress classifies it and the app hands it back.

### Certificate fingerprints

The file must list the SHA-256 of every certificate that signs the installed app. With Play App Signing this is the **app signing key**, not the upload key or a debug key. Copy the values from Play Console > Protected with Play > Play Store protection > Manage Play app signing. With quantum-ready signing, or after a key upgrade, Play shows more than one certificate; list all that it shows ([Play Console Help](https://support.google.com/googleplay/android-developer/answer/9842756)).

The file currently holds three fingerprints added by the owner. They have not been checked here against Play Console or the live website. A debug build is signed with a different key, so it does not verify; see "Device testing".

## Slug resolution

`newsApi.resolveSlug` requests `posts?slug=` and `pages?slug=` together. Both must succeed.

- One post and no top-level page: article.
- No post: page, or nothing.
- Anything else (several posts, or a post and a top-level page): ambiguous, so the browser.

Child pages are ignored: their address is `/parent/<slug>/`.

## Article Detail navigation

`openArticleDetail` shows the screen inside the News tab with the News list behind it, and pushes a second article so Back returns to the first. A spinner covers the lookup; Android Back dismisses it and cancels the navigation. Only the newest link may navigate, and the Retry and Open in Browser buttons of an older alert do nothing.

## Renamed and deleted articles

When WordPress has nothing under the slug, the app looks for exactly one ID stored for that address (feed cache, opened articles, bookmarks) and asks `posts/{id}`:

| Answer                                | Result                                                 |
| ------------------------------------- | ------------------------------------------------------ |
| The post                              | Opens it (the response is reused, not requested twice) |
| JSON 401, 403, 404 or 410             | "Article not available"                                |
| No network or timeout                 | Network error alert (Retry / Open in Browser)          |
| Other status, or HTML instead of JSON | Server error alert; never treated as deleted           |

With no stored ID, the browser opens and WordPress applies its own redirect.

## Offline and failed lookups

| Lookup failure                                            | Saved copy used?       |
| --------------------------------------------------------- | ---------------------- |
| No network, timeout, 5xx, 408, 429, or an HTML error page | Yes                    |
| Other JSON 4xx (the API refused the request)              | No; server error alert |

Only a copy that Article Detail can show without the network counts: a full article in `news_article_cache`, or a bookmark (opened with `fromSaved`). A post seen only in the feed does not. If the stored copies name two different IDs for the address, neither opens. Nothing new is stored.

A copy already on the device can still open offline after WordPress deleted the article; bookmarks are the user's saved data and are never removed automatically.

## Browser hand-off and loop prevention

`Linking.openURL` would send a `madheshi.com` address straight back to the app. The `ExternalBrowser` TurboModule (`specs/NativeExternalBrowser.ts`, `android/app/src/main/java/com/madheshi/browser/`) starts the intent with an explicit browser package (the default browser, else any). The `<queries>` entry in the manifest makes browsers visible. If no browser exists, an alert shows the address.

The same hand-off is used by the About/Privacy links and by non-article website links inside article text.

## Testing

Automated (`npm test`):

- `__tests__/ArticleLinks.test.tsx`: cold and running links, exclusions, renamed and removed, offline, error answers, stale and overlapping requests, cancel.
- `__tests__/AndroidAppLinksConfig.test.ts`: resources, manifest filters, `onNewIntent` (reads source; runs no Android code).
- `__tests__/ArticleContentLinks.test.tsx`, `__tests__/OpenInBrowser.test.ts`, `src/features/articleLinks/__tests__/parseArticleUrl.test.ts`.

### Device testing

```bash
cd android && ./gradlew :app:installDebug
adb shell am force-stop com.madheshi                       # for the cold-start case
adb shell am start -W -a android.intent.action.VIEW \
  -c android.intent.category.BROWSABLE -d "https://madheshi.com/<slug>/" com.madheshi
```

Naming the package tests the filter and app behaviour without verification. To test as a user would without a verified certificate (Android 12+):

```bash
adb shell pm set-app-links-user-selection --user cur --package com.madheshi true madheshi.com
```

Check on Android 11 or older, 12 to 14, and 15+: cold and running links, a link tapped during startup, Back, the browser hand-off from a category and from Privacy Policy, offline with and without a saved copy, and an in-place update from Android 11 to 12 if possible (it switches which alias is enabled). Whether verification works through an alias enabled by a resource has not been confirmed on a device.

## Production deployment checklist

1. Confirm the fingerprints against Play Console.
2. Upload `website/assetlinks.json` to `/.well-known/assetlinks.json`.
3. `curl -sS -D - https://madheshi.com/.well-known/assetlinks.json` (200, JSON, no redirect, same content).
4. Open `https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://madheshi.com&relation=delegate_permission/common.handle_all_urls`.
5. Install a Play-signed build, then:

```bash
adb shell pm set-app-links --package com.madheshi 0 all
adb shell pm verify-app-links --re-verify com.madheshi
adb shell pm get-app-links com.madheshi                    # madheshi.com: verified
```

6. Tap an article link in another app and run the device checks above.

Deploy the website file before releasing the app, so that verification succeeds at install.

## Troubleshooting

| Symptom                                   | Check                                                                                                                                    |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Links open in the browser                 | `pm get-app-links`; the fingerprint of the installed build; redirects or bot protection on the JSON file; app settings > Open by default |
| `verified` on some devices only           | The app signing certificates listed by Play; Android 17+ uses different keys under quantum-ready signing                                 |
| A page opens in the app, then the browser | Add its slug to `NON_ARTICLE_SLUGS` and to both exclusion forms in `assetlinks.json`                                                     |
| An article opens in the browser           | A top-level page with the same slug; `wp-json/wp/v2/posts?slug=` access                                                                  |
| Works in debug by `adb` only              | Expected: the debug certificate is not listed                                                                                            |
| `./gradlew: Permission denied`            | Use `bash gradlew`                                                                                                                       |
