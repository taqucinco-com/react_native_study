import {
  infiniteQueryOptions,
  onlineManager,
  queryOptions,
  useInfiniteQuery,
  useQueries,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query'
import { useState } from 'react'

import { pokemonIdFromUrl } from '@/shared/api'
import { useSnackbar } from '@/shared/ui'

import { usePokemonRepository } from './pokemonRepositoryContext'
import type { PokemonDetail, PokemonResource } from '../model/pokemon'
import type { PokemonRepository } from '../model/pokemonRepository'

export const PAGE_SIZE = 50

export const pokemonListOptions = (repository: PokemonRepository) =>
  infiniteQueryOptions({
    queryKey: ['pokemon', 'list'],
    queryFn: ({ pageParam, signal }) => repository.getList(PAGE_SIZE, pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (lastPage, _pages, offset) =>
      offset + PAGE_SIZE < lastPage.count ? offset + PAGE_SIZE : undefined,
  })

export const pokemonDetailOptions = (repository: PokemonRepository, id: number) =>
  queryOptions({
    queryKey: ['pokemon', 'detail', id],
    queryFn: ({ signal }) => repository.getPokemon(id, signal),
    staleTime: Infinity, // ポケモンの詳細は変わらないものとして扱う
  })

export function usePokemonList() {
  const repository = usePokemonRepository()
  return useInfiniteQuery(pokemonListOptions(repository))
}

/** 引っ張って更新: 読み込み済みのページを破棄し、先頭ページから取り直す */
export function useRefreshPokemonList() {
  const repository = usePokemonRepository()
  const queryClient = useQueryClient()
  const show = useSnackbar((state) => state.show)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const refresh = async () => {
    // オフラインでは取り直せないので、表示中のキャッシュを残す
    if (!onlineManager.isOnline()) {
      show('オフラインです。')
      return
    }

    const { queryKey } = pokemonListOptions(repository)
    setIsRefreshing(true)
    try {
      // 取得中の次ページが、破棄した後のキャッシュに書き込まれないようにする
      await queryClient.cancelQueries({ queryKey })
      // 空にはせず先頭ページだけ残す(取得中も一覧を表示し、リクエストは1回で済む)
      queryClient.setQueryData(
        queryKey,
        (data) =>
          data && { pages: data.pages.slice(0, 1), pageParams: data.pageParams.slice(0, 1) },
      )
      await queryClient.refetchQueries({ queryKey, exact: true }, { throwOnError: true })
    } catch {
      show('更新に失敗しました。')
    } finally {
      setIsRefreshing(false)
    }
  }

  return { isRefreshing, refresh }
}

// コンポーネントの外に定義して参照を固定し、結果が変わったときだけ再計算させる
function combineDetails(results: UseQueryResult<PokemonDetail>[]) {
  return {
    pokemons: results.flatMap((result) => (result.data ? [result.data] : [])),
    isPending: results.some((result) => result.isPending),
    isPaused: results.some((result) => result.isPending && result.fetchStatus === 'paused'),
    isError: results.some((result) => result.isError),
    refetchFailed: () => {
      results.filter((result) => result.isError).forEach((result) => void result.refetch())
    },
  }
}

export function usePokemonDetails(resources: PokemonResource[]) {
  const repository = usePokemonRepository()
  const ids = resources.map(({ url }) => pokemonIdFromUrl(url)).filter((id) => id !== null)

  return useQueries({
    queries: ids.map((id) => pokemonDetailOptions(repository, id)),
    combine: combineDetails,
  })
}
