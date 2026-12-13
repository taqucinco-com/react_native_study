import type { PokemonDetailDto, PokemonPageDto } from '@/shared/api'

import type { PokemonDetail, PokemonPage } from '../model/pokemon'

// API の形(DTO)を entity の型に変える。API の形が変わっても、影響をこの変換で止める。
// FSD では、変換(mapper)は DTO と同じく backend とのやり取りの api segment に置く

export const toPokemonPage = (dto: PokemonPageDto): PokemonPage => ({
  count: dto.count,
  results: dto.results.map(({ name, url }) => ({ name, url })),
})

export const toPokemonDetail = (dto: PokemonDetailDto): PokemonDetail => ({
  id: dto.id,
  name: dto.name,
  imageUrl: dto.sprites.front_default,
})
