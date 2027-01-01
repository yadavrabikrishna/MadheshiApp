package com.madheshi.browser

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.madheshi.specs.NativeExternalBrowserSpec

class ExternalBrowserPackage : BaseReactPackage() {

  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
      if (name == NativeExternalBrowserSpec.NAME) ExternalBrowserModule(reactContext) else null

  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    mapOf(
        NativeExternalBrowserSpec.NAME to
            ReactModuleInfo(
                name = NativeExternalBrowserSpec.NAME,
                className = NativeExternalBrowserSpec.NAME,
                canOverrideExistingModule = false,
                needsEagerInit = false,
                isCxxModule = false,
                isTurboModule = true,
            ))
  }
}
