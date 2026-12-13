import type {
  PokeBallRepository,
  PokeBallSummary,
  PokeBallSummaryPublisher,
} from '@/entities/pokeball'
import type { PokemonRepository, PokemonResource } from '@/entities/pokemon'
import type { Analytics } from '@/shared/analytics'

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
