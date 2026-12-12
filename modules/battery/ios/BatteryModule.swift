import ExpoModulesCore
import UIKit

public class BatteryModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Battery")

    AsyncFunction("getBatteryLevelAsync") { () -> Int? in
      let device = UIDevice.current
      // 監視を有効にしないと、batteryLevel は常に -1 を返す
      device.isBatteryMonitoringEnabled = true
      // 0.0〜1.0。取得できない環境(シミュレータなど)では -1 なので null にする
      let level = device.batteryLevel
      return level < 0 ? nil : Int((level * 100).rounded())
    }
    // UIDevice は UIKit の API なので、メインスレッドで読む(AsyncFunction の既定は別のキュー)
    .runOnQueue(.main)
  }
}
