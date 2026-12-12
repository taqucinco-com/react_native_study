import type { BatteryReader } from '@/domain/battery/batteryReader'

// react-native-web には TurboModuleRegistry がないので、web では specs/ を読み込まない
export const nativeBatteryReader: BatteryReader = {
  getLevel: async () => null,
}
