import type { TurboModule } from 'react-native'
import { TurboModuleRegistry } from 'react-native'

// Codegen がこの定義から Kotlin の基底クラス(NativeBatterySpec)を生成する
export interface Spec extends TurboModule {
  /** 電池残量(0〜100) */
  getBatteryLevel(): Promise<number>
}

// Android 以外と Expo Go には実装がないので、getEnforcing で落とさず null にする
export default TurboModuleRegistry.get<Spec>('NativeBattery')
