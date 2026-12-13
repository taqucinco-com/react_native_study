import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react-native'
import type { ReactNode } from 'react'

import { useCapturedPokemons } from '@/entities/pokeball/api/pokeBallQueries'
import {
  PokeBallReaderProvider,
  usePokeBallReader,
} from '@/entities/pokeball/api/pokeBallReaderContext'
import { useTogglePokeBallMutation } from '@/features/pokeball/model/pokeBallMutations'
import { PokeBallCommandProvider } from '@/features/pokeball/model/pokeBallCommandContext'
import { createPokeBallCommand } from '@/features/pokeball/model/pokeBallCommand'
import { createSnackbarStore, SnackbarProvider } from '@/shared/ui/snackbarStore'

import {
  createFakeAnalytics,
  createFakeSummaryPublisher,
  createInMemoryPokeBallRepository,
  pokemon,
} from '../../../../__tests__/support/fakes'

// テストごとに新しい依存を作り、状態が漏れないようにする
function setup(initialIds: number[] = []) {
  const repository = createInMemoryPokeBallRepository(initialIds.map(pokemon))
  const analytics = createFakeAnalytics()
  const pokeBall = createPokeBallCommand(repository, analytics, createFakeSummaryPublisher())
  const snackbar = createSnackbarStore()
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <PokeBallReaderProvider value={repository}>
      <PokeBallCommandProvider value={pokeBall}>
        <QueryClientProvider client={client}>
          <SnackbarProvider store={snackbar}>{children}</SnackbarProvider>
        </QueryClientProvider>
      </PokeBallCommandProvider>
    </PokeBallReaderProvider>
  )
  return { repository, snackbar, wrapper }
}

const useSubject = () => ({ captured: useCapturedPokemons(), toggle: useTogglePokeBallMutation() })

describe('捕獲の mutation', () => {
  it('成功するとキャッシュが更新され、通知を出す', async () => {
    const { snackbar, wrapper } = setup()
    const { result } = await renderHook(useSubject, { wrapper })

    await act(() => result.current.toggle.mutateAsync(pokemon(1)))

    await waitFor(() => expect(result.current.captured.data).toEqual([pokemon(1)]))
    expect(snackbar.getState().snackbar?.message).toBe('pokemon-1を捕獲しました。')
  })

  it('同時に実行しても直列になり、3匹を超えない', async () => {
    const { repository, snackbar, wrapper } = setup([1, 2])
    const { result } = await renderHook(useSubject, { wrapper })

    await act(async () => {
      await Promise.allSettled([
        result.current.toggle.mutateAsync(pokemon(3)),
        result.current.toggle.mutateAsync(pokemon(4)),
      ])
    })

    await expect(repository.getAll()).resolves.toHaveLength(3)
    expect(snackbar.getState().snackbar?.message).toBe('モンスターボールへの捕獲は3匹までです。')
  })
})

describe('依存の渡し忘れ', () => {
  it('Provider がなければエラーにする', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})

    await expect(renderHook(usePokeBallReader)).rejects.toThrow(
      'PokeBallReader が提供されていません。',
    )

    jest.restoreAllMocks()
  })
})
