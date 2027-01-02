package com.madheshi.review

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.google.android.play.core.review.ReviewManagerFactory
import com.madheshi.specs.NativeInAppReviewSpec

/**
 * Wraps Google's official Play In-App Review API.
 *
 * Resolves `true` when `launchReviewFlow` finishes without an API error.
 * Per Google Play policy, the API does not report whether the dialog was shown
 * or whether the user submitted a rating. Resolves `false` if there is no
 * active Activity or if the Play Review API is unavailable / fails.
 */
class InAppReviewModule(context: ReactApplicationContext) :
    NativeInAppReviewSpec(context) {

  override fun requestReview(promise: Promise) {
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.resolve(false)
      return
    }

    try {
      val manager = ReviewManagerFactory.create(activity)
      manager
          .requestReviewFlow()
          .addOnCompleteListener { requestTask ->
            if (!requestTask.isSuccessful) {
              promise.resolve(false)
              return@addOnCompleteListener
            }

            val reviewInfo = requestTask.result
            manager
                .launchReviewFlow(activity, reviewInfo)
                .addOnCompleteListener { promise.resolve(true) }
                .addOnFailureListener { promise.resolve(false) }
          }
          .addOnFailureListener { promise.resolve(false) }
    } catch (e: Exception) {
      promise.resolve(false)
    }
  }
}
