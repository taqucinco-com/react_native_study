/// <reference types="vite/client" />
import type { Meta, StoryObj } from '@storybook/react-native-web-vite'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'

import BallScreen from '@/app/(tabs)/ball'
import { PokeBallReaderProvider } from '@/di/pokeBallReader'
import { PokeBallUseCaseProvider } from '@/di/pokeBallUseCase'
import { PokemonRepositoryProvider } from '@/di/pokemonRepository'
import type { Analytics } from '@/domain/analytics/analytics'
import type { PokeBallSummaryPublisher } from '@/domain/pokeball/pokeBallSummaryPublisher'
import type { PokemonDetail, PokemonResource } from '@/domain/pokemon/pokemon'
import type { PokemonRepository } from '@/domain/pokemon/pokemonRepository'
import { pokeBallOptions } from '@/presentation/queries/pokeBallQueries'
import { pokemonDetailOptions } from '@/presentation/queries/pokemonQueries'
import { SnackbarProvider } from '@/presentation/stores/snackbarStore'
import { createPokeBallUseCase } from '@/usecase/pokeball/pokeBallUseCase'

import { createInMemoryPokeBallRepository } from '../../__tests__/unit/support/fakes'
import dummyPokemon from '../support/dummy-pokemon.svg'

// 画像はネットワークから読まず、手元のダミーに差し替える
const DETAILS: PokemonDetail[] = [
  { id: 1, name: 'bulbasaur', imageUrl: dummyPokemon },
  { id: 4, name: 'charmander', imageUrl: dummyPokemon },
  { id: 7, name: 'squirtle', imageUrl: dummyPokemon },
]

const toResource = ({ id, name }: PokemonDetail): PokemonResource => ({
  name,
  url: `https://pokeapi.co/api/v2/pokemon/${id}/`,
})

const pokemonRepository: PokemonRepository = {
  getList: async () => ({ count: 0, results: [] }),
  getPokemon: async (id) =>
    DETAILS.find((detail) => detail.id === id) ?? { id, name: '', imageUrl: null },
}

const noopAnalytics: Analytics = { setUserId: () => {}, logEvent: () => {} }
const noopSummaryPublisher: PokeBallSummaryPublisher = { publish: async () => {} }

/** 捕獲済みのポケモンを持つ偽の依存で、ボール画面を描く */
function BallStory({ captured }: { captured: PokemonDetail[] }) {
  const [repository] = useState(() => createInMemoryPokeBallRepository(captured.map(toResource)))
  const [pokeBall] = useState(() =>
    createPokeBallUseCase(repository, noopAnalytics, noopSummaryPublisher),
  )
  const [queryClient] = useState(() => {
    const client = new QueryClient()
    // 撮影で読み込み中の表示が写らないよう、取得済みの状態から始める
    client.setQueryData(pokeBallOptions(repository).queryKey, captured.map(toResource))
    for (const detail of captured) {
      client.setQueryData(pokemonDetailOptions(pokemonRepository, detail.id).queryKey, detail)
    }
    return client
  })

  return (
    <QueryClientProvider client={queryClient}>
      <SnackbarProvider>
        <PokemonRepositoryProvider value={pokemonRepository}>
          <PokeBallReaderProvider value={repository}>
            <PokeBallUseCaseProvider value={pokeBall}>
              <BallScreen />
            </PokeBallUseCaseProvider>
          </PokeBallReaderProvider>
        </PokemonRepositoryProvider>
      </SnackbarProvider>
    </QueryClientProvider>
  )
}

const meta = {
  title: 'ball',
  component: BallScreen,
} satisfies Meta<typeof BallScreen>

export default meta

export const Default: StoryObj<typeof meta> = {
  render: () => <BallStory captured={DETAILS} />,
}

export const Empty: StoryObj<typeof meta> = {
  render: () => <BallStory captured={[]} />,
}
