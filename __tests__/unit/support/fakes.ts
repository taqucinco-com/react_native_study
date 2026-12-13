import type { PokeBallSummary } from '@/entities/pokeball/model/pokeBall'
import type { PokeBallRepository } from '@/entities/pokeball/model/pokeBallRepository'
import type { PokeBallSummaryPublisher } from '@/entities/pokeball/model/pokeBallSummaryPublisher'
import type { PokemonResource } from '@/entities/pokemon/model/pokemon'
import type { PokemonRepository } from '@/entities/pokemon/model/pokemonRepository'
import type { Analytics } from '@/shared/analytics/analytics'

export const pokemon = (id: number): PokemonResource => ({
  name: `pokemon-${id}`,
  url: `https://pokeapi.co/api/v2/pokemon/${id}/`,
})

export function createInMemoryPokeBallRepository(
  initial: PokemonResource[] = [],
): PokeBallRepository {
  let items = [...initial]
  return {
    getAll: async () => [...items],
    insert: async (item) => {
      items.push(item)
    },
    delete: async (name) => {
      items = items.filter((item) => item.name !== name)
    },
  }
}

export const createFakeAnalytics = () =>
  ({ setUserId: jest.fn(), logEvent: jest.fn() }) satisfies Analytics

export const createFakeSummaryPublisher = () =>
  ({ publish: jest.fn(async (_summary: PokeBallSummary) => {}) }) satisfies PokeBallSummaryPublisher

export const fakePokemonRepository: PokemonRepository = {
  getList: async () => ({ count: 0, results: [] }),
  getPokemon: async (id) => ({ id, name: `pokemon-${id}`, imageUrl: null }),
}
