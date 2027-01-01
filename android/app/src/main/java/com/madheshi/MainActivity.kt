package com.madheshi

import android.content.Intent
import android.os.Bundle
import com.swmansion.rnscreens.fragment.restoration.RNScreensFragmentFactory
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "Madheshi"

  /**
   * Returns the instance of the [ReactActivityDelegate].
   */

   override fun onCreate(savedInstanceState: Bundle?) {
    // A recreated activity, or one reopened from Recents, still carries the old
    // link. Drop it so an article the user already left does not open again.
    val fromHistory = (intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0
    if (savedInstanceState != null || fromHistory) {
      intent.data = null
    }
    supportFragmentManager.fragmentFactory = RNScreensFragmentFactory()
    super.onCreate(savedInstanceState)
  }
  
  // A link opening the running activity replaces the intent it was started with,
  // so `Linking.getInitialURL` still finds it if React is not ready to receive
  // the event (React Native drops a new intent until its context exists).
  override fun onNewIntent(intent: Intent) {
    setIntent(intent)
    super.onNewIntent(intent)
  }

  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName)
}
