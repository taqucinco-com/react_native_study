import type { BatteryReader } from '@/domain/battery/batteryReader'

import NativeBattery from '../../../specs/NativeBattery'

export const nativeBatteryReader: BatteryReader = {
  getLevel: async () => (await NativeBattery?.getBatteryLevel()) ?? null,
}
