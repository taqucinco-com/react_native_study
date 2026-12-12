import type { BatteryReader } from '@/domain/battery/batteryReader'

import BatteryModule from '../../../modules/battery/src/BatteryModule'

export const nativeBatteryReader: BatteryReader = {
  getLevel: async () => (await BatteryModule?.getBatteryLevelAsync()) ?? null,
}
