import { queryOptions, useQuery } from '@tanstack/react-query'

import { usePokeBallReader } from './pokeBallReaderContext'
import type { PokeBallReader } from '../model/pokeBallRepository'

export const pokeBallKey = ['pokeBall'] as const

export const pokeBallOptions = (reader: PokeBallReader) =>
  queryOptions({
    queryKey: pokeBallKey,
    queryFn: () => reader.getAll(),
    networkMode: 'always', // ローカル DB はオフラインでも読める
    staleTime: Infinity, // 書き込みは command の mutation だけなので、invalidate で更新する
  })

export function useCapturedPokemons() {
  const reader = usePokeBallReader()
  return useQuery(pokeBallOptions(reader))
}
