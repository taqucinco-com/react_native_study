import type { PokemonResource } from '@/entities/pokemon/@x/pokeball'

/** 読み取り(query)側に渡す型。書き込みはできない */
export type PokeBallReader = {
  getAll(): Promise<PokemonResource[]>
}

/** 書き込みの操作 */
export type PokeBallWriter = {
  insert(pokemon: PokemonResource): Promise<void>
  delete(name: string): Promise<void>
}

/** 読み取りと書き込みの両方。書き込みを行う features の command が使う */
export type PokeBallRepository = PokeBallReader & PokeBallWriter
