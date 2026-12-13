import { createPokemonClient, type HttpClient } from '@/shared/api'

import { toPokemonDetail, toPokemonPage } from './pokemonMapper'
import type { PokemonRepository } from './pokemonRepository'

export function createPokemonRepository(http: HttpClient): PokemonRepository {
  const client = createPokemonClient(http)
  return {
    getList: async (limit, offset, signal) =>
      toPokemonPage(await client.getList(limit, offset, signal)),
    getPokemon: async (id, signal) => toPokemonDetail(await client.getDetail(id, signal)),
  }
}
