import type { PokemonDetail, PokemonPage } from './pokemon'

export interface PokemonRepository {
  getList(limit: number, offset: number, signal?: AbortSignal): Promise<PokemonPage>
  getPokemon(id: number, signal?: AbortSignal): Promise<PokemonDetail>
}
