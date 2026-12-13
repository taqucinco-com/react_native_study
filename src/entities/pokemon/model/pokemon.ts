import { z } from 'zod'

// 型は zod のスキーマから導く。検証の強さは、手で書いていた型と同じにしている
export const pokemonResourceSchema = z.object({
  name: z.string(),
  url: z.string(),
})
export type PokemonResource = z.infer<typeof pokemonResourceSchema>

export type PokemonPage = {
  count: number
  results: PokemonResource[]
}

export const pokemonDetailSchema = z.object({
  id: z.number(),
  name: z.string(),
  imageUrl: z.string().nullable(),
})
export type PokemonDetail = z.infer<typeof pokemonDetailSchema>

const POKEMON_URL = /^https:\/\/(?:[a-zA-Z0-9-]+\.)?pokeapi\.co\/api\/v\d+\/pokemon\/(\d+)/

/** "https://pokeapi.co/api/v2/pokemon/33/" の末尾の数字が ID */
export function extractPokemonId(resource: PokemonResource): number | null {
  const matched = POKEMON_URL.exec(resource.url)
  return matched ? Number(matched[1]) : null
}
