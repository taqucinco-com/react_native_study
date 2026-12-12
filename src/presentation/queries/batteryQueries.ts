import { queryOptions, useQuery } from '@tanstack/react-query'

import { useBatteryReader } from '@/di/batteryReader'
import type { BatteryReader } from '@/domain/battery/batteryReader'

export const batteryLevelOptions = (reader: BatteryReader) =>
  queryOptions({
    queryKey: ['battery', 'level'],
    queryFn: () => reader.getLevel(),
    networkMode: 'always', // 端末内の値はオフラインでも読める
  })

export function useBatteryLevel() {
  const reader = useBatteryReader()
  return useQuery(batteryLevelOptions(reader))
}
