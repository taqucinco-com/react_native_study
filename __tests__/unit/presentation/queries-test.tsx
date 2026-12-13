import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react-native'
import type { ReactNode } from 'react'

import { PokeBallReaderProvider, usePokeBallReader } from '@/di/pokeBallReader'
import { PokeBallUseCaseProvider } from '@/di/pokeBallUseCase'
import {
  pokemonListOptions,
  usePokemonList,
  useRefreshPokemonList,
} from '@/entities/pokemon/api/pokemonQueries'
import { PokemonRepositoryProvider } from '@/entities/pokemon/api/pokemonRepositoryContext'
import {
  useCapturedPokemons,
  useTogglePokeBallMutation,
} from '@/presentation/queries/pokeBallQueries'
import { createSnackbarStore, SnackbarProvider } from '@/shared/ui/snackbarStore'
import { createPokeBallUseCase } from '@/usecase/pokeball/pokeBallUseCase'

import {
  createFakeAnalytics,
  createFakeSummaryPublisher,
  createInMemoryPokeBallRepository,
  fakePokemonRepository,
  pokemon,
} from '../support/fakes'

// テストごとに新しい依存を作り、状態が漏れないようにする
function setup(initialIds: number[] = []) {
  const repository = createInMemoryPokeBallRepository(initialIds.map(pokemon))
  const analytics = createFakeAnalytics()
  const pokeBall = createPokeBallUseCase(repository, analytics, createFakeSummaryPublisher())
  const snackbar = createSnackbarStore()
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <PokeBallReaderProvider value={repository}>
      <PokeBallUseCaseProvider value={pokeBall}>
        <QueryClientProvider client={client}>
          <SnackbarProvider store={snackbar}>{children}</SnackbarProvider>
        </QueryClientProvider>
      </PokeBallUseCaseProvider>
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

describe('一覧の引っ張って更新', () => {
  afterEach(() => onlineManager.setOnline(true))

  // 2ページ読み込んだ状態を作る
  async function loadTwoPages() {
    const getList = jest.fn(async (_limit: number, offset: number) => ({
      count: 120,
      results: [pokemon(offset + 1)],
    }))
    const { snackbar, wrapper: Base } = setup()
    const repository = { ...fakePokemonRepository, getList }
    const wrapper = ({ children }: { children: ReactNode }) => (
      <PokemonRepositoryProvider value={repository}>
        <Base>{children}</Base>
      </PokemonRepositoryProvider>
    )
    const { result } = await renderHook(
      () => ({ list: usePokemonList(), pull: useRefreshPokemonList() }),
      { wrapper },
    )
    await waitFor(() => expect(result.current.list.data?.pages).toHaveLength(1))
    await act(() => result.current.list.fetchNextPage())
    await waitFor(() => expect(result.current.list.data?.pages).toHaveLength(2))
    getList.mockClear()
    return { result, getList, snackbar }
  }

  it('後続ページを破棄し、先頭ページだけを取り直す', async () => {
    const { result, getList } = await loadTwoPages()
    getList.mockResolvedValueOnce({ count: 120, results: [pokemon(999)] })

    await act(() => result.current.pull.refresh())

    await waitFor(() =>
      expect(result.current.list.data?.pages).toEqual([{ count: 120, results: [pokemon(999)] }]),
    )
    expect(getList.mock.calls.map(([, offset]) => offset)).toEqual([0])
    expect(result.current.pull.isRefreshing).toBe(false)
  })

  it('失敗したら通知し、先頭ページは表示し続ける', async () => {
    const { result, getList, snackbar } = await loadTwoPages()
    getList.mockRejectedValueOnce(new Error('network'))

    await act(() => result.current.pull.refresh())

    await waitFor(() => expect(result.current.list.data?.pages).toHaveLength(1))
    expect(snackbar.getState().snackbar?.message).toBe('更新に失敗しました。')
  })

  it('オフラインではキャッシュを破棄せず、取得もしない', async () => {
    const { result, getList, snackbar } = await loadTwoPages()
    onlineManager.setOnline(false)

    await act(() => result.current.pull.refresh())

    expect(getList).not.toHaveBeenCalled()
    expect(result.current.list.data?.pages).toHaveLength(2)
    expect(snackbar.getState().snackbar?.message).toBe('オフラインです。')
  })
})

describe('pokemonListOptions', () => {
  const { getNextPageParam } = pokemonListOptions(fakePokemonRepository)

  it('残りがあれば次の offset を返し、なければ undefined', () => {
    const page = { count: 120, results: [] }

    expect(getNextPageParam(page, [page], 0, [0])).toBe(50)
    expect(getNextPageParam(page, [page], 100, [100])).toBeUndefined()
  })
})
