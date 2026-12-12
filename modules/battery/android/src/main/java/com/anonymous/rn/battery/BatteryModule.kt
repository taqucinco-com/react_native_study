package com.anonymous.rn.battery

import android.content.Context
import android.os.BatteryManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class BatteryModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext)

  override fun definition() = ModuleDefinition {
    Name("Battery")

    // Flutter の MethodChannel に相当する。JS からの呼び出しに、Promise で非同期に結果を返す
    AsyncFunction("getBatteryLevelAsync") {
      val batteryManager = context.getSystemService(Context.BATTERY_SERVICE) as BatteryManager
      // 0〜100 の整数。取得できない端末では Integer.MIN_VALUE が返るので null にする
      batteryManager.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY).takeIf { it in 0..100 }
    }
  }
}
