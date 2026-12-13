import { z } from 'zod'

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
