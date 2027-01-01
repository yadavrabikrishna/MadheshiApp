package com.madheshi.browser

import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.madheshi.specs.NativeExternalBrowserSpec

/**
 * Opens a web address in a browser. The intent names the browser's package, so
 * Android cannot route a madheshi.com address back to this app.
 */
class ExternalBrowserModule(context: ReactApplicationContext) :
    NativeExternalBrowserSpec(context) {

  override fun open(url: String, promise: Promise) {
    val uri = Uri.parse(url)
    val browser = if (uri.scheme == "https" || uri.scheme == "http") findBrowser() else null
    if (browser == null) {
      promise.resolve(false)
      return
    }
    val intent =
        Intent(Intent.ACTION_VIEW, uri)
            .addCategory(Intent.CATEGORY_BROWSABLE)
            .setPackage(browser)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    try {
      reactApplicationContext.startActivity(intent)
      promise.resolve(true)
    } catch (e: ActivityNotFoundException) {
      promise.resolve(false)
    }
  }

  /** The default browser, else any browser. Probes with an unrelated host. */
  @Suppress("DEPRECATION") // The Int-flag overloads are needed below API 33.
  private fun findBrowser(): String? {
    val packageManager = reactApplicationContext.packageManager
    val probe =
        Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com"))
            .addCategory(Intent.CATEGORY_BROWSABLE)
    val preferred =
        packageManager
            .resolveActivity(probe, PackageManager.MATCH_DEFAULT_ONLY)
            ?.activityInfo
            ?.packageName
    val browsers =
        packageManager
            .queryIntentActivities(probe, PackageManager.MATCH_ALL)
            .map { it.activityInfo.packageName }
            .filter { it != reactApplicationContext.packageName }
    // `preferred` can be the system chooser, which is not in the list.
    return browsers.firstOrNull { it == preferred } ?: browsers.firstOrNull()
  }
}
