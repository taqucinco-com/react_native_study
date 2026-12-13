import { z } from 'zod'

import { FetchError } from '../errors'
import type { components, paths } from '../generated/pokeapi'
import type { HttpClient } from '../httpClient'

type Schemas = components['schemas']

const BASE_URL = 'https://pokeapi.co/api/v2'
const LIST_PATH = '/pokemon/' satisfies keyof paths
const DETAIL_PATH = '/pokemon/{id}/' satisfies keyof paths

type ListQuery = NonNullable<paths[typeof LIST_PATH]['get']['parameters']['query']>

const pokemonPageDto = z.object({
  count: z.number(),
  results: z.array(z.object({ name: z.string(), url: z.string() })),
})

const pokemonDetailDto = z.object({
  id: z.number(),
  name: z.string(),
  sprites: z.object({ front_default: z.string().nullable() }),
})

type Equals<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false
type Assert<T extends true> = T

// 生成した型は実行時に検証しないので、検証は zod で行う。仕様とずれたら型チェックで失敗させる
export type DtoMatchesSpec = [
  Assert<Equals<z.infer<typeof pokemonPageDto>, Schemas['PokemonPage']>>,
  Assert<Equals<z.infer<typeof pokemonDetailDto>, Schemas['PokemonDetail']>>,
]

export type PokemonPageDto = Schemas['PokemonPage']
export type PokemonDetailDto = Schemas['PokemonDetail']

/**
 * PokeAPI のポケモンの取得(CRUD)。応答は zod で検証し、API の形(DTO)のまま返す。
 * entity の型への変換は、使う側の slice で行う(shared は entities を知らない)。
 */
export type PokemonEndpoints = {
  getList(limit: number, offset: number, signal?: AbortSignal): Promise<PokemonPageDto>
  getDetail(id: number, signal?: AbortSignal): Promise<PokemonDetailDto>
}

const POKEMON_URL = /^https:\/\/(?:[a-zA-Z0-9-]+\.)?pokeapi\.co\/api\/v\d+\/pokemon\/(\d+)/

/**
 * PokeAPI のポケモンの URL から ID を読み取る。"https://pokeapi.co/api/v2/pokemon/33/" の末尾の数字が ID。
 * URL の形は PokeAPI の決まりなので、entity ではなくここに置く。形が違えば null。
 */
export function pokemonIdFromUrl(url: string): number | null {
  const matched = POKEMON_URL.exec(url)
  return matched ? Number(matched[1]) : null
}

export function createPokemonEndpoints(http: HttpClient): PokemonEndpoints {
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
        return pokemonPageDto.parse(await http.getJson(url, { signal }))
      }),

    getDetail: (id, signal) =>
      wrap(async () => {
        const url = `${BASE_URL}${DETAIL_PATH.replace('{id}', String(id))}`
        return pokemonDetailDto.parse(await http.getJson(url, { signal }))
      }),
  }
}
