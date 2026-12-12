import type { BatteryReader } from '@/domain/battery/batteryReader'

import { createDependency } from './createDependency'

const [BatteryReaderContext, useBatteryReader] = createDependency<BatteryReader>('BatteryReader')

export const BatteryReaderProvider = BatteryReaderContext
export { useBatteryReader }
