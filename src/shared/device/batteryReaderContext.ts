import { createDependency } from '@/shared/lib'

import type { BatteryReader } from './batteryReader'

const [BatteryReaderContext, useBatteryReader] = createDependency<BatteryReader>('BatteryReader')

export const BatteryReaderProvider = BatteryReaderContext
export { useBatteryReader }
