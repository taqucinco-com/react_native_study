import { FetchError } from '@/domain/errors'
import type { PokemonRepository } from '@/domain/pokemon/pokemonRepository'

import type { HttpClient } from '../http/httpClient'
import type { paths } from './generated/pokeapi'
import { pokemonDetailDto, pokemonPageDto, toPokemonDetail, toPokemonPage } from './pokemonDto'

const BASE_URL = 'https://pokeapi.co/api/v2'
const LIST_PATH = '/pokemon/' satisfies keyof paths
const DETAIL_PATH = '/pokemon/{id}/' satisfies keyof paths

type ListQuery = NonNullable<paths[typeof LIST_PATH]['get']['parameters']['query']>

export function createPokemonRepository(http: HttpClient): PokemonRepository {
  const wrap = async <T>(request: () => Promise<T>) => {
    try {
      return await request()
    } catch (error) {
      throw new FetchError(error)
    }
  }

  return {
    getList: (limit, offset, signal) =>
      wrap(async () => {
        const query = { limit, offset } satisfies ListQuery
        const url = `${BASE_URL}${LIST_PATH}?limit=${query.limit}&offset=${query.offset}`
        return toPokemonPage(pokemonPageDto.parse(await http.getJson(url, { signal })))
      }),

    getPokemon: (id, signal) =>
      wrap(async () => {
        const url = `${BASE_URL}${DETAIL_PATH.replace('{id}', String(id))}`
        return toPokemonDetail(pokemonDetailDto.parse(await http.getJson(url, { signal })))
      }),
  }
}
