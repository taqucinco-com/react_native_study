export type PokemonResource = {
  name: string
  url: string
}

export type PokemonPage = {
  count: number
  results: PokemonResource[]
}

export type PokemonDetail = {
  id: number
  name: string
  imageUrl: string | null
}

const POKEMON_URL = /^https:\/\/(?:[a-zA-Z0-9-]+\.)?pokeapi\.co\/api\/v\d+\/pokemon\/(\d+)/

/** "https://pokeapi.co/api/v2/pokemon/33/" の末尾の数字が ID */
export function extractPokemonId(resource: PokemonResource): number | null {
  const matched = POKEMON_URL.exec(resource.url)
  return matched ? Number(matched[1]) : null
}
