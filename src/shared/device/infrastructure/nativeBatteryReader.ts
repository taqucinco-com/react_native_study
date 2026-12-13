import type { BatteryReader } from '../batteryReader'
import BatteryModule from '../../../../modules/battery/src/BatteryModule'

export const nativeBatteryReader: BatteryReader = {
  getLevel: async () => (await BatteryModule?.getBatteryLevelAsync()) ?? null,
}
