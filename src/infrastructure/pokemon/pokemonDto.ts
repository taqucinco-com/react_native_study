import { z } from 'zod'

import type { PokemonDetail, PokemonPage } from '@/domain/pokemon/pokemon'

import type { components } from './generated/pokeapi'

type Schemas = components['schemas']

export const pokemonPageDto = z.object({
  count: z.number(),
  results: z.array(z.object({ name: z.string(), url: z.string() })),
})

export const pokemonDetailDto = z.object({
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

/** API の形が変わっても、影響をこの変換で止める */
export function toPokemonPage(dto: Schemas['PokemonPage']): PokemonPage {
  return {
    count: dto.count,
    results: dto.results.map(({ name, url }) => ({ name, url })),
  }
}

export function toPokemonDetail(dto: Schemas['PokemonDetail']): PokemonDetail {
  return { id: dto.id, name: dto.name, imageUrl: dto.sprites.front_default }
}
