import BatteryModule from '@/modules/battery/src/BatteryModule'

import type { BatteryReader } from './batteryReader'

export const nativeBatteryReader: BatteryReader = {
  getLevel: async () => (await BatteryModule?.getBatteryLevelAsync()) ?? null,
}
