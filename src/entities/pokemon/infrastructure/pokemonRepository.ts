import {
  createPokemonEndpoints,
  type HttpClient,
  type PokemonDetailDto,
  type PokemonPageDto,
} from '@/shared/api'

import type { PokemonDetail, PokemonPage } from '../model/pokemon'
import type { PokemonRepository } from '../model/pokemonRepository'

/** API の形が変わっても、影響をこの変換で止める */
const toPokemonPage = (dto: PokemonPageDto): PokemonPage => ({
  count: dto.count,
  results: dto.results.map(({ name, url }) => ({ name, url })),
})

const toPokemonDetail = (dto: PokemonDetailDto): PokemonDetail => ({
  id: dto.id,
  name: dto.name,
  imageUrl: dto.sprites.front_default,
})

export function createPokemonRepository(http: HttpClient): PokemonRepository {
  const endpoints = createPokemonEndpoints(http)
  return {
    getList: async (limit, offset, signal) =>
      toPokemonPage(await endpoints.getList(limit, offset, signal)),
    getPokemon: async (id, signal) => toPokemonDetail(await endpoints.getDetail(id, signal)),
  }
}
