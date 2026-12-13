import type { PokemonResource } from '@/entities/pokemon/@x/pokeball'

/** 読み取り(query)側に渡す型。書き込みはできない */
export interface PokeBallReader {
  getAll(): Promise<PokemonResource[]>
}

/** 書き込みを行う features の command が使う型 */
export interface PokeBallRepository extends PokeBallReader {
  insert(pokemon: PokemonResource): Promise<void>
  delete(name: string): Promise<void>
}
