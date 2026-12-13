import { createPokemonEndpoints, type HttpClient } from '@/shared/api'

import type { PokemonRepository } from '../model/pokemonRepository'
import { toPokemonDetail, toPokemonPage } from './pokemonMapper'

export function createPokemonRepository(http: HttpClient): PokemonRepository {
  const endpoints = createPokemonEndpoints(http)
  return {
    getList: async (limit, offset, signal) =>
      toPokemonPage(await endpoints.getList(limit, offset, signal)),
    getPokemon: async (id, signal) => toPokemonDetail(await endpoints.getDetail(id, signal)),
  }
}
