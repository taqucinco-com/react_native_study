import { createPokemonClient, type HttpClient } from '@/shared/api'

import type { PokemonDetail, PokemonPage } from '../model/pokemon'
import { toPokemonDetail, toPokemonPage } from './pokemonMapper'

/** ポケモンの取得の約束。query が使い、テストでは偽物に差し替える */
export interface PokemonRepository {
  getList(limit: number, offset: number, signal?: AbortSignal): Promise<PokemonPage>
  getPokemon(id: number, signal?: AbortSignal): Promise<PokemonDetail>
}

export function createPokemonRepository(http: HttpClient): PokemonRepository {
  const client = createPokemonClient(http)
  return {
    getList: async (limit, offset, signal) =>
      toPokemonPage(await client.getList(limit, offset, signal)),
    getPokemon: async (id, signal) => toPokemonDetail(await client.getDetail(id, signal)),
  }
}
