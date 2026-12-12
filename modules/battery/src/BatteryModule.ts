import { NativeModule, requireOptionalNativeModule } from 'expo'

declare class BatteryModule extends NativeModule {
  /** 電池残量(0〜100)。端末から取得できないときは null */
  getBatteryLevelAsync(): Promise<number | null>
}

// Expo Go と web にはこのモジュールが入っていないので、requireNativeModule で落とさず null にする
export default requireOptionalNativeModule<BatteryModule>('Battery')
