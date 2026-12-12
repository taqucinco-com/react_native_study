package com.anonymous.rn.battery

import android.content.Context
import android.os.BatteryManager
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext

class BatteryModule(reactContext: ReactApplicationContext) : NativeBatterySpec(reactContext) {

  override fun getName() = NAME

  // Flutter の MethodChannel に相当する。JS からの呼び出しに、Promise で非同期に結果を返す
  override fun getBatteryLevel(promise: Promise) {
    val batteryManager =
      reactApplicationContext.getSystemService(Context.BATTERY_SERVICE) as BatteryManager
    // 0〜100 の整数。JS の number は Double で渡す
    promise.resolve(batteryManager.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY).toDouble())
  }

  companion object {
    const val NAME = "NativeBattery"
  }
}
