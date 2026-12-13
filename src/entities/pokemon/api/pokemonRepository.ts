import { createPokemonEndpoints, type HttpClient } from '@/shared/api'

import type { PokemonDetail, PokemonPage } from '../model/pokemon'
import { toPokemonDetail, toPokemonPage } from './pokemonMapper'

/** ポケモンの取得の約束。query が使い、テストでは偽物に差し替える */
export interface PokemonRepository {
  getList(limit: number, offset: number, signal?: AbortSignal): Promise<PokemonPage>
  getPokemon(id: number, signal?: AbortSignal): Promise<PokemonDetail>
}

export function createPokemonRepository(http: HttpClient): PokemonRepository {
  const endpoints = createPokemonEndpoints(http)
  return {
    getList: async (limit, offset, signal) =>
      toPokemonPage(await endpoints.getList(limit, offset, signal)),
    getPokemon: async (id, signal) => toPokemonDetail(await endpoints.getDetail(id, signal)),
  }
}
