import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react-native'
import type { ReactNode } from 'react'

import { useBatteryLevel } from '@/shared/device/batteryQueries'
import type { BatteryReader } from '@/shared/device/batteryReader'
import { BatteryReaderProvider } from '@/shared/device/batteryReaderContext'

function createWrapper(reader: BatteryReader) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  })
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <BatteryReaderProvider value={reader}>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </BatteryReaderProvider>
    )
  }
  return Wrapper
}

describe('電池残量の query', () => {
  afterEach(() => onlineManager.setOnline(true))

  it('オフラインでも読み取る', async () => {
    onlineManager.setOnline(false)
    const wrapper = createWrapper({ getLevel: async () => 80 })
    const { result } = await renderHook(useBatteryLevel, { wrapper })

    await waitFor(() => expect(result.current.data).toBe(80))
  })

  it('読み取りに失敗するとエラーになる', async () => {
    const wrapper = createWrapper({
      getLevel: async () => {
        throw new Error('読み取り失敗')
      },
    })
    const { result } = await renderHook(useBatteryLevel, { wrapper })

    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})
