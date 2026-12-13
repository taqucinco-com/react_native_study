import type { PokemonDetail, PokemonPage } from '../model/pokemon'

/** ポケモンの取得の約束。query が使い、テストでは偽物に差し替える */
export type PokemonRepository = {
  getList(limit: number, offset: number, signal?: AbortSignal): Promise<PokemonPage>
  getPokemon(id: number, signal?: AbortSignal): Promise<PokemonDetail>
}
