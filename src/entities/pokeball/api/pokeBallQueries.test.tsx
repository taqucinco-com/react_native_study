import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react-native'
import type { ReactNode } from 'react'

import { pokemon } from '../../../../__tests__/support/fakes'
import { pokeBallKey, pokeBallOptions, useCapturedPokemons } from './pokeBallQueries'
import { PokeBallReaderProvider } from './pokeBallReaderContext'
import type { PokeBallReader } from './pokeBallRepository'

// テストごとに新しい QueryClient を作り、キャッシュが漏れないようにする
function createWrapper(reader: PokeBallReader) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  })
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <PokeBallReaderProvider value={reader}>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </PokeBallReaderProvider>
    )
  }
  return { client, wrapper: Wrapper }
}

describe('捕獲済みの一覧の query', () => {
  afterEach(() => onlineManager.setOnline(true))

  it('保存先から捕獲済みの一覧を読む', async () => {
    const { wrapper } = createWrapper({ getAll: async () => [pokemon(1), pokemon(2)] })
    const { result } = await renderHook(useCapturedPokemons, { wrapper })

    await waitFor(() => expect(result.current.data).toEqual([pokemon(1), pokemon(2)]))
  })

  it('端末の保存先なので、オフラインでも読む', async () => {
    onlineManager.setOnline(false)
    const { wrapper } = createWrapper({ getAll: async () => [pokemon(1)] })
    const { result } = await renderHook(useCapturedPokemons, { wrapper })

    await waitFor(() => expect(result.current.data).toEqual([pokemon(1)]))
    expect(result.current.fetchStatus).not.toBe('paused')
  })

  it('一度読んだら、画面を開き直しても読み直さない(更新は書き込みの後の invalidate だけ)', async () => {
    const getAll = jest.fn(async () => [pokemon(1)])
    const { wrapper } = createWrapper({ getAll })

    const first = await renderHook(useCapturedPokemons, { wrapper })
    await waitFor(() => expect(first.result.current.data).toEqual([pokemon(1)]))
    await first.unmount()
    const second = await renderHook(useCapturedPokemons, { wrapper })

    expect(second.result.current.data).toEqual([pokemon(1)])
    expect(getAll).toHaveBeenCalledTimes(1)
  })

  it('invalidate すると読み直す', async () => {
    const getAll = jest.fn(async () => [pokemon(1)])
    const { client, wrapper } = createWrapper({ getAll })
    const { result } = await renderHook(useCapturedPokemons, { wrapper })
    await waitFor(() => expect(result.current.data).toEqual([pokemon(1)]))

    getAll.mockResolvedValueOnce([pokemon(1), pokemon(2)])
    await client.invalidateQueries({ queryKey: pokeBallKey })

    await waitFor(() => expect(result.current.data).toEqual([pokemon(1), pokemon(2)]))
    expect(getAll).toHaveBeenCalledTimes(2)
  })

  it('読み取りに失敗するとエラーになる', async () => {
    const { wrapper } = createWrapper({
      getAll: async () => {
        throw new Error('読み取り失敗')
      },
    })
    const { result } = await renderHook(useCapturedPokemons, { wrapper })

    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})

describe('pokeBallOptions', () => {
  it('query key は pokeBallKey(mutation の invalidate と同じもの)', () => {
    expect(pokeBallOptions({ getAll: async () => [] }).queryKey).toEqual(pokeBallKey)
  })
})
